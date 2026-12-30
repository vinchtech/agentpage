// Finds text that visitors cannot see.
//
// Runs on what the two sanitizers already produced: the page's elements in order (`OutlineElement`) and its CSS rules
// with their selectors resolved (`StyleRule`). It applies a small cascade: rules that always hold decide what an element
// looks like, and an element that some state, screen size or animation brings back counts as visible: this only warns.
// `shown` is the strict check, on protected parts. Neither draws the page, so what is under another element or in the
// colour of its background is not found here; see `covered` and `faded`.
import type { PageSpec } from "../spec/index.js";
import { answersTo, countAnswered, eachSituation, holds, toAnswer, type Condition, type Situation } from "./conditions.js";
import { inBrackets, measure, pieces, readerFor, type Reader } from "./values.js";
import { KEPT, toKeep, toRead, Work } from "./work.js";

/** One element or slot of the page, in document order. */
export interface OutlineElement {
  tag: string;
  id?: string;
  classes: string[];
  /** Index of the element around it and of the one before it there; -1 for none. */
  parent: number;
  previous: number;
  /** Has text of its own, directly inside it. */
  text: boolean;
  /** The same, or an image or a control that the host draws, where only the protected parts themselves have `text`. */
  filled?: boolean;
  hidden: boolean;
  /** Carries a behaviour attribute, so the runtime may show it. */
  behaviour: boolean;
  /** Its width attribute, for an element that is drawn that wide. */
  width?: number;
  /** How long the text directly inside it is on one line, in em; about, because the font decides. */
  textLength?: number;
  /** For <pre>: characters in its longest line. */
  longestLine?: number;
  /** Its checked style attribute. */
  style?: string;
  /** Its other attributes, as far as a selector can ask for them. */
  attributes?: ReadonlyMap<string, string>;
  /** Name of the slot, when it is one. */
  slot?: string;
  /** Something the host draws in a protected part, that visitors have to see or use. See `drawn`. */
  part?: DrawnPart;
  /** Drawn by the host, not written by the author. */
  byHost?: boolean;
  /** Name of the slot that the host drew it in. */
  within?: string;
  /** The host draws no element here now, but it can another time. What comes after it is next to what comes before it. */
  absent?: boolean;
  line: number;
  column: number;
}

/** Marks the outermost elements of every protected part, with the name of its slot. An author cannot write it. */
export const PART = "data-ap-part";

export interface DrawnPart {
  slot: string;
  /** Which placement of the slot. */
  at: number;
  /** Has text of its own. */
  text: boolean;
  /** Something to click or fill in. */
  control: boolean;
}

/** A part of a selector between combinators, without its states. */
export interface SelectorPart {
  /** How it relates to the part before it. */
  combinator: " " | ">" | "+" | "~";
  tag?: string;
  ids: string[];
  classes: string[];
  /** Its :is(), :where() and :not(), as far as they only name things. */
  tests?: SelectorTest[];
  /** Whatever else it asks. */
  asks?: Ask[];
  /** Only the page's root. */
  root?: boolean;
  /** `:host`, the element around the page's root. */
  host?: boolean;
}

/** A state, an attribute, a place among the elements next to it (`2n+1`), or one of several selectors. */
export type Ask =
  | { state: string }
  | { attribute: string; matcher?: string; value: string }
  | { step: number; offset: number; fromEnd: boolean; ofType: boolean }
  | SelectorTest;

/** A test on the theme that stands on the page's root: `[data-theme="dark"]`, `[data-theme]` or `:not()` with one of them. */
export interface ThemeTest {
  /** Which part of the selector has it; -1 for one outside the page. */
  part: number;
  /** Any theme when it is left out. */
  is?: string;
  not: boolean;
}

/** How `states` lists a theme test. */
export const THEME_STATE = "[data-theme]";

/** Whether an element matches one of these selectors, or none of them. */
export interface SelectorTest {
  not: boolean;
  any: SelectorPart[][];
}

export interface StyleValue {
  /** px (absolute units and unitless zero), or the unit as written. */
  numbers: { value: number; unit: string }[];
  /** In lower case, as browsers compare them. */
  words: string[];
  /** Those with capitals as they were written: names of animations and variables keep them. */
  names?: string[];
  /** Arguments of the scale functions in it. */
  scales: number[];
  /** As written. */
  text?: string;
  /** Where it is in the CSS, when it is longer than the checks on a whole page read. */
  line?: number;
}

