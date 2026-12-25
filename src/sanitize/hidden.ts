// Finds text that visitors cannot see.
//
// Runs on what the two sanitizers already produced: the page's elements in order (`OutlineElement`) and its CSS rules
// with their selectors resolved (`StyleRule`). It applies a small cascade: rules that always hold decide what an element
// looks like, and an element that some state, screen size or animation brings back counts as visible: this only warns.
// `shown` is the strict check, on protected parts. Neither draws the page, so what is under another element or in the
// colour of its background is not found here; see `covered` and `faded`.
import type { PageSpec } from "../spec/index.js";
import type { Condition } from "./conditions.js";
import { inBrackets, measure, pieces } from "./values.js";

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
  /** Inside @media or @container: holds on some screens. */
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

export interface StyleOutline {
  rules: StyleRule[];
  /** Per @keyframes name: the properties it sets. */
  keyframes: Map<string, Set<string>>;
  /** Per @keyframes name: what each frame sets, and whether it is the last one. */
  frames: Map<string, { last: boolean; declarations: Map<string, StyleValue> }[]>;
  /** Every @layer in the order it was first named. */
  layers: string[];
}

/** What one step between layers adds to the specificity of a rule. */
export const LAYER = 1e9;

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
  return {
    rules: sheets.flatMap((s, i) => (layers.length === 0 ? s.rules : s.rules.map((r) => (r.host ? r : { ...r, specificity: r.specificity + LAYER * (r.layer === undefined ? layers.length : rank.get(own(i, r.layer))!) })))),
    keyframes: new Map(sheets.flatMap((s) => [...s.keyframes])),
    frames: new Map(sheets.flatMap((s) => [...s.frames])),
    layers,
  };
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
const clipped = (get: (p: string) => StyleValue | undefined): boolean =>
  ["overflow", "overflow-x", "overflow-y"].some((p) => get(p)?.words.some((w) => w === "hidden" || w === "clip"));

/** Whether a filter leaves too little to recognise, counted for the whole of it. */
export function filtersAway(text: string): boolean {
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

/** Which declaration in this look hides the element, per group. */
function hides(group: Group, look: Look): string | null {
  const get = (p: string) => look.get(p)?.value;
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
    case "scale": {
      const small = (n: number) => Math.abs(n) < 0.01;
      if (get("transform")?.scales.some(small)) return "transform";
      return get("scale")?.numbers.some((n) => small(n.unit === "%" ? n.value / 100 : n.value)) ? "scale" : null;
    }
    case "box":
      if (!clipped(get)) return null;
      return GROUPS.box.slice(0, 8).find((p) => { const n = first(get(p)); return n && n.value <= 0; }) ?? null;
    case "place": {
      const positioned = ["absolute", "relative", "fixed"].includes(get("position")?.words[0] ?? "");
      return GROUPS.place.find((p) => {
        if (p === "position") return false;
        if ((/^(?:left|right|top|bottom|inset)/.test(p)) && !positioned) return false;
        return get(p)?.numbers.some(({ value, unit }) => (unit === "px" ? value <= -FAR || value >= FAR * 5 : /^(?:vw|vh|em|rem)$/.test(unit) && value <= -100));
      }) ?? null;
    }
  }
}

/** By its names alone, without its `tests` and `asks`. */
export const partMatches = (p: SelectorPart, el: OutlineElement): boolean =>
  !p.host && (p.tag === undefined || p.tag === el.tag) && (!p.root || el.parent < 0) && p.ids.every((id) => id === el.id) && p.classes.every((c) => el.classes.includes(c));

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
const looksOutside = (parts: readonly SelectorPart[], root: OutlineElement, shadow: boolean): boolean => {
  const { above, before } = outside(parts, root, shadow);
  return parts.some((p, i) =>
    (i > 0 && (/[+~]/.test(p.combinator) ? before[i - 1]! && partMatches(p, root) : above[i - 1]! && !(shadow && parts[i - 1]!.host))) ||
    p.tests?.some((t) => t.any.some((inner) => looksOutside(inner, root, shadow))));
};

/** How the site's own elements around the page count: as not there, or as not known, for what is certain then or for what is possible. */
type Outside = "missing" | "certain" | "possible";
const TURNED: Record<Outside, Outside> = { missing: "missing", certain: "possible", possible: "certain" };

