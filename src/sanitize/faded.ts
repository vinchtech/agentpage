// Finds protected parts that are still there but cannot be seen: text without a colour or in the colour of what is
// behind it, also when a blend mode or a backdrop filter makes it so, and animations on the part itself.
//
// The colours that the host gives a protected part come from its base styles, when it passes them. This only refuses
// what is certain: a colour that is mostly see-through, or the same colour for text and background.
import { slotClasses, type PageSpec } from "../spec/index.js";
import { blend } from "./blend.js";
import { contrast, lightDark, over, parseColour, type Colour } from "./colours.js";
import { answersTo, countAnswered, eachSituation, holds, idOf, RECENT, sizeOf, toAnswer, type Condition } from "./conditions.js";
import { filterColours } from "./filter.js";
import { aimsAtPart, inlineLayers, isImportant, keyOf, pageElements, type Hits, type OutlineElement, type ReadStyle, type StyleOutline, type StyleRule, type StyleValue } from "./hidden.js";
import { selectorStates } from "./states.js";
import { isTooMuchToRead, readerFor } from "./values.js";
import { KEPT, toKeep, toRead, TooMuchWork, Work } from "./work.js";

/** The second one wins where both are set. */
const INK = ["color", "-webkit-text-fill-color"] as const;
const PASSING = new Set(["hover", "active", "focus", "focus-visible", "focus-within"]);
/** Below this, two colours are the same to the eye. */
const SAME = 1.15;
/** Below this nobody can read it. That counts when a blend mode or a filter does it, and not the colours alone. */
const UNREADABLE = 2;
/** The browser gives these their own text colour, and all but links their own background. */
const OWN_INK = new Set(["a", "button", "input", "select", "textarea", "mark"]);
const [BLACK, WHITE, LINK_BLUE] = ["#000", "#fff", "#0000ee"].map((c) => parseColour(c)!) as [Colour, Colour, Colour];
/** What the browser gives text, as lists of one or none. */
const [NO_INK, BLACK_INK, LINK] = [[], [BLACK], [LINK_BLUE]] as readonly [readonly Colour[], readonly Colour[], readonly Colour[]];
/** What makes an element a layer of its own, together with opacity and a z-index that counts: a blend mode stays inside. */
const LAYERS = ["isolation", "transform", "translate", "scale", "rotate", "perspective", "filter", "clip-path", "mask", "mask-image", "-webkit-mask", "-webkit-mask-image", "will-change", "mix-blend-mode", "contain"];
/** What ends the place that a backdrop filter looks at, together with opacity. Less than the ones above: a transform does not. */
const ROOTS = ["filter", "clip-path", "mask", "mask-image", "-webkit-mask", "-webkit-mask-image", "mix-blend-mode"];
const PREFIXED = "-webkit-backdrop-filter";
/** Everything that this check reads. */
const READS = new Set<string>([...INK, "background", "background-color", "background-image", ...LAYERS, "opacity", "z-index", "position", "display", "backdrop-filter", PREFIXED]);
/** What gives text and what is behind it another colour than was written. */
const EFFECTS = new Set<string>(["mix-blend-mode", "backdrop-filter", PREFIXED]);
/** What a rule for the part itself has to set to count. */
const OF_PART = new Set<string>([...INK, "background", "background-color", ...EFFECTS]);
const NOTHING = /^(?:none|normal|auto|initial|unset|size|style)$/;
const TAKES_OVER = /^(?:inherit|unset|currentcolor)$/i;
/** The variables that a text uses. */
const NAMED = /var\(\s*(--[\w-]+)/g;
const VAR = /var\(\s*(--[\w-]+)\s*(?:,((?:[^()]|\([^()]*\))*))?\)/;

/** Works each element out only once. */
function once<T>(look: (i: number) => T): (i: number) => T {
  const known = new Map<number, T>();
  return (i) => {
    if (!known.has(i)) known.set(i, look(i));
    return known.get(i)!;
  };
}

/** A colour that may be see-through; undefined for none, null when it is not known. */
type Paint = Colour | null | undefined;

/** `top` on what lies under it. */
function onto(top: Paint, under: Paint): Paint {
  if (top === null || under === null) return null;
  if (!top || !under) return top ?? under;
  const a = top.a + under.a * (1 - top.a);
  const mix = (t: number, u: number) => (a === 0 ? 0 : (t * top.a + u * under.a * (1 - top.a)) / a);
  return { r: mix(top.r, under.r), g: mix(top.g, under.g), b: mix(top.b, under.b), a };
}
const solid = (c: Paint): c is Colour => !!c && c.a > 0.995;

/** What an element, or a rule for the part itself, does to the text in it. */
interface Step {
  paint: Paint;
  /** What it makes of the colours behind it, with its backdrop-filter. */
  veil: Paint;
  mode: string | null | undefined;
  /** What that mode works on. */
  back: Paint;
  /** Its own colour lies outside it. */
  far: boolean;
  /** How it is written and in which line. */
  filter?: { text: string; line: number };
  line: number;
}
interface Effect {
  text: string;
  line: number;
}

/** How many ways to fill in variables are tried for one page. They multiply: seven that each hold twenty others are a billion. */
const MOST_VALUES = 20_000;
/** With how many selectors that may find something of the site every combination is tried. */
const MOST_UNSURE = 4;
/** In how many situations the colours are looked at, for a page that may use `!important`. */
const MOST_SITUATIONS = 5_000;

export interface FadedFinding {
  /** Left out, the part cannot be seen. */
  code?: "protected-slot-conditions";
  reason: string;
  /** Line of the CSS, or of the HTML when `inHtml`. */
  line: number;
  column: number;
  inHtml?: boolean;
  /** Which element of the outline, when `inHtml`. */
  element?: number;
  /** Line of the CSS that does it. */
  cssLine: number;
}

export function findFaded<TContext>(
  outline: readonly OutlineElement[],
  css: StyleOutline,
  spec: PageSpec<TContext>,
  scopeClass: string,
  inline: ReadStyle,
  /** The host's own styles, to know which parts have a background of their own. Without them `css` has it all. */
  host?: StyleOutline,
  work = new Work(),
): FadedFinding[] {
  if (spec.protectedSlotNames.size === 0) return [];
  // Older versions of Safari only know this name, and other browsers do not.
  const prefixed = css.rules.some((r) => r.declarations.has(PREFIXED)) || outline.some((el) => el.style?.includes(PREFIXED));
  const written = everyValue(css, work);
  const page = around(outline, css, spec, scopeClass, inline, host, work);
  refuseUnread(css);
  if (page.unsure.size > MOST_UNSURE) return [tooMany(outline, spec)];
  // Every combination of the selectors that make a difference to a part.
  const cases = [...page.unsure].filter(([, matters]) => matters).reduce<ReadonlySet<string>[]>((list, [selector]) => [...list, ...list.map((on) => new Set([...on, selector]))], [new Set()]);
  const filter = filterColours(work);
  const findings = new Map<string, FadedFinding>();
  const sides = schemes(css, host);
  const findIn = (on: ReadonlySet<string>) => {
    const looks = looksWith(page, on, work);
    for (const dark of sides) {
      for (const veil of ["backdrop-filter", ...(prefixed ? [PREFIXED] : [])]) {
        for (const f of fadedIn({ on, looks, dark, veil }, page, spec, host, written, filter, work)) {
          const key = `${f.line} ${f.reason}`;
          if (!findings.has(key)) findings.set(key, f);
        }
      }
    }
  };
  // How the elements look in one case is not kept for the next one.
  for (const on of cases) work.apart(() => findIn(on));
  return written.tooMany() ? [tooMany(outline, spec)] : [...findings.values()];
}

/**
 * What a rule does to the colours of a part, or of what is around it, on some screens or in some states only. Not what the
 * host's own styles (`host`) do to it at the same moment, with the elements as they are without the page's styles (`bare`).
 */
export function fadedAtTimes<TContext>(
  outline: readonly OutlineElement[], bare: readonly OutlineElement[], css: StyleOutline, host: StyleOutline, spec: PageSpec<TContext>, scopeClass: string, inline: ReadStyle, work = new Work(),
): FadedFinding[] {
  const { elements } = pageElements(outline, scopeClass, spec.isolation, work);
  const near = new Set<number>();
  elements.forEach((el, spot) => {
    if (el.part?.text || (el.slot !== undefined && spec.protectedSlotNames.has(el.slot))) for (let e = spot; e >= 0 && !near.has(e); e = elements[e]!.parent) near.add(e);
  });
  // Without a blend mode or a filter only the colours themselves count.
  const effects = [...css.rules.map((r) => r.declarations), ...elements.flatMap(({ style }) => (style ? inlineLayers(style, inline).map(([set]) => set) : []))].some((set) => [...EFFECTS].some((p) => set.has(p)));
  const matter = effects ? [...READS] : [...INK, "background", "background-color", "background-image"];
  const { when: states, conditions } = selectorStates(elements, spec.behaviourPrefix, near, spec.isolation, work);
  const boxes = css.rules.filter((r) => !r.print && ["container", "container-name", "container-type"].some((p) => r.declarations.has(p)));
  /** The elements around this one that can be the container that a rule asks about. The same ones are the same question. */
  const boxesAround = once((e: number): string => {
    const found: number[] = [];
    for (let i = elements[e]!.parent; i >= 0; i = elements[i]!.parent) {
      work.spend(1 + boxes.length);
      if (elements[i]!.style?.includes("container") || boxes.some((rule) => states(rule)(i) !== false)) found.push(i);
    }
    return found.join();
  });
  const rules = css.rules.flatMap((rule) => {
    work.spend(0.2);
    if (rule.print || rule.pseudo || rule.starting || rule.when === false || !matter.some((p) => rule.declarations.has(p))) return [];
    const match = states(rule);
    const at: { e: number; when: Condition }[] = [];
    for (const e of near) {
      const here = match(e);
      if (here === false) continue;
      const asked = (rule.boxes ?? []).map(({ name, when }) => conditions.askedOf(`box ${boxesAround(e)} ${name ?? ""}`, when));
      at.push({ e, when: conditions.all(rule.when, here, rule.recent ? RECENT : true, ...asked) });
    }
    work.keep(at.length * KEPT.object);
    return at.length > 0 ? [{ rule, at }] : [];
  });
  const when = [...new Map(rules.flatMap(({ at }) => at.map((a) => [idOf(a.when), a.when] as const))).values()].filter((c) => typeof c !== "boolean");
  // What always holds, by its names alone, was looked at before.
  if (!rules.some(({ rule }) => rule.origin !== "host" && (rule.state || rule.screen || rule.recent || rule.when !== true))) return [];
  work.spend(toAnswer(when));
  const asked = [...answersTo(when)];
  if (countAnswered(new Map(), asked) > MOST_SITUATIONS) return [tooMany(outline, spec)];

  const size = when.reduce<number>((sum, c) => sum + sizeOf(c), 0);
  const filter = filterColours(work);
  const sides = schemes(css, undefined);
  const veils = ["backdrop-filter", ...(css.rules.some((r) => r.declarations.has(PREFIXED)) || elements.some((el) => el.style?.includes(PREFIXED)) ? [PREFIXED] : [])];
  /** What cannot be seen while these conditions hold, with all of the CSS or with only the host's. */
  const look = (byPage: boolean, on: ReadonlySet<Condition>): FadedFinding[] => {
    const [list, sheet, written] = byPage ? [outline, css, byAll] : [bare, host, byHost];
    const holding = rules.filter(({ rule }) => byPage || rule.origin === "host").map(({ rule, at }) => ({ rule, at: at.filter((a) => a.when === true || on.has(a.when)).map((a) => a.e) })).filter(({ at }) => at.length > 0);
    const hits = new Map<StyleRule, Hits>(holding.map(({ rule, at }) => [rule, { at, maybe: new Set<number>() }]));
    const page = around(list, { ...sheet, rules: holding.map(({ rule }) => rule) }, spec, scopeClass, inline, undefined, work, (rule) => hits.get(rule)!);
    const none = new Set<string>();
    const looks = looksWith(page, none, work);
    return sides.flatMap((dark) => veils.flatMap((veil) => fadedIn({ on: none, looks, dark, veil }, page, spec, undefined, written, filter, work)));
  };
  const [byAll, byHost] = [everyValue(css, work), everyValue(host, work)];
  const findings = new Map<number, FadedFinding>();
  const seen = new Set<string>();
  let situation: Parameters<typeof holds>[1] = new Map();
  eachSituation(asked, (s) => { situation = s; }, () => {
    work.spend(size / 5);
    const on = when.filter((c) => holds(c, situation));
    const key = on.map(idOf).join();
    if (seen.has(key)) return;
    work.keep(toKeep(key) + KEPT.inSet);
    seen.add(key);
    // A rule keeps its own condition object, and two that say the same are one here.
    const same = new Set(on.map(idOf));
    const holding = new Set<Condition>();
    for (const { at } of rules) for (const a of at) if (typeof a.when !== "boolean" && same.has(idOf(a.when))) holding.add(a.when);
    work.apart(() => {
      const found = look(true, holding).filter((f) => f.element !== undefined && !findings.has(f.element));
      if (found.length === 0) return;
      const before = new Set(look(false, holding).map((f) => f.element));
      for (const f of found) if (!before.has(f.element)) findings.set(f.element!, f);
    });
  });
  if (byAll.tooMany()) return [tooMany(outline, spec)];
  return [...findings.values()];
}

function tooMany<TContext>(outline: readonly OutlineElement[], spec: PageSpec<TContext>): FadedFinding {
  const first = outline.findIndex((el) => el.part || (el.slot !== undefined && spec.protectedSlotNames.has(el.slot)));
  return { code: "protected-slot-conditions", reason: "", line: outline[first]?.line ?? 0, column: outline[first]?.column ?? 0, inHtml: true, element: first + 1, cssLine: 0 };
}

const background = (look: ReadonlyMap<string, StyleValue>): StyleValue | undefined => look.get("background-color") ?? look.get("background");

type Said = readonly (readonly [prop: string, value: StyleValue])[];
/** What an element, or a part, is set to: only what this check reads. */
type Look = Map<string, { value: StyleValue; specificity: number; line: number; around?: boolean }>;
/** One of the ways to look at the page. */
interface Way {
  /** The selectors that find something of the site. */
  on: ReadonlySet<string>;
  /** Per element around a part, and per part. */
  looks: readonly Look[];
  dark: boolean | null;
  /** The name that counts for a backdrop-filter. */
  veil: string;
}
/** What is the same in all of them. */
type Around = ReturnType<typeof around>;

function around<TContext>(outline: readonly OutlineElement[], css: StyleOutline, spec: PageSpec<TContext>, scopeClass: string, inline: ReadStyle, host: StyleOutline | undefined, work: Work, now?: (rule: StyleRule) => Hits) {
  const { elements, matches: anyTime } = pageElements(outline, scopeClass, spec.isolation, work);
  const known = new Map<ReadonlyMap<string, StyleValue>, Said>();
  /** The declarations that this check reads. The selectors of a rule share them. */
  const saidIn = (declarations: ReadonlyMap<string, StyleValue>): Said => {
    let said = known.get(declarations);
    if (!said) {
      work.spend(1 + declarations.size / 10);
      said = [...declarations].filter(([prop]) => READS.has(prop));
      work.keep(KEPT.inMap + KEPT.object + said.length * KEPT.object);
      known.set(declarations, said);
    }
    return said;
  };
  const selectors = new WeakMap<StyleRule["parts"], string>();
  const selectorOf = ({ parts }: StyleRule): string => {
    let key = selectors.get(parts);
    if (key === undefined) {
      selectors.set(parts, (key = parts.map(keyOf).join(" ")));
      work.spend(toRead(key));
    }
    return key;
  };

  const placed = elements.flatMap((el, e) => (el.part?.text || (el.slot !== undefined && spec.protectedSlotNames.has(el.slot)) ? [e] : []));
  /** Where the parts stand. One that the page leaves out is drawn above or below it, in the page's root. */
  const spots = placed.length > 0 ? placed : [0];
  const near = new Set<number>();
  for (const spot of spots) for (let e = spot; e >= 0 && !near.has(e); e = elements[e]!.parent) near.add(e);
  work.spend(near.size / 5);

  /** The rules that say something about those elements, with the ones of them that depend on what the site has around the page. */
  const setting: { rule: StyleRule; said: Said; sure: readonly number[]; maybe: readonly number[]; key: string }[] = [];
  /** The selectors that may find something of the site, and whether that makes a difference to a part. */
  const unsure = new Map<string, boolean>();
  /** For each of these properties whether an element has it: always, or with one of these selectors. */
  const effects = new Map<string, Set<string | true>>();
  const effect = (said: Said, when: string | true) => { for (const [prop] of said) if (EFFECTS.has(prop)) effects.set(prop, (effects.get(prop) ?? new Set()).add(when)); };
  const own: StyleRule[] = [];
  /** Of the elements that a selector finds the ones around the parts. Rules with the same selector share them. */
  const around = new Map<Hits, { here: readonly number[]; sure: readonly number[]; some: readonly number[] }>();
  const nearOf = (hits: Hits) => {
    let out = around.get(hits);
    if (!out) {
      const { at, maybe } = hits;
      const here = at.filter((e) => near.has(e));
      const some = here.filter((e) => maybe.has(e));
      out = { here, some, sure: some.length ? here.filter((e) => !maybe.has(e)) : here };
      work.keep(KEPT.inMap + 2 * KEPT.object + here.length * (some.length ? 2 : 1) * KEPT.item);
      around.set(hits, out);
    }
    return out;
  };
  const matches = now ?? anyTime;
  for (const rule of css.rules) {
    const said = saidIn(rule.declarations);
    if (said.length === 0) continue;
    const hits = matches(rule);
    const { at, maybe } = hits;
    const key = maybe.size > 0 ? selectorOf(rule) : "";
    if (maybe.size > 0 && !unsure.has(key)) unsure.set(key, false);
    if (rule.print || rule.pseudo || rule.starting || (!now && rule.recent) || (!now && rule.states.length > 0 && rule.states.every((s) => PASSING.has(s)))) continue;
    if (!now && aimsAtPart(rule, spec)) own.push(rule);
    if (!now && (rule.state || rule.screen)) continue;
    if (rule.origin !== "host") work.spend(1 + at.length / 10);
    const { here, some, sure } = nearOf(hits);
    if (at.length > maybe.size) effect(said, true);
    if (maybe.size > 0) effect(said, key);
    if (some.length > 0 || (maybe.size > 0 && said.some(([prop]) => EFFECTS.has(prop)))) unsure.set(key, true);
    if (here.length > 0) setting.push({ rule, said, sure, maybe: some, key });
  }
  const styles = new Map<number, (readonly [Said, weight: number])[]>();
  elements.forEach(({ style }, e) => {
    if (!style) return;
    const layers = inlineLayers(style, inline).map(([set, weight]) => [saidIn(set), weight] as const);
    for (const [said] of layers) effect(said, true);
    if (near.has(e)) styles.set(e, layers);
  });

  const named = [...spec.protectedSlotNames].map((name) => ({ name, classes: new Set(slotClasses(spec.slots[name]!).map((c) => c.toLowerCase())) }));
  const slotsWith = (classes: readonly string[]) => named.flatMap(({ name, classes: own }) => (classes.some((c) => own.has(c.toLowerCase())) ? [name] : []));
  /** The slot that a place belongs to. A part in another slot goes by its class. */
  const slotsAt = once((e): readonly string[] => {
    const slot = elements[e]!.part?.slot ?? elements[e]!.slot ?? "";
    return slot.startsWith(".") ? slotsWith([slot.slice(1)]) : [slot];
  });
  const places = new Map<string, readonly number[]>();
  /** Where the part stands that a rule is for. */
  const placesOf = (rule: StyleRule): readonly number[] => {
    const slots = slotsWith(rule.parts.flatMap((p) => p.classes));
    const key = slots.join();
    if (!places.has(key)) {
      work.spend(spots.length);
      const there = spots.filter((e) => slotsAt(e).some((slot) => slots.includes(slot)));
      places.set(key, there.length > 0 ? there : spots);
    }
    return places.get(key)!;
  };

  // Rules for the part itself, together with the others for the same selector.
  const always = new Map<string, Map<string, StyleValue>>();
  /** What of that has `!important`, with its weight. */
  const strong = new Map<string, number>();
  const weightOf = ({ specificity }: StyleRule) => (isImportant(specificity) ? specificity : 0);
  for (const rule of [...own].sort((a, b) => weightOf(a) - weightOf(b))) {
    if (rule.state || rule.screen) continue;
    const said = saidIn(rule.declarations);
    if (rule.origin !== "host") work.spend(said.length / 5);
    const set = always.get(selectorOf(rule)) ?? always.set(selectorOf(rule), new Map()).get(selectorOf(rule))!;
    for (const [prop, value] of said) {
      set.set(prop, value);
      if (weightOf(rule)) strong.set(`${prop} ${selectorOf(rule)}`, weightOf(rule));
      // The shorthand sets the longer one too.
      if (prop === "background" && weightOf(rule)) set.delete("background-color");
    }
  }
  const parts = new Map<string, { rule: StyleRule; look: ReadonlyMap<string, StyleValue>; at: readonly number[]; sometimes: boolean }>();
  const sheets = new Map<ReadonlyMap<string, StyleValue>, number>();
  for (const rule of own) {
    const { declarations } = rule;
    // One selector can be in a rule more than once, and says the same then.
    const key = `${sheets.get(declarations) ?? sheets.set(declarations, sheets.size).get(declarations)!} ${selectorOf(rule)}`;
    if (parts.has(key) || !saidIn(declarations).some(([prop]) => OF_PART.has(prop))) continue;
    if (rule.origin !== "host") work.spend(2 + rule.parts.length / 5);
    const look = new Map([...(always.get(selectorOf(rule)) ?? []), ...saidIn(declarations).filter(([prop]) => {
      const most = (p: string) => strong.get(`${p} ${selectorOf(rule)}`) ?? 0;
      return weightOf(rule) >= Math.max(most(prop), prop === "background-color" ? most("background") : 0);
    })]);
    work.keep(toKeep(key) + KEPT.map + KEPT.object + look.size * KEPT.inMap);
    parts.set(key, { rule, look, at: placesOf(rule), sometimes: rule.state || rule.screen });
  }
  /** Whether the host gives a part a background of its own. */
  const hostPaints = host?.rules.some((r) => aimsAtPart(r, spec) && background(r.declarations)) ?? false;
  return { elements, spots, near, setting, styles, unsure, effects, parts: [...parts.values()], hostPaints };
}

/** How the elements around the parts look when these selectors find something of the site. */
function looksWith({ elements, near, setting, styles }: Around, on: ReadonlySet<string>, work: Work): readonly Look[] {
  const looks: Look[] = [];
  for (const e of near) looks[e] = new Map();
  const put = (e: number, [prop, value]: Said[number], specificity: number, line: number, around = false) => {
    const now = looks[e]!.get(prop);
    if (now && specificity < now.specificity) return;
    if (!now) work.keep(KEPT.inMap + KEPT.object);
    looks[e]!.set(prop, { value, specificity, line, around });
    // The shorthand sets the longer ones too.
    if (prop === "background") for (const p of ["background-color", "background-image"]) if (specificity >= (looks[e]!.get(p)?.specificity ?? 0)) looks[e]!.delete(p);
  };
  for (const { rule, said, sure, maybe, key } of setting) {
    for (const at of on.has(key) ? [sure, maybe] : [sure]) {
      if (rule.origin !== "host") work.spend(0.2 + (at.length * said.length) / 2);
      for (const e of at) for (const one of said) put(e, one, rule.specificity, rule.line, rule.host);
    }
  }
  for (const [e, layers] of styles) {
    for (const [said, weight] of layers) {
      work.spend(said.length);
      for (const one of said) put(e, one, weight, elements[e]!.line);
    }
  }
  return looks;
}

/** Refuses a page with a colour for its text or its background that is too long or too deep to read. */
function refuseUnread(css: StyleOutline): void {
  for (const { origin, declarations } of css.rules) if (origin !== "host") for (const prop of [...INK, "background-color"]) if (isTooMuchToRead(declarations.get(prop)?.text)) throw new TooMuchWork();
}

/** Whether a variable is set to a text that has the variable itself in it. Browsers then take it to be not set at all. */
function names(text: string, variable: string): boolean {
  return text.includes(variable) && [...text.matchAll(NAMED)].some(([, name]) => name === variable);
}

type Written = ReturnType<typeof everyValue>;
/** What a value with variables can be, with every value they have anywhere: which one holds inside a part is not certain. */
function everyValue(css: StyleOutline, work: Work) {
  const variables = new Map<string, Set<string>>();
  // The selectors of one rule share its declarations.
  for (const declarations of new Set(css.rules.filter((r) => !r.recent).map((r) => r.declarations))) {
    work.spend(declarations.size / 10);
    for (const [prop, { text }] of declarations) {
      if (!prop.startsWith("--") || !text) continue;
      work.spend(toRead(text) / 3);
      if (!names(text, prop)) (variables.get(prop) ?? variables.set(prop, new Set()).get(prop)!).add(text.replace(/\s+/g, " ").trim());
    }
  }
  const known = new Map<string, readonly string[]>();
  /** The texts with a value that is not looked into. */
  const unread = new Set<string>();
  let tried = 0;
  const of = (text: string): readonly string[] => {
    const before = known.get(text);
    if (before) return before;
    const out: string[] = [];
    // Grows while it is read. A value that was there before is not tried again, so a circle ends.
    const values = new Set([text]);
    for (const value of values) {
      // All of them would be tried, so more than this is too many already.
      if (++tried > MOST_VALUES || values.size > MOST_VALUES) {
        tried = MOST_VALUES + 1;
        break;
      }
      work.spend(2 * toRead(value));
      const m = VAR.exec(value);
      if (!m) out.push(value);
      else if (isTooMuchToRead(value)) unread.add(text);
      else {
        for (const v of [...(variables.get(m[1]!) ?? []), ...(m[2] === undefined ? [] : [m[2].trim()])]) {
          if (values.size > MOST_VALUES) break;
          work.spend(toRead(value));
          const next = value.slice(0, m.index) + v + value.slice(m.index + m[0].length);
          work.keep(toKeep(next) + KEPT.inSet);
          values.add(next);
        }
      }
    }
    work.keep(toKeep(text) + KEPT.inMap + KEPT.object + out.length * KEPT.item);
    known.set(text, out);
    return out;
  };
  // Mixed with the text colour around it, which is not known here: every one lies between what black and white give.
  const mixedWithInk = (text: string): string[] => {
    const at = text.search(/color-mix\(/i);
    return at >= 0 && /currentcolor/i.test(text.slice(at)) ? ["#000", "#fff"].map((c) => text.replace(/currentcolor/gi, c)) : [text];
  };
  const read = new Map<boolean | null, Map<string, readonly Colour[]>>();
  /** The colours that a text can be, in this colour scheme. Many parts can ask for the same ones, so they are read once. */
  const colours = (text: string, dark: boolean | null): readonly Colour[] => {
    const known = read.get(dark) ?? read.set(dark, new Map()).get(dark)!;
    let out = known.get(text);
    if (!out) {
      out = of(text).flatMap(mixedWithInk).flatMap((v) => {
        work.spend(3 * toRead(v));
        return parseColour(dark === null ? v : lightDark(v, dark)) ?? [];
      });
      work.keep(toKeep(text) + KEPT.inMap + KEPT.object + out.length * 2 * KEPT.object);
      known.set(text, out);
    }
    return out;
  };
  const modes = new Map<string, string | null | undefined>();
  /** The blend mode in this text; null when it is not known, undefined for none. */
  const mode = (text: string): string | null | undefined => {
    if (!modes.has(text)) {
      const list = of(text);
      const one = list[0]?.toLowerCase();
      modes.set(text, list.length > 1 || !one ? null : /^(?:normal|initial|unset|inherit|revert|revert-layer)$/.test(one) ? undefined : one);
    }
    return modes.get(text);
  };
  const through = new WeakMap<readonly Colour[], boolean>();
  /** Whether one of these colours is mostly see-through. */
  const seesThrough = (list: readonly Colour[]): boolean => {
    if (!through.has(list)) through.set(list, list.some((c) => c.a < 0.5));
    return through.get(list)!;
  };
  return { mode, colours, unread, seesThrough, tooMany: () => tried > MOST_VALUES };
}

/** Whether visitors get the dark side of light-dark(): some of them, all or none. Null when it is not certain. */
function schemes(css: StyleOutline, host: StyleOutline | undefined): readonly (boolean | null)[] {
  if (![...new Set(css.rules.map((r) => r.declarations))].some((d) => [...d.values()].some((v) => v.text?.includes("light-dark(")))) return [false];
  const set = [...css.rules, ...(host?.rules ?? [])].filter((r) => r.declarations.has("color-scheme"));
  const values = new Set(set.map((r) => r.declarations.get("color-scheme")!.text ?? ""));
  if (values.size === 0) return [false];
  if (values.size > 1 || set.some((r) => r.state || r.screen)) return [null];
  const [value] = [...values] as [string];
  const sides = [...(/\blight\b/i.test(value) ? [false] : []), ...(/\bdark\b/i.test(value) ? [true] : [])];
  return sides.length ? sides : /^normal$/i.test(value) ? [false] : [null];
}

function fadedIn<TContext>({ on, looks, dark, veil: veiling }: Way, { elements, spots, effects: having, parts, hostPaints }: Around, spec: PageSpec<TContext>, host: StyleOutline | undefined, written: Written, filterColour: ReturnType<typeof filterColours>, work: Work): FadedFinding[] {
  const read = readerFor(work);
  const colours = (value: StyleValue | undefined): readonly Colour[] => (value?.text ? written.colours(value.text, dark) : NO_INK);
  /** The same for text. An image behind it may be long, a colour for it is not. */
  const inksIn = (value: StyleValue | undefined): readonly Colour[] => {
    const out = colours(value);
    if (value?.text && written.unread.has(value.text)) throw new TooMuchWork();
    return out;
  };
  const apart = (ink: Colour, behind: Colour) => contrast(over(ink, behind), behind);
  /** What is wrong with this ink; `behind` is null when that is not known. */
  const wrong = (look: ReadonlyMap<string, StyleValue>, behind: Colour | null): string | null => {
    const prop = look.has("-webkit-text-fill-color") ? "-webkit-text-fill-color" : "color";
    const ink = inksIn(look.get(prop));
    if (written.seesThrough(ink)) return `${prop}: a see-through colour`;
    return behind && ink.length > 0 && ink.every((c) => { work.spend(1); return apart(c, behind) < SAME; }) ? `${prop}: the same colour as its background` : null;
  };

  /** The colour in this background. */
  const painted = (value: StyleValue): Paint => {
    const list = colours(value);
    if (/^none$/i.test(value.text ?? "") || list[0]?.a === 0) return undefined;
    return list.length === 1 ? list[0] : null;
  };
  /** The colour that an element itself lays down. */
  const ground = once((i): Paint => {
    if (looks[i]!.has("background-image")) return null;
    const value = (looks[i]!.get("background-color") ?? looks[i]!.get("background"))?.value;
    return value ? painted(value) : elements[i]!.tag !== "a" && OWN_INK.has(elements[i]!.tag) ? null : undefined;
  });
  const backdrop = once((e): Colour | null => {
    let seen: Paint;
    for (let i = e; i >= 0 && !solid(seen); i = elements[i]!.parent) { work.spend(0.2); if ((seen = onto(seen, ground(i))) === null) return null; }
    return solid(seen) ? seen : null;
  });

  const word = (i: number, prop: string) => looks[i]!.get(prop)?.value.words[0];
  const has = (i: number, prop: string) => looks[i]!.has(prop) && !NOTHING.test(word(i, prop) ?? "");
  const opacity = (i: number) => {
    const n = looks[i]!.get("opacity")?.value.numbers[0];
    return n ? Math.min(1, n.unit === "%" ? n.value / 100 : n.value) : 1;
  };
  /** The page's root has its own layer in a shadow root, and what `:host`, `html` or `body` paint lies outside it. */
  const outside = (i: number) => i === 0 && !!(looks[0]!.get("background-color") ?? looks[0]!.get("background"))?.around;
  const layered = once((i): boolean => {
    if (LAYERS.some((p) => has(i, p)) || has(i, veiling) || opacity(i) !== 1) return true;
    const parent = elements[i]!.parent;
    const placed = /^(?:relative|absolute)$/.test(word(i, "position") ?? "") || (parent >= 0 && /^(?:inline-)?(?:flex|grid)$/.test(word(parent, "display") ?? ""));
    return /^(?:sticky|fixed)$/.test(word(i, "position") ?? "") || (placed && !!looks[i]!.get("z-index")?.value.numbers.length);
  });
  const modeIn = (value: StyleValue | undefined): string | null | undefined => (value?.text ? written.mode(value.text) : undefined);
  /** What a layer blends with: the colour behind it, as far as the layer around it goes. */
  const under = once((from): Paint => {
    let seen: Paint;
    for (let i = from; i >= 0; i = elements[i]!.parent) {
      work.spend(0.5);
      if (outside(i) && (spec.isolation === "shadow-dom" || layered(i))) return seen;
      seen = onto(seen, ground(i));
      if (seen === null || solid(seen) || layered(i)) return seen;
    }
    return spec.isolation === "shadow-dom" ? seen : null;
  });
  /** Whether it is drawn on its own first, and a backdrop filter in it sees nothing of what is behind it. */
  const alone = once((i): boolean => {
    const next = looks[i]!.get("will-change")?.value;
    return ROOTS.some((p) => has(i, p)) || has(i, veiling) || opacity(i) !== 1 || (!!next && read.value("ends a backdrop", next, ({ words }) => words.some((w) => w === "opacity" || w === "backdrop-filter" || ROOTS.includes(w))));
  });
  /** What a backdrop filter works on: everything behind it, up to an element that is drawn on its own first. */
  const beyond = once((from): Paint => {
    let seen: Paint;
    for (let i = from; i >= 0; i = elements[i]!.parent) {
      work.spend(0.5);
      if (outside(i) && spec.isolation === "shadow-dom") return null;
      if (alone(i) && outside(i)) return seen;
      seen = onto(seen, ground(i));
      if (seen === null || solid(seen) || alone(i)) return seen;
    }
    return null;
  });
  /** What this filter shows of the colours behind it. */
  const veil = (value: StyleValue | undefined, back: Paint, seen: number): Paint => {
    if (!value?.text || back === undefined || /^(?:none|initial|unset|inherit|revert|revert-layer)$/i.test(value.text)) return undefined;
    const colour = filterColour(value.text, back);
    return colour && { ...colour, a: colour.a * seen };
  };
  const stepOf = once((i): Step => {
    const [paint, far, mode, filter] = [ground(i), outside(i), looks[i]!.get("mix-blend-mode"), looks[i]!.get(veiling)];
    const parent = elements[i]!.parent;
    const shadow = spec.isolation === "shadow-dom";
    return {
      paint, far, mode: modeIn(mode?.value), line: mode?.line ?? 0,
      back: far ? (shadow ? undefined : paint) : under(parent),
      veil: filter && veil(filter.value, far ? (shadow ? null : paint) : beyond(parent), opacity(i)),
      ...(filter ? { filter: { text: filter.value.text ?? "", line: filter.line } } : {}),
    };
  });
  /** Those of an element and the ones around it that do something, from the inside out. Neighbours share theirs. */
  const steps = once((e): Step[] => {
    const parent = elements[e]!.parent;
    const rest = parent >= 0 ? steps(parent) : [];
    const own = stepOf(e);
    work.spend(1 + rest.length / 10);
    work.keep(4 * KEPT.object + (rest.length + 1) * KEPT.item);
    return own.paint === undefined && own.mode === undefined && own.veil === undefined ? rest : [own, ...rest];
  });
  /**
   * Whether text in this colour cannot be read on what ends up behind it, and the last effect that had to do with it.
   * Null when that is not known. `own` is what a rule for the part itself does, which then stands inside element `e`.
   */
  const judge = (e: number, ink: Colour, own?: Step): { gone: boolean; by?: Effect } | null => {
    const plain = onto(own?.paint, backdrop(e));
    const before = solid(plain) ? apart(ink, plain) : Number.POSITIVE_INFINITY;
    let behind: Paint;
    let by: Effect | undefined;
    const around = own ? [own, ...steps(e)] : steps(e);
    work.spend(1 + around.length);
    for (const step of around) {
      if (!solid(behind) && !step.far) behind = onto(behind, step.paint);
      if (behind === null || step.mode === null) return null;
      if (step.mode) {
        // The filtered colours are drawn first, so the element blends with those.
        const back = step.veil === undefined ? step.back : onto(step.veil, step.back);
        if (back === null) return null;
        const mix = (c: Colour): Colour => {
          const top = back && blend(step.mode!, back, c);
          return top ? { ...onto({ ...top, a: back.a }, { ...c, a: 1 })!, a: c.a } : c;
        };
        if (back) by = { text: `mix-blend-mode: ${step.mode}`, line: step.line };
        ink = mix(ink);
        if (behind) behind = mix(behind);
      }
      if (solid(behind) || step.veil === undefined) {
        if (!solid(behind) && step.far) behind = onto(behind, step.paint);
        continue;
      }
      behind = onto(behind, step.veil);
      if (behind === null) return null;
      by = { text: `${veiling}: ${step.filter!.text}`, line: step.filter!.line };
      if (step.far) behind = onto(behind, step.paint);
    }
    if (!solid(behind)) return null;
    const now = apart(ink, behind);
    return { gone: now < SAME || (!!by && now < UNREADABLE && before >= UNREADABLE), ...(by && before >= SAME ? { by } : {}) };
  };
  /** The same for every colour the text can have: only certain when it holds for all of them. */
  const judgeAll = (e: number, inks: readonly Colour[], own?: Step): ReturnType<typeof judge> => {
    let last: ReturnType<typeof judge> = null;
    for (const ink of inks) if (!(last = judge(e, ink, own))?.gone) return last;
    return last;
  };
  const doing = ({ text }: Effect) => `${text}, which leaves the text unreadable on what is behind it`;
  /** Whether an element of the page has one. */
  const effects = ["mix-blend-mode", veiling].some((prop) => [...(having.get(prop) ?? [])].some((when) => when === true || on.has(when)));

  const findings: FadedFinding[] = [];
  /** The text colour that holds in an element; null when no rule sets one. */
  const inkAt = once((e) => {
    work.spend(0.5);
    for (const prop of ["-webkit-text-fill-color", "color"] as const) {
      let at = e;
      const passes = (i: number) => {
        const set = looks[i]!.get(prop)?.value.text;
        return set === undefined ? prop !== "color" || !OWN_INK.has(elements[i]!.tag) : TAKES_OVER.test(set);
      };
      for (; at >= 0 && passes(at); at = elements[at]!.parent) work.spend(0.1);
      if (at >= 0 && looks[at]!.has(prop)) return { prop, ...looks[at]!.get(prop)! };
      // The browser's own.
      if (at >= 0 && prop === "color") return { prop, browser: elements[at]!.tag === "a" ? LINK_BLUE : null };
    }
    return null;
  });
  /** The colours that text there can have. One that nobody set is the browser's: black, unless the host may set it. */
  const inksAt = once((e): readonly Colour[] => {
    const ink = inkAt(e);
    if (ink && "value" in ink) return inksIn(ink.value);
    if (ink) return ink.browser ? LINK : NO_INK;
    const behind = backdrop(e);
    return host || (spec.isolation === "scoped-css" && (!behind || contrast(BLACK, behind) < contrast(WHITE, behind))) ? NO_INK : BLACK_INK;
  });
  /** Per place: what is around it, as one object for all that have the same there. */
  const like = (e: number): readonly Step[] | number => (layered(e) ? e : steps(e));
  const ends = new Map<readonly Step[], Map<readonly Colour[], ReturnType<typeof judge>>>();
  /** What becomes of text of its own in this place. */
  const endAt = (e: number) => {
    const known = ends.get(steps(e)) ?? ends.set(steps(e), new Map()).get(steps(e))!;
    if (!known.has(inksAt(e))) known.set(inksAt(e), judgeAll(e, inksAt(e)));
    return known.get(inksAt(e))!;
  };
  for (const e of spots) {
    work.spend(1);
    const { line, column } = elements[e]!;
    const ink = inkAt(e);
    const set = ink && "value" in ink ? ink : null;
    // What blend modes and filters make of it counts, and not the colours as they were written.
    const end = effects ? endAt(e) : null;
    const faded = set && wrong(new Map([[set.prop, set.value]]), end && !end.gone ? null : backdrop(e));
    const found = faded ? { reason: faded, line: set!.line } : end?.gone && end.by ? { reason: doing(end.by), line: end.by.line } : null;
    if (found) findings.push({ reason: `${found.reason}, in line ${found.line} of the CSS`, line, column, inHtml: true, element: e, cssLine: found.line });
  }

  /** One of the places that have the same around them; `inked`: and the same colour of text. */
  const kinds = new Map<readonly number[], { all?: readonly number[]; inked?: readonly number[] }>();
  const kindsOf = (at: readonly number[], inked: boolean): readonly number[] => {
    const known = kinds.get(at) ?? kinds.set(at, {}).get(at)!;
    const name = inked ? "inked" : "all";
    if (!known[name]) {
      work.spend(at.length / 2);
      const found = new Map<readonly Step[] | number, Map<readonly Colour[] | undefined, number>>();
      for (const e of at) (found.get(like(e)) ?? found.set(like(e), new Map()).get(like(e))!).set(inked ? inksAt(e) : undefined, e);
      known[name] = [...found.values()].flatMap((same) => [...same.values()]);
    }
    return known[name];
  };
  // Rules for the part itself.
  for (const { rule, look, at, sometimes } of parts) {
    if (rule.origin !== "host") work.spend(2);
    if (![...INK, "mix-blend-mode", veiling].some((p) => rule.declarations.has(p)) && !background(rule.declarations)) continue;
    const back = background(look);
    const paint = back && painted(back);
    // Without one in the page's CSS it is the host's, or else what lies behind the part.
    const unknown = !back && (hostPaints || sometimes);
    const [mode, filter, ink] = [modeIn(look.get("mix-blend-mode")), look.get(veiling), look.get("-webkit-text-fill-color") ?? look.get("color")];
    const inks = ink && inksIn(ink);
    let reason = wrong(look, null);
    if (!reason && !unknown && !sometimes && (effects || mode || filter)) {
      const seen = look.get("opacity")?.numbers[0];
      for (const e of kindsOf(at, !inks)) {
        work.spend(1);
        const own: Step = {
          paint, far: false, mode, line: rule.line, back: under(e),
          veil: veil(filter, beyond(e), seen ? Math.min(1, seen.unit === "%" ? seen.value / 100 : seen.value) : 1),
          ...(filter ? { filter: { text: filter.text ?? "", line: rule.line } } : {}),
        };
        const end = judgeAll(e, inks ?? inksAt(e), own);
        reason = end?.gone && end.by ? doing(end.by) : end && !end.gone ? null : wrong(look, paint === undefined ? backdrop(e) : solid(paint) ? paint : null);
        if (reason) break;
      }
    } else if (!reason && !unknown) {
      const behind = solid(paint) || paint === null ? [paint] : kindsOf(at, false).map(backdrop).map((b) => (paint ? b && onto(paint, b)! : b));
      work.spend(behind.length / 2);
      reason = behind.map((b) => wrong(look, b)).find((r) => r !== null) ?? null;
    }
    if (reason) findings.push({ reason: back ? reason : reason.replace(/its background$/, "what is behind it. If the part has a background of its own, set that here too"), line: rule.line, column: 1, cssLine: rule.line });
  }
  return findings;
}