/** One selector of a rule with the declarations that can hide something. */
export interface StyleRule {
  parts: SelectorPart[];
  /** Has a pseudo-class, attribute test or anything else that depends on more than names. */
  state: boolean;
  /** That state can come and go, such as :hover. False for one that follows from the HTML, such as :first-child. */
  dynamic: boolean;
  /** The states it asks for: pseudo-class names, `THEME_STATE`, and "[" for any other attribute test. */
  states: readonly string[];
  themes?: readonly ThemeTest[];
  /** It asks for a :link, which is one that the visitor did not follow before. */
  link?: true;
  /** Only :host, the element around the page's root. */
  host: boolean;
  /** Only when the visitor asked for dark colours; such a rule also has `screen`. */
  dark: boolean;
  /** Only the moment the element appears, as the start of a transition (@starting-style). */
  starting?: boolean;
  /** Its @layer, as `outer.inner`. */
  layer?: string;
  /** Styles this part of the element instead of the element itself. */
  pseudo?: "before" | "after" | "first-line" | "first-letter";
  /** Inside @media, @container or an @supports that some browsers say no to: holds for some visitors. */
  screen: boolean;
  /** Which ones, and which browsers, from the @media and @supports around it. */
  when: Condition;
  /** The same for each @container around it, asked of the box that the element stands in. */
  boxes?: readonly { name?: string; when: Condition }[];
  /** Holds values that some browsers still drop. Only the check on protected parts looks at those. */
  recent?: boolean;
  /** Only for printing. */
  print: boolean;
  specificity: number;
  declarations: Map<string, StyleValue>;
  line: number;
  /** As the author wrote it. */
  selector: string;
  /** Whose CSS it is, when it is not the page's own. */
  origin?: "host" | "shared";
}

/** One step of an animation. */
export interface KeyFrame {
  /** Where in the animation, from 0 to 1. */
  at: readonly number[];
  /** Those of one @keyframes have the same number. Several with one name count while it is not sure which of them wins. */
  set: number;
  /** Whether it always replaces an earlier one with its name: it is in no condition and in no layer. */
  sure: boolean;
  declarations: Map<string, StyleValue>;
  /** The same with the values that some browsers drop, or that are too long to tell. Left out when there are none. */
  unsure?: Map<string, StyleValue>;
}

export interface StyleOutline {
  rules: StyleRule[];
  /** Per @keyframes name: the properties it sets. */
  keyframes: Map<string, Set<string>>;
  /** Per @keyframes name: what each frame sets, and where it stands. */
  frames: Map<string, KeyFrame[]>;
  /** The same of the site alone: an animation of its own can have the name that the page gives to another one. */
  siteFrames?: Map<string, KeyFrame[]>;
  /** Every @layer in the order it was first named. */
  layers: string[];
  /** Each time that one is named, in order, with when that counts. */
  naming: { path: string; when: Condition; line: number; origin?: StyleRule["origin"] }[];
}

/** What one step between layers adds to the specificity of a rule. */
export const LAYER = 1e9;
/** A style attribute is above every rule, `!important` is above that, and one in a style attribute above all. */
export const [INLINE, IMPORTANT, IMPORTANT_INLINE] = [5e14, 1e15, 2e15];
/** Whether a declaration of this weight has `!important`: then no animation changes it either. */
export const isImportant = (specificity: number): boolean => specificity >= IMPORTANT;
/** Reads a style attribute. `recent`: only the values that some browsers drop. `important`: only what has `!important`; without it only the rest. */
export type ReadStyle = (style: string, recent?: boolean, important?: boolean) => Map<string, StyleValue>;
/** What a style attribute sets, the strongest last. */
export const inlineLayers = (style: string, inline: ReadStyle): readonly (readonly [ReadonlyMap<string, StyleValue>, number])[] =>
  ([[inline(style), INLINE], [inline(style, false, true), IMPORTANT_INLINE]] as const).filter(([set]) => set.size > 0);

const framesOf = (sheets: readonly Pick<StyleOutline, "frames">[]): Map<string, KeyFrame[]> => {
  const out = new Map<string, KeyFrame[]>();
  for (const { frames } of sheets) for (const [name, list] of frames) addFrames(out, name, list);
  return out;
};
let sets = 0;
export const newSet = (): number => ++sets;
/** Puts the frames of one more @keyframes with the ones before it. */
export function addFrames(to: Map<string, KeyFrame[]>, name: string, frames: readonly KeyFrame[]): void {
  const before = to.get(name) ?? [];
  // In a layer it can also lose from one that stands before it.
  to.set(name, frames.length > 0 && frames.every((f) => f.sure) && before.every((f) => f.sure) ? [...frames] : [...before, ...frames]);
}

/** One outline of several stylesheets, in this order. The specificity of a rule then counts its layer first. */
export function mergeOutlines(...sheets: readonly StyleOutline[]): StyleOutline {
  const own = (sheet: number, path: string) => path.replace(/\?/g, `?${sheet}-`);
  const layers = [...new Set(sheets.flatMap((s, i) => s.layers.map((l) => own(i, l))))];
  const place = new Map(layers.map((l, i) => [l, i]));
  const steps = (path: string) => path.split(".").map((_, i, all) => place.get(all.slice(0, i + 1).join("."))!);
  // Later layers win. Rules directly in a layer win over the layers inside it, and rules in no layer over all of them.
  const ranked = [...layers].sort((a, b) => {
    const [x, y] = [steps(a), steps(b)];
    for (let i = 0; i < Math.min(x.length, y.length); i++) if (x[i] !== y[i]) return x[i]! - y[i]!;
    return y.length - x.length;
  });
  const rank = new Map(ranked.map((l, i) => [l, i]));
  // With `!important` it is the other way around: the first layer wins, and rules in no layer lose from all of them.
  const step = ({ specificity }: StyleRule, at: number) => LAYER * (isImportant(specificity) ? layers.length - at : at);
  return {
    rules: sheets.flatMap((s, i) => (layers.length === 0 ? s.rules : s.rules.map((r) => (r.host ? r : { ...r, specificity: r.specificity + step(r, r.layer === undefined ? layers.length : rank.get(own(i, r.layer))!) })))),
    keyframes: new Map(sheets.flatMap((s) => [...s.keyframes])),
    frames: framesOf(sheets),
    siteFrames: framesOf(sheets.flatMap((s) => (s.siteFrames ? [{ frames: s.siteFrames }] : []))),
    layers,
    naming: sheets.flatMap((s, i) => s.naming.map((n) => ({ ...n, path: own(i, n.path) }))),
  };
}

