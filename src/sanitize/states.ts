// When a selector matches an element, for selectors that ask for more than names: a state, an attribute, a place.
//
// The page is judged as it is while nobody touches it, so :hover and :focus never hold and :not(:hover) always does.
// What a visitor, a script or the site may change on an element can be so and not so: that becomes a question.
import type { PageSpec } from "../spec/index.js";
import { all, any, idOf, maybe, not, questionsIn, type Condition } from "./conditions.js";
import { outside, partMatches, type Ask, type OutlineElement, type SelectorPart, type StyleRule } from "./hidden.js";

/** States that last only while the visitor does something. Browsers let :visited change colours only. */
const PASSING = /^(?:hover|active|focus|focus-visible|focus-within|visited)$/;
const CONTROL = /^(?:button|input|select|textarea|fieldset|option|optgroup)$/;
/** Attributes that say how something is now, and not what it is, such as the mark on a protected part. */
const CHANGING = /^(?:disabled|open|hidden|checked|aria-.+|data-(?!ap-part$).+)$/;
/** How an attribute that is not there is written as an answer. */
const ABSENT = "(none)";
/** A condition of more questions than this becomes a single one of its own. */
const MOST = 8;
/** So many elements are looked at that the site can have before something. */
const PLACES = 24;
/** How a question about what the site has around the page starts. */
export const SITE = "around the page:";

type Attribute = Extract<Ask, { attribute: string }>;

function reads({ attribute, matcher, value }: Attribute, written: string | undefined): boolean {
  if (written === undefined) return false;
  const [has, wanted] = /^(?:lang|dir|type)$/.test(attribute) ? [written.toLowerCase(), value.toLowerCase()] : [written, value];
  switch (matcher) {
    case undefined: return true;
    case "~=": return wanted !== "" && has.split(/\s+/).includes(wanted);
    case "|=": return has === wanted || has.startsWith(`${wanted}-`);
    case "^=": return wanted !== "" && has.startsWith(wanted);
    case "$=": return wanted !== "" && has.endsWith(wanted);
    case "*=": return wanted !== "" && has.includes(wanted);
    default: return has === wanted;
  }
}

/**
 * For a page's elements (its root first): when a selector matches one of them. `prefix` is that of the site's
 * behaviours, `around` are the elements around the parts to look at.
 */