/** For each element, whether the selector matches it. One pass over the page: bit i means "matches the first i+1 parts". */
function matchAll(parts: readonly SelectorPart[], elements: readonly OutlineElement[], shadow: boolean, site: Outside): Uint8Array {
  const n = elements.length;
  const own = new Uint32Array(n);
  const around = new Uint32Array(n);
  const before = new Uint32Array(n);
  const out = new Uint8Array(n);
  const done = 1 << (parts.length - 1);
  const tests = parts.map((p) => p.tests?.map((t) => ({ not: t.not, hits: t.any.map((inner) => matchAll(inner, elements, shadow, t.not ? TURNED[site] : site)) })));
  const { above, before: beside } = outside(parts, elements[0]!, shadow);
  const bits = (list: readonly boolean[]) => list.reduce((sum, yes, i) => (yes && (site === "possible" || (shadow && parts[i]!.host)) ? sum | (1 << i) : sum), 0);
  const [over, next] = [bits(above), bits(beside)];
  for (let e = 0; e < n; e++) {
    const el = elements[e]!;
    const isRoot = el.parent < 0;
    const up = isRoot ? over : around[el.parent]!;
    let mine = 0;
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i]!;
      if (i > 0) {
        const from =
          p.combinator === " " ? up
          : p.combinator === ">" ? (isRoot ? over : own[el.parent]!)
          : isRoot ? next
          : el.previous < 0 ? 0
          : p.combinator === "+" ? own[el.previous]! : before[el.previous]!;
        if (!(from & (1 << (i - 1)))) continue;
      }
      if (partMatches(p, el) && (tests[i]?.every((t) => t.hits.some((hit) => hit[e]) !== t.not) ?? true)) mine |= 1 << i;
    }
    own[e] = mine;
    around[e] = mine | up;
    before[e] = mine | (el.previous < 0 ? 0 : before[el.previous]!);
    if (mine & done) out[e] = 1;
  }
  return out;
}

/** The page's elements behind its root, which goes first: a rule for the root applies to everything. */
export interface PageElements {
  elements: readonly OutlineElement[];
  /** Per element 1 for a rule that is for it, and 2 when that depends on what the site has around the page. */
  matches: (rule: StyleRule) => Uint8Array;
}
const pages = new WeakMap<readonly OutlineElement[], Map<string, PageElements>>();

