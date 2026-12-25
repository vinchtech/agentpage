// Finds protected parts that are still there but cannot be seen: text without a colour or in the colour of what is
// behind it, also when a blend mode or a backdrop filter makes it so, and animations on the part itself.
//
// The colours that the host gives a protected part come from its base styles, when it passes them. This only refuses
// what is certain: a colour that is mostly see-through, or the same colour for text and background.
import { slotClasses, type PageSpec } from "../spec/index.js";
import { blend } from "./blend.js";
import { contrast, lightDark, over, parseColour, type Colour } from "./colours.js";
import { filterColour } from "./filter.js";
import { aimsAtPart, pageElements, type OutlineElement, type StyleOutline, type StyleRule, type StyleValue } from "./hidden.js";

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
/** What makes an element a layer of its own, together with opacity and a z-index that counts: a blend mode stays inside. */
const LAYERS = ["isolation", "transform", "translate", "scale", "rotate", "perspective", "filter", "clip-path", "mask", "mask-image", "-webkit-mask", "-webkit-mask-image", "will-change", "mix-blend-mode", "contain"];
/** What ends the place that a backdrop filter looks at, together with opacity. Less than the ones above: a transform does not. */
const ROOTS = ["filter", "clip-path", "mask", "mask-image", "-webkit-mask", "-webkit-mask-image", "mix-blend-mode"];
const PREFIXED = "-webkit-backdrop-filter";
/** Everything else that this check reads of the elements around a part. */
const READS = new Set<string>([...INK, "background", "background-color", "background-image", ...LAYERS, "opacity", "z-index", "position", "display"]);
const NOTHING = /^(?:none|normal|auto|initial|unset|size|style)$/;
const TAKES_OVER = /^(?:inherit|unset|currentcolor)$/i;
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
/** A longer value is not a colour. */
const LONGEST = 2_000;
/** With how many selectors that may find something of the site every combination is tried. */
const MOST_UNSURE = 4;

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
  inline: (style: string) => Map<string, StyleValue>,
  /** The host's own styles, to know which parts have a background of their own. Without them `css` has it all. */
  host?: StyleOutline,
): FadedFinding[] {
  if (spec.protectedSlotNames.size === 0) return [];
  // Older versions of Safari only know this name, and other browsers do not.
  const prefixed = css.rules.some((r) => r.declarations.has(PREFIXED)) || outline.some((el) => el.style?.includes(PREFIXED));
  const written = everyValue(css);
  const { matches } = pageElements(outline, scopeClass, spec.isolation);
  const unsure = new Set(css.rules.filter((r) => [...r.declarations.keys()].some((p) => READS.has(p) || p.endsWith("backdrop-filter")) && matches(r).includes(2)).map((r) => JSON.stringify(r.parts)));
  const cases = unsure.size > MOST_UNSURE ? [] : [...unsure].reduce<ReadonlySet<string>[]>((list, selector) => [...list, ...list.map((on) => new Set([...on, selector]))], [new Set()]);
  const findings = cases.flatMap((on) => schemes(css, host).flatMap((dark) => ["backdrop-filter", ...(prefixed ? [PREFIXED] : [])].flatMap((veil) => fadedIn(on, dark, veil, outline, css, spec, scopeClass, inline, host, written))));
  const first = outline.findIndex((el) => el.part || (el.slot !== undefined && spec.protectedSlotNames.has(el.slot)));
  if (cases.length === 0 || written.tooMany()) return [{ code: "protected-slot-conditions", reason: "", line: outline[first]?.line ?? 0, column: outline[first]?.column ?? 0, inHtml: true, element: first + 1, cssLine: 0 }];
  return findings.filter((f, i) => findings.findIndex((g) => g.line === f.line && g.reason === f.reason) === i);
}

type Written = ReturnType<typeof everyValue>;
/** What a value with variables can be, with every value they have anywhere: which one holds inside a part is not certain. */
function everyValue(css: StyleOutline) {
  const variables = new Map<string, Set<string>>();
  for (const rule of css.rules) {
    if (!rule.recent) for (const [prop, value] of rule.declarations) if (prop.startsWith("--") && value.text) variables.set(prop, (variables.get(prop) ?? new Set()).add(value.text.replace(/\s+/g, " ").trim()));
  }
  const known = new Map<string, readonly string[]>();
  let tried = 0;
  const of = (text: string): readonly string[] => {
    const before = known.get(text);
    if (before) return before;
    const out: string[] = [];
    // Grows while it is read. A value that was there before is not tried again, so a circle ends.
    const values = new Set([text]);
    for (const value of values) {
      if (++tried > MOST_VALUES) break;
      const m = VAR.exec(value);
      if (!m) out.push(value);
      else if (value.length <= LONGEST) for (const v of [...(variables.get(m[1]!) ?? []), ...(m[2] === undefined ? [] : [m[2].trim()])]) values.add(value.slice(0, m.index) + v + value.slice(m.index + m[0].length));
    }
    known.set(text, out);
    return out;
  };
  return { of, tooMany: () => tried > MOST_VALUES };
}

