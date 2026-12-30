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
import { answered, answersTo, countAnswered, holds, idOf, maybe, ofBrowser, ofScreen, questionsIn, RECENT, sizeOf, toAnswer, VISITOR, widthsWith, type Answer, type Choice, type Condition, type Situation } from "./conditions.js";
import { besides, lowered, lowPlaces, type Low } from "./flow.js";
import { aimsAtPart, endingIn, filtersAway, IMPORTANT_INLINE, INLINE, isImportant, pageElements, type OutlineElement, type ReadStyle, type StyleOutline, type StyleRule, type StyleValue } from "./hidden.js";
import { seen, seenFrom, shareLeft, times, transformed, UNMOVED, type Matrix } from "./shapes.js";
import { selectorStates, SITE } from "./states.js";
import { filledIn, inBrackets, isTooMuchToRead, listed, measure, pieces, readerFor, type Reader, type Scale } from "./values.js";
import { ANIMATION, framesAt, LAST, playsOf } from "./plays.js";
import { KEPT, toKeep, toRead, TooMuchWork, Work } from "./work.js";

const SIDES = ["top", "right", "bottom", "left"] as const;
const boxOf = (name: string) => [name, ...["top", "right", "bottom", "left", "inline", "inline-start", "inline-end", "block", "block-start", "block-end"].map((side) => `${name}-${side}`)];

/** What this check reads. */
export const SHOWING_PROPERTIES: ReadonlySet<string> = new Set([
  "display", "visibility", "opacity", "font", "font-size", "line-height", "letter-spacing", "word-spacing", "text-indent", "text-align", "text-align-last", "writing-mode", "pointer-events",
  "position", "top", "right", "bottom", "left", ...boxOf("inset"), ...boxOf("margin"), ...boxOf("padding"), ...boxOf("border").flatMap((name) => [name, `${name}-width`]), "float",
  ...["", "min-", "max-"].flatMap((m) => ["width", "height", "inline-size", "block-size"].map((s) => m + s)), "aspect-ratio", "box-sizing",
  "container", "container-name", "container-type", "overflow", "overflow-x", "overflow-y",
  "flex", "flex-grow", "flex-shrink", "flex-basis", "flex-direction", "flex-flow",
  "grid", "grid-template", "grid-template-rows", "grid-template-columns", "grid-auto-rows", "grid-area", "grid-row", "grid-row-start", "grid-column", "grid-column-start", "gap", "row-gap", "grid-gap", "grid-row-gap",
  "border-radius", "corner-shape",
  "transform", "translate", "rotate", "scale", "transform-origin", "transform-style", "perspective", "backface-visibility",
  "vertical-align", "justify-content", "justify-items", "justify-self", "align-items", "align-self", "place-content", "place-items", "place-self", "order",
  "filter", "clip-path", "mask", "mask-image", "-webkit-mask", "-webkit-mask-image", ...ANIMATION, "transition", "transition-duration", "transition-delay",
]);

/** So far to the side, and up or down, a part has to go to be away from the pointer that was on it. */
const DODGE = [90, 30] as const;

/** What turns, moves or sizes an element where it stands. */
const MOVING = ["transform", "translate", "rotate", "scale"];

/** What an element takes from the one around it when nothing sets it, with what the browser starts from. */
const INHERITED: Record<string, string> = {
  visibility: "visible", "font-size": "16px", "line-height": "normal", "letter-spacing": "normal", "word-spacing": "normal", "text-indent": "0", "text-align": "start", "text-align-last": "auto", "pointer-events": "auto", "writing-mode": "horizontal-tb",
};
const TEXT_SIZES: Record<string, number> = { "xx-small": 9, "x-small": 10, small: 13, medium: 16, large: 18, "x-large": 24, "xx-large": 32, "xxx-large": 48 };

/** How wide and high a part is at least: a short button. */
const [WIDE, HIGH] = [120, 40];
/** How wide a letter is at most, on average, and what is as wide as it likes. */
const LETTER = 12;
const WIDE_ONES = new Set(["img", "svg", "video", "picture", "iframe", "canvas", "table", "object", "input", "textarea", "select", "pre", "hr", "audio"]);
/** What of it has to stay in view. */
const [SOME_WIDTH, SOME_HEIGHT] = [24, 14];
/** With letters or words that are pushed into each other further than this, in em, nobody can read it. */
/** Letters of a part that are larger than this, in px, or made this many times as large, do not fit on a phone. */
const [MOST_FONT, MOST_LARGER] = [300, 4];
const TIGHT = { "letter-spacing": -0.3, "word-spacing": -0.6 };
/** Further than this up or down, a part is gone whatever stands before it. */
const [FAR_UP, FAR_DOWN] = [-900, 4_500];
/** On a page that something made lower than this, a part that comes after other things may not fit. */
const LOW = 400;
/** So high at least is a line of text with the space around it, and an image or a video. */
const [LINE_HIGH, IMAGE_HIGH] = [24, 100];
/** A declaration that makes something at least 200px high, or as high as a share of the screen. */
const HAS_HEIGHT = /(?:height|block-size|aspect-ratio|padding[a-z-]*|margin[a-z-]*|grid[a-z-]*)\s*:[^;]*?(?:[2-9]\d\d+|\d{4,}|(?:1[2-9]|[2-9]\d)r?em|\d[sld]?v(?:h|b|min|max)|\d\s*\/\s*\d|var\()/i;
/** So many letters fit on the widest line. */
const WIDEST_LINE = 150;
const LIFTING = ["margin", "margin-top", "margin-bottom", "margin-block", "margin-block-start", "margin-block-end"];
/** With less of its opacity than this, an element is too faint. */
const FAINT = 0.5;
/** The same while a visitor points at it. */
const PALE = 0.2;
/** So many variables that use each other one after another are followed. */
const MOST_LINKS = 500;
/** The steps that one element takes on one screen, on top of its declarations. */
const FRAME = 9;
/** The words of memory that a frame takes with what it was worked out from, on top of its declarations; that of the page itself; and one place that cuts off. */
const [FRAME_KEPT, EMPTY_KEPT, CUT_KEPT] = [160, 100, 40];
/** Situations looked at at a time, and per page how much of this check may be done in all: about a third of a second. */
const [MOST_SITUATIONS, MOST_WORK] = [10_000, 1_500_000];
/** How many situations of one part to try on the others, before all of them are put together. */
const MOST_TRIES = 20;

/** Declarations that hold together, with the rule they are from; null for a style attribute. */
interface Sheet {
  /** Which rule of the page. */
  n: number;
  rule: StyleRule | null;
  declarations: ReadonlyMap<string, StyleValue>;
  when: Condition;
  weight: number;
  /** One moment of an animation or a transition: it changes nothing that has `!important`. */
  passing?: true;
}
/** A declaration that did something, or words for what did. */
type Blame = { prop: string; value: StyleValue; rule: StyleRule | null; why?: string } | { what: string; why?: string };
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
  /** What left the page itself this high. That cuts off nothing at the top or beside it. */
  page?: Blame | null;
}

/** What an element passes on to what is in it. */
interface Frame {
  id: number;
  /** How many words of memory it takes. */
  keeps: number;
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
  indent: { n: number; by: Blame | null };
  /** Where on a line text starts, from 0 to 1. */
  align: number;
  /** How far down it was moved without making the page higher, by what, and how much room there is under it anyway. */
  down: { n: number; by: Blame | null; tail: number; /** From the top of the page. */ whole: boolean; /** What gives it, or what it is in, next to no room in the flow. */ short: Blame | null };
  /** How far its last line is pushed along by where its text stands. */
  pull: number;
  /** How far along its own line it was taken to stand at most, in boxes that are as wide as what is in them: what is in it cannot take that room again. */
  pushed: number;
  /** What of its own width is padding: its text starts after that. */
  pads: number;
  /** It floats at the right end and is as wide as what is in it, so margins and padding at the right in it push that back. */
  ended: boolean;
  /** It is only as wide as what is in it, and it was put at the end of its line as if that is short. */
  snug: boolean;
  /** Only as wide as what is in it, so the end of a line in it is no place at the right of the page. */
  shrunk: boolean;
  /** How high the lines of its text are, when something says so. */
  lead: { n: number | null; by: Blame | null } | null;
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
  /** What moved it last. */
  moved: Blame | null;
  /** It is the page itself, or it is in something that is out of the flow. */
  page: boolean;
  adrift: boolean;
  /** What leaves the page only as high as other things make it, which is not known. */
  unsure: Blame | null;
}
/** What is around an element in the flow of the page. */
type Room = ReturnType<Low["room"]> & { enough: boolean };
/** Elements that stand on lines of their own. */
const BLOCKS = new Set("address article aside blockquote center dd details dialog div dl dt fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hgroup hr legend li main menu nav ol p pre search section summary table tbody td tfoot th thead tr ul".split(" "));
const EMPTY_CUT: Omit<Cut, "width"> = { left: [0, 0], top: [0, 0], height: null, rolls: [false, true] };
/** The page itself, on whatever screen. */
const EMPTY_PAGE: Omit<Frame, "id" | "vars" | "width" | "box" | "asked" | "cuts" | "edge"> = {
  keeps: 0, gone: null, unseen: null, dead: null, get: () => undefined, by: () => null, font: 16, tiny: null, tight: { "letter-spacing": null, "word-spacing": null }, indent: { n: 0, by: null },
  down: { n: 0, by: null, tail: 0, whole: false, short: null }, pull: 0, pushed: 0, ended: false, pads: 0, align: 0, snug: false, shrunk: false, lead: null, rtl: false, upright: false, opacity: 1, size: 1, turned: null, eye: null, layout: "", height: null, holder: null, moved: null, page: true, adrift: false, unsure: null,
};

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
  if (/^(?:grid-)?(?:row-)?gap$/.test(prop)) return [["row-gap", p[0] ?? ""]];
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

const setBy = new Map<string, readonly string[]>();
/** Which ones those are, whatever its value is. */
export function setsOf(prop: string, upright: boolean): readonly string[] {
  if (prop.startsWith("--")) return [prop];
  const key = `${prop} ${upright}`;
  return setBy.get(key) ?? setBy.set(key, longhands(prop, "0", upright).map(([name]) => name)).get(key)!;
}

