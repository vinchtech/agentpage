// Finds a protected part that stands past the end of the page. In a shadow root the page is cut off at its edges, so
// nobody sees what hangs out of it there.
//
// It only says so when it is certain. A height is a range: at least what the styles say, at most what the text can take on
// a narrow screen. A picture without a height, a table and what the site draws can be of any height, so a part with one of
// those after it is not reported. Neither is a part in a box that lines up what is in it within a fixed height, or that is
// turned, scaled or put in its place by an animation, nor any part of a page that takes a share of a height that the site
// gives it.
import { partMatches, type OutlineElement, type StyleOutline } from "./hidden.js";
import { longhands } from "./shown.js";
import { measure } from "./values.js";

type Side = "top" | "right" | "bottom" | "left";
/** A height at least and at most. */
type Range = readonly [least: number, most: number];

/** The rough layout of `findCovered`, by the number of the element. */
export interface Layout {
  boxes: readonly (OutlineElement & { pseudo?: string | undefined })[];
  /** What is in each box, in the order in which it comes. */
  within: readonly (readonly number[])[];
  /** The protected parts. */
  slots: ReadonlySet<number>;
  word: (e: number, prop: string) => string | undefined;
  isSet: (e: number, prop: string) => boolean;
  /** In px. Null when the styles don't give it, or give a percentage of a `whole` that is null. */
  px: (e: number, prop: string, whole?: number | null) => number | null;
  font: (e: number) => number;
  /** How wide the box around it is. */
  room: (e: number) => number;
  line: (e: number) => number;
  natural: (e: number) => number;
  edges: (e: number, ...sides: Side[]) => number;
  margin: (e: number, side: Side) => number;
  sized: (e: number, name: "width" | "height", whole: number | null) => number | null;
  isRow: (e: number) => boolean;
  inFlow: (e: number) => boolean;
  aside: (e: number) => boolean;
  holder: (e: number) => number;
  upright: (e: number) => boolean;
  /** How far down its transform moves it when it is this high; null when it does more than move it. */
  slid: (e: number, height: number) => number | null;
  /** Its animation changes where it stands or how high it is. */
  animated: (e: number) => boolean;
}

/** What starts on a line of its own when the styles don't say so, and which of it browsers give a margin. */
const BLOCKS = /^(?:address|article|aside|blockquote|dd|details|div|dl|dt|fieldset|figcaption|figure|footer|form|h[1-6]|header|hr|li|main|menu|nav|ol|p|pre|section|summary|ul)$/;
const SPACED = /^(?:blockquote|dl|fieldset|figure|h[1-6]|hr|menu|ol|p|pre|ul)$/;
/** What can be of any height when the styles don't give one, and what takes the height that it needs whatever they give. */
const PICTURES = /^(?:img|picture|video|audio|iframe|canvas|object)$/;
const TABLES = /^(?:table|caption|colgroup|col|thead|tbody|tfoot|tr|td|th)$|-/;
/** How high a part is taken to be, and with less than how much of it before the end of the page it is cut off. */
const [PART, IN_VIEW] = [48, 8];
/** How wide a narrow screen is, and more than what lies between two boxes in a grid. */
const [NARROW, GAP] = [320, 64];