/** So many situations are tried to see whether two layers can change places. */
const MOST_ORDERS = 2_000;
/** What takes an element from its place, so that it can come to lie over something else. */
const TAKES = /^(?:position|z-index|inset|top|right|bottom|left|transform|translate|scale|rotate)/;
/**
 * Two layers of which the order is not the same for every visitor: the first time that one of them is named is in an
 * @media or @supports that does not always hold. Then nobody can say which styles win. Null when there are none.
 * `matters` when both have rules that can be for a protected part (in `elements`), or for something that can lie over one.
 */
export function shiftingLayers({ naming, rules }: StyleOutline, elements: readonly OutlineElement[], isPart: (el: OutlineElement) => boolean, work: Work): { layer: string; other: string; line: number; matters: boolean } | null {
  if (naming.every(({ when }) => when === true)) return null;
  const named = new Map<string, { path: string; when: Condition; line: number; origin?: StyleRule["origin"]; at: number }[]>();
  naming.forEach((n, at) => { work.spend(0.2); (named.get(n.path) ?? named.set(n.path, []).get(n.path)!).push({ ...n, at }); });
  // Once it always holds, what comes later says nothing more.
  const lists = [...named.values()].map((list) => { const sure = list.findIndex(({ when }) => when === true); return sure < 0 ? list : list.slice(0, sure + 1); });
  const around = (path: string) => path.slice(0, Math.max(0, path.lastIndexOf(".")));
  let harmless: ReturnType<typeof shiftingLayers> = null;
  const near = new Set<number>();
  elements.forEach((el, i) => { if (isPart(el)) for (let e = i; e >= 0 && !near.has(e); e = elements[e]!.parent) near.add(e); });
  const reaching = new Map<string, boolean>();
  /** Whether a rule in this layer, or in one inside it, can have a say in whether a part is seen. */
  const reaches = (whole: string): boolean => {
    // Rules still have the name that a layer without one has in its own stylesheet.
    const path = whole.replace(/\?\d+-/g, "?");
    let out = reaching.get(path);
    if (out === undefined) {
      out = rules.some((r) => {
        work.spend(0.2);
        if (r.layer === undefined || (r.layer !== path && !r.layer.startsWith(`${path}.`))) return false;
        if (r.host || [...r.declarations.keys()].some((prop) => TAKES.test(prop))) return true;
        const last = r.parts.at(-1)!;
        return near.size === 0 || [...near].some((e) => { work.spend(0.2); return partMatches(last, elements[e]!); }) || last.root === true || last.host === true;
      });
      reaching.set(path, out);
    }
    return out;
  };
  for (const mine of lists) {
    // In one condition alone it is always in the same place, or not there.
    if (mine[0]!.when === true || mine.length === 1) continue;
    for (const other of lists) {
      if (other === mine || around(other[0]!.path) !== around(mine[0]!.path) || other[0]!.at < mine[0]!.at || other[0]!.at > mine.at(-1)!.at) continue;
      const both = [...mine, ...other];
      const own = both.find((n) => n.origin !== "host" && n.when !== true);
      if (!own || both.every((n) => n.origin === "host")) continue;
      const told = (path: string) => path.replace(/\?[\d-]*/g, "(without a name)");
      const found = { layer: told(mine[0]!.path), other: told(other[0]!.path), line: own.line, matters: reaches(mine[0]!.path) && reaches(other[0]!.path) };
      if (!found.matters && harmless) continue;
      const conditions = both.map(({ when }) => when);
      work.spend(toAnswer(conditions));
      const asked = [...answersTo(conditions)];
      if (countAnswered(new Map(), asked) > MOST_ORDERS) { if (found.matters) return found; harmless = found; continue; }
      let shifts = false;
      let s: Situation = new Map();
      eachSituation(asked, (now) => { s = now; }, () => {
        work.spend(1 + both.length / 5);
        const at = (list: typeof mine) => list.find(({ when }) => holds(when, s))?.at;
        const [a, b] = [at(mine), at(other)];
        shifts ||= a !== undefined && b !== undefined && b < a;
      });
      if (shifts && found.matters) return found;
      if (shifts) harmless = found;
    }
  }
  return harmless;
}

/** The properties that can hide an element, grouped by what else could bring it back. */
const GROUPS = {
  display: ["display"],
  visibility: ["visibility"],
  opacity: ["opacity"],
  size: ["font-size"],
  place: ["position", "left", "right", "top", "bottom", "inset", "inset-inline", "inset-block", "inset-inline-start", "inset-inline-end", "inset-block-start", "inset-block-end", "margin", "margin-left", "margin-right", "margin-top", "margin-inline", "margin-inline-start", "margin-inline-end", "margin-block", "margin-block-start", "transform", "translate", "text-indent"],
  scale: ["scale", "transform"],
  box: ["height", "max-height", "width", "max-width", "block-size", "max-block-size", "inline-size", "max-inline-size", "overflow", "overflow-x", "overflow-y"],
} as const;
type Group = keyof typeof GROUPS;