/** Shared by the checks of one page, because matching all its selectors is most of their work. */
export function pageElements(outline: readonly OutlineElement[], scopeClass: string, isolation: PageSpec["isolation"]): PageElements {
  const known = pages.get(outline)?.get(scopeClass);
  if (known) return known;
  const shadow = isolation === "shadow-dom";
  const root: OutlineElement = { tag: "div", classes: [scopeClass], parent: -1, previous: -1, text: false, hidden: false, behaviour: false, line: 0, column: 0 };
  const elements = [root, ...outline.map((el) => ({ ...el, parent: el.parent + 1, previous: el.previous < 0 ? -1 : el.previous + 1 }))];
  const names = new Set(elements.flatMap((el) => [...el.classes.map((c) => `.${c}`), ...(el.id ? [`#${el.id}`] : [])]));
  const nothing = new Uint8Array(elements.length);
  const onlyRoot = Uint8Array.from(elements, (_, e) => (e === 0 ? 1 : 0));
  const memo = new Map<string, Uint8Array>();
  const matches = (rule: StyleRule): Uint8Array => {
    if (rule.host) return onlyRoot;
    // A site knows what it has around the page, and does not write its own rules to hide anything.
    const byPage = rule.origin !== "host";
    const isHere = rule.parts.every((p) => p.classes.every((c) => names.has(`.${c}`)) && p.ids.every((id) => names.has(`#${id}`)));
    const unsure = byPage && looksOutside(rule.parts, root, shadow);
    if (!isHere && !unsure) return nothing;
    const key = `${byPage} ${JSON.stringify(rule.parts)}`;
    let m = memo.get(key);
    if (!m) {
      m = isHere ? matchAll(rule.parts, elements, shadow, byPage ? "certain" : "missing") : nothing;
      if (unsure) {
        const can = matchAll(rule.parts, elements, shadow, "possible");
        m = m.map((yes, e) => (yes ? 1 : can[e] ? 2 : 0));
      }
      memo.set(key, m);
    }
    return m;
  };
  const page = { elements, matches };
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

const WHOLE = ["display", "opacity", "place", "scale", "box"] as const;
const written = (value: StyleValue): string => [...value.words, ...value.numbers.map((n) => `${n.value}${n.unit}`)].join(" ");

/** Text visitors cannot see. */
export function findHidden(outline: readonly OutlineElement[], css: StyleOutline, scopeClass: string, isolation: PageSpec["isolation"], inline: (style: string) => Map<string, StyleValue>): HiddenFinding[] {
  const { elements, matches } = pageElements(outline, scopeClass, isolation);
  if (!elements.some((el) => el.text)) return [];

  // What each element looks like by the rules that always hold.
  const looks: Look[] = elements.map(() => new Map());
  const sometimes: StyleRule[] = [];
  for (const rule of css.rules) {
    if (rule.print || rule.pseudo || rule.starting || rule.recent) continue;
    if (rule.state || rule.screen) {
      sometimes.push(rule);
      continue;
    }
    const hit = matches(rule);
    if (hit.includes(2)) sometimes.push(rule);
    for (let e = 0; e < hit.length; e++) {
      if (hit[e] !== 1) continue;
      for (const [prop, value] of rule.declarations) {
        const now = looks[e]!.get(prop);
        if (!now || rule.specificity >= now.specificity) looks[e]!.set(prop, { value, line: rule.line, specificity: rule.specificity });
      }
    }
  }
  elements.forEach((el, e) => {
    if (el.style) for (const [prop, value] of inline(el.style)) looks[e]!.set(prop, { value, line: 0, specificity: Number.POSITIVE_INFINITY });
  });

  /** Whether a state, a screen size or an animation can undo this on the element. */
  const broughtBack = (e: number, group: Group): boolean => {
    const props: readonly string[] = GROUPS[group];
    const el = elements[e]!;
    for (const { words = [], names = [] } of [looks[e]!.get("animation")?.value ?? {}, looks[e]!.get("animation-name")?.value ?? {}] as Partial<StyleValue>[]) {
      if ([...words, ...names].some((name) => props.some((p) => css.keyframes.get(name)?.has(p)))) return true;
    }
    return sometimes.some((rule) => {
      if (!props.some((p) => rule.declarations.has(p)) || !partMatches(rule.parts[rule.parts.length - 1]!, el)) return false;
      const then: Look = new Map(looks[e]);
      for (const [p, value] of rule.declarations) then.set(p, { value, line: rule.line, specificity: 0 });
      return hides(group, then) === null;
    });
  };

  /** Why the element itself, as styled, is not visible; null when it is. */
  const own = new Map<string, string | null>();
  const ownReason = (e: number, groups: readonly Group[]): string | null => {
    const key = `${e} ${groups.join()}`;
    if (own.has(key)) return own.get(key)!;
    let reason: string | null = null;
    for (const group of groups) {
      const prop = hides(group, looks[e]!);
      // A behaviour can undo what is not displayed or see-through, not text without a size or off the screen.
      if (!prop || ((group === "display" || group === "visibility" || group === "opacity" || group === "box") && elements[e]!.behaviour)) continue;
      if (broughtBack(e, group)) continue;
      const { value, line } = looks[e]!.get(prop)!;
      reason = `${prop}: ${written(value)}${line ? ` in line ${line} of the CSS` : ""}`;
      break;
    }
    own.set(key, reason);
    return reason;
  };

  /** Properties an element inside can set back; the nearest element that sets them decides. */
  const inherited = (e: number, group: "visibility" | "size"): string | null => {
    const prop = group === "size" ? "font-size" : "visibility";
    for (let i = e; i >= 0; i = elements[i]!.parent) {
      const value = looks[i]!.get(prop)?.value;
      if (!value) continue;
      if (hides(group, looks[i]!)) return ownReason(i, [group]);
      if (!(group === "size" && ["em", "%"].includes(first(value)?.unit ?? "")) && value.words[0] !== "inherit") return null;
    }
    return null;
  };

  const hiddenReason = (e: number): string | null => {
    for (let i = e; i >= 0; i = elements[i]!.parent) {
      const reason = ownReason(i, WHOLE);
      if (reason) return reason;
    }
    return inherited(e, "visibility") ?? inherited(e, "size");
  };

  /** The `hidden` attribute, unless a behaviour here or one that names the element may take it off. */
  const byAttribute = (e: number): boolean => {
    for (let i = e, hidden = false; i >= 0; i = elements[i]!.parent) {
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
