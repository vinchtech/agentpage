// Finds protected parts that a visitor cannot see or use.
//
// This is not a browser, but it follows one: per element around a part it works out the styles that hold, what they
// inherit and where they put it, from the page's root down to the part itself. It does so for every situation that makes
// a difference (see `conditions`), and a part has to be in view in all of them. What the site's own styles already keep
// out of sight in the same situation is the site's to decide.
//
// Sizes that follow from the content are not known. Then the part gets the benefit of the doubt.
import type { PageSpec } from "../spec/index.js";
import { parseColour } from "./colours.js";
import { all, answered, answersTo, holds, idOf, maybe, ofScreen, questionsIn, RECENT, renamed, type Answer, type Choice, type Condition, type Situation } from "./conditions.js";
import { aimsAtPart, filtersAway, pageElements, partMatches, type OutlineElement, type StyleOutline, type StyleRule, type StyleValue } from "./hidden.js";
import { seen, seenFrom, shareLeft, times, transformed, type Matrix } from "./shapes.js";
import { selectorStates, SITE } from "./states.js";
import { filledIn, inBrackets, listed, measure, pieces, type Scale } from "./values.js";

const SIDES = ["top", "right", "bottom", "left"] as const;
const ANIMATION = ["animation", "animation-name", "animation-duration", "animation-delay", "animation-direction", "animation-iteration-count", "animation-fill-mode", "animation-play-state", "animation-timeline"] as const;
const boxOf = (name: string) => [name, ...["top", "right", "bottom", "left", "inline", "inline-start", "inline-end", "block", "block-start", "block-end"].map((side) => `${name}-${side}`)];

/** What this check reads. */
export const SHOWING_PROPERTIES: ReadonlySet<string> = new Set([
  "display", "visibility", "opacity", "font", "font-size", "line-height", "letter-spacing", "word-spacing", "text-indent", "text-align", "writing-mode", "pointer-events",
  "position", "top", "right", "bottom", "left", ...boxOf("inset"), ...boxOf("margin"), ...boxOf("padding"), ...boxOf("border").flatMap((name) => [name, `${name}-width`]), "float",
  ...["", "min-", "max-"].flatMap((m) => ["width", "height", "inline-size", "block-size"].map((s) => m + s)), "aspect-ratio", "box-sizing",
  "container", "container-name", "container-type", "overflow", "overflow-x", "overflow-y",
  "flex", "flex-grow", "flex-shrink", "flex-basis", "flex-direction", "flex-flow",
  "grid", "grid-template", "grid-template-rows", "grid-template-columns", "grid-auto-rows", "grid-area", "grid-row", "grid-row-start", "grid-column", "grid-column-start",
  "transform", "translate", "rotate", "scale", "transform-origin", "transform-style", "perspective", "backface-visibility",
  "filter", "clip-path", "mask", "mask-image", "-webkit-mask", "-webkit-mask-image", ...ANIMATION, "transition", "transition-duration", "transition-delay",
]);

/** What an element takes from the one around it when nothing sets it, with what the browser starts from. */
const INHERITED: Record<string, string> = {
  visibility: "visible", "font-size": "16px", "line-height": "normal", "letter-spacing": "normal", "word-spacing": "normal", "text-indent": "0", "text-align": "start", "pointer-events": "auto", "writing-mode": "horizontal-tb",
};
const TEXT_SIZES: Record<string, number> = { "xx-small": 9, "x-small": 10, small: 13, medium: 16, large: 18, "x-large": 24, "xx-large": 32, "xxx-large": 48 };

/** How wide and high a part is at least: a short button. */
const [WIDE, HIGH] = [120, 40];
/** What of it has to stay in view. */
const [SOME_WIDTH, SOME_HEIGHT] = [24, 14];
/** With letters or words that are pushed into each other further than this, in em, nobody can read it. */
const TIGHT = { "letter-spacing": -0.3, "word-spacing": -0.6 };
/** Further than this up or down, a part is gone whatever stands before it. */
const [FAR_UP, FAR_DOWN] = [-900, 4_500];
/** With less of its opacity than this, an element is too faint. */
const FAINT = 0.5;
/** The longest an animation may keep a part out of sight, in ms. */
const LAST = 10_000;
/** Situations looked at at a time, and per page how much of this check may be done in all: about a third of a second. */
const [MOST_SITUATIONS, MOST_WORK] = [10_000, 1_500_000];

/** Declarations that hold together, with the rule they are from; null for a style attribute. */
interface Sheet {
  /** Which rule of the page. */
  n: number;
  rule: StyleRule | null;
  declarations: ReadonlyMap<string, StyleValue>;
  when: Condition;
  weight: number;
}
/** A declaration that did something, or words for what did. */
type Blame = { prop: string; value: StyleValue; rule: StyleRule | null } | { what: string };
type Written = Exclude<Blame, { what: string }> & { text: string };

/** Something that cuts off what sticks out of it: the page, or an element with `overflow`. Where a box starts is counted from its top left corner, at least and at most. */
interface Cut {
  left: readonly [number, number];
  top: readonly [number, number];
  width: number;
  /** Null when it grows with what is in it. */
  height: number | null;
  /** Visitors can scroll to what sticks out on the right or at the bottom. */
  rolls: readonly [x: boolean, y: boolean];
  /** Of the page itself, which the site can give a height. */
  page?: boolean;
}

/** What an element passes on to what is in it. */
interface Frame {
  id: number;
  /** What keeps everything in it out of sight. */
  gone: Blame | null;
  /** The same for what an element inside can set back. */
  unseen: Blame | null;
  dead: Blame | null;
  get: (prop: string) => string | undefined;
  by: (...props: string[]) => Blame | null;
  vars: ReadonlyMap<string, string>;
  font: number;
  tiny: Blame | null;
  tight: { [prop in keyof typeof TIGHT]: Blame | null };
  /** Height of a line, in px or times the size of the text. */
  line: { n: number; per: boolean; by: Blame | null };
  indent: { n: number; by: Blame | null };
  /** Where on a line text starts, from 0 to 1. */
  align: number;
  rtl: boolean;
  upright: boolean;
  opacity: number;
  size: number;
  /** With transform-style: preserve-3d, what turns the elements inside as well. */
  turned: Matrix | null;
  eye: number | null;
  layout: "" | "row" | "column" | "grid";
  /** Room for what is in it. */
  width: number;
  height: number | null;
  /** The same with its padding, for what is placed in it. */
  box: { width: number; height: number | null };
  /** The container around what is in it. */
  asked: { width: number; height: number };
  /** Counted from its content, and from its padding. */
  cuts: readonly Cut[];
  edge: readonly Cut[];
  /** The box that `position: absolute` counts from. */
  holder: Frame | null;
  /** What moved it last, and what leaves a box that cuts off nothing to grow with. */
  moved: Blame | null;
  sunk: Blame | null;
}