/** What the site's own styles do to the height of an element: at least so high, and so much more with padding and margins. */
export type BySite = (el: OutlineElement) => { high: number; more: number };
export function heightsBySite(host: StyleOutline): BySite {
  const rules = host.rules.flatMap(({ host: around, parts, declarations }) => {
    let [high, more] = [0, 0];
    for (const [name, size] of [...declarations].flatMap(([prop, { text }]) => (text === undefined ? [] : longhands(prop, text, false)))) {
      const px = measure(size, { font: 24, width: 1280, height: 667, whole: 667 }) ?? (/var\(/i.test(size) ? Number.POSITIVE_INFINITY : 0);
      if (/^(?:min-)?height$/.test(name)) high = Math.max(high, px);
      else if (/^(?:margin|padding|border)-(?:top|bottom)/.test(name)) more += Math.max(0, px);
    }
    return high + more > 0 ? [{ around, last: parts.at(-1), high, more }] : [];
  });
  return (el) => {
    const on = rules.filter(({ around, last }) => (around ? el.parent < 0 : last !== undefined && partMatches(last, el)));
    return { high: Math.max(0, ...on.map((r) => r.high)), more: on.reduce((sum, r) => sum + r.more, 0) };
  };
}

/** Tells per protected part whether the page ends before it. */
export function endOfPage(page: Layout, bySite: BySite): (slot: number) => boolean {
  const { boxes, within, word, isSet, px, font, edges, margin, inFlow, aside } = page;
  const tagOf = (e: number) => boxes[e]!.tag;
  const isLinedUp = (e: number) => e >= 0 && /(?:flex|grid)$/.test(word(e, "display") ?? "");
  const isFloat = (e: number) => /^(?:left|right)$/.test(word(e, "float") ?? "");
  /** On a line of its own, under what is before it. */
  const isStacked = (e: number) => {
    const display = word(e, "display");
    return inFlow(e) && !isFloat(e) && (display === undefined ? BLOCKS.test(tagOf(e)) && !boxes[e]!.pseudo : /^(?:block|flex|grid|list-item|flow-root)$/.test(display));
  };
  /** A piece of a line of text: sizes, margins and transforms do nothing to it. */
  const isInline = (e: number) => {
    const { tag, slot, pseudo, parent } = boxes[e]!;
    if (slot !== undefined || PICTURES.test(tag) || tag === "svg" || isLinedUp(parent) || aside(e) || isFloat(e)) return false;
    return (word(e, "display") ?? (pseudo || !BLOCKS.test(tag) ? "inline" : "block")) === "inline";
  };
  /** A box in a line of text. Its last line stands on that line, so its own height and margins don't move what it holds. */
  const isInLine = (e: number) =>
    /^inline-/.test(word(e, "display") ?? "") && !aside(e) && !isFloat(e) && !isLinedUp(boxes[e]!.parent) && !["overflow-x", "overflow-y"].some((p) => /^(?:hidden|clip|auto|scroll)$/.test(word(e, p) ?? ""));
  /** Its animation puts it somewhere else, or makes it higher, than its styles say. */
  const isPlayed = (e: number) => page.animated(e) && (["top", "bottom", "height", "max-height", "transform", "translate"].some((p) => isSet(e, p)) || margin(e, "top") !== 0 || margin(e, "bottom") !== 0);
  const isOpen = (e: number) => {
    const { slot, behaviour, byHost, absent, tag } = boxes[e]!;
    return slot !== undefined || behaviour || byHost === true || absent === true || TABLES.test(tag) || /table|^(?:contents|ruby)/.test(word(e, "display") ?? "") || page.upright(e) || isPlayed(e);
  };
  const known: { fixed: (number | null)[]; heights: Range[]; hanging: number[] } = { fixed: [], heights: [], hanging: [] };
  /** Its height, when what is in it doesn't count. */
  const fixed = (e: number): number | null => (e in known.fixed ? known.fixed[e]! : (known.fixed[e] = fixedOf(e)));
  const fixedOf = (e: number): number | null => {
    if (isInline(e) || isInLine(e) || isOpen(e)) return null;
    const around = aside(e) ? page.holder(e) : boxes[e]!.parent;
    const whole = around < 0 ? null : fixed(around);
    if (px(e, "height", whole) !== null) return page.sized(e, "height", whole);
    return word(e, "container-type") === "size" ? (page.sized(e, "height", null) ?? edges(e, "top", "bottom")) : null;
  };
  const highest = (e: number) => (isInline(e) || isInLine(e) ? null : px(e, "max-height", boxes[e]!.parent < 0 ? null : fixed(boxes[e]!.parent)));
  /** This height, within the lowest and the highest that it may have. */
  const limited = (e: number, height: number): number => {
    const low = isInline(e) ? 0 : Math.max(page.sized(e, "height", null) ?? 0, boxes[e]!.parent < 0 ? bySite(boxes[e]!).high : 0);
    return Math.max(low, Math.min((highest(e) ?? Number.POSITIVE_INFINITY) + edges(e, "top", "bottom"), height));
  };
  /** Each line of its text in the HTML is one on the page, and how many there are is not known here. */
  const keepsLines = (e: number): boolean => {
    const says = word(e, "white-space-collapse") ?? word(e, "white-space");
    return says === undefined ? tagOf(e) === "pre" || (boxes[e]!.parent >= 0 && keepsLines(boxes[e]!.parent)) : /^(?:pre|break)/.test(says);
  };
  /** How high the text directly in it can be. */
  const textHeight = (e: number): number => {
    const { tag, pseudo, textLength = 0, parent } = boxes[e]!;
    const size = font(e) * (/^h[1-6]$/.test(tag) && px(e, "font-size") === null ? 3 : 1);
    const room = page.room(e);
    const wide = Math.min(NARROW, room, px(e, "width", room) ?? NARROW, px(e, "max-width", room) ?? NARROW) - edges(e, "left", "right") - Math.max(0, margin(e, "left")) - Math.max(0, margin(e, "right"));
    const beside = parent >= 0 && page.isRow(parent) ? Math.max(1, within[parent]!.filter(inFlow).length) : 1;
    const lines = Math.ceil((1.5 * textLength * size * beside) / Math.max(1, wide)) + Number(Boolean(pseudo) || tag === "br");
    return lines === 0 ? 0 : lines * Math.max(page.line(e), 1.8 * size);
  };
  const heights = (e: number): Range => (known.heights[e] ??= heightsOf(e));
  const heightsOf = (e: number): Range => {
    const { tag, text, textLength = 0 } = boxes[e]!;
    if (page.slots.has(e)) return [PART, Number.POSITIVE_INFINITY];
    if (isOpen(e)) return [0, Number.POSITIVE_INFINITY];
    const own = fixed(e);
    if (own !== null) return [own, own];
    const all = within[e]!.filter(inFlow);
    const pads = edges(e, "top", "bottom");
    const lows = (list: readonly number[]) => list.map((i) => heights(i)[0] + pulled(i));
    const stack = isLinedUp(e) ? [] : all.filter(isStacked);
    const line = Math.max(0, text ? Math.min(page.line(e), font(e)) : 0, ...lows(all.filter((i) => !stack.includes(i) && !isFloat(i))));
    // What <details> holds is not there until it is opened.
    const least = tag === "details" || isInline(e) ? 0 : pads + line + lows(stack).reduce((a, b) => a + b, 0);
    const isUnknown = (PICTURES.test(tag) && !isSet(e, "aspect-ratio")) || (textLength > 0 && keepsLines(e)) || /min-content/.test(word(e, "width") ?? "") || (aside(e) && isSet(e, "top") && isSet(e, "bottom"));
    const most = isUnknown ? Number.POSITIVE_INFINITY : pads + Math.max(page.natural(e), textHeight(e)) + bySite(boxes[e]!).high + bySite(boxes[e]!).more + all.reduce((sum, i) => sum + takes(i), 0);
    return [limited(e, least), limited(e, most)];
  };
  /** How much its margins move up what comes after it. */
  const pulled = (e: number) => (isInline(e) ? 0 : Math.min(0, margin(e, "top")) + Math.min(0, margin(e, "bottom")));
  /** How large a margin of it is at most, with the one that a browser gives it. */
  const spaced = (e: number, side: "top" | "bottom") => Math.max(0, margin(e, side), px(e, `margin-${side}`) === null && SPACED.test(tagOf(e)) && !boxes[e]!.pseudo ? (/^h\d$/.test(tagOf(e)) ? 2.4 : 1) * font(e) : 0);
  const takes = (e: number) => heights(e)[1] + spaced(e, "top") + spaced(e, "bottom") + (isLinedUp(boxes[e]!.parent) ? GAP : 0);
  /** How far a margin of what comes last in it can hang out at its end. */
  const hanging = (e: number): number => (known.hanging[e] ??= hangingOf(e));
  const hangingOf = (e: number): number => {
    let out = 0;
    for (const i of within[e]!.filter(inFlow).reverse()) {
      out = Math.max(out, spaced(i, "bottom") + bySite(boxes[i]!).more, hanging(i));
      if (isStacked(i) && heights(i)[0] > 0) break;
    }
    return out;
  };

  /** How far something is from the top of the box around it, at least, when it comes after what is before it there. */
  const before = (e: number): number => {
    const { parent } = boxes[e]!;
    if (isLinedUp(parent)) return 0;
    return within[parent]!.slice(0, within[parent]!.indexOf(e)).filter(isStacked).reduce((sum, i) => sum + heights(i)[0] + pulled(i), 0);
  };
  /** How far the end of the box around it is from its own end, at most, with this margin under it. */
  const after = (e: number, under: number): number => {
    const { parent } = boxes[e]!;
    const others = within[parent]!.filter((i) => i !== e && inFlow(i));
    const direction = word(parent, "flex-direction") ?? "";
    if (page.isRow(parent) || (isLinedUp(parent) && (/reverse$/.test(direction) || others.some((i) => isSet(i, "order")) || isSet(e, "order")))) return under + textHeight(parent) + others.reduce((sum, i) => sum + takes(i), 0);
    let [sum, loose] = [textHeight(parent), under];
    for (const i of others.filter((i) => within[parent]!.indexOf(i) > within[parent]!.indexOf(e))) {
      sum += takes(i);
      // Only a block pulls up what comes after it. Of two margins that meet, the one that pulls the most counts.
      if (heights(i)[1] === 0 || !(isStacked(i) || isLinedUp(parent))) continue;
      sum += Math.max(0, loose) + Math.min(0, loose, margin(i, "top"));
      loose = Math.min(0, margin(i, "bottom"));
    }
    return sum + loose;
  };
  /** So much of a height, at most or at least. */
  const share = (of: number, [least, most]: Range, atMost: boolean) => (of === 0 ? 0 : of * (of > 0 === atMost ? most : least));
  /** The two sizes that `read` gives for a height of 0 and one of 1000, as px and a share of the height. */
  const split = (read: (height: number) => number | null): readonly [px: number, of: number] | null => {
    const [none, all] = [read(0), read(1000)];
    return none === null || all === null ? null : [none, (all - none) / 1000];
  };
  /** How far down it is moved from its place, at least. */
  const shift = (e: number): number | null => {
    const { parent } = boxes[e]!;
    const whole = parent < 0 ? null : fixed(parent);
    const own = word(e, "position") === "relative" ? (px(e, "top", whole) ?? -(px(e, "bottom", whole) ?? 0)) : 0;
    const slid = isInline(e) ? ([0, 0] as const) : split((height) => page.slid(e, height));
    return slid && own + slid[0] + share(slid[1], heights(e), false);
  };
  /** Whether a margin at the top of what is in it stays in it. */
  const keeps = (e: number) => edges(e, "top") > 0 || isLinedUp(e) || aside(e) || isFloat(e) || /^(?:hidden|auto|scroll)$/.test(word(e, "overflow-y") ?? "") || /^(?:inline-|flow-root)/.test(word(e, "display") ?? "");

  if (["height", "min-height"].some((p) => isSet(0, p) && px(0, p, null) === null)) return () => false;
  return (slot) => {
    // How far the top of the part is from the top of a box around it at least, and from the end of that box at most.
    let [down, left] = [0, PART];
    for (let e = slot; ; ) {
      const moved = shift(e);
      if (moved === null || isPlayed(e) || page.upright(e) || (e !== slot && isOpen(e))) return false;
      [down, left] = [down + moved, left - moved];
      const { parent } = boxes[e]!;
      const [over, under] = isInline(e) ? [0, 0] : [margin(e, "top"), isInLine(e) ? Math.max(0, margin(e, "bottom")) : margin(e, "bottom")];
      if (parent < 0) return (aside(e) ? -down : left + Math.min(0, under)) < IN_VIEW;
      const [top, bottom] = aside(e) ? (["top", "bottom"] as const).map((side) => split((height) => px(e, side, height))) : [];
      const box = top || bottom ? page.holder(e) : parent;
      const pads = [isInline(parent) ? 0 : edges(parent, "top"), edges(parent, "bottom") + bySite(boxes[parent]!).more] as const;
      if (top) {
        const from = top[0] + over + down;
        [down, left] = [from + share(top[1], heights(box), false), share(1 - top[1], heights(box), true) + hanging(box) - from];
      } else if (bottom) {
        left += bottom[0] + share(bottom[1], heights(box), true) + under + (px(box, "border-bottom-width") ?? 0) + hanging(box);
        down = heights(box)[0] - left;
      } else if (aside(e)) {
        // It takes no room where it stands. How things are lined up there can move it.
        if (isLinedUp(parent) || isSet(e, "align-self") || isSet(e, "place-self")) return false;
        const from = over + down;
        const last = within[parent]!.slice(0, within[parent]!.indexOf(e)).filter(inFlow).at(-1);
        const line = boxes[parent]!.text || (last !== undefined && !isStacked(last)) ? 1.8 * font(parent) : 0;
        [down, left] = [pads[0] + before(e) + from, line + after(e, 0) - from + pads[1]];
      } else {
        const above = before(e);
        [down, left] = [pads[0] + above + (over < 0 || above > 0 || keeps(parent) ? over : 0) + down, left + after(e, under) + pads[1]];
      }
      const own = fixed(box);
      if (isLinedUp(box) && (own !== null || highest(box) !== null)) return false;
      // Visitors can scroll to it there.
      if (["overflow-x", "overflow-y"].some((p) => /^(?:auto|scroll)$/.test(word(box, p) ?? ""))) [down, left] = [0, heights(box)[1]];
      else left = (own ?? limited(box, down + left)) - down;
      e = box;
    }
  };
}