export const HIDING_PROPERTIES: ReadonlySet<string> = new Set([...Object.values(GROUPS).flat(), "animation", "animation-name"]);
const FAR = 900;

type Look = Map<string, { value: StyleValue; line: number; specificity: number }>;

const first = (v: StyleValue | undefined): { value: number; unit: string } | undefined => v?.numbers[0];
/** Whether a property has a value of which this is so. */
const is = (read: Reader, question: string, value: StyleValue | undefined, look: (value: StyleValue) => boolean): boolean => value !== undefined && read.value(question, value, look);
const clipped = (get: (p: string) => StyleValue | undefined, read: Reader): boolean =>
  ["overflow", "overflow-x", "overflow-y"].some((p) => is(read, "clips", get(p), ({ words }) => words.some((w) => w === "hidden" || w === "clip")));
/** A size of nothing, and a place far off the screen. */
const small = (n: number) => Math.abs(n) < 0.01;
const isFar = ({ numbers }: StyleValue) => numbers.some(({ value, unit }) => (unit === "px" ? value <= -FAR || value >= FAR * 5 : /^(?:vw|vh|em|rem)$/.test(unit) && value <= -100));

/** The properties that an animation with one of the names in this value sets. */
export function animatedBy(value: StyleValue | undefined, { keyframes }: StyleOutline, work: Work): ReadonlySet<string> {
  if (!value || keyframes.size === 0) return NONE;
  return readerFor(work).value(keyframes, value, ({ words, names = [] }) => {
    const sets = [...new Set([...words, ...names])].flatMap((name) => keyframes.get(name) ?? []);
    if (sets.length === 0) return NONE;
    work.spend(sets.reduce((sum, set) => sum + set.size, 0) / 5);
    return new Set(sets.flatMap((set) => [...set]));
  });
}
const NONE: ReadonlySet<string> = new Set();

/** Whether a filter leaves too little to recognise, counted for the whole of it. */
export function filtersAway(text: string, work = new Work()): boolean {
  work.spend(4 * toRead(text));
  let seen = 1;
  for (const call of pieces(text.toLowerCase())) {
    const name = call.slice(0, Math.max(0, call.indexOf("(")));
    const n = name && measure(inBrackets(call), { font: 16, width: 1280, height: 800, whole: 1 });
    if (typeof n !== "number") continue;
    if (name === "opacity") seen *= n;
    // Halfway to its opposite, every colour is the same grey.
    if ((name === "blur" && n > 3) || (name === "invert" && n > 0.35 && n < 0.65) || (name === "contrast" && n < 0.3) || (name === "brightness" && (n < 0.3 || n > 4))) return true;
  }
  return seen < 0.5;
}

/** Which declaration hides an element with these values, per group. */
function hides(group: Group, get: (prop: string) => StyleValue | undefined, read: Reader): string | null {
  switch (group) {
    case "display":
      return get("display")?.words[0] === "none" ? "display" : null;
    case "visibility":
      return ["hidden", "collapse"].includes(get("visibility")?.words[0] ?? "") ? "visibility" : null;
    case "opacity": {
      const n = first(get("opacity"));
      return n && (n.unit === "%" ? n.value / 100 : n.value) < 0.05 ? "opacity" : null;
    }
    case "size": {
      const n = first(get("font-size"));
      return n && (n.value <= 0 || (n.unit === "px" && n.value <= 1)) ? "font-size" : null;
    }
    case "scale":
      if (is(read, "scaled away", get("transform"), ({ scales }) => scales.some(small))) return "transform";
      return is(read, "small", get("scale"), ({ numbers }) => numbers.some((n) => small(n.unit === "%" ? n.value / 100 : n.value))) ? "scale" : null;
    case "box":
      if (!clipped(get, read)) return null;
      return GROUPS.box.slice(0, 8).find((p) => { const n = first(get(p)); return n && n.value <= 0; }) ?? null;
    case "place": {
      const positioned = ["absolute", "relative", "fixed"].includes(get("position")?.words[0] ?? "");
      return GROUPS.place.find((p) => {
        if (p === "position") return false;
        if ((/^(?:left|right|top|bottom|inset)/.test(p)) && !positioned) return false;
        return is(read, "far", get(p), isFar);
      }) ?? null;
    }
  }
}

/** What finding the elements for a selector costs: per stretch of its text, per part, per element that is compared with one, and per element in a pass over the page. */
const MATCH = { selector: 1, part: 1, element: 0.1, pass: 0.01 };

/** What a list with a yes or no for each element takes to keep. */
const ofFlags = (elements: number): number => KEPT.map + elements / 8;

const classSets = new WeakMap<readonly string[], ReadonlySet<string>>();
/** An element can have hundreds of classes, and a part of a selector too. */
function hasClasses({ classes }: OutlineElement, names: readonly string[]): boolean {
  if (classes.length <= 8 || names.length === 1) return names.every((name) => classes.includes(name));
  let set = classSets.get(classes);
  if (!set) classSets.set(classes, (set = new Set(classes)));
  return names.every((name) => set.has(name));
}