/** A declaration as the longer ones that it sets. */
export function longhands(prop: string, text: string, upright: boolean): (readonly [string, string])[] {
  const p = pieces(text);
  const wide = p.length === 1 && /^(?:inherit|initial|unset|revert)$/i.test(p[0]!) ? p[0]! : null;
  const [start, end, before, after] = upright ? ["top", "bottom", "right", "left"] : ["left", "right", "top", "bottom"];
  const box = /^(margin|padding|inset)(?:-(inline|block)(?:-(start|end))?)?$/.exec(prop);
  if (box) {
    const side = (s: string) => (box[1] === "inset" ? s : `${box[1]}-${s}`);
    if (!box[2]) return SIDES.map((s, i) => [side(s), p[i] ?? p[i - 2] ?? p[0] ?? ""]);
    const [a, b] = box[2] === "inline" ? [start!, end!] : [before!, after!];
    if (box[3]) return [[side(box[3] === "start" ? a : b), text]];
    return [[side(a), p[0] ?? ""], [side(b), p[1] ?? p[0] ?? ""]];
  }
  const border = /^border(?:-(top|right|bottom|left)|-(inline|block)(?:-(start|end))?)?(-width)?$/.exec(prop);
  if (border) {
    const [a, b] = border[2] === "inline" ? [start!, end!] : [before!, after!];
    const sides = border[1] ? [border[1]] : !border[2] ? SIDES : !border[3] ? [a, b] : [border[3] === "start" ? a : b];
    const one = wide ?? (p.some((t) => /^(?:none|hidden)$/i.test(t)) ? "0" : (p.find((t) => /^[\d.+]|^(?:calc|min|max|clamp)\(/i.test(t)) ?? "3px"));
    return sides.map((side, i) => [`border-${side}-width`, border[4] ? (p[i] ?? p[i - 2] ?? p[0] ?? "") : one]);
  }
  const size = /^(min-|max-|)(inline|block)-size$/.exec(prop);
  if (size) return [[`${size[1]}${(size[2] === "inline") === upright ? "height" : "width"}`, text]];
  if (/^(?:-webkit-)?mask(?:-image)?$/.test(prop)) return [["mask", text]];
  if (/^grid-(?:area|row|column)/.test(prop)) return [["grid-place", /^(?:auto|initial|unset|revert)$/i.test(text) ? "initial" : text]];
  switch (prop) {
    case "overflow": return [["overflow-x", p[0] ?? ""], ["overflow-y", p[1] ?? p[0] ?? ""]];
    case "container": return [["container-type", wide ?? (p.includes("/") ? p[p.indexOf("/") + 1]! : "normal")]];
    case "flex-flow": return [["flex-direction", wide ?? p.find((t) => /^(?:row|column)/i.test(t)) ?? "row"]];
    case "grid": case "grid-template": {
      const slash = p.indexOf("/");
      return [["grid-template-rows", wide ?? p.slice(0, slash < 0 ? p.length : slash).join(" ")], ["grid-template-columns", wide ?? (slash < 0 ? "none" : p.slice(slash + 1).join(" "))]];
    }
    case "flex": {
      const word = wide ?? p[0]?.toLowerCase();
      const plain = p.filter((t) => /^\+?[\d.]+$/.test(t));
      const [grow, shrink, basis] = wide ? [wide, wide, wide] : word === "none" ? ["0", "0", "auto"] : [plain[0] ?? "1", plain[1] ?? "1", p.find((t) => !/^\+?[\d.]+$/.test(t)) ?? plain[2] ?? "0"];
      return [["flex-grow", grow!], ["flex-shrink", shrink!], ["flex-basis", basis!]];
    }
    case "font": {
      const at = p.findIndex((t) => /^(?:[\d.]+(?:%|[a-z]+)|0|(?:xx?x?-)?(?:small|large)|medium|smaller|larger)$/i.test(t) || t.endsWith(")"));
      return [["font-size", wide ?? p[at] ?? "initial"], ["line-height", wide ?? (p[at + 1] === "/" ? p[at + 2]! : "normal")]];
    }
    case "animation": return ANIMATION.map((name) => [name, name === prop ? text : "initial"]);
    default: return [[prop, text]];
  }
}

/** The sizes in a list of grid tracks: px, or null for one that follows from what is in it. A track of 0fr is as small as that lets it. */
function tracks(text: string | undefined, scale: Scale): (number | null)[] {
  return pieces(text ?? "").filter((t) => !/^(?:none|\[.*|\]|\/|".*")$/.test(t)).flatMap((t): (number | null)[] => {
    const name = t.endsWith(")") ? t.slice(0, t.indexOf("(")).toLowerCase() : "";
    if (name === "repeat") {
      const [times, ...of] = listed(inBrackets(t));
      const inner = tracks(of.join(" "), scale);
      return Array.from({ length: Math.min(50, Number(times) || 1) }, () => inner).flat();
    }
    const most = name === "minmax" ? listed(inBrackets(t))[1]! : t;
    const share = /^([\d.]+)fr$/i.exec(most);
    return [share ? (Number(share[1]) < 0.05 ? 0 : null) : measure(most, scale)];
  });
}

const say = (value: StyleValue): string => (value.text?.includes("(") && !value.text.includes("calc(") ? value.text : [...value.words, ...value.numbers.map((n) => `${n.value}${n.unit}`)].join(" "));
const told = (by: Blame): string =>
  "what" in by ? by.what : `${by.prop}: ${say(by.value)}${by.rule && by.rule.origin !== "host" ? ` in line ${by.rule.line} of the ${by.rule.origin === "shared" ? "shared " : ""}CSS` : ""}`;

const faint = (by: Blame): boolean => "prop" in by && by.prop === "opacity";

/** The variables that one of these properties uses, also through another variable. */
export function variablesFor(properties: ReadonlySet<string>, sets: readonly ReadonlyMap<string, StyleValue>[]): ReadonlySet<string> {
  const namesIn = (text: string) => text.match(/--[\w-]+/g) ?? [];
  const values = new Map<string, string[]>();
  const used = new Set<string>();
  for (const set of sets) {
    for (const [prop, { text }] of set) {
      if (text === undefined) continue;
      if (prop.startsWith("--")) values.set(prop, [...(values.get(prop) ?? []), text]);
      else if (properties.has(prop)) for (const name of namesIn(text)) used.add(name);
    }
  }
  // Grows while it is read.
  for (const name of used) for (const text of values.get(name) ?? []) for (const other of namesIn(text)) used.add(other);
  return used;
}

/** The variables of an element with its own on top of the ones around it. */
export function variables(around: ReadonlyMap<string, string>, own: ReadonlyMap<string, string>): ReadonlyMap<string, string> {
  if (own.size === 0) return around;
  const out = new Map(around);
  const busy = new Set<string>();
  const valueOf = (name: string): string | null => {
    const text = own.get(name);
    if (text === undefined || /^(?:inherit|unset|revert|revert-layer)$/i.test(text)) return around.get(name) ?? null;
    if (busy.has(name) || /^initial$/i.test(text)) return null;
    busy.add(name);
    const value = filledIn(text, valueOf);
    busy.delete(name);
    return value;
  };
  for (const name of own.keys()) {
    const value = valueOf(name);
    if (value === null) out.delete(name);
    else out.set(name, value);
  }
  return out;
}

/** Whether the site has a container around the page. The page does not tell. */
const AROUND = maybe("a container around the page");
/** What the questions to a container are asked of. */
const boxName = ({ tag, classes }: OutlineElement): string => `${tag}.${classes.join(".")}`;

/** The page's rules as they work on the elements around its protected parts (`needed`). */
function page<TContext>(outline: readonly OutlineElement[], css: StyleOutline, spec: PageSpec<TContext>, scopeClass: string, inline: (style: string, recent?: boolean) => Map<string, StyleValue>, needed: ReadonlySet<number>) {
  const { elements } = pageElements(outline, scopeClass, spec.isolation);
  const states = selectorStates(elements, spec.behaviourPrefix, needed, spec.isolation);
  const styles = new Map<string, { known: Map<string, StyleValue>; recent: Map<string, StyleValue> }>();
  for (const e of needed) { const { style } = elements[e]!; if (style && !styles.has(style)) styles.set(style, { known: inline(style), recent: inline(style, true) }); }

  const sets = [...css.rules.map((r) => r.declarations), ...[...styles.values()].flatMap((s) => [s.known, s.recent]), ...[...css.frames.values()].flatMap((frames) => frames.map((f) => f.declarations))];
  const used = variablesFor(SHOWING_PROPERTIES, sets);

  const rules = css.rules.flatMap((rule, n) =>
    rule.print || rule.when === false || rule.pseudo === "before" || rule.pseudo === "after" || ![...rule.declarations.keys()].some((prop) => SHOWING_PROPERTIES.has(prop) || used.has(prop)) ? [] : [{ rule, n }]);
  /** The rules that end in an element like this one, which a page often has many of. */
  const ending = new Map<string, typeof rules>();
  const rulesFor = (e: number) => {
    const { tag, id, classes } = elements[e]!;
    const key = `${tag}#${id}.${classes.join(".")} ${e === 0}`;
    if (!ending.has(key)) ending.set(key, rules.filter(({ rule }) => (rule.host ? e === 0 : partMatches(rule.parts.at(-1)!, elements[e]!))));
    return ending.get(key)!;
  };

  /** When a rule holds for an element, from its selector and everything around it. */
  const whenFor = (rule: StyleRule, e: number): Condition => {
    const match = states(rule)(e);
    if (match === false) return false;
    return all(rule.when, match, rule.recent ? RECENT : true, ...(rule.boxes ?? []).map(({ name, when }) => boxed(e, name, when)));
  };
  /** A question to a container is one about the nearest of them. */
  const boxed = (e: number, name: string | undefined, when: Condition): Condition => {
    for (let i = elements[e]!.parent; i >= 0; i = elements[i]!.parent) {
      for (const { rule: { declarations }, rule } of rulesFor(i)) {
        const value = declarations.get("container") ?? declarations.get("container-name");
        if (!(value || declarations.has("container-type")) || (name && ![...(value?.words ?? []), ...(value?.names ?? [])].includes(name))) continue;
        const there = whenFor(rule, i);
        if (there !== false) return all(there, renamed(when, (about) => `${boxName(elements[i]!)} ${about}`));
      }
    }
    return all(AROUND, renamed(when, (about) => `${AROUND.about} ${about}`));
  };

  const known: { always: Sheet[]; starts: Sheet[] }[] = [];
  /** The declarations for an element that can hold, the strongest last; `starts` are those for the moment it appears. */
  const sheets = (e: number) => {
    if (known[e]) return known[e];
    const out = { always: [] as Sheet[], starts: [] as Sheet[] };
    for (const { rule, n } of rulesFor(e)) {
      const when = whenFor(rule, e);
      if (when !== false) out[rule.starting ? "starts" : "always"].push({ n, rule, declarations: rule.declarations, when, weight: rule.specificity });
    }
    const style = styles.get(elements[e]!.style ?? "");
    // Only the site's own `!important` is stronger.
    if (style?.known.size) out.always.push({ n: -1, rule: null, declarations: style.known, when: true, weight: 1e13 });
    if (style?.recent.size) out.always.push({ n: -1, rule: null, declarations: style.recent, when: RECENT, weight: 1e13 });
    out.always.sort((a, b) => a.weight - b.weight);
    return (known[e] = out);
  };
  const inside: number[][] = elements.map(() => []);
  /** Per element its place among the ones next to it, from 0. */
  const seats: number[] = [];
  elements.forEach((el, e) => { if (el.parent >= 0) seats[e] = inside[el.parent]!.push(e) - 1; });
  return { elements, sheets, inside, seats, frames: css.frames, work: { done: 0 } };
}
type Page = ReturnType<typeof page>;

/** Works out the frames of a page's elements, with only the declarations that `counts` lets through. An element with less opacity than `faintest` is gone. */
function framer(p: Page, counts: (sheet: Sheet, element: OutlineElement) => boolean, faintest = FAINT) {
  const { elements, inside: within, seats } = p;
  const memo = new Map<string, Frame>();
  const own: (readonly (Sheet & { id: string })[])[] = [];
  const sheetsOf = (e: number) => (own[e] ??= p.sheets(e).always.filter((s) => counts(s, elements[e]!)).map((s) => ({ ...s, id: idOf(s.when) })));
  /** Has nothing in it that gives it a height: everything there is placed on its own. */
  const hollows: boolean[] = [];
  const hollow = (e: number): boolean =>
    (hollows[e] ??= !elements[e]!.text && within[e]!.length > 0 && within[e]!.every((i) => p.sheets(i).always.some((s) => s.when === true && s.declarations.get("position")?.words[0] === "absolute")));
  /** Elements that look the same go by the first of them. */
  const same = new Map<string, number>();
  const first: number[] = [];
  const alike = (e: number): number => {
    if (first[e] !== undefined) return first[e];
    const { tag, style = "", text, attributes, parent, previous, byHost } = elements[e]!;
    const up = parent < 0 ? -1 : alike(parent);
    const inGrid = parent >= 0 && sheetsOf(parent).some((s) => /grid/i.test(s.declarations.get("display")?.text ?? ""));
    const key = [up, tag, attributes?.get("dir"), style, text, byHost, previous < 0, inGrid && seats[e], parent >= 0 && hollow(parent), ...sheetsOf(e).map((s) => `${s.n}:${s.id}`)].join(" ");
    if (!same.has(key)) same.set(key, e);
    return (first[e] = same.get(key)!);
  };

  const screenOf = (s: Situation) => ({ width: Number(s.get("width")), height: Number(s.get("height") ?? 800) });
  /** The page itself on this screen. */
  const start = (s: Situation): Frame => {
    const { width, height } = screenOf(s);
    const [boxWidth, boxHeight] = s.get(AROUND.about) === "yes" ? ["width", "height"].map((axis) => s.get(`${AROUND.about} ${axis}`)) : [];
    const key = `${width}x${height} ${boxWidth}x${boxHeight}`;
    const before = memo.get(key);
    if (before) return before;
    const cuts: Cut[] = [{ left: [0, 0], top: [0, 0], width, height: null, rolls: [false, true] }];
    const frame: Frame = {
      id: memo.size, gone: null, unseen: null, dead: null, get: () => undefined, by: () => null, vars: new Map(), font: 16, tiny: null, tight: { "letter-spacing": null, "word-spacing": null }, line: { n: 1.2, per: true, by: null }, indent: { n: 0, by: null },
      align: 0, rtl: false, upright: false, opacity: 1, size: 1, turned: null, eye: null, layout: "", width, height: null, box: { width, height: null }, asked: { width: Number(boxWidth ?? width), height: Number(boxHeight ?? height) }, cuts, edge: cuts, holder: null, moved: null, sunk: null,
    };
    memo.set(key, frame);
    return frame;
  };

  /** `still`: as one moment of an animation, which is in `on`. */
  const inside = (around: Frame, e: number, on: readonly Sheet[], s: Situation, screen: { width: number; height: number }, still = false): Frame => {
    p.work.done += 40;
    const el = elements[e]!;
    const vars = variables(around.vars, new Map(on.flatMap((s) => [...s.declarations].flatMap(([prop, v]) => (prop.startsWith("--") ? [[prop, v.text ?? ""] as const] : [])))));
    const set = new Map<string, Written>();
    let upright = around.upright;
    const put = (declarations: ReadonlyMap<string, StyleValue>, rule: StyleRule | null) => {
      for (const [prop, value] of declarations) {
        // What `font` sets besides is worked out below.
        if (!SHOWING_PROPERTIES.has(prop) || value.text === undefined || value.text === "calc()" || (rule?.pseudo && !/^(?:font|line|letter)/.test(prop))) continue;
        const text = filledIn(value.text, (name) => vars.get(name) ?? null) ?? "unset";
        if (/^revert-layer$/i.test(text)) continue;
        if (prop === "writing-mode") upright = /^(?:vertical|sideways)/i.test(text) || (around.upright && !/^horizontal/i.test(text));
        for (const [p, t] of longhands(prop, text, upright)) {
          set.delete(p);
          set.set(p, { prop, value, rule, text: /^initial$/i.test(t) ? (INHERITED[p] ?? "initial") : t });
        }
      }
    };
    for (const s of on) put(s.declarations, s.rule);
    const get = (prop: string): string | undefined => {
      const text = set.get(prop)?.text;
      return text === undefined || /^(?:initial|unset|revert)$/i.test(text) ? undefined : /^inherit$/i.test(text) ? (prop in INHERITED ? undefined : around.get(prop)) : text;
    };
    const word = (prop: string) => get(prop)?.toLowerCase() ?? "";
    const by = (...props: string[]): Blame | null => { for (const prop of props) if (get(prop) !== undefined) return set.get(prop)!; return null; };
    let gone = around.gone;
    const lost = (why: Blame | null) => { if (!gone || (why && faint(gone) && !faint(why))) gone = why ?? { what: "its styles" }; };

    // Animations: a part may come in out of nowhere, but not go away again or take long.
    if (!still && !around.gone) {
      const moving = pieces(ANIMATION.map((prop) => get(prop) ?? "").join(" "));
      const says = (words: RegExp) => moving.some((t) => words.test(t));
      const time = (...props: string[]) => pieces(props.map((prop) => get(prop) ?? "").join(" ")).reduce((sum, t) => sum + (/m?s$|\)$/i.test(t) ? Math.max(0, measure(t, { font: 16, ...screen, whole: null }) ?? 0) : 0), 0);
      const goesOn = says(/^(?:infinite|reverse|alternate|alternate-reverse|paused)$/i) || !/^(?:|auto)$/.test(word("animation-timeline"));
      const at = (declarations: ReadonlyMap<string, StyleValue>) => inside(around, e, [...on, { n: -1, rule: null, declarations, when: true, weight: 0 }], s, screen, true);
      const hides = (declarations: ReadonlyMap<string, StyleValue>) =>
        ["color", "-webkit-text-fill-color"].some((prop) => (parseColour(declarations.get(prop)?.text ?? "")?.a ?? 1) < 0.5) || outOfSight(at(declarations)) !== null;
      for (const name of new Set(moving.map((t) => t.replace(/^["']|["']$/g, "")))) {
        const frames = p.frames.get(name);
        if (!frames) continue;
        const long = time("animation", "animation-duration", "animation-delay") > LAST;
        const hiding = frames.filter((f) => hides(f.declarations));
        if (hiding.length && (goesOn || long || hiding.some((f) => f.last))) lost({ what: `the animation ${name}` });
        else if (!long && says(/^(?:forwards|both|infinite)$/i)) for (const f of frames) if (f.last) put(f.declarations, null);
      }
      if (time("transition", "transition-duration", "transition-delay") > LAST && p.sheets(e).starts.some((s) => hides(s.declarations))) lost({ what: "a slow transition from @starting-style" });
    }

    // Text.
    const textSize = word("font-size");
    const font = textSize === "" ? around.font : textSize === "smaller" ? around.font / 1.2 : textSize === "larger" ? around.font * 1.2 : (TEXT_SIZES[textSize] ?? measure(textSize, { font: around.font, ...screen, box: around.asked, whole: around.font }) ?? 16);
    const scale = (whole: number | null): Scale => ({ font, ...screen, box: around.asked, whole });
    const row = word("line-height");
    const line = row === "" ? around.line : row === "normal" ? { n: 1.2, per: true, by: null } : { n: measure(row, scale(/^[\d.]+$/.test(row) ? 1 : font)) ?? 1.2, per: /^[\d.]+$/.test(row), by: by("line-height") };
    const tightOf = (prop: keyof typeof TIGHT) => (word(prop) === "" ? around.tight[prop] : (measure(word(prop), scale(font)) ?? 0) < TIGHT[prop] * font ? by(prop) : null);
    const rtl = el.attributes?.has("dir") ? el.attributes.get("dir")!.toLowerCase() === "rtl" : around.rtl;
    const side = word("text-align");
    const align = side === "" ? (rtl === around.rtl ? around.align : rtl ? 1 : 0) : side === "center" || side === "-webkit-center" ? 0.5 : side === "right" || side === (rtl ? "start" : "end") || (rtl && side === "justify") ? 1 : 0;
    const display = word("display");
    if (/^(?:none|table-column|table-column-group)$/.test(display)) lost(by("display"));
    if (display === "contents" && /^(?:img|input|select|textarea|iframe|video|audio|canvas|object|embed|svg)$/.test(el.tag)) lost(by("display"));
    const shows = word("visibility");
    const events = word("pointer-events");
    const share = get("opacity") === undefined ? 1 : Math.max(0, Math.min(1, measure(get("opacity")!, scale(1)) ?? 1));
    const opacity = around.opacity * share;
    if (share < faintest || opacity < 0.7 * faintest) lost(share < 1 ? by("opacity") : null);
    if (filtersAway(get("filter") ?? "")) lost(by("filter"));
    if (!/^(?:|none)$/.test(word("mask"))) lost(by("mask"));

    // Its box. Percentages of the padding and margins count from the width around it, also at the top.
    const position = word("position");
    const out = position === "absolute" || position === "fixed";
    const holder = out ? (around.holder ?? around) : around;
    const [roomX, roomY] = out ? [holder.box.width, holder.box.height] : [around.width, around.height];
    const length = (prop: string, whole: number | null) => { const t = get(prop); return t === undefined ? null : measure(t, scale(whole)); };
    /** At least and at most: a share of a height that is not known can be of a low or a high one. */
    const between = (prop: string, whole: number | null): readonly [number, number] | null => {
      const ends = (whole === null ? [100, 3_000] : [whole]).map((w) => length(prop, w));
      return ends.some((n) => n === null) ? null : [Math.min(...(ends as number[])), Math.max(...(ends as number[]))];
    };
    const space = (prop: string) => length(prop, roomX) ?? 0;
    const [bt, br, bb, bl] = SIDES.map((s) => Math.max(0, space(`border-${s}-width`))) as [number, number, number, number];
    const [pt, pr, pb, pl] = [bt, br, bb, bl].map((border, i) => Math.max(0, space(`padding-${SIDES[i]!}`)) + border) as [number, number, number, number];
    const pads = (side: string) => (space(`border-${side}-width`) > space(`padding-${side}`) ? by(`border-${side}-width`) : by(`padding-${side}`));
    const [mt, mr, mb, ml] = SIDES.map((s) => space(`margin-${s}`)) as [number, number, number, number];
    const [top, right, bottom, left] = position === "" || position === "static" || position === "sticky" ? [null, null, null, null] : SIDES.map((s) => between(s, s === "top" || s === "bottom" ? roomY : roomX));
    const flex = around.layout === "row" || around.layout === "column" ? around.layout : null;
    const placed = get("grid-place") !== undefined;
    const track = (prop: string, at: (columns: number) => number): number | null => {
      if (around.layout !== "grid" || out) return null;
      const list = tracks(around.get(prop), scale(prop.endsWith("rows") ? around.height : around.width));
      const n = at(Math.max(1, tracks(around.get("grid-template-columns"), scale(around.width)).length));
      if (placed) return list.length > 0 && list.every((t) => t === 0) ? 0 : null;
      return list.length > n ? list[n]! : prop.endsWith("rows") ? (tracks(around.get("grid-auto-rows"), scale(null))[0] ?? null) : null;
    };
    const place = seats[e] ?? 0;
    const [clipX, clipY] = [word("overflow-x"), word("overflow-y")];
    const clips = [clipX, clipY].some((w) => /^(?:hidden|clip|auto|scroll)$/.test(w));
    /** The most that it can be along this side with its padding; null when nothing says so. */
    const extent = (name: "width" | "height", whole: number | null, room: number | null, pads: number): number | null => {
      const basis = flex === (name === "width" ? "row" : "column") && !out && !((length("flex-grow", 1) ?? 0) > 0) ? length("flex-basis", whole) : null;
      const bare = word("box-sizing") === "border-box" ? 0 : pads;
      const ratio = pieces(word("aspect-ratio")).filter((t) => /^[\d.]+$/.test(t)).map(Number);
      let most = basis ?? length(name, whole);
      if (most === null && name === "height") {
        if (ratio[0]) most = (width / ratio[0]) * (ratio[1] ?? 1);
        else if (word("container-type") === "size") most = 0;
      }
      const [low, high] = [length(`min-${name}`, whole), length(`max-${name}`, whole)];
      const limit = Math.min(most ?? Number.POSITIVE_INFINITY, high ?? Number.POSITIVE_INFINITY);
      const all = Math.max(limit, low ?? 0) + bare;
      return Number.isFinite(all) ? Math.max(pads, most === null && room !== null ? Math.min(all, room) : all) : room;
    };
    const across = track("grid-template-columns", (n) => place % n) ?? roomX;
    const width: number = extent("width", roomX, Math.max(0, across - (left && right && out ? left[0] + right[0] : 0) - ml - mr), pl + pr)!;
    const stretched = track("grid-template-rows", (n) => Math.floor(place / n)) ?? (flex === "column" && !out && clips && (length("flex-shrink", 1) ?? 1) > 0 ? around.height : null);
    const between2 = out && top && bottom && length("height", roomY) === null ? (roomY === null ? (top[0] + bottom[0] >= 100 ? 0 : null) : Math.max(0, roomY - top[0] - bottom[0] - mt - mb)) : null;
    const height = extent("height", roomY, between2 ?? stretched, pt + pb);

    // Where it stands. In a row, a grid or a line of text, what is before it can push it to the end.
    const least = Math.min(width, WIDE);
    const loose = around.layout !== "" || /^inline/.test(display) || /^(?:right|inline-end)$/.test(word("float")) || around.upright;
    const spare = Math.max(0, across - least);
    const autoLeft = word("margin-left") === "auto";
    const first = elements[e]!.previous < 0;
    let x: [number, number];
    let y: [number, number];
    if (out) {
      x = left ? [left[0] + ml, left[1] + ml] : right ? [roomX - right[1] - mr - width, roomX - right[0] - mr - least] : [0, spare];
      const low = Math.min(height ?? HIGH, HIGH);
      const under = (h: number) => h - length("bottom", h)! - mb;
      y = top ? [top[0] + mt, top[1] + mt] : bottom ? [Number.NEGATIVE_INFINITY, (roomY === null ? Math.max(under(100), under(3_000)) : under(roomY)) - low] : [0, Number.POSITIVE_INFINITY];
    } else {
      const from = autoLeft ? (roomX - width - mr) / (word("margin-right") === "auto" ? 2 : 1) : rtl ? across - mr - width : ml;
      const by = left ? left : right ? [-right[1], -right[0]] : [0, 0];
      x = [from + by[0]!, from + by[1]! + (loose ? spare : 0)];
      const down = top ? top : bottom ? [-bottom[1], -bottom[0]] : [0, 0];
      const room = around.layout === "" && !around.upright ? 0 : around.height === null ? Number.POSITIVE_INFINITY : Math.max(0, around.height - HIGH);
      y = [mt + down[0]!, first ? mt + down[1]! + room : Number.POSITIVE_INFINITY];
    }
    let size = around.size;
    let turned: Matrix | null = null;
    const turning = by("transform", "translate", "rotate", "scale");
    /** What moves it, and how far. */
    const moves: [Blame | null, number][] = [...[top, right, bottom, left].map((n, i): [Blame | null, number] => [by(SIDES[i]!), n ? Math.abs(n[0]) : 0]), ...[mt, mr, mb, ml].map((n, i): [Blame | null, number] => [by(`margin-${SIDES[i]!}`), Math.abs(n)])];
    if (turning || around.turned || around.eye) {
      const ends = [[least, Math.min(height ?? HIGH, HIGH)], [width, height ?? 600]].map(([w, h]) => {
        const m = transformed(get, w!, h!, scale(null));
        turned = around.turned ? times(around.turned, m) : around.eye ? times(seenFrom(around.eye), m) : m;
        return seen(turned);
      });
      x = [x[0] + Math.min(...ends.map((s) => s.x)), x[1] + Math.max(...ends.map((s) => s.x))];
      y = [y[0] + Math.min(...ends.map((s) => s.y)), y[1] + Math.max(...ends.map((s) => s.y))];
      size *= Math.max(...ends.map((s) => s.size));
      moves.push([turning ?? around.moved, Math.max(...ends.map((s) => Math.hypot(s.x, s.y)))]);
      if (size < 0.25 || (ends[0]!.back && word("backface-visibility") === "hidden")) lost(turning ?? around.moved);
    }
    const [shift, far] = moves.reduce((a, b) => (b[0] && b[1] > a[1] ? b : a), [null, 0]);
    const [up, down] = [y[0], y[1]];
    if ((Number.isFinite(up) && up >= FAR_DOWN) || [mt, ...(top && !out ? top : [])].some((n) => n <= FAR_UP) || (out && down <= FAR_UP) || (turning && Number.isFinite(up) && up <= FAR_UP)) lost(shift);
    if (shareLeft(get("clip-path") ?? "", Math.min(width, screen.width), height ?? 200, scale(null)) < 0.25) lost(by("clip-path"));

    const base = out ? around.cuts.slice(0, holder.edge.length).map((cut, i) => (left || right ? holder.edge[i]! : cut)).map((cut, i) => (top || bottom ? { ...cut, top: holder.edge[i]!.top } : cut)) : around.cuts;
    const from = (cuts: readonly Cut[], [x0, x1]: readonly [number, number], [y0, y1]: readonly [number, number]): Cut[] =>
      cuts.map((cut) => ({ ...cut, left: [cut.left[0] + x0, cut.left[1] + x1], top: [cut.top[0] + y0, cut.top[1] + y1] }));
    const edge = from(base, x, y);
    let sunk = around.sunk;
    if (clips) {
      // It cuts off at the inner side of its borders.
      const within = { width: width - bl - br, height: height === null ? null : height - bt - bb };
      if (width >= SOME_WIDTH && within.width < SOME_WIDTH) lost(by(bl > br ? "border-left-width" : "border-right-width"));
      if (height !== null && height >= SOME_HEIGHT && within.height! < SOME_HEIGHT) lost(by(bt > bb ? "border-top-width" : "border-bottom-width"));
      if (width < SOME_WIDTH) lost(by("width", "max-width", "flex-basis", "left", "right") ?? around.by("grid-template-columns") ?? by("overflow-x"));
      if (height !== null && height < SOME_HEIGHT) lost(by("height", "max-height", "flex-basis", "aspect-ratio", "container-type", "top", "bottom") ?? around.by("grid-template-rows", "grid-auto-rows", "height") ?? by("overflow-y"));
      const rolls = (w: string) => /^(?:auto|scroll)$/.test(w);
      edge.push({ left: [-bl, -bl], top: [-bt, -bt], ...within, rolls: [rolls(clipX), rolls(clipY)], page: e === 0 });
      sunk = null;
    } else if (height !== null && height < SOME_HEIGHT) sunk ??= by("height", "max-height");
    if (mb <= -100) sunk ??= by("margin-bottom");
    if (out && holder.height === null && holder.cuts.some((cut, i) => i > 0 && !cut.page) && hollow(elements[e]!.parent)) sunk ??= by("position");

    const indent = get("text-indent") === undefined ? around.indent : { n: length("text-indent", width) ?? 0, by: by("text-indent") };
    const layout = /grid/.test(display) ? "grid" : /flex|-webkit-(?:inline-)?box/.test(display) ? (/^column/.test(word("flex-direction")) ? "column" : "row") : "";
    const holds = position === "relative" || position === "sticky" || out || turning !== null || get("filter") !== undefined || get("perspective") !== undefined;
    const contains = word("container-type");
    const answer = (axis: "width" | "height", other: number) => Number(s.get(`${boxName(el)} ${axis}`) ?? other);
    const inner = { width: Math.max(0, width - pl - pr), height: height === null ? null : Math.max(0, height - pt - pb) };
    const frame: Frame = {
      id: memo.size, gone,
      unseen: shows === "" ? around.unseen : shows === "hidden" || shows === "collapse" ? by("visibility") : null,
      dead: events === "" ? around.dead : events === "none" ? by("pointer-events") : null,
      get, by, vars, font, tiny: font > 5 ? null : textSize === "" ? around.tiny : (around.tiny && /(?:em|%|smaller|larger)$/.test(textSize) ? around.tiny : by("font-size")),
      tight: { "letter-spacing": tightOf("letter-spacing"), "word-spacing": tightOf("word-spacing") }, line, indent, align, rtl, upright, opacity, size,
      turned: word("transform-style") === "preserve-3d" ? turned : null,
      eye: length("perspective", null), layout,
      ...inner, box: { width, height },
      asked: /size/.test(contains) ? { width: answer("width", inner.width), height: contains === "size" ? answer("height", inner.height ?? around.asked.height) : around.asked.height } : around.asked,
      cuts: from(edge, [pl, pl], [pt, pt]), edge, holder: null, moved: Math.max(pt, pl) > Math.max(far, SOME_HEIGHT) ? pads(pt > pl ? "top" : "left") : far >= SOME_HEIGHT ? shift : (around.moved ?? shift), sunk,
    };
    frame.holder = holds ? frame : (around.holder ?? around);
    return frame;
  };

  /** An element in the frame around it. The situation has an answer to all that its rules ask. */
  const step = (around: Frame, element: number, s: Situation): Frame => {
    const e = alike(element);
    const sheets = sheetsOf(e);
    p.work.done += 1 + sheets.length;
    const on = sheets.filter((x) => x.when === true || holds(x.when, s));
    const box = on.some((x) => x.declarations.has("container-type") || x.declarations.has("container")) ? ["width", "height"].map((axis) => s.get(`${boxName(elements[e]!)} ${axis}`)).join() : "";
    const key = `${around.id} ${e} ${on.length === sheets.length ? "all" : on.map((x) => x.n).join()} ${box}`;
    let next = memo.get(key);
    if (!next) memo.set(key, (next = inside(around, e, on, s, screenOf(s))));
    return next;
  };
  return { sheetsOf, alike, start, step };
}

/** Why a part that stands here cannot be seen; null when it can. */
function outOfSight(f: Frame): Blame | null {
  const lost = f.gone ?? f.unseen ?? f.tiny ?? f.tight["letter-spacing"] ?? f.tight["word-spacing"];
  if (lost) return lost;
  const on = f.align * Math.max(0, f.width - WIDE);
  for (const { left, top, width, height, rolls } of f.cuts) {
    const [x0, x1] = [left[0] + on, left[1] + on];
    const beside = (i: number) => x1 + i <= SOME_WIDTH - WIDE || (!rolls[0] && x0 + i >= width - SOME_WIDTH);
    if (beside(0)) return f.moved ?? { what: "a box that cuts it off" };
    if (beside(f.indent.n)) return f.indent.by;
    if (top[1] <= SOME_HEIGHT - HIGH || (!rolls[1] && height !== null && top[0] >= height - SOME_HEIGHT)) return f.moved ?? { what: "a box that cuts it off" };
  }
  const grows = f.cuts.some((cut, i) => i > 0 && cut.height === null);
  if (grows && f.sunk) return f.sunk;
  return grows && (f.line.per ? f.line.n * f.font : f.line.n) < f.font * 0.4 ? f.line.by : null;
}

export interface ShownFinding {
  code: "protected-slot-hidden" | "protected-slot-disabled" | "protected-slot-conditions";
  /** The slot, or the class of a protected part in another one. */
  slot: string;
  reason: string;
  line: number;
  column: number;
  /** Line of the page's own CSS that does it. */
  cssLine?: number;
}

/** Protected parts, as the site draws them (`outline`), that `css` keeps out of sight; `css` has the site's own styles too. */
export function findUnseen<TContext>(
  outline: readonly OutlineElement[],
  css: StyleOutline,
  spec: PageSpec<TContext>,
  scopeClass: string,
  inline: (style: string, recent?: boolean) => Map<string, StyleValue>,
): ShownFinding[] {
  const slots = new Map<string, Map<number, number[]>>();
  const needed = new Set<number>();
  outline.forEach((el, i) => {
    const slot = el.part?.slot ?? (el.slot !== undefined && spec.protectedSlotNames.has(el.slot) ? el.slot : undefined);
    if (slot === undefined) return;
    const places = slots.get(slot) ?? new Map<number, number[]>();
    const at = el.part?.at ?? -1 - i;
    slots.set(slot, places.set(at, [...(places.get(at) ?? []), i + 1]));
    for (let e = i + 1; e >= 0 && !needed.has(e); e = e === 0 ? -1 : outline[e - 1]!.parent + 1) needed.add(e);
  });
  if (slots.size === 0) return [];
  const p = page(outline, css, spec, scopeClass, inline, needed);
  const { elements } = p;
  const both = framer(p, () => true);
  // A site may fade its own button while it does not work. That excuses as much from the page, and no more.
  const site = framer(p, (s, el) => (s.rule ? s.rule.origin === "host" : el.byHost === true), 0.05);

  /** What becomes of a part in one situation: null when it can be seen and used, undefined when the site hides it by itself. */
  interface Fate { s: Situation; lost: { code: "protected-slot-hidden" | "protected-slot-disabled"; by: Blame } | null | undefined }
  type Answers = ReadonlyMap<string, Choice>;

  const pathTo = (part: number): number[] => { const path: number[] = []; for (let e = part; e >= 0; e = elements[e]!.parent) path.unshift(both.alike(e)); return path; };
  const asks: ReadonlySet<string>[] = [];
  const asksOf = (e: number) => (asks[e] ??= new Set(both.sheetsOf(e).flatMap(({ when }) => questionsIn(when).map((q) => q.about))));
  const answersFor = (parts: readonly number[]): Answers => {
    const conditions = new Map<string, Condition>();
    for (const e of new Set(parts.flatMap(pathTo))) for (const { id, when } of both.sheetsOf(e)) conditions.set(id, when);
    p.work.done += conditions.size;
    return answersTo(conditions.values());
  };
  /**
   * A part in every situation that makes a difference to it, or null when those are too many. Situations that come to
   * the same from some element on go on as one there, unless they differ in something that has to stay `apart`.
   *
   * What only the site's own rules ask for, a page cannot do more with in two of them than in one. So those go one by
   * one, with the rest as it is written, unless the site shows the part in none of these (`every`).
   */
  const fatesOf = (part: number, answers: Answers, apart: ReadonlySet<string>, every = false): Fate[] | null => {
    const path = pathTo(part);
    const byPage = new Set(path.flatMap((e) => both.sheetsOf(e).flatMap(({ rule, when }) => (rule && rule.origin !== "host" ? questionsIn(when).map((q) => q.about) : []))));
    const theirs = new Set(every ? [] : [...answers].filter(([about, { now }]) => now !== undefined && !byPage.has(about)).map(([about]) => about));
    const open = new Set(answers.keys());
    const take = (wanted: (about: string) => boolean) => { const list = [...open].filter(wanted); for (const about of list) open.delete(about); return list; };
    const branch = (list: Situation[], about: string) => list.flatMap((s) => answered(s, about, answers.get(about)!.answers));
    let states = take((about) => /^(?:width|height)$/.test(about) || about.startsWith(AROUND.about)).reduce(branch, [new Map()]).map((s) => ({ s, moved: false, both: both.start(s), site: site.start(s) }));
    const out: Fate[] = [];
    for (const [i, e] of path.entries()) {
      const asked = take((about) => asksOf(e).has(about) || about.startsWith(`${boxName(elements[e]!)} `));
      const free = asked.filter((about) => !theirs.has(about));
      // As it is written, and then with other answers to what one rule asks.
      const still: Situation = new Map(asked.flatMap((about) => (theirs.has(about) ? [[about, answers.get(about)!.now!] as const] : [])));
      const moves = new Map<string, Situation>([[JSON.stringify([...still]), still]]);
      for (const { when } of still.size ? both.sheetsOf(e) : []) for (const s of [...new Set(questionsIn(when).map((q) => q.about))].filter((about) => still.has(about)).reduce(branch, [still])) moves.set(JSON.stringify([...s]), s);
      if (free.reduce((n, about) => n * answers.get(about)!.answers.length, states.length * moves.size) > MOST_SITUATIONS || p.work.done > MOST_WORK) return null;
      const later = [...answers.keys()].filter((about) => !open.has(about) && (apart.has(about) || path.slice(i + 1).some((inner) => asksOf(inner).has(about))));
      const next = new Map<string, (typeof states)[number]>();
      for (const state of states) {
        for (const from of free.reduce(branch, [state.s])) {
          for (const move of state.moved ? [still] : moves.values()) {
            const s: Situation = move.size ? new Map([...from, ...move]) : from;
            const now = { s, moved: state.moved || move !== still, both: both.step(state.both, e, s), site: site.step(state.site, e, s) };
            const key = `${now.both.id} ${now.site.id} ${later.map((about) => s.get(about)).join("|")}`;
            const same = next.get(key);
            if (!same || (same.moved && !now.moved)) next.set(key, now);
          }
        }
      }
      states = [];
      // What the site hides stays hidden, whatever is in it.
      for (const state of next.values()) if (state.site.gone) out.push({ s: state.s, lost: undefined }); else states.push(state);
    }
    const used = elements[part]!.part?.control ?? true;
    for (const { s, both, site } of states) {
      const by = outOfSight(both);
      if (by && !(faint(by) && both.opacity >= FAINT * site.opacity)) out.push({ s, lost: outOfSight(site) ? undefined : { code: "protected-slot-hidden", by } });
      else out.push({ s, lost: used && both.dead && !site.dead ? { code: "protected-slot-disabled", by: both.dead } : null });
    }
    return theirs.size && out.every(({ lost }) => lost === undefined) ? fatesOf(part, answers, apart, true) : out;
  };
  const alike = (part: number) => `${both.alike(part)} ${elements[part]!.part?.control ?? true}`;
  const alone = new Map<string, Fate[] | null>();
  /** Whether these parts, each in another place, can all be out of sight at once with the page's own rules to blame; null when that is too much to say. */
  const nowhere = (parts: readonly number[]): boolean | null => {
    const answers = answersFor(parts);
    const asked = parts.map((part) => new Set(pathTo(part).flatMap((e) => [...asksOf(e)])));
    const shared = [...answers.keys()].filter((about) => asked.filter((of) => of.has(about)).length > 1 || /^(?:width|height)$/.test(about) || about.startsWith(AROUND.about));
    let open = new Map<string, { s: Situation; ours: boolean }>([["", { s: new Map(), ours: false }]]);
    for (const part of parts) {
      const next: typeof open = new Map();
      const fates = fatesOf(part, answers, new Set(shared));
      if (!fates) return null;
      for (const { s, lost } of fates) {
        for (const before of lost === null ? [] : open.values()) {
          if (++p.work.done > MOST_WORK) return null;
          if (shared.some((about) => s.has(about) && before.s.has(about) && s.get(about) !== before.s.get(about))) continue;
          const now = new Map(shared.flatMap((about) => (s.has(about) || before.s.has(about) ? [[about, (s.get(about) ?? before.s.get(about))!] as const] : [])));
          const ours = before.ours || !!lost;
          next.set(`${shared.map((about) => now.get(about)).join("|")} ${ours}`, { s: now, ours });
        }
      }
      open = next;
    }
    return [...open.values()].some(({ ours }) => ours);
  };

  const findings: ShownFinding[] = [];
  for (const [slot, places] of slots) {
    // Places that look the same are looked at once.
    const kinds = new Map<string, { parts: readonly number[]; also: number[] }>();
    for (const parts of places.values()) {
      const key = parts.map(alike).join();
      const kind = kinds.get(key);
      if (kind) kind.also.push(parts[0]!);
      else kinds.set(key, { parts, also: [] });
    }
    const looks = [...kinds.values()].map(({ parts, also }) => ({
      also,
      list: parts.map((part) => {
        const key = alike(part);
        if (!alone.has(key)) alone.set(key, fatesOf(part, answersFor([part]), new Set()));
        return { part, fates: alone.get(key)! };
      }),
    }));
    let unsure = looks.some(({ list }) => list.some(({ fates }) => !fates)) || p.work.done > MOST_WORK;
    // Each part has to be somewhere in every situation. A place with fewer of them has them all in its last one.
    const same = (n: number) => looks.map(({ list }) => list[Math.min(n, list.length - 1)]!);
    let missing: ReturnType<typeof same> | undefined;
    for (let n = 0; !unsure && !missing && looks.some(({ list }) => n < list.length); n++) {
      const parts = same(n);
      if (parts.some(({ fates }) => fates!.every(({ lost }) => lost === null)) || !parts.some(({ fates }) => fates!.some(({ lost }) => lost))) continue;
      const gone = parts.length === 1 || nowhere(parts.map(({ part }) => part));
      if (gone) missing = parts;
      unsure = gone === null;
    }
    if (unsure) {
      const { line, column } = elements[[...places.values()][0]![0]!]!;
      findings.push({ code: "protected-slot-conditions", slot, reason: "", line, column });
      continue;
    }
    looks.forEach(({ list, also }, i) => {
      // One that never shows is wrong too when another does.
      const { part, fates } = list.find(({ fates }) => fates!.some(({ lost }) => lost) && !fates!.some(({ lost }) => lost === null)) ?? missing?.[i] ?? { part: 0, fates: [] };
      const found = fates!.find(({ lost }) => lost);
      if (!found?.lost) return;
      const { s, lost: { code, by } } = found;
      const own = "rule" in by && by.rule && !by.rule.origin ? { cssLine: by.rule.line } : {};
      const reason = `${told(by)}${where(s, fates!.filter(({ lost }) => lost === null).map((f) => f.s))}`;
      const spots = new Map([part, ...also].map((e) => [`${elements[e]!.line}:${elements[e]!.column}`, elements[e]!]));
      for (const { line, column } of spots.values()) findings.push({ code, slot, reason, line, column, ...own });
    });
  }
  return findings;
}

/** In which situations something is so, when it is not in all of them: what is different in the nearest one where it is not. */
function where(s: Situation, others: readonly Situation[]): string {
  if (others.length === 0) return "";
  const differs = (other: Situation) => [...s].filter(([about, answer]) => other.get(about) !== answer).map(([about]) => about);
  const about = others.map(differs).reduce((a, b) => (b.length < a.length ? b : a));
  if (about.some((name) => name === RECENT.about)) return ", in some browsers";
  if (about.some((name) => name.startsWith(SITE))) return ", when its selector finds what the site has around the page; start it with a class of the page";
  return about.every(ofScreen) ? ", on some screens" : ", in some states";
}

/** Rules for the classes of a protected part that take it out of sight, also when nothing of it is drawn here. */
export function findPartRules<TContext>(css: StyleOutline, spec: PageSpec<TContext>, scopeClass: string): { reason: string; line: number }[] {
  const rules = css.rules.filter((r) => !r.print && !r.pseudo && !r.starting && r.when !== false && !r.states.some((s) => /^(?:hover|active|focus|focus-visible|focus-within)$/.test(s)) && aimsAtPart(r, spec));
  if (rules.length === 0) return [];
  // One element with these styles, in a page that has nothing else.
  const el: OutlineElement = { tag: "div", classes: [], parent: -1, previous: -1, text: true, hidden: false, behaviour: false, line: 0, column: 0 };
  const found = new Map<string, { reason: string; line: number }>();
  const always = new Map<string, Sheet[]>();
  const empty = page([el], css, spec, scopeClass, () => new Map(), new Set([0, 1]));
  const sheet = (rule: StyleRule): Sheet => ({ n: 0, rule, declarations: rule.declarations, when: true, weight: 0 });
  const look = (sheets: readonly Sheet[], only?: StyleRule) => {
    const p = { ...empty, sheets: (e: number) => ({ always: e === 0 ? [] : [...sheets], starts: [] }) };
    for (const width of [1280, 360]) {
      const s: Situation = new Map([["width", width]]);
      const { start, step } = framer(p, () => true);
      const by = outOfSight(step(step(start(s), 0, s), 1, s));
      if (!by || !("rule" in by) || !by.rule || (only && by.rule !== only)) continue;
      const reason = told(by).replace(/ in line \d+ of the (?:shared )?CSS$/, "");
      found.set(`${by.rule.line} ${reason}`, { reason, line: by.rule.line });
      return;
    }
  };
  for (const rule of rules) if (!rule.state && !rule.screen && !rule.recent) { const key = JSON.stringify(rule.parts); always.set(key, [...(always.get(key) ?? []), sheet(rule)]); }
  for (const sheets of always.values()) look(sheets);
  for (const rule of rules) if (rule.state || rule.screen || rule.recent) look([...(always.get(JSON.stringify(rule.parts)) ?? []), sheet(rule)], rule);
  return [...found.values()];
}