/** A list of grid tracks as they are written, with what repeats written out. */
function tracksIn(text: string, read: Reader, work: Work): readonly string[] {
  return read.pieces(text).filter((t) => !/^(?:none|\[.*|\]|\/|".*")$/.test(t)).flatMap((t): readonly string[] => {
    if (!/^repeat\(/i.test(t)) return [t];
    const [times, ...of] = listed(inBrackets(t));
    const inner = tracksIn(of.join(" "), read, work);
    const count = Math.min(50, Number(times) || 1);
    work.spend((count * inner.length) / 20);
    return Array.from({ length: count }, () => inner).flat();
  });
}
/** Their sizes: px, or null for one that follows from what is in it. A track of 0fr is as small as that lets it. */
function sizesOf(tracks: readonly string[], scale: Scale, read: Reader, work: Work): (number | null)[] {
  work.spend(tracks.length / 5);
  const known = new Map<string, number | null>();
  const sizeOf = (t: string): number | null => {
    const most = read.text("most", t, (track) => (/^minmax\(/i.test(track) ? listed(inBrackets(track))[1]! : track));
    const share = /^([\d.]+)fr$/i.exec(most);
    return share ? (Number(share[1]) < 0.05 ? 0 : null) : read.measure(most, scale);
  };
  return tracks.map((t) => {
    if (!known.has(t)) known.set(t, sizeOf(t));
    return known.get(t)!;
  });
}

const say = (value: StyleValue): string => (value.text?.includes("(") && !value.text.includes("calc(") ? value.text : [...value.words, ...value.numbers.map((n) => `${n.value}${n.unit}`)].join(" "));
const told = (by: Blame): string =>
  "what" in by ? by.what : `${by.prop}: ${say(by.value)}${by.rule && by.rule.origin !== "host" ? ` in line ${by.rule.line} of the ${by.rule.origin === "shared" ? "shared " : ""}CSS` : ""}`;

const faint = (by: Blame): boolean => "prop" in by && by.prop === "opacity";

/** The variables that one of these properties uses, also through another variable. */
export function variablesFor(properties: ReadonlySet<string>, sets: readonly ReadonlyMap<string, StyleValue>[], work: Work): ReadonlySet<string> {
  const namesIn = (text: string) => {
    work.spend(toRead(text));
    return text.match(/--[\w-]+/g) ?? [];
  };
  /** Per variable the texts it is set to, each once. */
  const values = new Map<string, Set<string>>();
  const used = new Set<string>();
  // The selectors of one rule share its declarations.
  for (const set of new Set(sets)) {
    work.spend(set.size / 5);
    for (const [prop, { text }] of set) {
      if (text === undefined) continue;
      if (prop.startsWith("--")) (values.get(prop) ?? values.set(prop, new Set()).get(prop)!).add(text);
      else if (properties.has(prop) && text.includes("--")) for (const name of namesIn(text)) used.add(name);
    }
  }
  // Grows while it is read.
  for (const name of used) for (const text of values.get(name) ?? []) for (const other of namesIn(text)) used.add(other);
  return used;
}

/** The variables of an element with its own on top of the ones around it. */
export function variables(around: ReadonlyMap<string, string>, own: ReadonlyMap<string, string>, work: Work): ReadonlyMap<string, string> {
  if (own.size === 0) return around;
  work.spend((around.size + own.size) / 5);
  work.keep(KEPT.map + KEPT.inMap * (around.size + own.size));
  const out = new Map(around);
  const known = new Map<string, string | null>();
  /** The ones being worked out, in order, with the first of them that each leads `back` to. */
  const open = new Map<string, { at: number; back: number }>();
  let inside: { at: number; back: number } | undefined;
  const valueOf = (name: string): string | null => {
    const text = own.get(name);
    if (text === undefined || /^(?:inherit|unset|revert|revert-layer)$/i.test(text)) return around.get(name) ?? null;
    if (known.has(name)) return known.get(name)!;
    const busy = open.get(name);
    if (busy) {
      inside!.back = Math.min(inside!.back, busy.at);
      return null;
    }
    if (/^initial$/i.test(text)) return null;
    if (open.size > MOST_LINKS) throw new TooMuchWork();
    work.spend(1 + open.size / 20);
    const [before, me] = [inside, { at: open.size, back: Number.POSITIVE_INFINITY }];
    open.set(name, me);
    inside = me;
    const value = filledIn(name, text, valueOf, work);
    inside = before;
    if (me.back < me.at) {
      before!.back = Math.min(before!.back, me.back);
      return null;
    }
    // None of the variables in a circle has a value, as in browsers.
    for (const [other, { at }] of open) if (at >= me.at) { open.delete(other); known.set(other, null); }
    if (me.back > me.at) known.set(name, value);
    return known.get(name)!;
  };
  for (const name of own.keys()) {
    const value = valueOf(name);
    if (value === null) out.delete(name);
    else {
      work.keep(toKeep(value));
      out.set(name, value);
    }
  }
  return out;
}

/** Whether the site has a container around the page. The page does not tell. */
const AROUND = maybe("a container around the page");
/** The page's rules as they work on the elements around its protected parts (`needed`). */
function page<TContext>(outline: readonly OutlineElement[], css: StyleOutline, spec: PageSpec<TContext>, scopeClass: string, inline: ReadStyle, needed: ReadonlySet<number>, work: Work, around = needed) {
  const { elements, named } = pageElements(outline, scopeClass, spec.isolation, work);
  const read = readerFor(work);
  const names = new Map<string, string>();
  const boxNames: string[] = [];
  /** What the questions to a container are asked of: a short name, the same for elements with the same tag and classes. */
  const boxName = (e: number): string => {
    if (boxNames[e] !== undefined) return boxNames[e];
    const { tag, classes } = elements[e]!;
    const whole = `${tag}.${classes.join(".")}`;
    return (boxNames[e] = names.get(whole) ?? names.set(whole, `box ${names.size}`).get(whole)!);
  };
  const { when: states, conditions } = selectorStates(elements, spec.behaviourPrefix, around, spec.isolation, work);
  /** What each style attribute sets, with the weight that it has. */
  const styles = new Map<string, { declarations: Map<string, StyleValue>; when: Condition; weight: number }[]>();
  for (const e of needed) {
    const { style } = elements[e]!;
    if (!style || styles.has(style)) continue;
    styles.set(style, [false, true].flatMap((important) => [false, true].map((recent) => ({ declarations: inline(style, recent, important), when: recent ? RECENT : true, weight: important ? IMPORTANT_INLINE : INLINE }))).filter((s) => s.declarations.size > 0));
  }

  // Only rules that end in one of these elements say something here.
  const at = [...needed].sort((a, b) => a - b);
  const ending = endingIn(at.map((e) => elements[e]!));
  const [placed, nearby] = [new Map(at.map((e, i) => [e, i])), css.rules.map((rule) => (rule.print || rule.when === false || rule.pseudo === "before" || rule.pseudo === "after" ? [] : rule.host ? [0] : ending(rule.parts.at(-1)!)))];
  work.spend(css.rules.length / 5);

  const sets = [...css.rules.filter((_, n) => nearby[n]!.length > 0).map((r) => r.declarations), ...[...styles.values()].flatMap((list) => list.map((s) => s.declarations)), ...[...css.frames.values()].flatMap((frames) => frames.flatMap(({ declarations, unsure }) => (unsure ? [declarations, unsure] : [declarations])))];
  const used = variablesFor(SHOWING_PROPERTIES, sets, work);
  // Only with units such as vh and cqw does the size of what they are counted from say more than which rules hold. How wide
  // the screen is always does.
  const written = new Set(sets.flatMap((set) => [...set.values()].flatMap(({ text }) => (text === undefined ? [] : [text]))));
  for (const text of written) work.spend(toRead(text) / 5);
  const asUnit = (unit: RegExp) => [...written].some((text) => unit.test(text));
  const sized = { screen: asUnit(/(?:v|cq)(?:h|b|min|max)/i), box: asUnit(/cq/i) };
  /** What an element can take from the one around it because its CSS says so, and not because it always does. */
  const inherited = new Set<string>();
  let [floats, gridMoves] = [false, false];
  const layered = [...written].some((text) => /revert-layer/i.test(text));
  /** Which side a declaration is about can then differ from one rule to the next. */
  const turns = sets.some((set) => set.has("writing-mode"));
  for (const set of new Set(sets)) {
    for (const [prop, { text = "" }] of set) {
      if (prop === "position") floats ||= /absolute|fixed|var\(/i.test(text);
      if (!prop.startsWith("--") && SHOWING_PROPERTIES.has(prop) && /inherit/i.test(text)) for (const upright of [false, true]) for (const name of setsOf(prop, upright)) if (!(name in INHERITED)) inherited.add(name);
    }
  }
  for (const frames of css.frames.values()) gridMoves ||= frames.some((f) => [...(f.unsure ?? f.declarations).keys()].some((prop) => prop.startsWith("grid")));

  /** The rules by number, together with others whose selectors end in the same names: those are for the same elements. */
  const endings = new Map<Uint8Array | null, { near: readonly number[]; rules: number[] }>();
  css.rules.forEach((rule, n) => {
    if (nearby[n]!.length === 0 || ![...rule.declarations.keys()].some((prop) => SHOWING_PROPERTIES.has(prop) || used.has(prop))) return;
    const has = rule.host ? null : named(rule.parts.at(-1)!);
    (endings.get(has) ?? endings.set(has, { near: nearby[n]!, rules: [] }).get(has)!).rules.push(n);
  });
  const groups = [...endings.values()];
  const groupsFor: number[][] = at.map(() => []);
  [...endings].forEach(([has, { near }], g) => {
    work.spend(near.length / 5);
    work.keep(near.length * KEPT.item);
    for (const i of near) if (!has || has[at[i]!] === 1) groupsFor[i]!.push(g);
  });
  interface Rules { all: readonly number[]; boxes: readonly number[] }
  const lists = new Map<string, Rules>();
  /** Those that can be for an element, in their order, and the ones of them that can make it a container. Elements with the same names share them. */
  const rulesFor = (e: number): Rules => {
    const own = groupsFor[placed.get(e)!]!;
    const key = own.join();
    let out = lists.get(key);
    if (!out) {
      const count = own.reduce((sum, g) => sum + groups[g]!.rules.length, 0);
      work.spend(1 + count / 2);
      work.keep(KEPT.map + toKeep(key) + count * KEPT.item);
      const all = own.flatMap((g) => groups[g]!.rules).sort((a, b) => a - b);
      lists.set(key, (out = { all, boxes: all.filter((n) => isBox(css.rules[n]!)) }));
    }
    return out;
  };
  const isBox = ({ declarations }: StyleRule) => declarations.has("container") || declarations.has("container-name") || declarations.has("container-type");

  /** Per element the rules that can make it a container, with when they hold: what is inside asks it again and again. */
  const whens = new Map<number, Map<StyleRule, Condition>>();
  /** When a rule holds for an element, from its selector and everything around it. */
  const whenFor = (rule: StyleRule, e: number): Condition => {
    work.spend(0.5);
    if (!isBox(rule)) return conditionOf(rule, e);
    const known = whens.get(e) ?? whens.set(e, new Map()).get(e)!;
    let when = known.get(rule);
    if (when === undefined) {
      work.keep(KEPT.inMap);
      known.set(rule, (when = conditionOf(rule, e)));
    }
    return when;
  };
  const conditionOf = (rule: StyleRule, e: number): Condition => {
    const match = states(rule)(e);
    if (match === false) return false;
    return conditions.all(rule.when, match, rule.recent ? RECENT : true, ...(rule.boxes ?? []).map(({ name, when }) => boxed(e, name, when)));
  };
  /** A question to a container is one about the nearest of them. */
  const boxed = (e: number, name: string | undefined, when: Condition): Condition => {
    for (let i = elements[e]!.parent; i >= 0; i = elements[i]!.parent) {
      const { boxes } = rulesFor(i);
      work.spend(1 + boxes.length / 5);
      for (const n of boxes) {
        const rule = css.rules[n]!;
        const { declarations } = rule;
        const value = declarations.get("container") ?? declarations.get("container-name");
        if ((name && !(value && read.value("names", value, ({ words, names = [] }) => new Set([...words, ...names])).has(name)))) continue;
        const there = whenFor(rule, i);
        if (there !== false) return conditions.all(there, conditions.askedOf(boxName(i), when));
      }
    }
    return conditions.all(AROUND, conditions.askedOf(AROUND.about, when));
  };

  interface Sheets { always: readonly Sheet[]; starts: readonly Sheet[] }
  const known: Sheets[] = [];
  /** Elements for which the same can hold share theirs. */
  const shared = new Map<string, Sheets>();
  /** The declarations for an element that can hold, the strongest last; `starts` are those for the moment it appears. */
  const sheets = (e: number): Sheets => (known[e] ??= sheetsFor(e));
  const sheetsFor = (e: number): Sheets => {
    const { style, byHost } = elements[e]!;
    const { all } = rulesFor(e);
    const can: { rule: StyleRule; n: number; when: Condition }[] = [];
    // The selectors of a rule come one after the other. Where some of them hold at the same moments, only the strongest counts.
    const strongest = new Map<Condition, number>();
    all.forEach((n, i) => {
      const rule = css.rules[n]!;
      if (turns || i === 0 || css.rules[all[i - 1]!]!.declarations !== rule.declarations) strongest.clear();
      const when = whenFor(rule, e);
      if (when === false) return;
      const at = rule.pseudo ? undefined : strongest.get(when);
      if (at !== undefined && can[at]!.rule.specificity > rule.specificity) return;
      if (at !== undefined) can[at] = { rule, n, when };
      else {
        if (!rule.pseudo) strongest.set(when, can.length);
        can.push({ rule, n, when });
      }
    });
    const key = `${byHost === true} ${can.map(({ n, when }) => `${n}:${idOf(when)}`).join(" ")} ${style ?? ""}`;
    work.spend(can.length / 5 + toRead(key));
    let out = shared.get(key);
    if (!out) {
      work.keep(toKeep(key) + KEPT.map + can.length * (KEPT.object + KEPT.item));
      shared.set(key, (out = sheetsOf(e, can)));
    }
    return out;
  };
  const sheetsOf = (e: number, can: readonly { rule: StyleRule; n: number; when: Condition }[]): Sheets => {
    work.spend(can.length);
    const out = { always: [] as Sheet[], starts: [] as Sheet[] };
    for (const { rule, n, when } of can) out[rule.starting ? "starts" : "always"].push({ n, rule, declarations: rule.declarations, when, weight: rule.specificity });
    for (const style of styles.get(elements[e]!.style ?? "") ?? []) out.always.push({ n: -1, rule: null, ...style });
    out.always.sort((a, b) => a.weight - b.weight);
    return { ...out, always: telling(out.always, out.starts.length > 0, elements[e]!.byHost === true) };
  };
  // What an animation is without a name in @keyframes makes no difference, unless an element takes it from the one around it.
  const about = (kind: RegExp) => sets.flatMap((set) => [...set].flatMap(([prop, { text }]) => (kind.test(prop) && text !== undefined ? [text] : [])));
  const taken = { animation: about(/^animation/).some((text) => /inherit|var\(/i.test(text)), transition: about(/^transition/).some((text) => /inherit|var\(/i.test(text)) };
  /** A colour, however it is written. A name such as red can also be that of an animation, and then it says more. */
  const isColour = (text: string): boolean =>
    !css.frames.has(text.trim()) && read.text("a colour", text, (t) => /^\s*currentcolor\s*$/i.test(t) || (!isTooMuchToRead(t) && parseColour(t) !== null));
  /** What a variable is set to. Which colour makes no difference here. */
  const textOf = ({ text = "" }: StyleValue): string => (isColour(text) ? "#000" : text);
  /**
   * These sheets without what makes no difference: an animation that is none in all of them, a transition where nothing
   * appears, and a colour in a variable, which is the same here as any other one. So nobody has to ask when they hold.
   */
  const playsHere = (text: string): boolean => read.text(css.frames, text, (t) => pieces(t).some((name) => css.frames.has(name.replace(/^["']|["']$/g, ""))), 8);
  const telling = (sheets: readonly Sheet[], appears: boolean, byHost: boolean): Sheet[] => {
    /** What the site has without the page. */
    const ofSite = ({ rule }: Sheet) => (rule ? rule.origin === "host" : byHost);
    const plays = taken.animation || sheets.some(({ declarations }) => [...declarations].some(([prop, { text }]) => /^animation(?:-name)?$/.test(prop) && playsHere(text ?? "")));
    const first = new Map<string, { text: string; always: boolean; same: boolean; site: boolean }>();
    for (const sheet of sheets) {
      work.spend(sheet.declarations.size / 5);
      for (const [prop, value] of sheet.declarations) {
        if (!prop.startsWith("--")) continue;
        const before = first.get(prop);
        if (!before) first.set(prop, { text: textOf(value), always: sheet.when === true, same: true, site: ofSite(sheet) });
        else if (before.text !== textOf(value)) before.same = false;
      }
    }
    const seen = new Set<string>();
    return sheets.flatMap((sheet) => {
      work.spend(sheet.declarations.size / 5);
      const said = new Map([...sheet.declarations].filter(([prop]) => {
        if (prop.startsWith("animation")) return plays;
        if (prop.startsWith("transition")) return appears || taken.transition;
        if (!prop.startsWith("--")) return SHOWING_PROPERTIES.has(prop);
        const of = first.get(prop)!;
        if (!used.has(prop)) return false;
        const again = seen.has(prop) && of.always && of.same && (of.site || !ofSite(sheet));
        seen.add(prop);
        return !again;
      }));
      if (said.size === 0) return [];
      if (said.size === sheet.declarations.size) return [sheet];
      work.keep(KEPT.map + said.size * KEPT.inMap);
      return [{ ...sheet, declarations: said }];
    });
  };
  /** How long the times in a text about transitions are together, in ms. */
  const says = {};
  const timeIn = (text: string): number =>
    read.text(says, text, (t) => pieces(t).reduce((sum, word) => sum + (/m?s$|\)$/i.test(word) ? Math.max(0, measure(word, { font: 16, width: 1280, height: 800, whole: null }) ?? 0) : 0), 0), 15);
  const inside: number[][] = elements.map(() => []);
  /** Per element its place among the ones next to it, from 0. */
  const seats: number[] = [];
  elements.forEach((el, e) => { if (el.parent >= 0) seats[e] = inside[el.parent]!.push(e) - 1; });
  const splits = new Map<string, Map<string, readonly (readonly [string, string])[]>>();
  /** As longhands(), once per text. */
  const split = (prop: string, text: string, upright: boolean) => {
    const key = `${prop} ${upright}`;
    const known = splits.get(key) ?? splits.set(key, new Map()).get(key)!;
    if (!known.has(text)) {
      work.spend(3 * toRead(text));
      const out = longhands(prop, text, upright);
      work.keepForAll(toKeep(text) + KEPT.inMap + out.length * KEPT.object);
      known.set(text, out);
    }
    return known.get(text)!;
  };
  const columns = new Map<string, readonly string[]>();
  /** As tracksIn(), once per text. */
  const tracks = (text: string | undefined): readonly string[] => {
    if (text === undefined) return [];
    let out = columns.get(text);
    if (!out) {
      work.spend(2 * toRead(text));
      out = tracksIn(text, read, work);
      work.keepForAll(toKeep(text) + KEPT.inMap + out.length * KEPT.item);
      columns.set(text, out);
    }
    return out;
  };
  let floaters: StyleRule[] | undefined;
  /** Whether any element can float at some moment, also one that is not around a part. */
  const floating = (e: number): boolean => {
    floaters ??= css.rules.filter((rule) => rule.declarations.has("float"));
    work.spend(0.2 + floaters.length / 2);
    return /float/i.test(elements[e]!.style ?? "") || floaters.some((rule) => states(rule)(e) !== false);
  };
  let layers: StyleRule[] | undefined;
  /** Whether this always takes whole lines, so that what comes after it starts on a new one. */
  const blockly = (e: number): boolean => {
    if (!BLOCKS.has(elements[e]!.tag) || /display|position/i.test(elements[e]!.style ?? "") || floating(e)) return false;
    layers ??= css.rules.filter((rule) => rule.declarations.has("display") || rule.declarations.has("position"));
    work.spend(0.2 + layers.length / 2);
    return !layers.some((rule) => states(rule)(e) !== false);
  };
  let lifters: { rule: StyleRule; by: string }[] | undefined;
  /** What moves this element up and all that comes after it along with it, and how far; only that of the page itself. */
  const lifts = (e: number): { n: number; blame: Blame } | null => {
    lifters ??= css.rules.filter((rule) => rule.origin !== "host" && !rule.pseudo && !/absolute|fixed/i.test(rule.declarations.get("position")?.text ?? "")).flatMap((rule) => LIFTING.filter((by) => rule.declarations.has(by)).map((by) => ({ rule, by })));
    work.spend(0.2 + lifters.length / 2);
    let out: { n: number; blame: Blame } | null = null;
    for (const { rule, by } of lifters) {
      const value = rule.declarations.get(by)!;
      const sides = split(by, value.text ?? "", false).filter(([name]) => name === "margin-top" || name === "margin-bottom");
      const n = -Math.min(0, ...sides.map(([, text]) => measure(text, { font: 16, width: 1280, height: 800, whole: 380 }) ?? 0));
      if (n >= HIGH && (!out || n > out.n) && states(rule)(e) !== false) out = { n, blame: { prop: by, value, rule } };
    }
    return out;
  };
  let tall: boolean | undefined;
  /** Whether the page gives something a height of its own, so that its text does not say how high it is. */
  const isTall = (): boolean => (tall ??= [...css.rules.filter((rule) => rule.origin !== "host").map((rule) => rule.declarations), ...elements.map((el) => el.style)].some((own) =>
    own && (typeof own === "string" ? HAS_HEIGHT.test(own) : [...own].some(([prop, { text }]) => HAS_HEIGHT.test(`${prop}:${text}`)))));
  return { elements, boxName, floating, blockly, tall: isTall, lifts, sheets, textOf, seats, frames: css.frames, siteFrames: css.siteFrames ?? new Map<string, never>(), timeIn, split, tracks, sized, inherited: [...inherited], layered, floats, gridMoves, read, budget: work, work: { done: 0 }, starts: new Map<string, Frame>(), low: new Map<number, Low>() };
}
type Page = ReturnType<typeof page>;

/** Whether a declaration says something here. What `font` sets besides is worked out with the frame. */
const counted = (prop: string, text: string | undefined, rule: StyleRule | null): boolean =>
  text !== undefined && (prop.startsWith("--") || (SHOWING_PROPERTIES.has(prop) && text !== "calc()" && !(rule?.pseudo && !/^(?:font|line|letter|word|margin|padding)/.test(prop))));

/** Works out the frames of a page's elements, with only the declarations that `counts` lets through. An element with less opacity than `faintest` is gone. */
function framer(p: Page, counts: (sheet: Sheet, element: OutlineElement) => boolean, faintest = FAINT) {
  const { elements, seats, read, budget } = p;
  const measure = (text: string, scale: Scale) => read.measure(text, scale);
  const memo = new Map<string, Frame>();
  let frames = 0;
  /** `at`: which of the sheets for that element. */
  type Own = Sheet & { id: string; at: number };
  const own: (readonly Own[])[] = [];
  /** The same for elements that share their sheets. */
  const sharing = new Map<readonly Sheet[], Map<boolean, readonly Own[]>>();
  /** Per element what finding out which of them hold costs. */
  const asked: number[] = [];
  const sheetsOf = (e: number): readonly Own[] => {
    if (own[e]) return own[e];
    const { always } = p.sheets(e);
    const el = elements[e]!;
    const known = sharing.get(always) ?? sharing.set(always, new Map()).get(always)!;
    let out = known.get(el.byHost === true);
    if (!out) {
      budget.spend(always.length);
      budget.keep(KEPT.map + always.length * (KEPT.object + 4));
      known.set(el.byHost === true, (out = always.filter((s) => counts(s, el)).map((s, at) => ({ ...s, id: idOf(s.when), at }))));
    }
    return (own[e] = out);
  };
  /**
   * What an element's place in this grid changes for it: nothing when all columns are written the same and nothing says how
   * high the rows are. Null when this is no grid.
   */
  const grids: (((seat: number) => string) | null)[] = [];
  const gridOf = (e: number): ((seat: number) => string) | null => {
    if (grids[e] !== undefined) return grids[e];
    const said = sheetsOf(e).flatMap((s) => [...s.declarations]);
    budget.spend(said.length / 10);
    if (!said.some(([prop, { text }]) => prop === "display" && /grid/i.test(text ?? ""))) return (grids[e] = null);
    const rounds = new Set<number>();
    const all = p.gridMoves || said.some(([prop, { text = "" }]) => /^grid(?:-template(?:-rows|-columns)?)?$/.test(prop) && (read.text("var or inherit", text, (t) => /var\(|inherit/i.test(t), 0.5) || p.split(prop, text, false).some(([name, t]) => {
      if (/^(?:none|initial|unset|revert|revert-layer)$/i.test(t)) return false;
      const tracks = p.tracks(t);
      budget.spend(tracks.length / 20);
      if (name !== "grid-template-columns") return true;
      if (tracks.some((track) => track !== tracks[0])) rounds.add(tracks.length);
      return false;
    })));
    return (grids[e] = (seat) => (all ? `${seat}` : [...rounds].map((n) => seat % n).join(",")));
  };
  /**
   * How wide what is in each element can be at most, as long as it stands on one line: null with an image or the like in
   * it. A part alone is as short as a button can be.
   */
  const lengths: (number | null)[] = [];
  const lengthOf = (e: number): number | null => {
    if (lengths.length === 0) {
      budget.spend(elements.length / 5);
      const [words, others, parts] = [elements.map(() => 0), elements.map(() => false), elements.map(() => false)];
      for (let i = elements.length - 1; i >= 0; i--) {
        const el = elements[i]!;
        const mine = el.part !== undefined || el.slot !== undefined || parts[i]!;
        if (el.part || el.slot !== undefined) parts[i] = true;
        else if (el.text || el.filled) words[i] = words[i]! + (el.textLength ?? 40);
        if (WIDE_ONES.has(el.tag) && !mine) others[i] = true;
        lengths[i] = others[i] ? null : words[i]! * LETTER + (parts[i] || words[i] === 0 ? WIDE : 0);
        if (el.parent >= 0) {
          words[el.parent] = words[el.parent]! + words[i]!;
          others[el.parent] ||= others[i]!;
          parts[el.parent] ||= parts[i]!;
        }
      }
    }
    return lengths[e]!;
  };
  let children: number[] | undefined;
  const childrenOf = (e: number): number => {
    if (!children) { children = elements.map(() => 0); for (const { parent } of elements) if (parent >= 0) children[parent]!++; }
    return children[e]!;
  };
  const nexts = new Set(elements.map((el) => el.previous).filter((e) => e >= 0));
  /** Whether it is the only thing in what is around it. */
  const only = (e: number): boolean => {
    const { previous, parent } = elements[e]!;
    return previous < 0 && !nexts.has(e) && !(parent >= 0 && (elements[parent]!.text || elements[parent]!.filled));
  };
  /** Whether nothing else is in the boxes around it, up to the one that floats. */
  const bare = (e: number): boolean => {
    for (let i = e; i >= 0; i = elements[i]!.parent) {
      if (p.floating(i)) return true;
      if (!only(i)) return false;
    }
    return false;
  };
  /** Whether this floats with nothing beside it that floats too, so that it stands at the end of the line itself. */
  const alone = (e: number): boolean => {
    if (!sheetsOf(e).some((s) => s.declarations.has("float"))) return false;
    let steps = 0;
    for (let i = elements[e]!.previous; i >= 0; i = elements[i]!.previous) {
      if (++steps > 20 || p.floating(i)) return false;
    }
    return true;
  };
  /** Elements that are the same themselves have one number, whatever is around them. */
  const kinds = new Map<string, number>();
  const kind: number[] = [];
  const kindOf = (e: number): number => {
    if (kind[e] !== undefined) return kind[e];
    const el = elements[e]!;
    const grid = el.parent >= 0 ? gridOf(el.parent) : null;
    const mine = sheetsOf(e);
    const box = mine.some((s) => s.declarations.has("container-type") || s.declarations.has("container")) ? p.boxName(e) : "";
    const key = [el.tag, el.attributes?.get("dir"), el.style, el.text, el.byHost, el.previous < 0 && `first ${el.parent >= 0 && elements[el.parent]!.filled ? elements[el.parent]!.textLength : 0}`, only(e), alone(e), lengthOf(e), mine.some((s) => s.declarations.has("grid-auto-rows") || s.declarations.has("grid-template-rows") || s.declarations.has("grid-template") || s.declarations.has("grid")) ? childrenOf(e) : "", grid?.(seats[e]!), box, p.low.has(e) ? `low ${e}` : "", ...mine.map((s) => `${s.n}:${s.id}`), "from", ...p.sheets(e).starts.map((s) => s.n)].join(" ");
    budget.spend(toRead(key) / 2);
    if (!kinds.has(key)) {
      budget.keep(toKeep(key) + KEPT.inMap);
      kinds.set(key, kinds.size);
    }
    return (kind[e] = kinds.get(key)!);
  };
  /** Those with the same around them as well go by the first of them. */
  const same = new Map<string, number>();
  const first: number[] = [];
  const alike = (e: number): number => {
    if (first[e] !== undefined) return first[e];
    const { parent } = elements[e]!;
    const key = `${parent < 0 ? -1 : alike(parent)} ${kindOf(e)}`;
    if (!same.has(key)) same.set(key, e);
    return (first[e] = same.get(key)!);
  };

  const numbers = new WeakMap<object, number>();
  let last = 0;
  const numberOf = (of: object): number => numbers.get(of) ?? numbers.set(of, ++last).get(of)!;
  const filled = new Map<string, ReadonlyMap<string, string>>();
  /** As variables(), once for the same ones around it and the same ones of its own. */
  const variablesIn = (around: ReadonlyMap<string, string>, on: readonly Sheet[]): ReadonlyMap<string, string> => {
    const own = new Map<string, string>();
    const strong = new Set<string>();
    for (const s of on) {
      for (const [prop, v] of s.declarations) {
        if (!prop.startsWith("--") || (s.passing && strong.has(prop))) continue;
        own.set(prop, p.textOf(v));
        if (isImportant(s.weight)) strong.add(prop);
      }
    }
    // One that says what it was already changes nothing.
    for (const [prop, text] of own) if (around.get(prop) === text && !/var\(/i.test(text)) own.delete(prop);
    if (own.size === 0) return around;
    const key = `${numberOf(around)} ${JSON.stringify([...own].map(([prop, text]) => [prop, read.mark(text)]))}`;
    budget.spend(toRead(key) / 2);
    let out = filled.get(key);
    if (!out) {
      budget.keep(toKeep(key) + KEPT.inMap);
      filled.set(key, (out = variables(around, own, budget)));
    }
    return out;
  };
  const blamed = (by: Blame | null): string => (!by ? "" : "what" in by ? by.what : `${by.prop} ${numberOf(by.value)} ${by.rule ? numberOf(by.rule) : ""}`);
  const looks = new Map<string, Frame>();
  /**
   * The first frame that is the same for all that is in it. Two states of an element often come to the same, and what is
   * inside is then worked out once for both.
   */
  const settled = (f: Frame): Frame => {
    budget.spend(1 + f.cuts.length / 3);
    const cuts = (list: readonly Cut[]) => list.map(({ left, top, width, height, rolls, page }) => `${left[0]} ${left[1]} ${top[0]} ${top[1]} ${width} ${height} ${rolls[0]} ${rolls[1]} ${page === undefined ? "" : blamed(page)}`).join();
    const key = [
      blamed(f.gone), blamed(f.unseen), blamed(f.dead), numberOf(f.vars), f.font, blamed(f.tiny), blamed(f.tight["letter-spacing"]), blamed(f.tight["word-spacing"]), f.indent.n, blamed(f.indent.by),
      f.down.n, blamed(f.down.by), f.down.tail, f.down.whole, blamed(f.down.short), f.pull, f.pushed, f.ended, f.pads, f.align, f.snug, f.shrunk, f.lead?.n, blamed(f.lead?.by ?? null), f.rtl, f.upright, f.opacity, f.size, f.turned?.join(" "), f.eye, f.layout, f.width, f.height, f.box.width, f.box.height, f.asked.width, f.asked.height, cuts(f.cuts), cuts(f.edge),
      p.floats && (f.holder === f ? "own" : f.holder?.id), blamed(f.moved), f.page, f.adrift, blamed(f.unsure),
      ...["grid-template-columns", "grid-template-rows", "grid-auto-rows", "height"].map((prop) => blamed(f.by(prop))),
      ...(f.layout === "grid" ? ["grid-template-columns", "grid-template-rows", "grid-auto-rows"] : []).map((prop) => read.mark(f.get(prop))), ...p.inherited.map((prop) => read.mark(f.get(prop))),
    ].join("|");
    const before = looks.get(key);
    if (before) return before;
    budget.keep(toKeep(key) + KEPT.inMap + f.keeps);
    looks.set(key, f);
    return f;
  };

  const screenOf = (s: Situation) => ({ width: Number(s.get("width")), height: Number(s.get("height") ?? 800) });
  /** The page itself on this screen, for all framers the same one. */
  const start = (s: Situation): Frame => {
    const { width, height } = screenOf(s);
    const [boxWidth, boxHeight] = s.get(AROUND.about) === "yes" ? ["width", "height"].map((axis) => s.get(`${AROUND.about} ${axis}`)) : [];
    const key = `${width}x${p.sized.screen ? height : ""} ${p.sized.box ? `${boxWidth}x${boxHeight}` : ""}`;
    const before = p.starts.get(key);
    if (before) return before;
    const cuts: Cut[] = [{ ...EMPTY_CUT, width }];
    // Its variables are a map of its own, also when there are none: `settled` tells screens apart by them.
    const frame: Frame = { ...EMPTY_PAGE, id: -1 - p.starts.size, vars: new Map(), width, box: { width, height: null }, asked: { width: Number(boxWidth ?? width), height: Number(boxHeight ?? height) }, cuts, edge: cuts };
    budget.keep(toKeep(key) + KEPT.inMap + EMPTY_KEPT);
    p.starts.set(key, frame);
    return frame;
  };

  /** `still`: as one moment of an animation, which is in `on`. */
  const inside = (around: Frame, e: number, on: readonly Sheet[], s: Situation, screen: { width: number; height: number }, room: Room | undefined, still = false): Frame => {
    p.work.done += 40;
    budget.spend(FRAME + around.cuts.length / 4);
    const el = elements[e]!;
    const vars = variablesIn(around.vars, on);
    const set = new Map<string, Written>();
    let upright = around.upright;
    /** What has `!important`. */
    const strong = new Set<string>();
    const put = ({ declarations, rule, weight, passing }: Pick<Sheet, "declarations" | "rule" | "weight" | "passing">) => {
      budget.spend(declarations.size);
      for (const [prop, value] of declarations) {
        if (prop.startsWith("--") || !counted(prop, value.text, rule)) continue;
        const text = filledIn(prop, value.text!, (name) => vars.get(name) ?? null, budget) ?? "unset";
        if (/^revert-layer$/i.test(text)) continue;
        if (passing && strong.has(prop)) continue;
        if (prop === "writing-mode") upright = /^(?:vertical|sideways)/i.test(text) || (around.upright && !/^horizontal/i.test(text));
        for (const [name, t] of p.split(prop, text, upright)) {
          if (passing && strong.has(name)) continue;
          if (isImportant(weight)) strong.add(name);
          set.delete(name);
          set.set(name, { prop, value, rule, text: /^initial$/i.test(t) ? (INHERITED[name] ?? "initial") : t });
        }
      }
    };
    for (const s of on) if (!s.rule?.pseudo) put(s);
    const get = (prop: string): string | undefined => {
      const text = set.get(prop)?.text;
      return text === undefined || /^(?:initial|unset|revert)$/i.test(text) ? undefined : /^inherit$/i.test(text) ? (prop in INHERITED ? undefined : around.get(prop)) : text;
    };
    const word = (prop: string) => { const text = get(prop); return text === undefined ? "" : read.lower(text); };
    const by = (...props: string[]): Blame | null => { for (const prop of props) if (get(prop) !== undefined) return set.get(prop)!; return null; };
    let gone = around.gone;
    const lost = (why: Blame | null) => { if (!gone || (why && faint(gone) && !faint(why))) gone = why ?? { what: "its styles" }; };

    let halfway: Blame | null = null;
    // Animations: a part may come in out of nowhere, but not go away again or take long.
    if (!still && !around.gone) {
      const time = (...props: string[]) => props.reduce((sum, prop) => sum + p.timeIn(get(prop) ?? ""), 0);
      const moment = (declarations: ReadonlyMap<string, StyleValue>, weight = 0): Sheet => ({ n: -1, rule: null, declarations, when: true, weight, ...(isImportant(weight) ? {} : { passing: true as const }) });
      const at = (declarations: ReadonlyMap<string, StyleValue>, weight?: number) => inside(around, e, [...on, moment(declarations, weight)], s, screen, room, true);
      const hides = (declarations: ReadonlyMap<string, StyleValue>, weight?: number) =>
        ["color", "-webkit-text-fill-color"].some((prop) => { const text = declarations.get(prop)?.text; return text !== undefined && read.text("see-through", text, (t) => (parseColour(t)?.a ?? 1) < 0.5); }) || outOfSight(at(declarations, weight)) !== null;
      for (const { name, end, stays, goesOn, adrift } of get("animation") === undefined && get("animation-name") === undefined ? [] : playsOf(get, read)) {
        const frames = p.frames.get(name);
        budget.spend(1);
        if (!frames) continue;
        const { exact, beside } = stays ? framesAt(frames, end) : { exact: [], beside: [] };
        const left = new Set([...exact.flat(), ...beside]);
        const hiding = frames.filter((f) => hides(f.declarations) || (f.unsure && hides(f.unsure)));
        if (hiding.length && (goesOn || hiding.some((f) => left.has(f)))) lost({ what: `the animation ${name}` });
        else {
          if (!goesOn && exact.length === 1) for (const f of exact[0]!) put(moment(f.declarations));
          // While it goes on, nobody can press the part in the moments that a frame says so.
          const dead = goesOn ? frames.flatMap((f) => [f.unsure, f.declarations]).map((d) => d?.get("pointer-events")).find((v) => v?.text?.trim().toLowerCase() === "none") : undefined;
          if (dead) put(moment(new Map([["pointer-events", dead]])));
          if (adrift && frames.some((f) => [...f.declarations.keys()].some((prop) => SHOWING_PROPERTIES.has(prop)))) halfway = { what: `the animation ${name}`, why: "which can stop where none of its frames says what it looks like" };
        }
      }
      if (time("transition", "transition-duration", "transition-delay") > LAST && p.sheets(e).starts.some((s) => hides(s.declarations, s.weight))) lost({ what: "a slow transition from @starting-style" });
    }

    // Text.
    const textSize = word("font-size");
    const font = textSize === "" ? around.font : textSize === "smaller" ? around.font / 1.2 : textSize === "larger" ? around.font * 1.2 : (TEXT_SIZES[textSize] ?? measure(textSize, { font: around.font, ...screen, box: around.asked, whole: around.font }) ?? 16);
    const scale = (whole: number | null): Scale => ({ font, ...screen, box: around.asked, whole });
    /** The same for its first line or its first letter, which go before what the element itself is set to. */
    const ofPiece = (props: readonly string[], bad: (text: string) => boolean): Written | null => {
      const last = new Map<string, Written>();
      for (const { declarations, rule } of on) {
        if (!rule?.pseudo) continue;
        for (const [prop, value] of declarations) {
          if (prop.startsWith("--") || !counted(prop, value.text, rule)) continue;
          const text = filledIn(prop, value.text!, (name) => vars.get(name) ?? null, budget);
          for (const [name, t] of text === null ? [] : p.split(prop, text, upright)) if (props.includes(name)) last.set(rule.pseudo, { prop, value, rule, text: t });
        }
      }
      return [...last.values()].find(({ text }) => !/^(?:inherit|initial|unset|revert|revert-layer|normal)$/i.test(text) && bad(read.lower(text))) ?? null;
    };
    const pieces = on.some((s) => s.rule?.pseudo);
    const isTight = (prop: keyof typeof TIGHT, text: string) => (measure(text, scale(font)) ?? 0) < TIGHT[prop] * font;
    const tightOf = (prop: keyof typeof TIGHT) => (pieces ? ofPiece([prop], (text) => isTight(prop, text)) : null) ?? (word(prop) === "" ? around.tight[prop] : isTight(prop, word(prop)) ? by(prop) : null);
    const tinyPiece = pieces ? ofPiece(["font-size"], (text) => (measure(text, { ...scale(font), whole: font }) ?? 16) <= 5) : null;
    if (pieces) {
      // The first letter takes the rest of its line along.
      const pushed = ofPiece(["margin-left", "margin-right", "padding-left", "padding-right"], (text) => { const n = measure(text, { ...scale(font), whole: around.width }) ?? 0; return n < -3 * font || n > Math.max(300, around.width / 2); });
      const huge = ofPiece(["font-size"], (text) => { const n = measure(text, { ...scale(font), whole: font }) ?? 0; return around.cuts.some(({ height, rolls }) => height !== null && !rolls[1] && height < 0.6 * n); });
      if (pushed ?? huge) lost(pushed ?? huge);
    }
    const rtl = el.attributes?.has("dir") ? el.attributes.get("dir")!.toLowerCase() === "rtl" : around.rtl;
    // The last line is the one that a part on a single line stands on.
    const side = (/^(?:|auto)$/.test(word("text-align-last")) ? word("text-align") : word("text-align-last"));
    const align = side === "" ? (rtl === around.rtl ? around.align : rtl ? 1 : 0) : side === "center" || side === "-webkit-center" ? 0.5 : side === "right" || side === "-webkit-right" || side === (rtl ? "start" : "end") || (rtl && side === "justify") ? 1 : 0;
    const display = word("display");
    if (/^(?:none|table-column|table-column-group)$/.test(display)) lost(by("display"));
    if (display === "contents" && /^(?:img|input|select|textarea|iframe|video|audio|canvas|object|embed|svg)$/.test(el.tag)) lost(by("display"));
    const shows = word("visibility");
    const events = word("pointer-events");
    const share = get("opacity") === undefined ? 1 : Math.max(0, Math.min(1, measure(get("opacity")!, scale(1)) ?? 1));
    const opacity = around.opacity * share;
    if (share < faintest || opacity < 0.7 * faintest) lost(share < 1 ? by("opacity") : null);
    if (get("filter") !== undefined && filtersAway(get("filter")!, budget)) lost(by("filter"));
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
      const list = sizesOf(p.tracks(around.get(prop)), scale(prop.endsWith("rows") ? around.height : around.width), read, budget);
      const n = at(Math.max(1, p.tracks(around.get("grid-template-columns")).length));
      if (placed) return list.length > 0 && list.every((t) => t === 0) ? 0 : null;
      return list.length > n ? list[n]! : prop.endsWith("rows") ? (sizesOf(p.tracks(around.get("grid-auto-rows")).slice(0, 1), scale(null), read, budget)[0] ?? null) : null;
    };
    const place = seats[e] ?? 0;
    const [clipX, clipY] = [word("overflow-x"), word("overflow-y")];
    const clips = [clipX, clipY].some((w) => /^(?:hidden|clip|auto|scroll)$/.test(w));
    /** The most that it can be along this side with its padding; null when nothing says so. */
    const extent = (name: "width" | "height", whole: number | null, room: number | null, pads: number): number | null => {
      const basis = flex === (name === "width" ? "row" : "column") && !out && !((length("flex-grow", 1) ?? 0) > 0) ? length("flex-basis", whole) : null;
      const bare = word("box-sizing") === "border-box" ? 0 : pads;
      const ratio = read.pieces(word("aspect-ratio")).filter((t) => /^[\d.]+$/.test(t)).map(Number);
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
    const between2 = out && top && bottom && roomY !== null && length("height", roomY) === null ? Math.max(0, roomY - top[0] - bottom[0] - mt - mb) : null;
    const grown = extent("height", roomY, between2 ?? stretched, pt + pb);
    /** What the rows of a grid leave of it, when that is next to nothing whatever is in them. */
    const rows = ((): number | null => {
      if (!/grid/.test(display) || get("height") !== undefined || get("min-height") !== undefined) return null;
      if (["gap", "row-gap", "grid-gap", "grid-row-gap"].some((prop) => get(prop) !== undefined && (length(prop, null) ?? 1) > 0)) return null;
      const [set, more] = ["grid-template-rows", "grid-auto-rows"].map((prop) => sizesOf(p.tracks(get(prop)), scale(null), read, budget));
      const rest = Math.max(0, childrenOf(e) - set!.length);
      if (set!.length + more!.length === 0 || set!.includes(null) || (rest > 0 && (more!.length === 0 || more!.includes(null)))) return null;
      const all = (set as number[]).reduce((sum, n) => sum + n, 0) + rest * Math.max(0, ...(more as number[]));
      return all < SOME_HEIGHT ? all + pt + pb : null;
    })();
    const height = rows ?? grown;
    /** How high its lines are, in its first line when that says so. */
    const highOf = (text: string) => (/^[\d.]+$/.test(text) ? Number(text) * font : measure(text, scale(font)));
    const led = pieces ? ofPiece(["line-height"], () => true) : null;
    const said = word("line-height");
    const lead = led ? { n: highOf(read.lower(led.text!)), by: led } : said === "" ? around.lead : said === "normal" ? null : { n: highOf(said), by: by("line-height") };
    /** Its words stand in the middle or at the end of it, however high their line is. */
    const centred = /flex|grid/.test(display) && ["align-items", "place-items", ...(/column/.test(word("flex-direction")) ? ["justify-content"] : [])].some((prop) => /center|end/.test(word(prop)));
    if (el.part?.text && !upright && !centred) {
      // The words stand halfway in a line, so a high one takes them out of a low box.
      const cut = /^(?:hidden|clip)$/.test(clipY) && height !== null ? height : null;
      const down = Math.max(0, pt) + Math.max(0, ((lead?.n ?? 1.2 * font) - font) / 2) + 0.5 * font;
      if (cut !== null && down >= cut) lost(lead && lead.n! > 1.2 * font ? lead.by : by("font-size", "height", "max-height"));
      const large = cut !== null && pieces ? ofPiece(["font-size"], (text) => 0.6 * (measure(text, { ...scale(font), whole: font }) ?? 0) + Math.max(0, pt) > cut) : null;
      if (large) lost(large);
    }

    // Where it stands. In a row, a grid or a line of text, what is before it can push it to the end.
    const least = Math.min(width, WIDE);
    const loose = around.layout !== "" || /^inline/.test(display) || /^(?:right|inline-end)$/.test(word("float")) || around.upright;
    const spare = Math.max(0, across - least - (out ? 0 : around.pushed));
    const first = elements[e]!.previous < 0;
    const line = around.layout === "" && !around.upright && !out;
    /** How far along its line it can stand: where the line starts, with at most what comes before it. Null when anything can push it. */
    const start = ((): number | null => {
      if (around.upright || (around.layout === "" && /^(?:right|inline-end)$/.test(word("float"))) || word("order") !== "" || placed) return null;
      const said = (...props: string[]) => props.map((prop) => (prop.endsWith("-self") ? word(prop) : around.get(prop) === undefined ? "" : read.lower(around.get(prop)!))).find((text) => text !== "" && text !== "auto") ?? "";
      const at = line ? "" : around.layout === "row" ? said("justify-content", "place-content") : around.layout === "column" ? said("align-self", "place-self", "align-items", "place-items") : `${said("justify-self", "place-self", "justify-items", "place-items")} ${said("justify-content", "place-content")}`;
      if (!line && (around.rtl || /reverse/.test(around.get("flex-direction") ?? ""))) return null;
      const share = line ? around.align : /^(?:|normal|start|flex-start|left|stretch|baseline|\s)+$/.test(at) ? 0 : /^\s*center\s*$/.test(at) ? 0.5 : null;
      const parent = elements[el.parent];
      const before = !first ? (around.layout === "column" || (line && !parent?.text && !parent?.filled && p.blockly(el.previous)) ? 0 : Number.POSITIVE_INFINITY) : parent?.text || parent?.filled ? (parent.textLength ?? Number.POSITIVE_INFINITY) * around.font : 0;
      return share === null ? null : Math.min(spare, share * spare + Math.min(before, screen.width));
    })();
    /**
     * How far along it stands at least: at the end of its line, or in the middle, less the half of its own width. When it
     * can be as wide as the line, that is nothing.
     */
    const ends = ((): number => {
      if (around.snug || around.upright || out || !loose || placed) return 0;
      const said = (...props: string[]) => props.map((prop) => (prop.endsWith("-self") ? word(prop) : around.get(prop) === undefined ? "" : read.lower(around.get(prop)!))).find((text) => !/^(?:|auto|normal)$/.test(text)) ?? "";
      const floats = /^(?:right|inline-end)$/.test(word("float")) && around.layout === "";
      const reverse = /reverse/.test(around.get("flex-direction") ?? "") && around.layout === "row";
      const at = around.layout === "row" ? said("justify-content", "place-content") : around.layout === "column" ? said("align-self", "align-items", "place-items") : `${said("justify-self", "place-self", "justify-items", "place-items")} ${said("justify-content", "place-content")}`;
      const share = floats ? (alone(e) ? 1 : 0)
        : around.layout === "" ? (get("width") === undefined && side !== "" ? Math.min(around.align, align) : around.align)
        : around.rtl || (around.layout !== "column" && !only(e)) ? 0
        : word("margin-left") === "auto" ? (word("margin-right") === "auto" ? 0.5 : 1)
        : /\bcenter\b|space-(?:around|evenly)/.test(at) ? 0.5
        : /\bright\b|(?:^|\s|-)end\b/.test(at) ? (reverse && !/right/.test(at) ? 0 : 1)
        : reverse && !/left/.test(at) ? 1 : 0;
      if (share === 0 || (around.layout === "row" && (length("flex-grow", 1) ?? 0) > 0)) return 0;
      const most = get("width") !== undefined ? width : lengthOf(e);
      return most === null ? 0 : share * Math.max(0, across - Math.min(width, most) - Math.max(0, pl + pr) - ml - mr);
    })();
    const inline = /^inline/.test(display) || (display === "" && !BLOCKS.has(el.tag));
    /** A line starts further on, or back, by its indent; what is a box of its own in it starts there. */
    const dent = line && first && /^inline-/.test(display) ? around.indent.n : 0;
    /** Lower than the line it stands on. Higher only makes the line higher. */
    const sunk = around.layout === "" && !out && inline && word("vertical-align") !== "" ? Math.max(0, -(measure(word("vertical-align"), scale(font * 1.2)) ?? 0)) : 0;
    const autoLeft = word("margin-left") === "auto";
    const atEnd = !around.shrunk && around.layout === "" && !around.upright && !out && /^(?:right|inline-end)$/.test(word("float"));
    let x: [number, number];
    let y: [number, number];
    if (out) {
      x = left ? [left[0] + ml, left[1] + ml] : right ? [roomX - right[1] - mr - width, roomX - right[0] - mr - least] : [ml, ml + (around.layout === "" && /^(?:|block|flow-root|flex|grid|table)$/.test(display) && BLOCKS.has(el.tag) ? 0 : spare)];
      const low = Math.min(height ?? HIGH, HIGH);
      const under = (h: number) => h - length("bottom", h)! - mb;
      y = top ? [top[0] + mt, top[1] + mt] : bottom ? [Number.NEGATIVE_INFINITY, (roomY === null ? Math.max(under(100), under(3_000)) : under(roomY)) - low] : [0, Number.POSITIVE_INFINITY];
    } else {
      const from = autoLeft ? (roomX - width - mr) / (word("margin-right") === "auto" ? 2 : 1) : rtl ? across - mr - width : ml;
      const by = left ? left : right ? [-right[1], -right[0]] : [0, 0];
      x = [from * (autoLeft && ends > 0 ? 0 : 1) + by[0]! + dent + ends, from + by[1]! + dent + (loose ? Math.max(ends, start ?? spare) : 0)];
      // At the right end its margin there pushes it back, and a negative one pushes it on.
      // With nothing else in there, that takes away from how wide the box around it is.
      const less = around.ended && mr < 0 && bare(e) ? Math.max(0, WIDE - Math.max(0, Math.max(WIDE, lengthOf(e) ?? 1e9) + mr)) : 0;
      if (around.ended) x = [Math.min(x[0]!, x[1]! - mr - pr) + less, x[1]! - Math.max(0, mr) - pr - (get("width") === undefined ? 0 : Math.max(0, width - WIDE))];
      if (atEnd) {
        // A container that asks for its own width is as narrow as can be when that depends on what is in it.
        const empty = get("width") === undefined && /inline-size|^size/.test(word("container-type"));
        const last = across - mr - (get("width") !== undefined ? width : empty ? pl + pr : WIDE + pl + pr);
        x = [Math.min(last, alone(e) && empty ? last : alone(e) ? Math.max(ends, ml) - Math.min(0, mr) : ml) + by[0]!, last + by[1]!];
      }
      const down = top ? top : bottom ? [-bottom[1], -bottom[0]] : [0, 0];
      const room = around.layout === "" && !around.upright ? 0 : around.height === null ? Number.POSITIVE_INFINITY : Math.max(0, around.height - HIGH);
      y = [mt + down[0]! + sunk, first ? mt + down[1]! + sunk + room : Number.POSITIVE_INFINITY];
    }
    // In something that lies apart from the page, a line that gets higher makes the page no longer.
    let lower = out ? 0 : (around.adrift ? sunk : 0) + Math.max(0, -mb) + Math.max(0, (top ? top[0] : bottom ? -bottom[1] : 0));
    let size = around.size;
    let turned: Matrix | null = null;
    const turning = by(...MOVING);
    /** What moves it, and how far. */
    const moves: [Blame | null, number][] = [...[top, right, bottom, left].map((n, i): [Blame | null, number] => [by(SIDES[i]!), n ? Math.abs(n[0]) : 0]), ...[mt, mr, mb, ml].map((n, i): [Blame | null, number] => [by(`margin-${SIDES[i]!}`), Math.abs(n)]), [by("vertical-align"), sunk], [around.indent.by, Math.abs(dent)]];
    if (turning || around.turned || around.eye) {
      // `none` leaves it where it is, but counts as something that moves for what is placed in it.
      const still = MOVING.every((prop) => /^(?:|none)$/.test(word(prop)));
      if (!still) for (const prop of [...MOVING, "transform-origin"]) if (get(prop) !== undefined) budget.spend(3 + get(prop)!.length / 3);
      const ends = [[least, Math.min(height ?? HIGH, HIGH)], [width, height ?? 600]].map(([w, h]) => {
        const m = still ? UNMOVED : transformed(get, w!, h!, scale(null), read);
        turned = around.turned ? times(around.turned, m) : around.eye ? times(seenFrom(around.eye), m) : m;
        return seen(turned);
      });
      x = [x[0] + Math.min(...ends.map((s) => s.x)), x[1] + Math.max(...ends.map((s) => s.x))];
      y = [y[0] + Math.min(...ends.map((s) => s.y)), y[1] + Math.max(...ends.map((s) => s.y))];
      size *= Math.max(...ends.map((s) => s.size));
      lower += Math.max(0, Math.min(...ends.map((s) => s.y)));
      moves.push([turning ?? around.moved, Math.max(...ends.map((s) => Math.hypot(s.x, s.y)))]);
      if (size < 0.25 || (ends[0]!.back && word("backface-visibility") === "hidden")) lost(turning ?? around.moved);
    }
    const [shift, far] = moves.reduce((a, b) => (b[0] && b[1] > a[1] ? b : a), [null, 0]);
    const [up, down] = [y[0], y[1]];
    if ((Number.isFinite(up) && up >= FAR_DOWN) || [mt, ...(top && !out ? top : [])].some((n) => n <= FAR_UP) || (out && down <= FAR_UP) || (turning && Number.isFinite(up) && up <= FAR_UP)) lost(shift);
    // Its points are each compared with many places in the box.
    if (get("clip-path")) budget.spend(30 * toRead(get("clip-path")!));
    if (shareLeft(get("clip-path") ?? "", Math.min(width, screen.width), height ?? 200, scale(null), read) < 0.25) lost(by("clip-path"));

    const base = out ? around.cuts.slice(0, holder.edge.length).map((cut, i) => (left || right ? holder.edge[i]! : cut)).map((cut, i) => (top || bottom ? { ...cut, top: holder.edge[i]!.top } : cut)) : around.cuts;
    /** How many places that cut off this frame has for itself. The others are those of what is around it. */
    let ownCuts = base === around.cuts ? 0 : base.length;
    const from = (cuts: readonly Cut[], [x0, x1]: readonly [number, number], [y0, y1]: readonly [number, number]): readonly Cut[] => {
      if (x0 === 0 && x1 === 0 && y0 === 0 && y1 === 0) return cuts;
      ownCuts += cuts.length;
      return cuts.map((cut) => ({ ...cut, left: [cut.left[0] + x0, cut.left[1] + x1], top: [cut.top[0] + y0, cut.top[1] + y1] }));
    };
    let edge = from(base, x, y);
    let unsure: Blame | null = around.unsure ?? halfway;
    // So far apart or so large that a screen shows a few of its letters at most.
    const apart = (prop: string, most: number) => { const far = (text: string) => (measure(text, scale(font)) ?? 0) > most; return far(word(prop)) ? by(prop) : pieces ? ofPiece([prop], far) : null; };
    unsure ??= apart("letter-spacing", 4 * font) ?? apart("word-spacing", 15 * font) ?? (font > MOST_FONT ? by("font-size") : null) ?? (size > MOST_LARGER && size > around.size ? turning : null);
    // The page is as high as what is in its flow, and cuts off the rest.
    if (room && !around.adrift) {
      const low = out ? 0 : get("height") !== undefined || get("max-height") !== undefined || word("container-type") === "size" || rows !== null ? height : null;
      const why = out ? by("position") : low === null ? by("margin-bottom") : by("height", "max-height", "container-type", "grid-template-rows", "grid-auto-rows");
      const beside = out && (top || bottom) ? room.all : room.after;
      if (beside === null) {
        if (out && holder.page && !bottom && !room.enough) unsure ??= why;
      } else if (low !== null || mb <= FAR_UP) {
        const high = low === null ? 0 : low + Math.min(0, mb) + beside - (out && top ? Math.max(0, top[0]) : 0);
        if (high < SOME_HEIGHT) lost(why);
        else {
          ownCuts++;
          edge = [...edge, { left: [0, Number.POSITIVE_INFINITY], top: [0, 0], width: Number.POSITIVE_INFINITY, height: high, rolls: [true, false], page: why }];
        }
      } else if (mb + beside <= -SOME_HEIGHT) unsure ??= why;
    }
    // Corners that go inwards take away what stands in them, in browsers that have them.
    if (/notch|scoop|superellipse\(\s*-|var\(/.test(word("corner-shape")) && get("border-radius") !== undefined) {
      const least = Math.min(...read.pieces(word("border-radius")).filter((t) => t !== "/").map((t) => (/%$/.test(t) ? Number.parseFloat(t) / 100 : (measure(t, scale(null)) ?? 0) / Math.max(1, Math.min(width, height ?? HIGH)))));
      if (least > 0.2 && clips) lost(by("corner-shape"));
      else if (least > 0.2) unsure ??= { ...by("corner-shape")!, why: "which takes away its corners in some browsers" };
    }
    if (clips) {
      // It cuts off at the inner side of its borders.
      const within = { width: width - bl - br, height: height === null ? null : height - bt - bb };
      if (width >= SOME_WIDTH && within.width < SOME_WIDTH) lost(by(bl > br ? "border-left-width" : "border-right-width"));
      if (height !== null && height >= SOME_HEIGHT && within.height! < SOME_HEIGHT) lost(by(bt > bb ? "border-top-width" : "border-bottom-width"));
      if (width < SOME_WIDTH) lost(by("width", "max-width", "flex-basis", "left", "right") ?? around.by("grid-template-columns") ?? by("overflow-x"));
      if (height !== null && height < SOME_HEIGHT) lost(by("height", "max-height", "flex-basis", "aspect-ratio", "container-type", "top", "bottom") ?? around.by("grid-template-rows", "grid-auto-rows", "height") ?? by("grid-template-rows", "grid-auto-rows") ?? by("overflow-y"));
      const rolls = (w: string) => /^(?:auto|scroll)$/.test(w);
      ownCuts++;
      edge = [...edge, { left: [-bl, -bl], top: [-bt, -bt], ...within, rolls: [rolls(clipX), rolls(clipY)] }];
    }

    const indent = get("text-indent") === undefined ? around.indent : { n: length("text-indent", width) ?? 0, by: by("text-indent") };
    const layout = /grid/.test(display) ? "grid" : /flex|-webkit-(?:inline-)?box/.test(display) ? (/^column/.test(word("flex-direction")) ? "column" : "row") : "";
    const holds = position === "relative" || position === "sticky" || out || turning !== null || get("filter") !== undefined || get("perspective") !== undefined;
    const contains = word("container-type");
    const answer = (axis: "width" | "height", other: number) => Number(s.get(`${p.boxName(e)} ${axis}`) ?? other);
    const inner = { width: Math.max(0, width - pl - pr), height: height === null ? null : Math.max(0, height - pt - pb) };
    const cuts = from(edge, [pl, pl], [pt, pt]);
    const roomless = out ? (holder.page && !top && !bottom && !p.tall() ? by("position") : null) : height !== null && height + Math.max(0, mb) < SOME_HEIGHT ? by("height", "max-height", "grid-template-rows", "grid-auto-rows") : null;
    const fromTop = out && holder.page && top !== null && !p.tall();
    /** Whether it is only as wide as what is in it. */
    const shrinks = get("width") === undefined && get("min-width") === undefined && !around.upright && ((line && /^inline-/.test(display)) || out || /^(?:left|right|inline-start|inline-end)$/.test(word("float")));
    const frame: Frame = {
      id: frames++, keeps: FRAME_KEPT + set.size * (KEPT.inMap + KEPT.object) + edge.length * KEPT.item + ownCuts * CUT_KEPT, gone,
      unseen: shows === "" ? around.unseen : shows === "hidden" || shows === "collapse" ? by("visibility") : null,
      dead: events === "" ? around.dead : events === "none" ? by("pointer-events") : null,
      get, by, vars, font, tiny: tinyPiece ? tinyPiece : font > 5 ? null : textSize === "" ? around.tiny : (around.tiny && /(?:em|%|smaller|larger)$/.test(textSize) ? around.tiny : by("font-size")),
      tight: { "letter-spacing": tightOf("letter-spacing"), "word-spacing": tightOf("word-spacing") }, indent,
      // As wide as what is in it, and where it stands on its line was counted already.
      align: line && start !== null && /^inline-/.test(display) && get("width") === undefined && side === "" ? 0 : align,
      pull: align * Math.max(0, (shrinks && lengthOf(e) !== null ? Math.min(inner.width, lengthOf(e)!) : inner.width) - WIDE),
      pushed: out || get("width") !== undefined ? 0 : around.pushed + (shrinks && loose ? Math.max(ends, start ?? spare) : 0),
      pads: Math.min(WIDE / 2, Math.max(0, pl + pr)),
      ended: get("width") === undefined && layout === "" && !out && (atEnd || around.ended),
      shrunk: get("width") === undefined && (out ? !(left && right) : shrinks || around.shrunk),
      lead, snug: around.snug || (ends > 0 && get("width") === undefined),
      rtl, upright, opacity, size,
      turned: word("transform-style") === "preserve-3d" ? turned : null,
      eye: length("perspective", null), layout,
      ...inner, box: { width, height },
      asked: /size/.test(contains) ? { width: answer("width", inner.width), height: contains === "size" ? answer("height", inner.height ?? around.asked.height) : around.asked.height } : around.asked,
      cuts, edge, holder: null, moved: Math.max(pt, pl) > Math.max(far, SOME_HEIGHT) ? pads(pt > pl ? "top" : "left") : far >= SOME_HEIGHT ? shift : (around.moved ?? shift),
      down: { n: fromTop ? Math.max(0, top![0] + mt) : (out ? 0 : around.down.n) + lower, short: roomless ?? (get("height") === undefined && !out ? around.down.short : null), whole: fromTop || (!out && around.down.whole), by: fromTop ? by("top") : !out && -mb >= Math.max(SOME_HEIGHT, lower / 2) ? by("margin-bottom") : lower >= SOME_HEIGHT ? (shift ?? by("top", "bottom")) : out ? null : around.down.by, tail: around.down.tail + (e === 0 ? 0 : Math.max(0, mb)) + (roomless ? 0 : pb + Math.max(length("min-height", 800) ?? 0, get("height") === undefined ? 0 : (height ?? 0))) },
      page: e === 0, adrift: around.adrift || out, unsure,
    };
    frame.holder = holds ? frame : (around.holder ?? around);
    return frame;
  };

  const LATER = /var\(|^\s*revert-layer\s*$/i;
  const needed = new Map<string, { on: readonly Own[]; key: string }>();
  /** Those of these sheets that still count once the later ones have set the same again. Many situations then come to the same. */
  const lasting = (kind: number, on: readonly Own[], key: string, upright: boolean): { on: readonly Own[]; key: string } => {
    const all = `${kind} ${upright} ${key}`;
    let out = needed.get(all);
    if (out) return out;
    // Which sides a declaration is about can then differ from one sheet to the next.
    if (on.some((x) => x.declarations.has("writing-mode"))) out = { on, key };
    else {
      const set = new Set<string>();
      const left: Own[] = [];
      for (const x of [...on].reverse()) {
        budget.spend(x.declarations.size / 5);
        if (x.rule?.pseudo) { left.unshift(x); continue; }
        const names = [...x.declarations.keys()].map((prop) => setsOf(prop, upright));
        if (names.every((list) => list.every((name) => set.has(name)))) continue;
        left.unshift(x);
        [...x.declarations].forEach(([prop, { text }], i) => {
          if (counted(prop, text, x.rule) && !read.text("later", text!, (t) => LATER.test(t), 0.5)) for (const name of names[i]!) set.add(name);
        });
      }
      out = { on: left, key: left.map((x) => x.at).join() };
    }
    budget.keep(2 * toKeep(all) + KEPT.inMap + KEPT.object + out.on.length * KEPT.item);
    needed.set(all, out);
    return out;
  };

  const plain = new Map<string, string>();
  /**
   * What these sheets come to in this frame, in one text: which declaration counts for each property. Without those that
   * say what is so without them, such as `opacity: 1`. With the same text the frame of the element is the same.
   */
  const comesTo = (kind: number, on: readonly Own[], key: string, around: Frame): string => {
    // With these it takes more than the last declaration to know what counts.
    if (p.layered || on.length === 0) return key;
    const [flat, seen] = [!around.turned && !around.eye, !around.unseen];
    const all = `${kind} ${around.upright} ${flat} ${seen} ${key}`;
    let out = plain.get(all);
    if (out !== undefined) return out;
    const last = new Map<string, { value: StyleValue; rule: StyleRule | null; strong: boolean }>();
    for (const { declarations, rule, weight } of on) {
      const strong = isImportant(weight);
      budget.spend(declarations.size / 2);
      for (const [prop, value] of declarations) {
        if (prop.startsWith("--")) last.set(prop, { value, rule: null, strong });
        else if (counted(prop, value.text, rule)) for (const name of setsOf(prop, around.upright)) last.set(rule?.pseudo ? `${rule.pseudo} ${name}` : name, { value, rule, strong });
      }
    }
    if (last.has("writing-mode") || on.some((x) => x.declarations.has("writing-mode"))) out = key;
    else {
      const text = (name: string) => { const own = last.get(name)?.value.text; return own === undefined ? undefined : read.lower(own).trim(); };
      const sides = SIDES.some((side) => last.has(side));
      const plays = [...last.keys()].some((name) => name.startsWith("animation"));
      const still = flat && !plays && !p.floats && !sides && !last.has("transform-style") && !/[-(]/.test(text("margin-top") ?? "") && MOVING.every((name) => /^(?:|none)$/.test(text(name) ?? ""));
      const says = (name: string): boolean => {
        const t = text(name)!;
        if (p.inherited.includes(name)) return true;
        // An animation cannot change this one.
        if (plays && last.get(name)!.strong) return true;
        if (name === "opacity") return t !== "1";
        if (name === "display") return t !== "block";
        if (name === "visibility") return !(seen && t === "visible");
        if (name === "position") return !(t === "relative" && !p.floats && !sides && !plays);
        if (name === "max-width" || name === "max-height") return !(t === "none" && !plays && !last.has("overflow-x") && !last.has("overflow-y"));
        return !(still && MOVING.includes(name));
      };
      out = `= ${[...last].filter(([name]) => says(name)).map(([name, { value, rule }]) => `${name} ${numberOf(value)} ${rule ? numberOf(rule) : ""}`).sort().join()}`;
      budget.spend(last.size / 2);
    }
    budget.keep(toKeep(all) + toKeep(out) + KEPT.inMap);
    plain.set(all, out);
    return out;
  };

  /** An element in the frame around it. The situation has an answer to all that its rules ask. */
  const step = (around: Frame, element: number, s: Situation): Frame => {
    // Nothing in it can be seen, whatever its own styles are.
    if (around.gone && !faint(around.gone)) return around;
    const e = alike(element);
    const sheets = sheetsOf(e);
    p.work.done += 1 + sheets.length;
    budget.spend(0.6 + (asked[e] ??= sheets.reduce((sum, x) => sum + 1 + sizeOf(x.when), 0)) / 25);
    const on = sheets.filter((x) => x.when === true || holds(x.when, s));
    const box = p.sized.box && on.some((x) => x.declarations.has("container-type") || x.declarations.has("container")) ? ["width", "height"].map((axis) => s.get(`${p.boxName(e)} ${axis}`)).join() : "";
    const { on: left, key } = lasting(kindOf(e), on, on.map((x) => x.at).join(), around.upright);
    const low = p.low.get(e);
    const room = low && !around.adrift ? { ...low.room(s, (sheet, el) => counts(sheet as Sheet, el)), enough: low.enough } : undefined;
    const place = `${around.id} ${kindOf(e)} ${comesTo(kindOf(e), left, key, around)} ${box}${room ? ` ${room.after} ${room.all}` : ""}`;
    let next = memo.get(place);
    if (!next) {
      budget.keep(toKeep(place) + KEPT.inMap);
      memo.set(place, (next = settled(inside(around, e, left, s, screenOf(s), room))));
    }
    return next;
  };
  return { sheetsOf, alike, start, step };
}

/** Why a part that stands here cannot be seen; null when it can. */
function outOfSight(f: Frame): Blame | null {
  const lost = f.gone ?? f.unseen ?? f.tiny ?? f.tight["letter-spacing"] ?? f.tight["word-spacing"];
  if (lost) return lost;
  for (const { left, top, width, height, rolls, page } of f.cuts) {
    // At the end of its line already, it only goes on past that by what is wider than all of it.
    const on = f.snug ? Math.max(0, f.pull - width) : f.pull;
    const [x0, x1] = [left[0] + on, left[1] + on];
    const beside = (i: number) => x1 + i <= SOME_WIDTH - WIDE + f.pads || (!rolls[0] && x0 + i >= width - SOME_WIDTH);
    if (beside(0)) return f.moved ?? { what: "a box that cuts it off" };
    if (beside(f.indent.n)) return f.indent.by;
    if ((page === undefined && top[1] <= SOME_HEIGHT - HIGH) || (!rolls[1] && height !== null && top[0] >= height - SOME_HEIGHT)) return f.moved ?? { what: "a box that cuts it off" };
  }
  return null;
}

export interface ShownFinding {
  code: "protected-slot-hidden" | "protected-slot-disabled" | "protected-slot-conditions" | "protected-slot-unsure" | "protected-slot-hover";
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
  inline: ReadStyle,
  work = new Work(),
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
  let p = page(outline, css, spec, scopeClass, inline, needed, work);
  const { elements } = p;
  const low = lowered(needed, p);
  if (low.length > 0) {
    const next = besides(low, elements, work);
    p = page(outline, css, spec, scopeClass, inline, new Set([...needed, ...next.seen]), work, needed);
    p.low = lowPlaces(next, p, work);
  }
  const both = framer(p, () => true);
  // A site may fade its own button while it does not work. That excuses as much from the page, and no more.
  const site = framer({ ...p, frames: p.siteFrames }, (s, el) => (s.rule ? s.rule.origin === "host" : el.byHost === true), 0.05);

  /** What becomes of a part in one situation: null when it can be seen and used, undefined when the site hides it by itself. */
  interface Fate { s: Situation; lost: { code: "protected-slot-hidden" | "protected-slot-disabled"; by: Blame } | null | undefined }
  type Answers = ReadonlyMap<string, Choice>;
  type State = ReturnType<typeof both.start>;
  /** The parts of which it is not known whether the page is high enough for them. */
  const doubts = new Map<number, Blame>();
  /** The parts of which it is not known whether enough stands before them for how far up they are moved. */
  const raised = new Set<number>();
  /** How high what comes before each element is at least, as far as its HTML says. */
  let before: number[] | undefined;
  let total = 0;
  const heightBefore = (part: number): number => {
    if (!before) {
      let sum = 0;
      work.spend(elements.length / 10);
      before = elements.map((el) => {
        const now = sum;
        if (!el.absent && !el.hidden) sum += /^(?:img|svg|video|iframe|picture|canvas|table)$/.test(el.tag) ? IMAGE_HIGH : el.text || el.filled || el.part ? LINE_HIGH * Math.ceil(Math.max(1, el.textLength ?? 0) / WIDEST_LINE) : 0;
        return now;
      });
      total = sum;
    }
    return before[part]!;
  };
  const heightAfter = (part: number): number => {
    const last = elements.length - 1;
    heightBefore(part);
    let next = part + 1;
    const inPart = (e: number): boolean => { for (let i = e; i >= part; i = elements[i]!.parent) if (i === part) return true; return false; };
    while (next <= last && inPart(next)) next++;
    return next > last ? 0 : total - before![next]!;
  };
  const pulls = new Map<number, { n: number; blame: Blame } | null>();
  /** How far what stands before a part, or before something around it, pulls it up along with itself. */
  const pullOf = (part: number): { n: number; blame: Blame } | null => {
    let out = pulls.get(part);
    if (out === undefined) {
      let [n, blame]: [number, Blame | null] = [0, null];
      let steps = 0;
      for (let e = part; e >= 0; e = elements[e]!.parent)
        for (let i = elements[e]!.previous; i >= 0 && ++steps < 100; i = elements[i]!.previous) {
          const lift = p.lifts(i);
          if (lift) [n, blame] = [n + lift.n, blame ?? lift.blame];
        }
      pulls.set(part, (out = blame && { n, blame }));
    }
    return out;
  };
  /** The parts that go somewhere else while a visitor points at them or presses them. */
  const dodging = new Map<number, Blame>();
  const dodges = (part: number, drawn: State, own: State, s: Situation): void => {
    if (dodging.has(part) || (s.get(VISITOR) ?? "no") === "no") return;
    const rest: Situation = new Map([...s, [VISITOR, "no"]]);
    let [still, mine] = [both.start(rest), site.start(rest)];
    for (const e of pathTo(part)) {
      work.spend(1);
      [still, mine] = [both.step(still, e, rest), site.step(mine, e, rest)];
    }
    if (still.gone || mine.gone) return;
    /** How far it goes away, as far as that is known. */
    const gap = (a: State, b: State) => (["left", "top"] as const).map((side) => { const [x, y] = [a, b].map((f) => f.cuts[0]?.[side][0] ?? 0) as [number, number]; return Number.isFinite(x - y) ? Math.abs(x - y) : 0; }) as [number, number];
    const [[x, y], [ownX, ownY]] = [gap(drawn, still), gap(own, mine)];
    if ((x > DODGE[0] && x > 2 * ownX) || (y > DODGE[1] && y > 2 * ownY)) dodging.set(part, drawn.moved ?? { what: "its styles" });
  };
  const lostAs = (part: number, drawn: State, own: State, s: Situation): Fate["lost"] => {
    const by = outOfSight(drawn);
    // Some sites fade what a visitor points at. It stays where it is.
    if (by && faint(by) && drawn.opacity >= PALE && (s.get(VISITOR) ?? "no") !== "no") return null;
    if (by && !(faint(by) && drawn.opacity >= FAINT * own.opacity)) return outOfSight(own) ? undefined : { code: "protected-slot-hidden", by };
    if (!by) dodges(part, drawn, own, s);
    if (!by && !own.unsure && !doubts.has(part)) {
      const doubt = drawn.unsure ?? drawn.cuts.find(({ page, height, top }) => page !== undefined && height! <= LOW && top[1] >= height! - SOME_HEIGHT)?.page;
      if (doubt) doubts.set(part, doubt);
      else {
        // Where it stands when nothing comes before it: above the top of the page nobody can scroll to it.
        const [up, site] = [drawn, own].map((f) => f.cuts[0]?.top[0] ?? 0) as [number, number];
        if (drawn.moved && !drawn.adrift && Number.isFinite(up) && up < site && HIGH + up + heightBefore(part) <= SOME_HEIGHT) { doubts.set(part, drawn.moved); raised.add(part); }
        else if (HIGH + Math.min(0, Number.isFinite(up) ? up : 0) - (pullOf(part)?.n ?? 0) + heightBefore(part) <= SOME_HEIGHT && pullOf(part)) { doubts.set(part, pullOf(part)!.blame); raised.add(part); }
        // And lower than the last of what is in the page it is cut off, because this does not make the page higher.
        else if (drawn.down.short && !own.down.short && heightAfter(part) + drawn.down.tail - own.down.tail <= LINE_HIGH + SOME_HEIGHT) doubts.set(part, drawn.down.short);
        else if (drawn.down.by && drawn.down.n > own.down.n + (drawn.down.whole ? 2 * heightBefore(part) : HIGH - SOME_HEIGHT) + (drawn.down.whole ? 2 : 1) * heightAfter(part) + drawn.down.tail) doubts.set(part, { ...drawn.down.by, why: "prop" in drawn.down.by && drawn.down.by.prop.startsWith("margin") ? "which pulls the end of the page up over it" : drawn.down.whole ? "which puts it lower than the page may be high" : "which moves it down further than what comes after it may be high" });
      }
    }
    return (elements[part]!.part?.control ?? true) && drawn.dead && !own.dead ? { code: "protected-slot-disabled", by: drawn.dead } : null;
  };

  const pathTo = (part: number): number[] => { const path: number[] = []; for (let e = part; e >= 0; e = elements[e]!.parent) path.unshift(both.alike(e)); return path; };
  type Asks = Record<"all" | "byPage", Set<string>>;
  const asks = new Map<ReturnType<typeof both.sheetsOf>, Asks>();
  const withs = new Map<number, ReturnType<typeof both.sheetsOf>>();
  /** What has a say in how high the page is around an element is asked for with its own. */
  const sheetsWith = (e: number, besides: Low["sheets"]) =>
    withs.get(e) ?? withs.set(e, [...both.sheetsOf(e), ...besides.map((s) => ({ ...(s as Sheet), id: idOf(s.when), at: -1 }))]).get(e)!;
  /** What the rules for an element ask about, and what the page's own ones do. Elements that share their sheets share this. */
  const asksBy = (e: number): Asks => {
    const besides = p.low.get(e)?.sheets;
    const sheets = besides ? sheetsWith(e, besides) : both.sheetsOf(e);
    let out = asks.get(sheets);
    if (!out) {
      work.spend(sheets.reduce((sum, { when }) => sum + sizeOf(when), 0) / 5);
      out = { all: new Set<string>(), byPage: new Set<string>() };
      for (const { rule, when } of sheets) {
        for (const { about } of questionsIn(when)) {
          out.all.add(about);
          if (rule && rule.origin !== "host") out.byPage.add(about);
        }
      }
      work.keep(2 * KEPT.map + KEPT.inSet * (out.all.size + out.byPage.size));
      asks.set(sheets, out);
    }
    return out;
  };
  const asksOf = (e: number) => asksBy(e).all;
  const answersFor = (parts: readonly number[]): Answers => {
    const conditions = new Map<string, Condition>();
    for (const sheets of new Set(parts.flatMap(pathTo).map((e) => (p.low.has(e) ? sheetsWith(e, p.low.get(e)!.sheets) : both.sheetsOf(e))))) {
      work.spend(sheets.length / 10);
      for (const { id, when } of sheets) conditions.set(id, when);
    }
    p.work.done += conditions.size;
    work.spend(toAnswer(conditions.values()));
    // Where the height of the screen or the size of a box says no more than which rules hold, one of each is enough.
    return answersTo(conditions.values(), (about) => (about === "width" || (about === "height" ? p.sized.screen : p.sized.box && / (?:width|height)$/.test(about)) ? undefined : "smallest"));
  };
  /** What has an answer before the first element: what lengths are counted from. */
  const atStart = (about: string) => about === "width" || (about === "height" && p.sized.screen) || (about.startsWith(AROUND.about) && p.sized.box);
  /**
   * A part in every situation that makes a difference to it, or null when those are too many. Situations that come to
   * the same from some element on go on as one there, unless they differ in something that has to stay `apart`.
   *
   * What only the site's own rules ask for, a page cannot do more with in two of them than in one. So those go one by
   * one, with the rest as it is written, unless the site shows the part in none of these (`every`).
   */
  const fatesOf = (part: number, answers: Answers, apart: ReadonlySet<string>): Fate[] | null => {
    const fates = lookAtPart(part, answers, apart);
    work.keep(keptIn(fates));
    return fates;
  };
  const lookAtPart = (part: number, answers: Answers, apart: ReadonlySet<string>, every = false): Fate[] | null => {
    const path = pathTo(part);
    const said = [...new Set(path.map((e) => asksBy(e).byPage))];
    work.spend(said.reduce((sum, { size }) => sum + size, 0) / 10);
    const byPage = new Set(said.flatMap((abouts) => [...abouts]));
    const theirs = new Set(every ? [] : [...answers].filter(([about, { now }]) => now !== undefined && !byPage.has(about)).map(([about]) => about));
    const open = new Set(answers.keys());
    const take = (wanted: (about: string) => boolean) => { const list = [...open].filter(wanted); for (const about of list) open.delete(about); return list; };
    const branch = (list: Situation[], about: string) => list.flatMap((s) => answered(s, about, answers.get(about)!.answers));
    /** Goes through the situations that these questions make of one, without a list of them. */
    const eachOf = (s: Situation, abouts: readonly string[], now: (s: Situation) => void, i = 0): void => {
      if (i === abouts.length) now(s);
      else for (const next of answered(s, abouts[i]!, answers.get(abouts[i]!)!.answers)) eachOf(next, abouts, now, i + 1);
    };
    const many = (list: readonly { s: Situation }[], abouts: readonly string[], times = 1) => {
      const asked = abouts.map((about) => [about, answers.get(about)!] as const);
      work.spend((list.length * (1 + asked.length)) / 5);
      return list.reduce((n, { s }) => n + times * countAnswered(s, asked), 0) > MOST_SITUATIONS;
    };
    // The questions in a fixed order, so that of situations that come to the same it is always the same one that is told.
    const places = new Map<string, ReadonlyMap<Answer, number>>();
    const inOrder = (abouts: readonly string[]) => { for (const about of abouts) places.set(about, new Map(answers.get(about)!.answers.map((a, i) => [a, i]))); };
    inOrder([...answers.keys()].filter((about) => /^(?:width|height)$/.test(about) || about.startsWith(AROUND.about)));
    const compare = (a: Situation, b: Situation): number => {
      for (const [about, place] of places) {
        const [x, y] = [a.get(about), b.get(about)];
        if (x !== y) { const by = (x === undefined ? 0 : place.get(x)!) - (y === undefined ? 0 : place.get(y)!); if (by) return by; }
      }
      return 0;
    };
    const first = take(atStart);
    if (many([{ s: new Map() }], first)) return null;
    let states = first.reduce(branch, [new Map()]).map((s) => { work.spend(2); return { s, moved: false, both: both.start(s), site: site.start(s) }; });
    let before = keptIn(states);
    work.keep(before);
    const out: Fate[] = [];
    /** How many of those are counted, and what they take. */
    let [done, hidden] = [0, 0];
    for (const [i, e] of path.entries()) {
      const asked = take((about) => asksOf(e).has(about) || about.startsWith(`${p.boxName(e)} `));
      const free = asked.filter((about) => !theirs.has(about));
      inOrder(free.filter((about) => !places.has(about)));
      // As it is written, and then with other answers to what one rule asks.
      const still: Situation = new Map(asked.flatMap((about) => (theirs.has(about) ? [[about, answers.get(about)!.now!] as const] : [])));
      const moves = new Map<string, Situation>([[JSON.stringify([...still]), still]]);
      for (const { when } of still.size ? both.sheetsOf(e) : []) for (const s of [...new Set(questionsIn(when).map((q) => q.about))].filter((about) => still.has(about)).reduce(branch, [still])) moves.set(JSON.stringify([...s]), s);
      if (many(states, free, moves.size) || p.work.done > MOST_WORK) {
        work.drop(before + hidden);
        return null;
      }
      work.spend((answers.size * (path.length - i)) / 20);
      const later = [...answers.keys()].filter((about) => !open.has(about) && (apart.has(about) || path.slice(i + 1).some((inner) => asksOf(inner).has(about))));
      const next = new Map<string, (typeof states)[number]>();
      let kept = 0;
      for (const state of states) {
        eachOf(state.s, free, (from) => {
          for (const move of state.moved ? [still] : moves.values()) {
            work.spend(1 + (state.s.size + move.size + later.length) / 8);
            const s: Situation = move.size ? new Map([...from, ...move]) : from;
            const now = { s, moved: state.moved || move !== still, both: both.step(state.both, e, s), site: site.step(state.site, e, s) };
            const key = `${now.both.id} ${now.site.id} ${later.map((about) => s.get(about)).join("|")}`;
            const same = next.get(key);
            if (same) work.spend(places.size / 10);
            if (!same) {
              const more = toKeep(key) + KEPT.inMap + keptFor(s);
              work.keep(more);
              kept += more;
            }
            if (!same || (same.moved === now.moved ? compare(now.s, same.s) < 0 : same.moved)) next.set(key, now);
          }
        });
      }
      // Those before this element are not needed any more.
      work.drop(before);
      before = kept;
      states = [];
      // What the site hides stays hidden, whatever is in it.
      for (const state of next.values()) if (state.site.gone) out.push({ s: state.s, lost: undefined }); else states.push(state);
      const more = keptIn(out.slice(done));
      done = out.length;
      work.keep(more);
      hidden += more;
    }
    work.spend(states.length * (1 + places.size / 5));
    states.sort((a, b) => compare(a.s, b.s));
    for (const { s, both, site } of states) out.push({ s, lost: lostAs(part, both, site, s) });
    work.drop(before + hidden);
    return theirs.size && out.every(({ lost }) => lost === undefined) ? lookAtPart(part, answers, apart, true) : out;
  };
  /**
   * Whether one of the situations in which the first of these parts is out of sight does the same to all of them, as when
   * something around them all goes away. That takes one look at each, where all their situations together can be too many.
   */
  const together = (parts: readonly number[], fates: readonly Fate[]): boolean => {
    const answers = answersFor(parts);
    return fates.filter(({ lost }) => lost).slice(0, MOST_TRIES).some(({ s }) => {
      const whole: Situation = new Map([...[...answers].map(([about, { now, answers: [first] }]) => [about, now ?? first!] as const), ...s]);
      work.spend(whole.size / 5);
      return parts.every((part) => {
        let [drawn, own] = [both.start(whole), site.start(whole)];
        for (const e of pathTo(part)) {
          work.spend(1);
          [drawn, own] = [both.step(drawn, e, whole), site.step(own, e, whole)];
          if (own.gone) return true;
        }
        return lostAs(part, drawn, own, whole) !== null;
      });
    });
  };
  /** What a situation takes to keep. */
  const keptFor = (s: Situation) => KEPT.object + KEPT.map + KEPT.inMap * s.size;
  const keptIn = (list: readonly { s: Situation }[] | null) => (list ?? []).reduce((sum, { s }) => sum + keptFor(s), 0);
  const alike = (part: number) => `${both.alike(part)} ${elements[part]!.part?.control ?? true}`;
  const alone = new Map<string, Fate[] | null>();
  /** Whether these parts, each in another place, can all be out of sight at once with the page's own rules to blame; null when that is too much to say. */
  const nowhere = (parts: readonly number[]): boolean | null => {
    const answers = answersFor(parts);
    const asked = parts.map((part) => new Set([...new Set(pathTo(part).map(asksOf))].flatMap((abouts) => { work.spend(abouts.size / 10); return [...abouts]; })));
    work.spend((answers.size * parts.length) / 20);
    const shared = [...answers.keys()].filter((about) => asked.filter((of) => of.has(about)).length > 1 || atStart(about));
    let open = new Map<string, { s: Situation; ours: boolean }>([["", { s: new Map(), ours: false }]]);
    let before = 0;
    for (const part of parts) {
      const next: typeof open = new Map();
      let kept = 0;
      const fates = fatesOf(part, answers, new Set(shared));
      if (!fates) return null;
      for (const { s, lost } of fates) {
        for (const before of lost === null ? [] : open.values()) {
          if (++p.work.done > MOST_WORK) return null;
          work.spend(0.5 + shared.length / 20);
          if (shared.some((about) => s.has(about) && before.s.has(about) && s.get(about) !== before.s.get(about))) continue;
          work.spend(shared.length / 2);
          const now = new Map(shared.flatMap((about) => (s.has(about) || before.s.has(about) ? [[about, (s.get(about) ?? before.s.get(about))!] as const] : [])));
          const ours = before.ours || !!lost;
          const key = `${shared.map((about) => now.get(about)).join("|")} ${ours}`;
          if (!next.has(key)) {
            const more = toKeep(key) + KEPT.inMap + keptFor(now);
            work.keep(more);
            kept += more;
          }
          next.set(key, { s: now, ours });
        }
      }
      // The part's own situations are only needed here, and so are the ones before it.
      work.drop(before + keptIn(fates));
      before = kept;
      open = next;
    }
    work.drop(before);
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
      work.spend(looks.length);
      if (parts.some(({ fates }) => fates!.every(({ lost }) => lost === null)) || !parts.some(({ fates }) => fates!.some(({ lost }) => lost))) continue;
      const gone = parts.length === 1 || together(parts.map(({ part }) => part), parts[0]!.fates!) || nowhere(parts.map(({ part }) => part));
      if (gone) missing = parts;
      unsure = gone === null;
    }
    if (unsure) {
      const { line, column } = elements[[...places.values()][0]![0]!]!;
      findings.push({ code: "protected-slot-conditions", slot, reason: "", line, column });
      continue;
    }
    const before = findings.length;
    looks.forEach(({ list, also }, i) => {
      // One that never shows is wrong too when another does.
      const { part, fates } = list.find(({ fates }) => fates!.some(({ lost }) => lost) && !fates!.some(({ lost }) => lost === null)) ?? missing?.[i] ?? { part: 0, fates: [] };
      const found = fates!.find(({ lost }) => lost);
      if (!found?.lost) return;
      const { s, lost: { code, by } } = found;
      const own = "rule" in by && by.rule && !by.rule.origin ? { cssLine: by.rule.line } : {};
      work.spend(fates!.length * (1 + s.size / 5));
      const reason = `${told(by)}${where(s, fates!.filter(({ lost }) => lost === null).map((f) => f.s))}`;
      const spots = new Map([part, ...also].map((e) => [`${elements[e]!.line}:${elements[e]!.column}`, elements[e]!]));
      for (const { line, column } of spots.values()) findings.push({ code, slot, reason, line, column, ...own });
    });
    const dodge = findings.length === before ? [...places.values()].flat().find((e) => dodging.has(both.alike(e)) || dodging.has(e)) : undefined;
    if (dodge !== undefined) {
      const by = dodging.get(dodge) ?? dodging.get(both.alike(dodge))!;
      findings.push({ code: "protected-slot-hover", slot, reason: `${told(by)}, which moves it away`, line: elements[dodge]!.line, column: elements[dodge]!.column, ...("rule" in by && by.rule && !by.rule.origin ? { cssLine: by.rule.line } : {}) });
    }
    const part = findings.length === before ? [...places.values()].flat().find((e) => doubts.has(both.alike(e)) || doubts.has(e)) : undefined;
    const by = part === undefined ? undefined : (doubts.get(part) ?? doubts.get(both.alike(part))!);
    const up = part !== undefined && (raised.has(part) || raised.has(both.alike(part)));
    if (by) findings.push({ code: "protected-slot-unsure", slot, reason: `${told(by)}, ${by.why ?? `which ${up ? "moves it up further than what comes before it may be high" : "leaves the page only as high as what else is in it"}`}`, line: elements[part!]!.line, column: elements[part!]!.column, ...("rule" in by && by.rule && !by.rule.origin ? { cssLine: by.rule.line } : {}) });
  }
  return findings;
}

/** In which situations something is so, when it is not in all of them: what is different in the nearest one where it is not. */
function where(s: Situation, others: readonly Situation[]): string {
  if (others.length === 0) return "";
  const differs = (other: Situation) => [...s].filter(([about, answer]) => other.get(about) !== answer).map(([about]) => about);
  const about = others.map(differs).reduce((a, b) => (b.length < a.length ? b : a));
  if (about.some(ofBrowser)) return ", in some browsers";
  if (about.includes(VISITOR)) return ", while a visitor points at it, presses it or goes to it with the keyboard";
  if (about.some((name) => name.startsWith(SITE))) return ", when its selector finds what the site has around the page; start it with a class of the page";
  return about.every(ofScreen) ? ", on some screens" : ", in some states";
}

/** Rules for the classes of a protected part that take it out of sight, also when nothing of it is drawn here. */
export function findPartRules<TContext>(css: StyleOutline, spec: PageSpec<TContext>, scopeClass: string, work = new Work()): { reason: string; line: number }[] {
  const rules = css.rules.filter((r) => !r.print && !r.pseudo && !r.starting && r.when !== false && !r.states.some((s) => /^(?:hover|active|focus|focus-visible|focus-within)$/.test(s)) && aimsAtPart(r, spec));
  if (rules.length === 0) return [];
  // One element with these styles, in a page that has nothing else.
  const el: OutlineElement = { tag: "div", classes: [], parent: -1, previous: -1, text: true, hidden: false, behaviour: false, line: 0, column: 0 };
  const found = new Map<string, { reason: string; line: number }>();
  const always = new Map<string, Sheet[]>();
  const empty = page([el], css, spec, scopeClass, () => new Map(), new Set([0, 1]), work);
  const sheet = (rule: StyleRule): Sheet => ({ n: 0, rule, declarations: rule.declarations, when: true, weight: isImportant(rule.specificity) ? rule.specificity : 0 });
  // Every part is lifted, which gives it a position.
  const lift = css.rules.filter((r) => r.origin === "host").map(sheet);
  /** Rules in the same @media ask the same. */
  const widths = new Map<string, readonly number[]>();
  const widthsFor = (when: Condition) => {
    const id = idOf(when);
    if (!widths.has(id)) {
      work.spend(toAnswer([when]));
      widths.set(id, widthsWith(when));
    }
    return widths.get(id)!;
  };
  const look = (sheets: readonly Sheet[], only?: StyleRule) => {
    const p = { ...empty, sheets: (e: number) => ({ always: e === 0 ? [] : [...lift, ...sheets.slice().sort((a, b) => a.weight - b.weight)], starts: [] }) };
    // Only as wide as this rule is for. In a container, that is how wide the box is that the part stands in.
    for (const width of widthsFor(only ? (only.boxes?.at(-1)?.when ?? only.when) : true)) {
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
  for (const sheets of always.values()) work.apart(() => look(sheets));
  for (const rule of rules) if (rule.state || rule.screen || rule.recent) work.apart(() => look([...(always.get(JSON.stringify(rule.parts)) ?? []), sheet(rule)], rule));
  return [...found.values()];
}