export function selectorStates(
  elements: readonly OutlineElement[], prefix: string, around: ReadonlySet<number>, isolation: PageSpec["isolation"],
): (rule: Pick<StyleRule, "parts" | "host" | "origin">) => (element: number) => Condition {
  const shadow = isolation === "shadow-dom";
  const scripted = elements.some((el) => el.behaviour);
  /** A script of the page can change its attributes. */
  const live: boolean[] = [];
  elements.forEach((el, e) => { live[e] = el.behaviour || (el.parent >= 0 && live[el.parent]!) || (scripted && el.id !== undefined); });
  /** Elements that are alike are asked about together. */
  const labels: string[] = [];
  const label = (e: number) => { const { tag, id, classes } = elements[e]!; return (labels[e] ??= `${tag}${id ? `#${id}` : ""}${classes.map((c) => `.${c}`).join("")}`); };

  /** The same question about elements that are alike is one object, so conditions can be compared. */
  const questions = new Map<string, Condition>();
  const question = (key: string, make: () => Condition): Condition => {
    if (!questions.has(key)) questions.set(key, make());
    return questions.get(key)!;
  };

  /**
   * Per element its place among the ones next to it, from 1. After `after` things that the site draws, or has around the
   * page, it is the first place it can have: another time the site draws more there, or nothing.
   */
  const seats = new Map<string, { first: number; after: number }[]>();
  const seatsOf = (fromEnd: boolean, ofType: boolean) => {
    const key = `${fromEnd}${ofType}`;
    let out = seats.get(key);
    if (out) return out;
    seats.set(key, (out = []));
    const counts = new Map<string, number>();
    const drawn = new Map([[-1, 1]]);
    for (let i = 0; i < elements.length; i++) {
      const e = fromEnd ? elements.length - 1 - i : i;
      const { parent, tag, slot, byHost, absent } = elements[e]!;
      const kind = `${parent}${ofType ? tag : ""}`;
      const before = counts.get(kind) ?? 0;
      const after = drawn.get(parent) ?? 0;
      out[e] = { first: before + 1, after };
      if (slot === undefined && !byHost && !absent) counts.set(kind, before + 1);
      else drawn.set(parent, after + 1);
    }
    return out;
  };

  const attribute = (a: Attribute, e: number): Condition => {
    const el = elements[e]!;
    const name = a.attribute;
    if (name === "disabled") return state(name, e);
    const written = name === "class" ? el.classes.join(" ") : name === "id" ? el.id : name === "hidden" && el.hidden ? "" : el.attributes?.get(name);
    // This one is set as soon as the element comes into view.
    if (name === "data-revealed" && el.attributes?.has(`data-${prefix}-reveal`)) return reads(a, "true");
    const theme = e === 0 && name === "data-theme";
    // Who closes a <details> around a part does so to put it away.
    const own = e === 0 ? theme || name === "lang" || name === "dir" : CHANGING.test(name) && !name.startsWith(`data-${prefix}-`) && (live[e] || el.byHost || (el.tag === "details" && !around.has(e)));
    if (!own) return reads(a, written);
    const answers = [...new Set([ABSENT, ...(theme ? ["light", "dark"] : [written ?? "true"]), a.value || "true"])];
    const about = theme ? "theme" : `${label(e)}[${name}]`;
    return question(`${about} ${written} ${JSON.stringify(a)}`, () => ({ about, answers, yes: (v) => reads(a, v === ABSENT ? undefined : String(v)), ...(e === 0 ? {} : { now: written ?? ABSENT }) }));
  };
  const so = (about: string, now?: "yes" | "no") => question(`${about} ${now}`, () => maybe(about, now));
  const state = (name: string, e: number): Condition => {
    const { tag, attributes } = elements[e]!;
    // Inside an :is(), `:scope` is not the page but the document around it.
    if (PASSING.test(name) || name === "scope") return false;
    if (name === "enabled") return CONTROL.test(tag) && not(state("disabled", e));
    if (name === "open") return attribute({ attribute: name, value: "" }, e);
    if (!(name === "disabled" ? CONTROL : name === "checked" ? /^(?:input|option)$/ : /^/).test(tag)) return false;
    // A longer one, such as :has(…), is about what is on the page.
    return so(`${label(e)}:${name}`, /[^\w-]/.test(name) ? undefined : attributes?.has(name) ? "yes" : "no");
  };
  const place = (a: Extract<Ask, { step: number }>, e: number): Condition => {
    const { step, offset, fromEnd, ofType } = a;
    const { first, after } = seatsOf(fromEnd, ofType)[e]!;
    // How many the site has to put before it for the first place that fits.
    let wanted = offset - first;
    if (step > 0 && wanted < 0) wanted = ((wanted % step) + step) % step;
    const fits = (n: number) => (step === 0 ? n === wanted : (n - wanted) % step === 0 && (n - wanted) / step >= 0);
    if (after === 0) return fits(0);
    // Counting down or to one place, `offset` is the last that fits. Counting up there is always a later one.
    if (step <= 0 && wanted < 0) return false;
    if (step === 1 && wanted === 0) return true;
    const { parent, tag } = elements[e]!;
    const about = `${parent < 0 ? SITE : `in ${label(parent)}`} how many${ofType ? ` ${tag}` : ""} ${fromEnd ? "after" : "before"} it`;
    // So many together, or so many for each of those things: a number of its own for each would be too many to try.
    const near = () => [...Array.from({ length: PLACES }, (_, i) => i), ...[wanted - 1, wanted, wanted + 1, wanted + step].filter((n) => n >= 0)].flatMap((n) => [`${n}`, `${n} each`]);
    return question(`${about} ${after} ${step} ${wanted}`, () => ({ about, answers: near(), yes: (n) => fits(Number.parseInt(String(n), 10) * (String(n).endsWith("each") ? after : 1)) }));
  };

  // Most answers are plain yes or no, and a page has many elements to ask: those go first.
  const both = (a: Condition, b: Condition): Condition => (a === true ? b : b === true ? a : a === false || b === false ? false : all(a, b));
  const either = (a: Condition, b: Condition): Condition => {
    if (a === false || b === true) return b;
    if (b === false || a === true) return a;
    const c = any(a, b);
    return questionsIn(c).length > MOST ? so(`one of ${idOf(c)}`) : c;
  };

  /** Whether the host matches this `:host`. */
  const onHost = ({ asks = [] }: SelectorPart): Condition => all(...asks.map((a) => ("attribute" in a ? attribute(a, 0) : so(`${SITE} ${JSON.stringify(a)}`))));

  const known = new WeakMap<readonly SelectorPart[], (e: number) => Condition>();
  const matcher = (parts: readonly SelectorPart[], bySite: boolean): ((e: number) => Condition) => {
    const before = known.get(parts);
    if (before) return before;
    const there = outside(parts, elements[0]!, shadow);
    /** Whether something around the page matches the first `i + 1` parts. */
    const beyond = (i: number, way: SelectorPart["combinator"]): Condition => {
      const p = parts[i]!;
      const next = way === "+" || way === "~";
      if (!(next ? there.before : there.above)[i]) return false;
      if (shadow && !next && p.host) return onHost(p);
      // The site knows what it has there, and does not write its own rules to hide a part.
      if (bySite) return false;
      // Pages can have many of these (`h2 + *`), so for all of them together it is one question.
      if (way === "+" && i === 0 && !(p.ids.length || p.classes.length || p.tests || p.asks)) {
        return question(`${SITE} ${p.tag}`, () => ({ about: `${SITE} the element right before it`, answers: [p.tag ?? "another", "another", ABSENT], yes: (a) => a !== ABSENT && (p.tag === undefined || a === p.tag) }));
      }
      return so(`${SITE} ${way} ${JSON.stringify(parts.slice(0, i + 1))}`);
    };
    const asks = parts.map((p) => [...(p.tests ?? []), ...(p.asks ?? [])]);
    const memo = parts.map((): Condition[] => []);
    /** Whether this element, or one before it on the way up or back, matches the first `i + 1` parts. */
    const along = (i: number, from: number, way: "parent" | "previous"): Condition => {
      const done = memo[i]!;
      const todo: number[] = [];
      let e = from;
      for (; e >= 0 && done[e] === undefined; e = elements[e]![way]) todo.push(e);
      let c: Condition = e >= 0 ? done[e]! : way === "parent" && beyond(i, " ");
      while (todo.length) {
        const at = todo.pop()!;
        done[at] = c = c === true ? c : either(one(i, at), c);
      }
      return c;
    };
    const one = (i: number, e: number): Condition => {
      const { parent, previous } = elements[e]!;
      if (!partMatches(parts[i]!, elements[e]!)) return false;
      let own: Condition = true;
      for (const a of asks[i]!) {
        if ("any" in a) { const c = any(...a.any.map((inner) => matcher(inner, bySite)(e))); own = both(own, a.not ? not(c) : c); }
        else own = both(own, "attribute" in a ? attribute(a, e) : "state" in a ? state(a.state, e) : place(a, e));
        if (own === false) return false;
      }
      if (i === 0) return own;
      const way = parts[i]!.combinator;
      if (parent < 0) return both(own, beyond(i - 1, way));
      switch (way) {
        case " ": return both(own, along(i - 1, parent, "parent"));
        case "~": return both(own, along(i - 1, previous, "previous"));
        case ">": return both(own, one(i - 1, parent));
        case "+": return previous < 0 ? false : both(own, one(i - 1, previous));
      }
    };
    const match = (e: number) => one(parts.length - 1, e);
    known.set(parts, match);
    return match;
  };
  return ({ parts, host, origin }) => {
    const [first] = parts;
    return host && first!.host ? (e) => e === 0 && onHost(first!) : matcher(parts, origin === "host");
  };
}