/** By its names alone, without its `tests` and `asks`. What that takes is in `toCompare`. */
export const partMatches = (p: SelectorPart, el: OutlineElement): boolean =>
  !p.host && (p.tag === undefined || p.tag === el.tag) && (!p.root || el.parent < 0) && p.ids.every((id) => id === el.id) && (p.classes.length === 0 || hasClasses(el, p.classes));
/** What comparing one element with the names of this part costs: it can have many. */
export const toCompare = ({ ids, classes }: SelectorPart): number => MATCH.element * (1 + ids.length + classes.length);

/** Which of these elements a part of a selector can be for: all with one of its names, or all of them when it has none. */
export function endingIn(elements: readonly OutlineElement[]): (part: SelectorPart) => readonly number[] {
  const byName = new Map<string, number[]>();
  const add = (name: string, e: number) => void (byName.get(name)?.push(e) ?? byName.set(name, [e]));
  elements.forEach(({ tag, id, classes }, e) => {
    add(tag, e);
    if (id) add(`#${id}`, e);
    for (const c of new Set(classes)) add(`.${c}`, e);
  });
  const all = elements.map((_, e) => e);
  return ({ tag, ids, classes }) => {
    let least: readonly number[] = tag === undefined ? all : (byName.get(tag) ?? []);
    for (const name of [...ids.map((id) => `#${id}`), ...classes.map((c) => `.${c}`)]) {
      const those = byName.get(name) ?? [];
      if (those.length < least.length) least = those;
    }
    return least;
  };
}

/** Whether this has `:host` in it, also within an :is() or a :not(). */
const namesHost = (p: SelectorPart): boolean =>
  p.host || [...(p.tests ?? []), ...(p.asks ?? [])].some((t) => "any" in t && t.any.some((inner) => inner.length === 1 && namesHost(inner[0]!)));

/**
 * What a selector may find around the page's root: per part whether something `above` the root, or `before` it, can match
 * the selector up to there. All of that is the site's own, so it can be anything, or not be there. Only what a shadow root
 * has above it is known: the host, for `:host` alone.
 */
export function outside(parts: readonly SelectorPart[], root: OutlineElement, shadow: boolean): { above: boolean[]; before: boolean[] } {
  const above: boolean[] = [];
  const before: boolean[] = [];
  parts.forEach((p, i) => {
    const goesOn = i === 0 || (/[+~]/.test(p.combinator) ? before : above)[i - 1]!;
    const free = goesOn && !p.host && !p.root && !p.classes.some((c) => root.classes.includes(c));
    before.push(free);
    above.push(shadow ? i === 0 && namesHost(p) && p.tag === undefined && p.ids.length + p.classes.length === 0 : free);
  });
  return { above, before };
}

/** Whether it depends on what the site has around the page. */
const looksOutside = (parts: readonly SelectorPart[], root: OutlineElement, shadow: boolean, work: Work): boolean => {
  work.spend(MATCH.part * parts.length);
  const { above, before } = outside(parts, root, shadow);
  return parts.some((p, i) =>
    (i > 0 && (/[+~]/.test(p.combinator) ? before[i - 1]! && partMatches(p, root) : above[i - 1]! && !(shadow && parts[i - 1]!.host))) ||
    p.tests?.some((t) => t.any.some((inner) => looksOutside(inner, root, shadow, work))));
};

/** How the site's own elements around the page count: as not there, or as not known, for what is certain then or for what is possible. */
type Outside = "missing" | "certain" | "possible";
const TURNED: Record<Outside, Outside> = { missing: "missing", certain: "possible", possible: "certain" };

/** The elements that a rule is for, in the order of the page. */
export interface Hits {
  readonly at: readonly number[];
  /** The ones of them for which that depends on what the site has around the page. */
  readonly maybe: ReadonlySet<number>;
}
/** What a rule that is for none of them gives. */
export const NOTHING: Hits = { at: [], maybe: new Set() };

/** What the first parts of a selector find on the page. */
interface Found {
  at: readonly number[];
  /** Whether something above the page's root, or before it, counts as found too. */
  over: boolean;
  beside: boolean;
  /** Per element whether it is one of them; whether that or something around it is; and whether that or one before it is. */
  is?: Uint8Array;
  around?: Uint8Array;
  before?: Uint8Array;
}

const keys = new WeakMap<SelectorPart, string>();
/** A part of a selector as text, to see that two of them are the same. */
export function keyOf(part: SelectorPart): string {
  let key = keys.get(part);
  if (key === undefined) keys.set(part, (key = JSON.stringify(part)));
  return key;
}

const named = new WeakMap<SelectorPart, string>();
/** The same without the states, attributes and places that it asks for, which make no difference to `partMatches`. */
function namesOf(part: SelectorPart): string {
  const { asks, ...names } = part;
  if (!asks) return keyOf(part);
  let key = named.get(part);
  if (key === undefined) {
    // `outside` looks for `:host` in these.
    const lists = asks.filter((ask) => "any" in ask);
    named.set(part, (key = JSON.stringify(lists.length ? { ...names, asks: lists } : names)));
  }
  return key;
}