/** Whether visitors get the dark side of light-dark(): some of them, all or none. Null when it is not certain. */
function schemes(css: StyleOutline, host: StyleOutline | undefined): readonly (boolean | null)[] {
  if (!css.rules.some((r) => [...r.declarations.values()].some((v) => v.text?.includes("light-dark(")))) return [false];
  const set = [...css.rules, ...(host?.rules ?? [])].filter((r) => r.declarations.has("color-scheme"));
  const values = new Set(set.map((r) => r.declarations.get("color-scheme")!.text ?? ""));
  if (values.size === 0) return [false];
  if (values.size > 1 || set.some((r) => r.state || r.screen)) return [null];
  const [value] = [...values] as [string];
  const sides = [...(/\blight\b/i.test(value) ? [false] : []), ...(/\bdark\b/i.test(value) ? [true] : [])];
  return sides.length ? sides : /^normal$/i.test(value) ? [false] : [null];
}

function fadedIn<TContext>(
  /** The selectors that find something of the site. */
  on: ReadonlySet<string>,
  dark: boolean | null,
  /** The name that counts for a backdrop-filter. */
  veiling: string,
  outline: readonly OutlineElement[],
  css: StyleOutline,
  spec: PageSpec<TContext>,
  scopeClass: string,
  inline: (style: string) => Map<string, StyleValue>,
  host: StyleOutline | undefined,
  written: Written,
): FadedFinding[] {
  const rules = css.rules.filter((r) => !r.print && !r.pseudo && !r.starting && !r.recent && !(r.states.length > 0 && r.states.every((s) => PASSING.has(s))));

  // Mixed with the text colour around it, which is not known here: every one lies between what black and white give.
  const mixedWithInk = (text: string): string[] => (/color-mix\(.*currentcolor/i.test(text) ? ["#000", "#fff"].map((c) => text.replace(/currentcolor/gi, c)) : [text]);
  const colours = (value: StyleValue | undefined): Colour[] => (value?.text ? written.of(value.text).flatMap(mixedWithInk).map((v) => parseColour(dark === null ? v : lightDark(v, dark))).filter((c) => c !== null) : []);
  const background = (look: ReadonlyMap<string, StyleValue>): StyleValue | undefined => look.get("background-color") ?? look.get("background");

  const apart = (ink: Colour, behind: Colour) => contrast(over(ink, behind), behind);
  /** What is wrong with this ink; `behind` is null when that is not known. */
  const wrong = (look: ReadonlyMap<string, StyleValue>, behind: Colour | null): string | null => {
    const prop = look.has("-webkit-text-fill-color") ? "-webkit-text-fill-color" : "color";
    const ink = colours(look.get(prop));
    if (ink.some((c) => c.a < 0.5)) return `${prop}: a see-through colour`;
    return behind && ink.length > 0 && ink.every((c) => apart(c, behind) < SAME) ? `${prop}: the same colour as its background` : null;
  };

  // How the page looks where a part stands: the ink it passes on, and the colour behind it.
  const { elements, matches } = pageElements(outline, scopeClass, spec.isolation);
  const looks = elements.map(() => new Map<string, { value: StyleValue; specificity: number; line: number; around?: boolean }>());
  const NEEDED = new Set([...READS, veiling]);
  const put = (e: number, prop: string, value: StyleValue, specificity: number, line: number, around = false) => {
    const now = looks[e]!.get(prop);
    if (now && specificity < now.specificity) return;
    looks[e]!.set(prop, { value, specificity, line, around });
    // The shorthand sets the longer ones too.
    if (prop === "background") for (const p of ["background-color", "background-image"]) if (specificity >= (looks[e]!.get(p)?.specificity ?? 0)) looks[e]!.delete(p);
  };
  for (const rule of rules) {
    if (rule.state || rule.screen || ![...rule.declarations.keys()].some((p) => NEEDED.has(p))) continue;
    const hit = matches(rule);
    const holds = on.size > 0 && on.has(JSON.stringify(rule.parts)) ? 2 : 1;
    for (let e = 0; e < elements.length; e++) if (hit[e] && hit[e]! <= holds) for (const [p, v] of rule.declarations) if (NEEDED.has(p)) put(e, p, v, rule.specificity, rule.line, rule.host);
  }
  elements.forEach((el, e) => {
    if (el.style) for (const [p, v] of inline(el.style)) if (NEEDED.has(p)) put(e, p, v, Number.POSITIVE_INFINITY, el.line);
  });
  /** The colour in this background. */
  const painted = (value: StyleValue): Paint => {
    const [colour, ...more] = colours(value);
    if (/^none$/i.test(value.text ?? "") || colour?.a === 0) return undefined;
    return colour && !more.length ? colour : null;
  };
  /** The colour that an element itself lays down. */
  const ground = once((i): Paint => {
    if (looks[i]!.has("background-image")) return null;
    const value = (looks[i]!.get("background-color") ?? looks[i]!.get("background"))?.value;
    return value ? painted(value) : elements[i]!.tag !== "a" && OWN_INK.has(elements[i]!.tag) ? null : undefined;
  });
  const backdrop = once((e): Colour | null => {
    let seen: Paint;
    for (let i = e; i >= 0 && !solid(seen); i = elements[i]!.parent) if ((seen = onto(seen, ground(i))) === null) return null;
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
  /** The blend mode in this value; null when it is not known, undefined for none. */
  const modeIn = (value: StyleValue | undefined): string | null | undefined => {
    if (!value?.text) return undefined;
    const [mode, ...more] = written.of(value.text).map((v) => v.toLowerCase());
    return more.length || !mode ? null : /^(?:normal|initial|unset|inherit|revert|revert-layer)$/.test(mode) ? undefined : mode;
  };
  /** What a layer blends with: the colour behind it, as far as the layer around it goes. */
  const under = once((from): Paint => {
    let seen: Paint;
    for (let i = from; i >= 0; i = elements[i]!.parent) {
      if (outside(i) && (spec.isolation === "shadow-dom" || layered(i))) return seen;
      seen = onto(seen, ground(i));
      if (seen === null || solid(seen) || layered(i)) return seen;
    }
    return spec.isolation === "shadow-dom" ? seen : null;
  });
  /** What a backdrop filter works on: everything behind it, up to an element that is drawn on its own first. */
  const beyond = once((from): Paint => {
    let seen: Paint;
    for (let i = from; i >= 0; i = elements[i]!.parent) {
      if (outside(i) && spec.isolation === "shadow-dom") return null;
      const alone = ROOTS.some((p) => has(i, p)) || has(i, veiling) || opacity(i) !== 1 || !!looks[i]!.get("will-change")?.value.words.some((w) => w === "opacity" || w === "backdrop-filter" || ROOTS.includes(w));
      if (alone && outside(i)) return seen;
      seen = onto(seen, ground(i));
      if (seen === null || solid(seen) || alone) return seen;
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
    for (const step of own ? [own, ...steps(e)] : steps(e)) {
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
  const effects = looks.some((l) => l.has("mix-blend-mode") || l.has(veiling));

  const findings: FadedFinding[] = [];
  const placed = elements.flatMap((el, e) => (el.part?.text || (el.slot !== undefined && spec.protectedSlotNames.has(el.slot)) ? [e] : []));
  // One that the page leaves out is drawn above or below it, in the page's root.
  const spots = placed.length > 0 ? placed : [0];
  /** The text colour that holds in an element; null when no rule sets one. */
  const inkAt = (e: number) => {
    for (const prop of ["-webkit-text-fill-color", "color"] as const) {
      let at = e;
      const passes = (i: number) => {
        const set = looks[i]!.get(prop)?.value.text;
        return set === undefined ? prop !== "color" || !OWN_INK.has(elements[i]!.tag) : TAKES_OVER.test(set);
      };
      while (at >= 0 && passes(at)) at = elements[at]!.parent;
      if (at >= 0 && looks[at]!.has(prop)) return { prop, ...looks[at]!.get(prop)! };
      // The browser's own.
      if (at >= 0 && prop === "color") return { prop, browser: elements[at]!.tag === "a" ? LINK_BLUE : null };
    }
    return null;
  };
  /** The colours that text there can have. One that nobody set is the browser's: black, unless the host may set it. */
  const inksAt = once((e): Colour[] => {
    const ink = inkAt(e);
    if (ink && "value" in ink) return colours(ink.value);
    if (ink) return ink.browser ? [ink.browser] : [];
    const behind = backdrop(e);
    return host || (spec.isolation === "scoped-css" && (!behind || contrast(BLACK, behind) < contrast(WHITE, behind))) ? [] : [BLACK];
  });
  for (const e of spots) {
    const { line, column } = elements[e]!;
    const ink = inkAt(e);
    const set = ink && "value" in ink ? ink : null;
    // What blend modes and filters make of it counts, and not the colours as they were written.
    const end = effects ? judgeAll(e, inksAt(e)) : null;
    const faded = set && wrong(new Map([[set.prop, set.value]]), end && !end.gone ? null : backdrop(e));
    const found = faded ? { reason: faded, line: set!.line } : end?.gone && end.by ? { reason: doing(end.by), line: end.by.line } : null;
    if (found) findings.push({ reason: `${found.reason}, in line ${found.line} of the CSS`, line, column, inHtml: true, element: e, cssLine: found.line });
  }

  // Rules for the part itself, together with the others for the same selector.
  const own = rules.filter((r) => aimsAtPart(r, spec));
  const always = new Map<string, Map<string, StyleValue>>();
  for (const rule of own) {
    if (rule.state || rule.screen) continue;
    const key = JSON.stringify(rule.parts);
    always.set(key, new Map([...(always.get(key) ?? []), ...rule.declarations]));
  }
  const named = [...spec.protectedSlotNames].map((name) => ({ name, classes: new Set(slotClasses(spec.slots[name]!).map((c) => c.toLowerCase())) }));
  const slotsWith = (classes: readonly string[]) => named.flatMap(({ name, classes: own }) => (classes.some((c) => own.has(c.toLowerCase())) ? [name] : []));
  /** The slot that a place belongs to. A part in another slot goes by its class. */
  const slotsAt = once((e): readonly string[] => {
    const slot = elements[e]!.part?.slot ?? elements[e]!.slot ?? "";
    return slot.startsWith(".") ? slotsWith([slot.slice(1)]) : [slot];
  });
  const places = new Map<string, { all: readonly number[]; kinds: readonly number[] }>();
  /** Where the part stands that a rule is for, and one of the places that have the same around them. */
  const placesOf = (rule: StyleRule) => {
    const slots = slotsWith(rule.parts.flatMap((p) => p.classes));
    const key = slots.join();
    if (!places.has(key)) {
      const there = spots.filter((e) => slotsAt(e).some((slot) => slots.includes(slot)));
      const all = there.length > 0 ? there : spots;
      places.set(key, { all, kinds: [...new Map(all.map((e) => [layered(e) ? e : steps(e), e])).values()] });
    }
    return places.get(key)!;
  };
  const hostPaints = host?.rules.some((r) => aimsAtPart(r, spec) && background(r.declarations)) ?? false;
  for (const rule of own) {
    if (![...INK, "mix-blend-mode", veiling].some((p) => rule.declarations.has(p)) && !background(rule.declarations)) continue;
    const look = new Map([...(always.get(JSON.stringify(rule.parts)) ?? []), ...rule.declarations]);
    const back = background(look);
    const paint = back && painted(back);
    const sometimes = rule.state || rule.screen;
    // Without one in the page's CSS it is the host's, or else what lies behind the part.
    const unknown = !back && (hostPaints || sometimes);
    const [mode, filter, ink] = [modeIn(look.get("mix-blend-mode")), look.get(veiling), look.get("-webkit-text-fill-color") ?? look.get("color")];
    const inks = ink && colours(ink);
    let reason = wrong(look, null);
    if (!reason && !unknown && !sometimes && (effects || mode || filter)) {
      const seen = look.get("opacity")?.numbers[0];
      for (const e of inks ? placesOf(rule).kinds : placesOf(rule).all) {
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
      reason = (solid(paint) || paint === null ? [paint] : placesOf(rule).all.map(backdrop).map((b) => (paint ? b && onto(paint, b)! : b))).map((b) => wrong(look, b)).find((r) => r !== null) ?? null;
    }
    if (reason) findings.push({ reason: back ? reason : reason.replace(/its background$/, "what is behind it. If the part has a background of its own, set that here too"), line: rule.line, column: 1, cssLine: rule.line });
  }
  return findings;
}
