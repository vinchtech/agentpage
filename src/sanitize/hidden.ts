// Finds text that visitors cannot see and protected parts hidden by the elements around them.
//
// Runs on what the two sanitizers already produced: the page's elements in order (`OutlineElement`) and its CSS rules
// with their selectors resolved (`StyleRule`). It applies a small cascade: rules that always hold decide what an element
// looks like, and an element that some state, screen size or animation brings back counts as visible. It does not draw
// the page, so text under another element or in the colour of its background is not found; see `covered` and `faded`.
import type { PageSpec } from "../spec/index.js";
import { parseColour } from "./colours.js";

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
  /** Name of the slot, when it is one. */
  slot?: string;
  /** Something the host draws in a protected part, that visitors have to see or use. See `drawn`. */
  part?: DrawnPart;
  /** Drawn by the host, not written by the author. */
  byHost?: boolean;
  /** Name of the slot that the host drew it in. */
  within?: string;
  line: number;
  column: number;
}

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
  /** Its :is(), :where() and :not(). */
  tests?: SelectorTest[];
  /** Only the page's root. */
  root?: boolean;
}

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
  words: string[];
  /** Arguments of the scale functions in it. */
  scales: number[];
  /** As written, for the properties that need more than its numbers and words. */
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
  pseudo?: "before" | "after";
  /** Inside @media or @container: holds on some screens. */
  screen: boolean;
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
  veil: ["filter", "clip-path", "mask", "mask-image", "-webkit-mask", "-webkit-mask-image"],
} as const;
type Group = keyof typeof GROUPS;

export const HIDING_PROPERTIES: ReadonlySet<string> = new Set([
  ...Object.values(GROUPS).flat(), "font",
  "animation", "animation-name", "animation-duration", "animation-delay", "animation-direction", "animation-iteration-count", "animation-fill-mode", "animation-play-state", "animation-timeline",
  "transition", "transition-duration", "transition-delay",
]);
const TIMING = ["animation", "animation-name", "animation-duration", "animation-delay", "animation-direction", "animation-iteration-count", "animation-play-state", "animation-timeline"] as const;
/** States that last only while the visitor does something. */
const PASSING = new Set(["hover", "active", "focus", "focus-visible", "focus-within"]);
const FAR = 900;

type Look = Map<string, { value: StyleValue; line: number; specificity: number }>;

const first = (v: StyleValue | undefined): { value: number; unit: string } | undefined => v?.numbers[0];
const clipped = (get: (p: string) => StyleValue | undefined): boolean =>
  ["overflow", "overflow-x", "overflow-y"].some((p) => get(p)?.words.some((w) => w === "hidden" || w === "clip"));