/**
 * Finds the elements of a page for its selectors, which often start in the same way. What was found for the first parts of
 * one is used for the others, and only elements with the names in a part are compared with it.
 */
function finder(elements: readonly OutlineElement[], shadow: boolean, work: Work): (parts: readonly SelectorPart[], site: Outside) => readonly number[] {
  const count = elements.length;
  const root = elements[0]!;
  const parents = Int32Array.from(elements, (el) => el.parent);
  const previous = Int32Array.from(elements, (el) => el.previous);
  const named = endingIn(elements);
  const flags = (at: readonly number[]): Uint8Array => { work.keepForAll(ofFlags(count)); const out = new Uint8Array(count); for (const e of at) out[e] = 1; return out; };
  /** Per beginning of a selector its number, so that longer ones are compared by the last part and that number. */
  const numbers = new Map<string, number>();
  const known = new Map<number, Found>();
  const lists = new Map<string, { at: readonly number[]; is: Uint8Array }>();

  /** The elements that match one of the selectors in a list. */
  const inList = ({ any }: SelectorTest, site: Outside): { at: readonly number[]; is: Uint8Array } => {
    const key = `${site} ${JSON.stringify(any)}`;
    work.spend(MATCH.selector * toRead(key));
    let out = lists.get(key);
    if (!out) {
      work.keepForAll(toKeep(key) + KEPT.inMap + ofFlags(count));
      const is = new Uint8Array(count);
      for (const inner of any) for (const e of find(inner, site)) is[e] = 1;
      work.spend(MATCH.pass * count);
      const at: number[] = [];
      is.forEach((yes, e) => { if (yes) at.push(e); });
      work.keepForAll(at.length * KEPT.item);
      // A copy has no spare room, which a list that grew does.
      lists.set(key, (out = { at: at.slice(), is }));
    }
    return out;
  };

  /** For an element that is not the root: whether what is found stands there, seen from it. */
  const from = (found: Found, way: SelectorPart["combinator"]): ((e: number) => boolean) => {
    const is = (found.is ??= flags(found.at));
    if (way === ">") return (e) => is[parents[e]!] === 1;
    if (way === "+") return (e) => previous[e]! >= 0 && is[previous[e]!] === 1;
    const [name, next] = way === " " ? (["around", parents] as const) : (["before", previous] as const);
    let all = found[name];
    if (!all) {
      work.spend(MATCH.pass * count);
      work.keepForAll(ofFlags(count));
      all = is.slice();
      if (way === " " && found.over) all[0] = 1;
      for (let e = 1; e < count; e++) if (next[e]! >= 0) all[e]! |= all[next[e]!]!;
      found[name] = all;
    }
    return (e) => next[e]! >= 0 && all[next[e]!] === 1;
  };

  const next = (part: SelectorPart, before: Found | null, site: Outside, over: boolean, beside: boolean): Found => {
    const { combinator } = part;
    if (before && before.at.length === 0 && !before.over && !before.beside) return { at: [], over, beside };
    const tests = (part.tests ?? []).map((t) => ({ not: t.not, ...inList(t, t.not ? TURNED[site] : site) }));
    let near = named(part);
    for (const { not, at } of tests) if (!not && at.length < near.length) near = at;
    const stands = before && from(before, combinator);
    const onRoot = !before || (combinator === " " || combinator === ">" ? before.over : before.beside);
    work.spend(MATCH.part + near.length * (toCompare(part) + (MATCH.element * tests.length) / 4));
    return { at: near.filter((e) => (e === 0 ? onRoot : !stands || stands(e)) && partMatches(part, elements[e]!) && tests.every((t) => (t.is[e] === 1) !== t.not)).slice(), over, beside };
  };

  const find = (parts: readonly SelectorPart[], site: Outside): readonly number[] => {
    if (named(parts.at(-1)!).length === 0) return [];
    const { above, before: beside } = outside(parts, root, shadow);
    let found: Found | null = null;
    let number = -1;
    parts.forEach((part, i) => {
      const counts = site === "possible" || (shadow && part.host === true);
      const key = `${i ? number : site} ${namesOf(part)}`;
      work.spend(MATCH.selector * toRead(key));
      if (!numbers.has(key)) {
        work.keepForAll(toKeep(key) + KEPT.inMap);
        numbers.set(key, numbers.size);
      }
      number = numbers.get(key)!;
      if (!known.has(number)) {
        const now = next(part, found, site, counts && above[i]!, counts && beside[i]!);
        work.keepForAll(KEPT.inMap + KEPT.object + now.at.length * KEPT.item);
        known.set(number, now);
      }
      found = known.get(number)!;
    });
    return found!.at;
  };
  return find;
}

/** The page's elements behind its root, which goes first: a rule for the root applies to everything. */
export interface PageElements {
  elements: readonly OutlineElement[];
  /** The elements that a rule is for. */
  matches: (rule: StyleRule) => Hits;
  /** Per element whether it has the names of this part of a selector, whatever else that asks. */
  named: (part: SelectorPart) => Uint8Array;
}
const pages = new WeakMap<readonly OutlineElement[], Map<string, PageElements>>();

/** Shared by the checks of one page, which ask for the same selectors. The first of them says where to count the work. */
export function pageElements(outline: readonly OutlineElement[], scopeClass: string, isolation: PageSpec["isolation"], work = new Work()): PageElements {
  const known = pages.get(outline)?.get(scopeClass);
  if (known) return known;
  const shadow = isolation === "shadow-dom";
  const root: OutlineElement = { tag: "div", classes: [scopeClass], parent: -1, previous: -1, text: false, hidden: false, behaviour: false, line: 0, column: 0 };
  const elements = [root, ...outline.map((el) => ({ ...el, parent: el.parent + 1, previous: el.previous < 0 ? -1 : el.previous + 1 }))];
  const onlyRoot: Hits = { at: [0], maybe: new Set() };
  // A site knows what it has around the page, and does not write its own rules to hide anything. Those do not count as work.
  const [byPage, bySite] = [finder(elements, shadow, work), finder(elements, shadow, work.forSite())];
  const found = { page: new WeakMap<readonly SelectorPart[], Hits>(), site: new WeakMap<readonly SelectorPart[], Hits>() };
  const matches = (rule: StyleRule): Hits => {
    if (rule.host) return onlyRoot;
    const before = found[rule.origin === "host" ? "site" : "page"];
    let hits = before.get(rule.parts);
    if (!hits) before.set(rule.parts, (hits = rule.origin === "host" ? certain(bySite(rule.parts, "missing")) : find(rule.parts)));
    return hits;
  };
  const same = new Map<readonly number[], Hits>();
  /** Rules with the same selector get the same answer, as one object. */
  const certain = (at: readonly number[]): Hits => (at.length === 0 ? NOTHING : (same.get(at) ?? same.set(at, { at, maybe: NOTHING.maybe }).get(at)!));
  const unsure = new Map<readonly number[], Map<readonly number[], Hits>>();
  const find = (parts: readonly SelectorPart[]): Hits => {
    const sure = byPage(parts, "certain");
    if (!looksOutside(parts, root, shadow, work)) return certain(sure);
    const can = byPage(parts, "possible");
    if (can === sure) return certain(sure);
    let known = unsure.get(sure);
    if (!known) unsure.set(sure, (known = new Map()));
    let hits = known.get(can);
    if (!hits) {
      work.spend(MATCH.element * (can.length + sure.length));
      work.keepForAll(KEPT.map + KEPT.object + can.length * (KEPT.inSet + KEPT.item));
      const maybe = new Set(can);
      for (const e of sure) maybe.delete(e);
      known.set(can, (hits = maybe.size === 0 ? certain(sure) : { at: [...sure, ...maybe].sort((a, b) => a - b), maybe }));
    }
    return hits;
  };
  const ending = endingIn(elements);
  const flags = new Map<string, Uint8Array>();
  const named = (part: SelectorPart): Uint8Array => {
    const { tag, ids, classes, root, host } = part;
    const key = JSON.stringify([tag, ids, classes, root, host]);
    work.spend(MATCH.selector * toRead(key));
    let out = flags.get(key);
    if (!out) {
      const near = ending(part);
      work.spend(MATCH.pass * elements.length + near.length * toCompare(part));
      work.keepForAll(toKeep(key) + KEPT.inMap + ofFlags(elements.length));
      flags.set(key, (out = new Uint8Array(elements.length)));
      for (const e of near) if (partMatches(part, elements[e]!)) out[e] = 1;
    }
    return out;
  };
  const page = { elements, matches, named };
  pages.set(outline, new Map([...(pages.get(outline) ?? []), [scopeClass, page]]));
  return page;
}

export interface HiddenFinding {
  reason: string;
  line: number;
  column: number;
  /** Which element of the outline, behind its root. */
  element: number;
}

/** Whether a rule is for a protected part or something in it, by the classes the host named. */
export function aimsAtPart<TContext>(rule: StyleRule, spec: PageSpec<TContext>): boolean {
  let inside = false;
  for (const part of rule.parts) {
    if (part.combinator === "+" || part.combinator === "~") inside = false;
    inside ||= part.classes.some((c) => spec.protectedSlotClasses.has(c.toLowerCase()));
  }
  return inside;
}

const ALONE = { visibility: ["visibility"], size: ["size"] } as const;
const WHOLE = ["display", "opacity", "place", "scale", "box"] as const;
const written = (value: StyleValue): string => [...value.words, ...value.numbers.map((n) => `${n.value}${n.unit}`)].join(" ");