/** Whether a filter leaves too little to recognise, counted for the whole of it. */
export function filtersAway(text: string): boolean {
  let seen = 1;
  for (const [, name, n, unit] of text.matchAll(/([a-z-]+)\(\s*([\d.]+)(%|px|r?em)?/gi)) {
    const amount = Number(n) / (unit === "%" ? 100 : 1);
    if (name === "opacity") seen *= amount;
    if ((name === "blur" && amount * (unit === "px" ? 1 : 16) > 3) || ((name === "contrast" || name === "brightness") && (amount < 0.3 || (name === "brightness" && amount > 4)))) return true;
  }
  return seen < 0.5;
}

/** Whether a clip leaves (almost) nothing. Slanted edges and rounded corners are fine. */
function clipsAway(text: string): boolean {
  const shape = /^(inset|circle|ellipse|polygon)\(([^)]*)/i.exec(text.trim());
  if (!shape) return false;
  const lengths = [...shape[2]!.split(/\b(?:round|at)\b/)[0]!.matchAll(/(-?[\d.]+)(%|px)?/g)].map((m) => ({ n: Number(m[1]), unit: m[2] }));
  if (lengths.length === 0) return false;
  const small = ({ n, unit }: { n: number; unit?: string }) => (unit === "%" ? n < 10 : n < 20);
  if (shape[1]!.toLowerCase() === "inset") {
    const [top, right = top, bottom = top, left = right] = lengths;
    return ([[top, bottom], [left, right]] as const).some(([a, b]) => (a!.unit === "%" ? a!.n : 0) + (b!.unit === "%" ? b!.n : 0) > 80 || [a, b].some((l) => l!.unit === "px" && l!.n > 500));
  }
  if (shape[1]!.toLowerCase() !== "polygon") return lengths.some(small);
  return [0, 1].some((axis) => {
    const along = lengths.filter((_, i) => i % 2 === axis);
    const span = Math.max(...along.map((l) => l.n)) - Math.min(...along.map((l) => l.n));
    return along.every((l) => l.unit === "%" || l.n === 0) && span < 10;
  });
}

/** Which declaration in this look hides the element, per group; `strict` also counts nearly hidden, for protected parts. */
function hides(group: Group, look: Look, strict: boolean): string | null {
  const get = (p: string) => look.get(p)?.value;
  switch (group) {
    case "display":
      return get("display")?.words[0] === "none" ? "display" : null;
    case "visibility":
      return ["hidden", "collapse"].includes(get("visibility")?.words[0] ?? "") ? "visibility" : null;
    case "opacity": {
      const n = first(get("opacity"));
      return n && (n.unit === "%" ? n.value / 100 : n.value) < (strict ? 0.5 : 0.05) ? "opacity" : null;
    }
    case "size": {
      const n = first(get("font-size"));
      return n && (n.value <= 0 || (n.unit === "px" && n.value <= (strict ? 5 : 1))) ? "font-size" : null;
    }
    case "scale": {
      const small = (n: number) => Math.abs(n) < (strict ? 0.25 : 0.01);
      if (get("transform")?.scales.some(small)) return "transform";
      return get("scale")?.numbers.some((n) => small(n.unit === "%" ? n.value / 100 : n.value)) ? "scale" : null;
    }
    case "veil": {
      // Only for protected parts: on text these are effects.
      if (!strict) return null;
      if (filtersAway(get("filter")?.text ?? "")) return "filter";
      if (clipsAway(get("clip-path")?.text ?? "")) return "clip-path";
      // What a mask leaves depends on an image.
      return GROUPS.veil.slice(2).find((p) => { const t = get(p)?.text; return t !== undefined && t !== "none"; }) ?? null;
    }
    case "box":
      if (!clipped(get)) return null;
      return GROUPS.box.slice(0, 8).find((p) => {
        const n = first(get(p));
        return n && (n.value <= 0 || (strict && n.unit === "px" && n.value <= 1));
      }) ?? null;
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

/** By its names alone, without its `tests`. */
const partMatches = (p: SelectorPart, el: OutlineElement): boolean =>
  (p.tag === undefined || p.tag === el.tag) && (!p.root || el.parent < 0) && p.ids.every((id) => id === el.id) && p.classes.every((c) => el.classes.includes(c));

/** For each element, whether the selector matches it. One pass over the page: bit i means "matches the first i+1 parts". */
export function matchAll(parts: readonly SelectorPart[], elements: readonly OutlineElement[]): Uint8Array {
  const n = elements.length;
  const own = new Uint32Array(n);
  const around = new Uint32Array(n);
  const before = new Uint32Array(n);
  const out = new Uint8Array(n);
  const done = 1 << (parts.length - 1);
  const tests = parts.map((p) => p.tests?.map((t) => ({ not: t.not, hits: t.any.map((inner) => matchAll(inner, elements)) })));
  for (let e = 0; e < n; e++) {
    const el = elements[e]!;
    const up = el.parent < 0 ? 0 : around[el.parent]!;
    let bits = 0;
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i]!;
      if (i > 0) {
        const from =
          p.combinator === " " ? up
          : p.combinator === ">" ? (el.parent < 0 ? 0 : own[el.parent]!)
          : el.previous < 0 ? 0
          : p.combinator === "+" ? own[el.previous]! : before[el.previous]!;
        if (!(from & (1 << (i - 1)))) continue;
      }
      if (partMatches(p, el) && (tests[i]?.every((t) => t.hits.some((hit) => hit[e]) !== t.not) ?? true)) bits |= 1 << i;
    }
    own[e] = bits;
    around[e] = bits | up;
    before[e] = bits | (el.previous < 0 ? 0 : before[el.previous]!);
    if (bits & done) out[e] = 1;
  }
  return out;
}

/** The page's elements behind its root, which goes first: a rule for the root applies to everything. */
export interface PageElements {
  elements: readonly OutlineElement[];
  matches: (rule: StyleRule) => Uint8Array;
}
const pages = new WeakMap<readonly OutlineElement[], Map<string, PageElements>>();

/** Shared by the checks of one page, because matching all its selectors is most of their work. */
export function pageElements(outline: readonly OutlineElement[], scopeClass: string): PageElements {
  const known = pages.get(outline)?.get(scopeClass);
  if (known) return known;
  const root: OutlineElement = { tag: "div", classes: [scopeClass], parent: -1, previous: -1, text: false, hidden: false, behaviour: false, line: 0, column: 0 };
  const elements = [root, ...outline.map((el) => ({ ...el, parent: el.parent + 1, previous: el.previous < 0 ? -1 : el.previous + 1 }))];
  const names = new Set(elements.flatMap((el) => [...el.classes.map((c) => `.${c}`), ...(el.id ? [`#${el.id}`] : [])]));
  const nothing = new Uint8Array(elements.length);
  const onlyRoot = Uint8Array.from(elements, (_, e) => (e === 0 ? 1 : 0));
  const memo = new Map<string, Uint8Array>();
  const matches = (rule: StyleRule): Uint8Array => {
    if (rule.host) return onlyRoot;
    if (!rule.parts.every((p) => p.classes.every((c) => names.has(`.${c}`)) && p.ids.every((id) => names.has(`#${id}`)))) return nothing;
    const key = JSON.stringify(rule.parts);
    let m = memo.get(key);
    if (!m) memo.set(key, (m = matchAll(rule.parts, elements)));
    return m;
  };
  const page = { elements, matches };
  pages.set(outline, new Map([...(pages.get(outline) ?? []), [scopeClass, page]]));
  return page;
}

export interface HiddenFinding {
  /** `text`: a warning. `slot`: a protected part, an error. */
  kind: "text" | "slot";
  reason: string;
  line: number;
  column: number;
  /** Which element of the outline. */
  element: number;
  /** Line of the CSS that does it, when it is one. */
  cssLine?: number;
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

/** States that follow from an element's place in the HTML. */
const BY_PLACE = /^(?:(?:first|last|only)-(?:child|of-type)|nth-.+)$/;

/** Rules for the classes of a protected part that take it out of sight, also when nothing of it is drawn here. */
export function findPartRules<TContext>(css: StyleOutline, spec: PageSpec<TContext>): { reason: string; line: number }[] {
  const rules = css.rules.filter((r) => !r.print && !r.pseudo && !r.starting && !r.states.some((s) => PASSING.has(s)) && aimsAtPart(r, spec));
  const always = new Map<string, Look>();
  const add = (look: Look, rule: StyleRule): Look => {
    for (const [prop, value] of rule.declarations) look.set(prop, { value, line: rule.line, specificity: 0 });
    return look;
  };
  for (const rule of rules) {
    const key = JSON.stringify(rule.parts);
    if (!rule.state && !rule.screen) always.set(key, add(always.get(key) ?? new Map(), rule));
  }
  return rules.flatMap((rule) => {
    const look = add(new Map(always.get(JSON.stringify(rule.parts))), rule);
    const prop = WHOLE.map((g) => hides(g, look, true)).find((p) => p && rule.declarations.has(p));
    return prop ? [{ reason: `${prop}: ${written(look.get(prop)!.value)}`, line: rule.line }] : [];
  });
}

const WHOLE = ["display", "opacity", "place", "scale", "box", "veil"] as const;
const written = (value: StyleValue): string => [...value.words, ...value.numbers.map((n) => `${n.value}${n.unit}`)].join(" ");

/** Text visitors cannot see, and protected parts that styles or the elements around them hide. */
export function findHidden<TContext>(
  outline: readonly OutlineElement[],
  css: StyleOutline,
  spec: PageSpec<TContext>,
  scopeClass: string,
  inline: (style: string) => Map<string, StyleValue>,
): HiddenFinding[] {
  const { elements, matches } = pageElements(outline, scopeClass);
  const protectedAt = elements.flatMap((el, i) => (el.part || (el.slot !== undefined && spec.protectedSlotNames.has(el.slot)) ? [i] : []));
  if (!elements.some((el) => el.text) && protectedAt.length === 0) return [];

  // What each element looks like by the rules that always hold.
  const looks: Look[] = elements.map(() => new Map());
  const sometimes: StyleRule[] = [];
  for (const rule of css.rules) {
    if (rule.print || rule.pseudo || rule.starting) continue;
    if (rule.state || rule.screen) {
      sometimes.push(rule);
      continue;
    }
    const hit = matches(rule);
    for (let e = 0; e < hit.length; e++) {
      if (!hit[e]) continue;
      for (const [prop, value] of rule.declarations) {
        const now = looks[e]!.get(prop);
        if (!now || rule.specificity >= now.specificity) looks[e]!.set(prop, { value, line: rule.line, specificity: rule.specificity });
      }
    }
  }
  elements.forEach((el, e) => {
    if (el.style) for (const [prop, value] of inline(el.style)) looks[e]!.set(prop, { value, line: 0, specificity: Number.POSITIVE_INFINITY });
  });

  /** Whether a state, a screen size or an animation can undo this on the element; for a protected part (`strict`) only for good. */
  const broughtBack = (e: number, group: Group, strict: boolean): boolean => {
    const props: readonly string[] = GROUPS[group];
    const el = elements[e]!;
    const words = ["animation", "animation-name", "animation-fill-mode"].flatMap((p) => looks[e]!.get(p)?.value.words ?? []);
    for (const name of strict && !words.some((w) => w === "forwards" || w === "both" || w === "infinite") ? [] : words) {
      if (props.some((p) => css.keyframes.get(name)?.has(p))) return true;
    }
    return sometimes.some((rule) => {
      if (!props.some((p) => rule.declarations.has(p)) || !partMatches(rule.parts[rule.parts.length - 1]!, el)) return false;
      if (strict && rule.states.some((s) => PASSING.has(s))) return false;
      const then: Look = new Map(looks[e]);
      for (const [p, value] of rule.declarations) then.set(p, { value, line: rule.line, specificity: 0 });
      return hides(group, then, false) === null;
    });
  };

  const lines = new Map<string, number>();
  const cssLine = (reason: string) => { const line = lines.get(reason.replace(/, on some screens$/, "")); return line === undefined ? {} : { cssLine: line }; };
  const describe = (e: number, prop: string, from: Look): string => {
    const { value, line } = from.get(prop)!;
    const reason = `${prop}: ${written(value)}${line ? ` in line ${line} of the CSS` : ""}`;
    if (line) lines.set(reason, line);
    return reason;
  };

  /** Why the element itself, as styled, is not visible; null when it is. */
  const own = new Map<string, string | null>();
  const ownReason = (e: number, strict: boolean, groups: readonly Group[]): string | null => {
    const key = `${e}${strict}${groups.length}`;
    if (own.has(key)) return own.get(key)!;
    let reason: string | null = null;
    for (const group of groups) {
      const prop = hides(group, looks[e]!, strict);
      // A behaviour can undo what is not displayed or see-through, not text without a size or off the screen.
      if (!prop || ((group === "display" || group === "visibility" || group === "opacity" || group === "box") && elements[e]!.behaviour)) continue;
      if (broughtBack(e, group, strict)) continue;
      reason = describe(e, prop, looks[e]!);
      break;
    }
    own.set(key, reason);
    return reason;
  };

  /** Properties an element inside can set back; the nearest element that sets them decides. */
  const inherited = (e: number, group: "visibility" | "size", strict: boolean): string | null => {
    const prop = group === "size" ? "font-size" : "visibility";
    for (let i = e; i >= 0; i = elements[i]!.parent) {
      const value = looks[i]!.get(prop)?.value;
      if (!value) continue;
      if (hides(group, looks[i]!, strict)) return ownReason(i, strict, [group]);
      if (!(group === "size" && ["em", "%"].includes(first(value)?.unit ?? "")) && value.words[0] !== "inherit") return null;
    }
    return null;
  };

  const hiddenReason = (e: number, strict: boolean): string | null => {
    for (let i = e; i >= 0; i = elements[i]!.parent) {
      const reason = ownReason(i, strict, WHOLE);
      if (reason) return reason;
    }
    return inherited(e, "visibility", strict) ?? inherited(e, "size", strict);
  };

  const LAST = 10_000;
  /** Longest this look takes to run through its animation or transition, in ms. */
  const time = (look: Look, ...props: string[]): number => {
    const values = props.map((p) => look.get(p)?.value).filter((v) => v !== undefined);
    if (values.some((v) => v.words.includes("var") || v.words.includes("calc"))) return Number.POSITIVE_INFINITY;
    return values.flatMap((v) => v.numbers).reduce((sum, { value, unit }) => sum + (unit === "s" ? value * 1000 : unit === "ms" ? value : 0), 0);
  };
  /** Why an animation or transition around a protected part can keep it out of sight. A short fade in is fine. */
  const inTime = new Map<number, string | null>();
  const hiddenInTime = (e: number): string | null => {
    for (let i = e; i >= 0; i = elements[i]!.parent) {
      if (!inTime.has(i)) inTime.set(i, ownInTime(i));
      if (inTime.get(i)) return inTime.get(i)!;
    }
    return null;
  };
  const hiding = (declarations: Map<string, StyleValue>): boolean => {
    if (["color", "-webkit-text-fill-color"].some((p) => (parseColour(declarations.get(p)?.text ?? "")?.a ?? 1) < 0.5)) return true;
      const look: Look = new Map([...declarations].map(([p, value]) => [p, { value, line: 0, specificity: 0 }]));
      return ([...WHOLE, "visibility", "size"] as const).some((g) => hides(g, look, true) !== null || (g === "place" && hides(g, new Map([["position", { value: { numbers: [], words: ["relative"], scales: [] }, line: 0, specificity: 0 }], ...look]), true) !== null));
    };
  const hidingFrames = new Map([...css.frames].map(([name, frames]) => [name, frames.filter((f) => hiding(f.declarations))] as const).filter(([, frames]) => frames.length > 0));
  const hidingStarts = css.rules.filter((r) => r.starting && hiding(r.declarations));
  const animating = sometimes.filter((r) => TIMING.some((p) => r.declarations.has(p)));
  const ownInTime = (i: number): string | null => {
    if (hidingFrames.size > 0) {
      const settings = [looks[i]!, ...animating.filter((r) => matches(r)[i]).map((r): Look => new Map([...looks[i]!, ...[...r.declarations].map(([p, value]) => [p, { value, line: r.line, specificity: 0 }] as const)]))];
      for (const look of settings) {
        const words = ["animation", "animation-name", "animation-direction", "animation-iteration-count", "animation-play-state"].flatMap((p) => look.get(p)?.value.words ?? []);
        // The name may be in a variable: then it can be any of them.
        const known = words.some((w) => css.frames.has(w));
        if (!known && words.includes("var")) return `the animation ${[...hidingFrames.keys()][0]}`;
        for (const name of new Set(words)) {
          const frames = hidingFrames.get(name);
          if (!frames) continue;
          const stays = frames.some((f) => f.last) || words.some((w) => /^(?:infinite|reverse|alternate|alternate-reverse|paused)$/.test(w)) || look.has("animation-timeline") || time(look, "animation", "animation-duration", "animation-delay") > LAST;
          if (stays) return `the animation ${name}`;
        }
      }
    }
    if (hidingStarts.some((r) => matches(r)[i]) && time(looks[i]!, "transition", "transition-duration", "transition-delay") > LAST) return "a slow transition from @starting-style";
    return null;
  };

  const findings: HiddenFinding[] = [];

  const slotOf = (e: number) => elements[e]!.part?.slot ?? elements[e]!.slot!;
  const placeOf = (e: number) => elements[e]!.part?.at ?? -1 - e;
  const partial = sometimes.filter((r) => r.states.every((s) => BY_PLACE.test(s)) && [...WHOLE, "visibility" as const, "size" as const].some((g) => GROUPS[g].some((p) => r.declarations.has(p))));
  /** Hidden on some screens, or by a selector such as :last-child: a problem when that is so everywhere the part stands. */
  const hiddenSometimes = (e: number, rule: StyleRule): string | null => {
    const hit = matches(rule);
    for (let i = e; i >= 0; i = elements[i]!.parent) {
      if (!hit[i]) continue;
      const then: Look = new Map(looks[i]);
      for (const [p, value] of rule.declarations) if (rule.specificity >= (then.get(p)?.specificity ?? 0)) then.set(p, { value, line: rule.line, specificity: rule.specificity });
      const prop = [...WHOLE, "visibility" as const, "size" as const].map((g) => hides(g, then, true)).find((p) => p && rule.declarations.has(p) && then.get(p)!.value === rule.declarations.get(p));
      if (prop) return `${describe(i, prop, then)}${rule.screen ? ", on some screens" : ""}`;
    }
    return null;
  };

  const placements = new Map<string, Set<number>>();
  for (const e of protectedAt) placements.set(slotOf(e), (placements.get(slotOf(e)) ?? new Set()).add(placeOf(e)));
  const everywhere = new Map<number, string>();
  for (const rule of partial) {
    const reasons = protectedAt.flatMap((e) => { const reason = hiddenSometimes(e, rule); return reason ? [{ e, reason }] : []; });
    for (const { e, reason } of reasons) {
      const places = new Set(reasons.filter((r) => slotOf(r.e) === slotOf(e)).map((r) => placeOf(r.e)));
      if (places.size === placements.get(slotOf(e))!.size && !everywhere.has(e)) everywhere.set(e, reason);
    }
  }
  for (const e of protectedAt) {
    const el = elements[e]!;
    const reason = hiddenReason(e, true) ?? everywhere.get(e) ?? hiddenInTime(e);
    if (reason) findings.push({ kind: "slot", reason, line: el.line, column: el.column, element: e, ...cssLine(reason) });
  }

  /** The `hidden` attribute, unless a behaviour here or one that names the element may take it off. */
  const byAttribute = (e: number): boolean => {
    for (let i = e, hidden = false; i >= 0; i = elements[i]!.parent) {
      if (elements[i]!.behaviour) return false;
      hidden ||= elements[i]!.hidden;
      if (elements[i]!.parent < 0) return hidden;
    }
    return false;
  };
  elements.forEach((el, e) => {
    if (!el.text) return;
    const reason = byAttribute(e) ? "the hidden attribute" : hiddenReason(e, false);
    if (reason) findings.push({ kind: "text", reason, line: el.line, column: el.column, element: e, ...cssLine(reason) });
  });
  return findings;
}