/** Text visitors cannot see. */
export function findHidden(outline: readonly OutlineElement[], css: StyleOutline, scopeClass: string, isolation: PageSpec["isolation"], inline: ReadStyle, work = new Work()): HiddenFinding[] {
  const { elements, matches, named } = pageElements(outline, scopeClass, isolation, work);
  if (!elements.some((el) => el.text)) return [];
  const read = readerFor(work);

  // What each element looks like by the rules that always hold.
  const looks: Look[] = elements.map(() => new Map());
  const sometimes: StyleRule[] = [];
  for (const rule of css.rules) {
    if (rule.print || rule.pseudo || rule.starting || rule.recent) continue;
    if (rule.state || rule.screen) {
      sometimes.push(rule);
      continue;
    }
    const hiding = [...rule.declarations].filter(([prop]) => HIDING_PROPERTIES.has(prop));
    if (hiding.length === 0) continue;
    const { at, maybe } = matches(rule);
    if (maybe.size) sometimes.push(rule);
    if (rule.origin !== "host") work.spend(1 + (at.length * hiding.length) / 3);
    for (const e of at) {
      if (maybe.has(e)) continue;
      for (const [prop, value] of hiding) {
        const now = looks[e]!.get(prop);
        if (!now) work.keep(KEPT.inMap + KEPT.object);
        if (!now || rule.specificity >= now.specificity) looks[e]!.set(prop, { value, line: rule.line, specificity: rule.specificity });
      }
    }
  }
  elements.forEach((el, e) => {
    if (!el.style) return;
    for (const [set, specificity] of inlineLayers(el.style, inline)) for (const [prop, value] of set) if (specificity >= (looks[e]!.get(prop)?.specificity ?? 0)) looks[e]!.set(prop, { value, line: 0, specificity });
  });

  const valueOf = (e: number) => (p: string) => looks[e]!.get(p)?.value;
  /** Whether nothing weaker than this can change it, and no animation or script either. */
  const stays = (e: number, p: string, specificity = 0): boolean => { const now = looks[e]!.get(p); return now !== undefined && isImportant(now.specificity) && specificity < now.specificity; };
  /** Per group the rules that set one of its properties now and then, with the elements that each may be for. */
  const undoing = new Map<Group, { rule: StyleRule; at: Uint8Array }[]>();
  /** Whether a state, a screen size or an animation can undo this on the element. */
  const broughtBack = (e: number, group: Group): boolean => {
    const props: readonly string[] = GROUPS[group];
    for (const from of ["animation", "animation-name"]) {
      const sets = animatedBy(valueOf(e)(from), css, work);
      if (sets.size > 0 && props.some((p) => sets.has(p) && !stays(e, p))) return true;
    }
    if (!undoing.has(group)) {
      work.spend((sometimes.length * props.length) / 20);
      undoing.set(group, sometimes.filter((rule) => props.some((p) => rule.declarations.has(p))).map((rule) => ({ rule, at: named(rule.parts.at(-1)!) })));
    }
    work.spend(undoing.get(group)!.length / 30);
    return undoing.get(group)!.some(({ rule, at }) => {
      if (at[e] !== 1) return false;
      if (rule.origin !== "host") work.spend(props.length / 4);
      return hides(group, (p) => (stays(e, p, rule.specificity) ? undefined : rule.declarations.get(p)) ?? valueOf(e)(p), read) === null;
    });
  };

  /** Why the element itself, as styled, is not visible; null when it is. */
  const own = new Map<readonly Group[], (string | null)[]>();
  const ownReason = (e: number, groups: readonly Group[]): string | null => {
    const known = own.get(groups) ?? own.set(groups, []).get(groups)!;
    if (known[e] !== undefined) return known[e];
    let reason: string | null = null;
    for (const group of groups) {
      const prop = hides(group, valueOf(e), read);
      // A behaviour can undo what is not displayed or see-through, not text without a size or off the screen.
      if (!prop || ((group === "display" || group === "visibility" || group === "opacity" || group === "box") && elements[e]!.behaviour && !stays(e, prop))) continue;
      if (broughtBack(e, group)) continue;
      const { value, line } = looks[e]!.get(prop)!;
      reason = `${prop}: ${read.value("written", value, written)}${line ? ` in line ${line} of the CSS` : ""}`;
      break;
    }
    return (known[e] = reason);
  };

  /** Properties an element inside can set back; the nearest element that sets them decides. */
  const inherited = (e: number, group: "visibility" | "size"): string | null => {
    const prop = group === "size" ? "font-size" : "visibility";
    for (let i = e; i >= 0; i = elements[i]!.parent) {
      work.spend(0.1);
      const value = looks[i]!.get(prop)?.value;
      if (!value) continue;
      if (hides(group, valueOf(i), read)) return ownReason(i, ALONE[group]);
      if (!(group === "size" && ["em", "%"].includes(first(value)?.unit ?? "")) && value.words[0] !== "inherit") return null;
    }
    return null;
  };

  const hiddenReason = (e: number): string | null => {
    for (let i = e; i >= 0; i = elements[i]!.parent) {
      work.spend(0.1);
      const reason = ownReason(i, WHOLE);
      if (reason) return reason;
    }
    return inherited(e, "visibility") ?? inherited(e, "size");
  };

  /** The `hidden` attribute, unless a behaviour here or one that names the element may take it off. */
  const byAttribute = (e: number): boolean => {
    for (let i = e, hidden = false; i >= 0; i = elements[i]!.parent) {
      work.spend(0.1);
      if (elements[i]!.behaviour) return false;
      hidden ||= elements[i]!.hidden;
      if (elements[i]!.parent < 0) return hidden;
    }
    return false;
  };
  return elements.flatMap((el, e) => {
    const reason = el.text ? (byAttribute(e) ? "the hidden attribute" : hiddenReason(e)) : null;
    return reason ? [{ reason, line: el.line, column: el.column, element: e }] : [];
  });
}
