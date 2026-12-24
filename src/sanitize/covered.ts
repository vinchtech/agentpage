// Finds what lies over a protected part, so visitors cannot see or click it. With the same layout `cut-off.ts` finds a part
// that stands past the end of the page.
//
// Nothing is drawn here. It looks for the ways to do it: a large absolutely positioned layer (also one made with
// ::before or ::after), a block in the same grid cell, and a block that lies over the part because one of the two was
// moved, or because its shadow or outline is large. For the last one it keeps a rough layout, in which every block is as
// high as its styles say, or else as high as one line of text. Whether something is really on top follows from the
// browser's painting order. Small layers that are put in place with position: absolute are not found.
import { slotClasses, type PageSpec } from "../spec/index.js";
import { lightDark, parseColour } from "./colours.js";
import { all, answered, answersTo, atRest, holds, idOf, ofScreen, RECENT, renamed, type Condition, type Situation } from "./conditions.js";
import { endOfPage, heightsBySite, type BySite } from "./cut-off.js";
import { filtersAway, type OutlineElement, type StyleOutline, type StyleRule, type StyleValue } from "./hidden.js";
import { transformed, UNMOVED } from "./shapes.js";
import { longhands, SHOWING_PROPERTIES, variables, variablesFor } from "./shown.js";
import { selectorStates } from "./states.js";
import { filledIn, inBrackets, listed, measure, pieces } from "./values.js";

/** What this check reads, on top of the properties that hide. */
export const COVERING_PROPERTIES = [
  "z-index", "background", "background-color", "background-image", "isolation", "backdrop-filter", "-webkit-backdrop-filter", "mix-blend-mode", "will-change",
  "box-shadow", "outline", "outline-width", "outline-style", "outline-color", "outline-offset", "grid-auto-flow",
  "order", "align-self", "place-self", "white-space", "white-space-collapse",
] as const;
const READS = new Set<string>([...SHOWING_PROPERTIES, ...COVERING_PROPERTIES]);

export interface CoveredFinding {
  /** Left out, something lies over the part. */
  code?: "protected-slot-conditions" | "protected-slot-cut-off";
  /** The layer, as the author wrote it. */
  layer: string;
  /** Left out, it always does. */
  when?: "on some screens" | "in some situations";
  line: number;
  column: number;
}

interface Box extends OutlineElement {
  /** Place in the document; ::before and ::after come between the elements. */
  order: number;
  pseudo?: StyleRule["pseudo"];
}
/** How far something reaches past the edges of its box, or into it. */
interface Reach { top: number; bottom: number; side: number }
const NONE: Reach = { top: 0, bottom: 0, side: 0 };
/** `sets`: the longer declarations it stands for, when that does not depend on the element. */
interface Declared { prop: string; text: string; sets: readonly (readonly [string, string])[] | null }
/** Elements with the same rules (by number) and the same style attribute. */
interface Kind { rules: readonly number[]; style: readonly Declared[] }
/** What the rules say about elements of one kind in the same surroundings, and what was read from it before. */
interface Look {
  set: ReadonlyMap<string, string>;
  vars: ReadonlyMap<string, string>;
  /** Vertical text: the blocks in it stand side by side. */
  upright: boolean;
  words: Map<string, string | undefined>;
  solid?: boolean;
  /** How much a mask leaves of it. */
  left?: number;
  /** Per font size, how far its shadows and outline reach past it, and how far its outline reaches into it. */
  drawn: Map<number, readonly [past: Reach, into: Reach]>;
  /** Per size, what its transform makes of it. */
  shapes: Map<string, Shape>;
}
/** The edges of a box with its transform, counted from its top left corner without it, and how much larger it is. */
interface Shape { left: number; right: number; top: number; wider: number; higher: number }
const NO_VARIABLES: ReadonlyMap<string, string> = new Map();
const VAR = /var\(/i;
/** As longhands(), but the place in a grid stays as it was written. */
const split = (prop: string, text: string, upright: boolean) => (/^grid-(?:area|row|column)/.test(prop) ? [[prop, text] as const] : longhands(prop, text, upright));

const MEDIA = new Set(["img", "picture", "video", "iframe"]);
/** Sizes count as on this screen, so that 60% and 60vh of it are as large as `WIDE` and `HIGH`. */
const SCREEN = { width: 1280, height: 667 };
/** A layer of this size covers a part wherever it is. */
const [WIDE, HIGH] = [768, 400];
/** How high a protected part is taken to be: a button. A tenth of it may be covered. */
const PART = 48;
/** A block or a shadow that is narrower than this leaves enough of the part. */
const NARROW = 240;
/** What draws an element as one piece, in the order of its own place. */
const LIFTS = ["transform", "translate", "scale", "rotate", "perspective", "filter", "backdrop-filter", "clip-path", "opacity"];
/** What puts an element somewhere else, or makes it higher or lower. */
const MOVES = /^(?:(?:min-|max-)?(?:height|block-size)|top|bottom|inset|margin|padding|transform|translate|scale|rotate|position|display)/;
/** How much this check may do for one page, in how many situations, and with how many rules that each hold at another time. */
const [MOST_WORK, MOST_SITUATIONS, MOST_RULES] = [1_000_000, 500_000, 10_000];

/** How much of what is under it a background or a shadow in these colours lets through, from 0 to 1. */
function through(layers: readonly string[]): number {
  return layers.reduce((left, layer) => {
    const parts = pieces(layer).flatMap((t) => (/gradient\($/i.test(t.slice(0, t.indexOf("(") + 1)) ? listed(inBrackets(t)).flatMap(pieces) : [t]));
    const colours = parts.map((t) => parseColour(lightDark(t, false))).filter((c) => c !== null);
    return left * (1 - (colours.length ? Math.min(...colours.map((c) => c.a)) : 0));
  }, 1);
}

/** Whether this backdrop-filter leaves nothing to read of what is under it. How see-through it is itself comes after. */
function smears(text = ""): boolean {
  const shares = [...text.matchAll(/opacity\(\s*([\d.]+)(%?)/gi)].map((m) => Number(m[1]) / (m[2] ? 100 : 1));
  return shares.every((n) => n >= 0.5) && filtersAway(text.replace(/opacity\([^)]*\)/gi, ""));
}

/** `host` are the site's own styles, `looseText` the length in em of the text outside any element. */
export function findCovered<TContext>(
  outline: readonly OutlineElement[],
  css: StyleOutline,
  spec: PageSpec<TContext>,
  scopeClass: string,
  inline: (style: string) => Map<string, StyleValue>,
  host: StyleOutline,
  looseText = 0,
): CoveredFinding[] {
  const slots = outline.flatMap((el, i) => (el.slot !== undefined && spec.protectedSlotNames.has(el.slot) ? [i + 1] : []));
  if (slots.length === 0) return [];
  const root: OutlineElement = { tag: "div", classes: [scopeClass], parent: -1, previous: -1, text: looseText > 0, textLength: looseText, hidden: false, behaviour: false, line: 0, column: 0 };
  const boxes: Box[] = [root, ...outline].map((el, i) => {
    const def = el.slot === undefined ? undefined : spec.slots[el.slot];
    // Authors may lift a slot with the classes the host draws in it.
    const drawn = def ? slotClasses(def) : [];
    return i === 0 ? { ...el, order: 0 } : { ...el, classes: [...el.classes, ...drawn], parent: el.parent + 1, previous: el.previous < 0 ? -1 : el.previous + 1, order: i };
  });
  const count = boxes.length;
  const around = new Set<number>();
  for (const slot of slots) for (let e = slot; e >= 0 && !around.has(e); e = boxes[e]!.parent) around.add(e);
  const lastInside = boxes.map((_, i) => i);
  for (let i = count - 1; i > 0; i--) lastInside[boxes[i]!.parent] = Math.max(lastInside[boxes[i]!.parent]!, lastInside[i]!);

  // Which boxes a rule is for, while nobody does anything to the page: a menu that opens later may lie over a part.
  const states = selectorStates(boxes.slice(), spec.behaviourPrefix, around, spec.isolation);
  const pseudos = new Map<string, number>();
  const boxOf = (e: number, pseudo: StyleRule["pseudo"]): number => {
    const key = `${e}${pseudo}`;
    if (pseudo && !pseudos.has(key)) pseudos.set(key, boxes.push({ ...boxes[e]!, parent: e, previous: -1, slot: undefined, style: undefined, text: false, pseudo, order: pseudo === "before" ? e + 0.25 : lastInside[e]! + 0.75 }) - 1);
    return pseudo ? pseudos.get(key)! : e;
  };
  const styles = boxes.map(({ style }, e) => (e < count && style ? inline(style) : null));
  const used = variablesFor(READS, [...css.rules.map((r) => r.declarations), ...styles.filter((d) => d !== null)]);
  const declared = (declarations: ReadonlyMap<string, StyleValue>): Declared[] =>
    [...declarations].flatMap(([prop, { text }]) => (text === undefined || text === "calc()" || !(READS.has(prop) || used.has(prop)) ? [] : [{ prop, text, sets: prop.startsWith("--") || VAR.test(text) ? null : split(prop, text, false) }]));
  const { line, column } = outline[slots[0]! - 1]!;
  const tooMany: CoveredFinding = { code: "protected-slot-conditions", layer: "", line, column };
  const rules: { specificity: number; hits: readonly number[]; list: readonly Declared[]; when: Condition }[] = [];
  for (const rule of css.rules) {
    const list = rule.print || rule.starting || rule.when === false || rule.pseudo?.startsWith("first") ? [] : declared(rule.declarations);
    if (list.length === 0) continue;
    const matches = states(rule);
    // Where the root stands beside other things is up to the site.
    const aside = !rule.pseudo && list.every(({ prop }) => /^margin-(?:left|right|inline)/.test(prop));
    const hits = new Map<string, { boxes: number[]; match: Condition }>();
    for (let e = aside ? 1 : 0; e < (rule.host ? 1 : count); e++) {
      const match = rule.host || atRest(matches(e));
      if (match === false) continue;
      const key = idOf(match);
      if (!hits.has(key)) hits.set(key, { boxes: [], match });
      hits.get(key)!.boxes.push(boxOf(e, rule.pseudo));
    }
    // Every container is taken to be as wide as the others with that name.
    const asked = (rule.boxes ?? []).map(({ name, when }) => renamed(when, (about) => `${name ?? "a box"} ${about}`));
    for (const { boxes, match } of hits.values()) rules.push({ specificity: rule.specificity, hits: boxes, list, when: all(rule.when, match, rule.recent ? RECENT : true, ...asked) });
    if (rules.length > MOST_RULES) return [tooMany];
  }
  const lifting = new Set([...css.keyframes].filter(([, props]) => LIFTS.some((p) => props.has(p))).map(([name]) => name));

  const numbers: number[][] = boxes.map(() => []);
  rules.forEach(({ hits }, n) => { for (const e of hits) numbers[e]!.push(n); });
  const kinds = new Map<string, Kind>();
  const kindOf = boxes.map((_, e) => {
    const key = `${numbers[e]!.join()} ${(styles[e] && boxes[e]!.style) ?? ""}`;
    if (!kinds.has(key)) kinds.set(key, { rules: numbers[e]!, style: styles[e] ? declared(styles[e]) : [] });
    return kinds.get(key)!;
  });

  let list: Situation[] = [new Map()];
  const asked = answersTo(rules.map((r) => r.when));
  for (const [about, { answers }] of asked) {
    list = list.flatMap((s) => answered(s, about, answers));
    if (list.length * rules.length > MOST_SITUATIONS) return [tooMany];
  }
  // Situations with the same rules are one.
  const ways = new Map(list.map((s) => { const on = rules.map(({ when }) => holds(when, s)); return [on.map(Number).join(""), on] as const; }));
  const work = { left: MOST_WORK };
  const found = new Map<number, { layer: Box | null; times: number }>();
  // Only a page in a shadow root is cut off at its edges. One that asks how high the box around it is was made for a site
  // that gives it a height, and then its end is not known here.
  const ofHeight = (declarations: ReadonlyMap<string, StyleValue>) => [...declarations.values()].some(({ text }) => /\dcq(?:h|b|min|max)\b/i.test(text ?? ""));
  const isStaged =
    css.rules.some((rule) => ofHeight(rule.declarations) || [...answersTo((rule.boxes ?? []).map(({ when }) => when)).keys()].some((about) => /^(?:height|aspect-ratio|orientation)$/.test(about))) ||
    styles.some((style) => style && ofHeight(style));
  const moving = new Set([...css.keyframes].filter(([, props]) => [...props].some((p) => MOVES.test(p))).map(([name]) => name));
  const end = spec.isolation === "shadow-dom" && !isStaged ? { moving, bySite: heightsBySite(host) } : null;
  for (const on of ways.values()) {
    for (const [slot, layer] of coveredBy(boxes, slots, around, kindOf, rules.map((r, n) => (on[n] ? r : null)), lifting, end, work)) found.set(slot, { layer: found.get(slot)?.layer ?? layer, times: (found.get(slot)?.times ?? 0) + 1 });
    if (work.left < 0) return [tooMany];
  }
  return [...found].map(([slot, { layer, times }]) => {
    const when = times < ways.size ? { when: [...asked.keys()].every(ofScreen) ? ("on some screens" as const) : ("in some situations" as const) } : {};
    const { tag, id, classes, pseudo, line, column } = layer ?? boxes[slot]!;
    if (!layer) return { code: "protected-slot-cut-off", layer: "", ...when, line, column };
    const name = `<${tag}${id ? ` id="${id}"` : ""}${classes.length ? ` class="${classes.join(" ")}"` : ""}>`;
    return { layer: pseudo ? `::${pseudo} of ${name}` : name, ...when, line, column };
  });
}

/** Per protected slot, what lies over it with these rules, or null when it stands past the end of the page. */
function coveredBy(
  boxes: readonly Box[],
  slots: readonly number[],
  /** The slots and everything around them. */
  around: ReadonlySet<number>,
  kindOf: readonly Kind[],
  /** Null for the ones that do not hold. */
  rules: readonly ({ specificity: number; list: readonly Declared[] } | null)[],
  /** Names of the @keyframes that draw an element as one piece while they run. */
  lifting: ReadonlySet<string>,
  /** Null for a page that is not cut off at its end. */
  end: { moving: ReadonlySet<string>; bySite: BySite } | null,
  work: { left: number },
): Map<number, Box | null> {
  /** Reads a text, which costs as much as it is long, and `times` that when it is worked out as well. */
  const reading = (text: string, times = 1): string => { work.left -= times * (1 + text.length / 50); return text; };
  const lookOf = ({ rules: numbers, style }: Kind, above: ReadonlyMap<string, string>, turned: boolean): Look => {
    const set = new Map<string, { text: string; specificity: number }>();
    const each = (wanted: (prop: string) => boolean, take: (d: Declared) => readonly (readonly [string, string])[]) => {
      const sheets = numbers.flatMap((n) => rules[n] ?? []);
      for (const { list, specificity } of [...sheets, { list: style, specificity: Number.POSITIVE_INFINITY }]) {
        for (const d of list) if (wanted(d.prop)) for (const [prop, text] of take(d)) if (specificity >= (set.get(prop)?.specificity ?? 0)) set.set(prop, { text: reading(text), specificity });
      }
    };
    each((prop) => prop.startsWith("--"), ({ prop, text }) => [[prop, text]]);
    const vars = variables(above, new Map([...set].map(([prop, { text }]) => [prop, text])));
    // A colour that only the site knows is taken to be solid.
    const textOf = ({ prop, text }: Declared): string => (VAR.test(text) ? (filledIn(text, (name) => vars.get(name) ?? null) ?? (prop.startsWith("background") ? "#000" : "unset")) : text);
    each((prop) => prop === "writing-mode", (d) => [[d.prop, textOf(d)]]);
    const mode = set.get("writing-mode")?.text ?? "inherit";
    const upright = /^(?:inherit|unset|revert|revert-layer)$/i.test(mode) ? turned : /^(?:vertical|sideways)/i.test(mode);
    each((prop) => prop !== "writing-mode" && !prop.startsWith("--"), (d) => (upright ? null : d.sets) ?? split(d.prop, textOf(d), upright));
    const said = [...set].flatMap(([prop, { text }]) => (/^(?:initial|unset|revert|revert-layer)$/i.test(text) ? [] : [[prop, text] as const]));
    return { set: new Map(said), vars, upright, words: new Map(), drawn: new Map(), shapes: new Map() };
  };
  work.left -= 2 * boxes.length;
  const looks: Look[] = [];
  const known = new Map<Kind, Map<ReadonlyMap<string, string>, Look[]>>();
  boxes.forEach(({ parent }, e) => {
    const { vars, upright } = looks[parent] ?? { vars: NO_VARIABLES, upright: false };
    const alike = known.get(kindOf[e]!) ?? known.set(kindOf[e]!, new Map()).get(kindOf[e]!)!;
    const both = alike.get(vars) ?? alike.set(vars, []).get(vars)!;
    looks.push((both[Number(upright)] ??= lookOf(kindOf[e]!, vars, upright)));
  });
  const upright = (e: number): boolean => looks[e]?.upright ?? false;

  /** Works it out once per element. */
  const once = <T>(of: (e: number) => T): ((e: number) => T) => { const known: T[] = []; return (e) => (e in known ? known[e]! : (known[e] = of(e))); };
  const get = (e: number, prop: string): string | undefined => looks[e]!.set.get(prop);
  const word = (e: number, prop: string): string | undefined => {
    const { set, words } = looks[e]!;
    if (!words.has(prop)) words.set(prop, pieces(reading(set.get(prop) ?? ""))[0]?.toLowerCase());
    return words.get(prop);
  };
  const isSet = (e: number, prop: string) => !/^(?:|none|normal|auto)$/i.test(get(e, prop) ?? "");
  const px = (e: number, prop: string, whole: number | null = SCREEN.width): number | null => {
    const text = get(e, prop);
    return text === undefined ? null : measure(reading(text), { font: font(e), ...SCREEN, whole });
  };
  const font: (e: number) => number = once((e) => {
    const around = boxes[e]!.parent < 0 ? 16 : font(boxes[e]!.parent);
    const text = get(e, "font-size");
    return (text === undefined ? null : measure(reading(text), { font: around, ...SCREEN, whole: around })) ?? around;
  });
  /** The element and what is around it, from the outside in. */
  const pathOf: (e: number) => ReadonlySet<number> = once((e) => new Set([...(boxes[e]!.parent < 0 ? [] : pathOf(boxes[e]!.parent)), e]));
  const inside = (e: number, around: number): boolean => pathOf(e).has(around);
  const positioned = (e: number) => /^(?:absolute|relative|sticky|fixed)$/.test(word(e, "position") ?? "");
  const aside = (e: number) => /^(?:absolute|fixed)$/.test(word(e, "position") ?? "");
  const moved = (e: number) => ["transform", "translate", "scale", "rotate", "filter", "backdrop-filter", "perspective"].some((p) => isSet(e, p));
  const opacity = (e: number) => px(e, "opacity", 1) ?? 1;

  /** z-index, where it counts: on positioned elements and on children of a grid or flex box. */
  const zIndex = (e: number): number | undefined => {
    const parent = boxes[e]!.parent;
    return positioned(e) || (parent >= 0 && /^(?:inline-)?(?:flex|grid)$/.test(word(parent, "display") ?? "")) ? (px(e, "z-index") ?? undefined) : undefined;
  };
  /** Whether it has one of these animations. */
  const plays = (e: number, names: ReadonlySet<string>) => names.size > 0 && ["animation", "animation-name"].some((p) => pieces(reading(get(e, p) ?? "")).some((t) => names.has(t)));
  const ownLayer = once((e) =>
    zIndex(e) !== undefined || moved(e) || opacity(e) !== 1 || word(e, "isolation") === "isolate" || ["mix-blend-mode", "will-change", "clip-path", "mask"].some((p) => isSet(e, p)) ||
    plays(e, lifting));

  type Place = readonly (readonly [z: number, order: number])[];
  const places = new Map<string, Place>();
  /** Where the browser paints it: compare from left to right. In-flow content comes after negative z-index, before 0, and an
      outline after everything in the flow. */
  const paint = (e: number, outline = false): Place => {
    const key = `${e} ${outline}`;
    if (places.has(key)) return places.get(key)!;
    const out: [number, number][] = [];
    let last: [number, number] | null = null;
    for (const i of pathOf(e)) {
      if (i === 0) continue;
      if (ownLayer(i)) {
        out.push([zIndex(i) ?? 0, boxes[i]!.order]);
        last = null;
      } else if (positioned(i)) last = [0, boxes[i]!.order];
      else if (i === e && !last) last = [outline ? -0.25 : -0.5, boxes[i]!.order];
    }
    places.set(key, last ? [...out, last] : out);
    return places.get(key)!;
  };
  const above = (a: number, b: number, outline = false): boolean => {
    const [x, y] = [paint(a, outline), paint(b)];
    for (let i = 0; i < Math.min(x.length, y.length); i++) {
      const by = x[i]![0] - y[i]![0] || x[i]![1] - y[i]![1];
      if (by !== 0) return by > 0;
    }
    return x.length > y.length;
  };

  const shown = (e: number): boolean => {
    for (let i = e; i >= 0; i = boxes[i]!.parent) if (boxes[i]!.hidden || word(i, "display") === "none" || word(i, "visibility") === "hidden") return false;
    return true;
  };
  const solid = (e: number): boolean =>
    MEDIA.has(boxes[e]!.tag) || (looks[e]!.solid ??= ["background", "background-color", "background-image"].some((p) => { const text = get(e, p); return !!text && through(listed(reading(text))) < 0.05; }));
  /** How much a mask leaves of it, from 0 to 1, when that is a plain gradient. */
  const leftOf = (e: number): number => {
    const mask = get(e, "mask") ?? "";
    if (!/^linear-gradient\([^]*\)$/i.test(mask) || pieces(reading(mask)).length > 1) return 1;
    const stops = listed(inBrackets(mask)).map(pieces).flatMap(([colour = "", at]) => { const alpha = parseColour(colour)?.a; return alpha === undefined ? [] : [{ alpha, at: at?.endsWith("%") ? Number.parseFloat(at) / 100 : null }]; });
    const ends = [{ alpha: stops[0]?.alpha ?? 1, at: 0 }, ...stops, { alpha: stops.at(-1)?.alpha ?? 1, at: 1 }];
    return ends.slice(1).reduce((sum, stop, k) => sum + (stop.at === null || ends[k]!.at === null ? 1 : Math.max(stop.alpha, ends[k]!.alpha) >= 0.5 ? stop.at - ends[k]!.at : 0), 0);
  };
  /** Whether masks leave only a strip of it. */
  const isStrip = (e: number): boolean => {
    for (let i = e; !around.has(i); i = boxes[i]!.parent) if (isSet(i, "mask") && (looks[i]!.left ??= leftOf(i)) * (sized(i, "height") ?? SCREEN.height) < 120) return true;
    return false;
  };
  /** Whether what is under it cannot be read any more, by its colour or its backdrop-filter. */
  const hides = (e: number, slot: number): boolean => {
    if (solid(e)) return !isStrip(e);
    if (!smears(get(e, "backdrop-filter")) && !smears(get(e, "-webkit-backdrop-filter"))) return false;
    // An element around both that is drawn on its own first keeps the filter inside. Without a background there, what the
    // filter shows is see-through and the text stays sharp.
    for (let i = boxes[e]!.parent; i > 0; i = boxes[i]!.parent) {
      if (inside(slot, i) && ["background", "background-color", "background-image"].some((p) => isSet(i, p) && word(i, p) !== "transparent")) return true;
      if (["filter", "backdrop-filter", "clip-path", "mask", "mix-blend-mode"].some((p) => isSet(i, p)) || opacity(i) !== 1) return false;
    }
    return true;
  };
  const faint = (e: number): boolean => { for (let i = e; i >= 0; i = boxes[i]!.parent) if (opacity(i) < 0.5) return true; return false; };
  /** It takes the clicks, or nothing shows through it. */
  const blocks = (e: number, slot: number): boolean => {
    for (let i = e; i >= 0; i = boxes[i]!.parent) {
      const events = word(i, "pointer-events");
      if (events === "none") break;
      if (events || i === 0) return true;
    }
    return hides(e, slot) && !faint(e);
  };

  // The rough layout. Its sizes are those that the styles give, with the border and the padding.
  /** How wide the box around it is, for what is a percentage of that. */
  const room: (e: number) => number = once((e) => {
    const { parent } = boxes[e]!;
    return parent < 0 ? SCREEN.width : Math.min(px(parent, "width", room(parent)) ?? room(parent), px(parent, "max-width", room(parent)) ?? Number.POSITIVE_INFINITY);
  });
  const edges = (e: number, ...names: ("top" | "right" | "bottom" | "left")[]) => names.reduce((sum, side) => sum + Math.max(0, px(e, `padding-${side}`, room(e)) ?? 0) + Math.max(0, px(e, `border-${side}-width`) ?? 0), 0);
  const margin = (e: number, side: "top" | "right" | "bottom" | "left") => px(e, `margin-${side}`, room(e)) ?? 0;
  /** Border box along one side, when the styles say so. */
  const sized = (e: number, name: "width" | "height", whole: number | null = SCREEN[name]): number | null => {
    const [size, low, high] = [px(e, name, whole), px(e, `min-${name}`, whole), px(e, `max-${name}`, whole)];
    if (size === null && low === null) return null;
    const pads = word(e, "box-sizing") === "border-box" ? 0 : name === "width" ? edges(e, "left", "right") : edges(e, "top", "bottom");
    return Math.max(low ?? 0, Math.min(size ?? 0, high ?? Number.POSITIVE_INFINITY)) + pads;
  };
  /** How high its aspect-ratio or the picture in it makes it, as far as that is known. */
  const natural = (e: number): number => {
    const { tag, attributes } = boxes[e]!;
    const width = Math.min(px(e, "width", room(e)) ?? room(e), px(e, "max-width", room(e)) ?? Number.POSITIVE_INFINITY);
    const [across, down = 1] = (get(e, "aspect-ratio") ?? "").replace(/auto/i, "").split("/").map(Number);
    if (across) return (width * down) / across;
    if (tag !== "svg") return MEDIA.has(tag) ? 150 : 0;
    const [, , wide = 0, high = 0] = (attributes?.get("viewBox") ?? "").trim().split(/[\s,]+/).map(Number);
    return Number.parseFloat(attributes?.get("height") ?? "") || (wide > 0 && high > 0 ? (width * high) / wide : 150);
  };
  /** How high a line of its text is. */
  const line = (e: number): number => {
    for (let i = e; i >= 0; i = boxes[i]!.parent) {
      const text = get(i, "line-height");
      if (text !== undefined && !/^(?:normal|inherit)$/i.test(text)) return /^[\d.]+$/.test(text) ? Number(text) * font(e) : (px(i, "line-height", font(i)) ?? 0);
    }
    return 1.2 * font(e);
  };
  const shadows = new Map<string, { sizes: string[]; alpha: number }[]>();
  /** The shadows in a list, or the outline, with the sizes as they are written. */
  const shadowsIn = (text: string) => {
    if (!shadows.has(text)) {
      shadows.set(text, listed(reading(text, 40)).map(pieces).filter((parts) => parts.length > 0 && !parts.some((t) => /^(?:inset|none)$/i.test(t))).map((parts) => ({
        sizes: parts.filter((t) => /^[-+.\d]|^(?:calc|min|max|clamp)\(/i.test(t)), alpha: parts.map((t) => parseColour(lightDark(t, false))).find((c) => c)?.a ?? 1,
      })));
    }
    return shadows.get(text)!;
  };
  /** How far these solid ones reach. What several see-through ones cover together counts too. */
  const reachOf = (list: readonly (Reach & { alpha: number })[]): Reach => {
    const [top, bottom, side] = (["top", "bottom", "side"] as const).map((edge) => {
      let through = 1;
      for (const d of [...list].sort((a, b) => b[edge] - a[edge])) if (d[edge] > 0 && (through *= 1 - d.alpha) < 0.05) return d[edge];
      return 0;
    });
    return { top: top!, bottom: bottom!, side: side! };
  };
  const drawnOn = (e: number): readonly [past: Reach, into: Reach] => {
    const { set, drawn } = looks[e]!;
    const before = drawn.get(font(e));
    if (before) return before;
    const measured = (sizes: readonly string[]) => sizes.map((t) => measure(reading(t, 3), { font: font(e), ...SCREEN, whole: null }) ?? 0);
    const dropped = solid(e) ? pieces(reading(set.get("filter") ?? "")).filter((t) => /^drop-shadow\(/i.test(t)).map(inBrackets) : [];
    const casts = [set.get("box-shadow") ?? "", ...dropped].flatMap(shadowsIn).map(({ sizes, alpha }) => {
      const [x = 0, y = 0, blur = 0, spread = 0] = measured(sizes);
      const by = spread - blur / 2;
      return { top: by - y, bottom: by + y, side: by + Math.abs(x), alpha };
    });
    const outline = ["outline", "outline-width", "outline-style", "outline-color"].map((p) => set.get(p) ?? "").join(" ").replace(/\b(?:in|out)set\b/gi, "solid");
    const rims = /\b(?:solid|double|groove|ridge|dashed|dotted|auto)\b/i.test(outline) ? shadowsIn(outline).map(({ sizes, alpha }) => ({ wide: Math.max(0, ...measured(sizes)), alpha })) : [];
    const offset = px(e, "outline-offset") ?? 0;
    const evenly = (by: number, alpha: number) => ({ top: by, bottom: by, side: by, alpha });
    const both = [reachOf([...casts, ...rims.map(({ wide, alpha }) => evenly(offset + wide, alpha))]), reachOf(rims.map(({ wide, alpha }) => evenly(Math.min(wide, -offset), alpha)))] as const;
    drawn.set(font(e), both);
    return both;
  };
  const rimmed = (e: number) => isSet(e, "outline") || isSet(e, "outline-style");
  /** The same with its transform. A clip-path cuts it off. */
  const reach = (e: number, into = false): Reach => {
    if (!rimmed(e) && !isSet(e, "box-shadow") && !isSet(e, "filter")) return NONE;
    const { top, bottom, side } = drawnOn(e)[into ? 1 : 0];
    if (top <= 0 && bottom <= 0 && side <= 0) return NONE;
    const { wider, higher } = shape(e);
    const clip = /^inset\(/i.test(get(e, "clip-path") ?? "") ? pieces(reading(inBrackets(get(e, "clip-path")!))).map((t) => measure(t, { font: font(e), ...SCREEN, whole: 100 })) : null;
    const cut = (i: number, n: number) => (clip ? Math.min(n, Math.max(0, -(clip[i] ?? clip[i - 2] ?? clip[0] ?? 0))) : n);
    return { top: cut(0, top * higher), bottom: cut(2, bottom * higher), side: cut(1, side * wider) };
  };

  // Lists of what is in each box, with its ::before first and its ::after last.
  const within: number[][] = boxes.map(() => []);
  for (const e of boxes.map((_, i) => i).sort((a, b) => boxes[a]!.order - boxes[b]!.order)) if (boxes[e]!.parent >= 0) within[boxes[e]!.parent]!.push(e);
  /** Its children stand next to each other. */
  const isRow = (e: number): boolean => {
    if (e < 0) return false;
    if (upright(e)) return true;
    const display = word(e, "display") ?? "";
    return /flex$/.test(display) ? !/^column/.test(word(e, "flex-direction") ?? "") : /grid$/.test(display) && (isSet(e, "grid-template-columns") || /column/.test(get(e, "grid-auto-flow") ?? ""));
  };
  const inFlow = (e: number) => !aside(e) && !boxes[e]!.hidden && word(e, "display") !== "none";
  /** Its height in the layout, when the styles say so: a percentage is of the box around it. */
  const fixed = (e: number): number | null => {
    const { parent } = boxes[e]!;
    const whole = parent < 0 ? SCREEN.height : aside(e) ? high(holder(e)) : fixed(parent);
    return px(e, "height", whole) === null ? null : sized(e, "height", whole);
  };
  const high: (e: number) => number = once((e) => {
    const known = fixed(e);
    const parts = boxes[e]!.tag === "svg" ? [] : within[e]!.filter(inFlow).map((i) => margin(i, "top") + high(i) + margin(i, "bottom"));
    const content = boxes[e]!.slot !== undefined ? PART : Math.max(natural(e), boxes[e]!.text ? line(e) : 0, isRow(e) ? Math.max(0, ...parts) : parts.reduce((a, b) => a + b, 0));
    const most = px(e, "max-height", SCREEN.height);
    let out = known ?? Math.max(sized(e, "height", null) ?? 0, content + edges(e, "top", "bottom"));
    if (most !== null) out = Math.min(out, most + edges(e, "top", "bottom"));
    // What follows was pulled up over it. How high its text is, is for the page to know.
    const pulled = -margin(e, "bottom");
    if (pulled > out && known === null && (boxes[e]!.text || within[e]!.length > 0) && solid(e)) out = pulled;
    return out;
  });
  /** Where the children of a box start in it, before one of them is moved. */
  const starts = once((parent) => {
    let at = 0;
    return new Map(within[parent]!.map((i) => {
      const from = at + margin(i, "top");
      if (inFlow(i) && !isRow(parent)) at = from + high(i) + margin(i, "bottom");
      return [i, from];
    }));
  });
  /** The box that an absolutely positioned one takes its place from. */
  const holder = (e: number): number => { let i = boxes[e]!.parent; while (i > 0 && !positioned(i) && !moved(i)) i = boxes[i]!.parent; return i; };
  /** From the top of the page. */
  const top: (e: number) => number = once((e) => {
    const parent = boxes[e]!.parent;
    if (parent < 0) return 0;
    const own = aside(e) ? px(e, "top", high(holder(e))) : null;
    const shift = word(e, "position") === "relative" ? (px(e, "top", SCREEN.height) ?? -(px(e, "bottom", SCREEN.height) ?? 0)) : 0;
    const at = own === null ? top(parent) + edges(parent, "top") + starts(parent).get(e)! + shift : top(holder(e)) + own + margin(e, "top");
    return at + shape(e).top;
  });
  const cuts = (e: number) => /^(?:hidden|clip|auto|scroll)$/.test(word(e, "overflow-y") ?? "") || isSet(e, "clip-path");
  const branch = (e: number, around: number) => { let i = e; while (boxes[i]!.parent !== around) i = boxes[i]!.parent; return i; };
  /** Drawn as one piece, so its background comes over the text of what is before it. */
  const whole = (e: number): boolean =>
    positioned(e) || ownLayer(e) || /^(?:left|right)$/.test(word(e, "float") ?? "") || /^inline-/.test(word(e, "display") ?? "") || /(?:flex|grid)$/.test((boxes[e]!.parent >= 0 && word(boxes[e]!.parent, "display")) || "");
  /** It stands beside the others because the text is vertical, so its width follows from its text and not its height. */
  const stands = (e: number) => upright(boxes[e]!.parent);
  /** How wide and high a box is that takes its size from the text in it, when that goes on until the edge of the screen. */
  const grown = (e: number): { across: number; down: number } => {
    let [across, down] = [0, 0];
    for (const i of [e, ...within[e]!]) {
      const long = (boxes[i]!.textLength ?? 0) * font(i);
      across = Math.max(across, Math.min(SCREEN.width, long));
      down += Math.ceil(long / SCREEN.width) * line(i);
    }
    return { across: across + edges(e, "left", "right"), down: down + edges(e, "top", "bottom") };
  };
  /** How wide it is drawn. */
  const wide = (e: number): number => {
    const own = sized(e, "width");
    if (own !== null) return own;
    const [left, right] = [px(e, "left"), px(e, "right")];
    if (aside(e)) return left !== null && right !== null ? SCREEN.width - left - right : grown(e).across;
    const loose = /^inline/.test(word(e, "display") ?? "") || /^(?:left|right)$/.test(word(e, "float") ?? "") || /^(?:fit|min|max)-content/.test(word(e, "width") ?? "") || (isRow(boxes[e]!.parent) && !stands(e));
    return loose ? edges(e, "left", "right") : Math.min(SCREEN.width, px(e, "max-width") ?? SCREEN.width);
  };
  const shape = (e: number): Shape => {
    const [width, height] = [Math.max(1, wide(e)), Math.max(1, high(e))];
    if (!["transform", "translate", "scale", "rotate"].some((p) => isSet(e, p))) return { left: 0, right: width, top: 0, wider: 1, higher: 1 };
    const { shapes } = looks[e]!;
    const key = `${width} ${height} ${font(e)}`;
    if (shapes.has(key)) return shapes.get(key)!;
    reading(get(e, "transform") ?? "", 10);
    const m = transformed((p) => get(e, p), width, height, { font: font(e), ...SCREEN, whole: null });
    const corners = [-width / 2, width / 2].flatMap((x) => [-height / 2, height / 2].map((y) => {
      const near = Math.max(0.01, m[12]! * x + m[13]! * y + m[15]!);
      return [(m[0]! * x + m[1]! * y + m[3]!) / near + width / 2, (m[4]! * x + m[5]! * y + m[7]!) / near + height / 2] as const;
    }));
    const [xs, ys] = [corners.map(([x]) => x), corners.map(([, y]) => y)];
    const [left, right, top] = [Math.min(...xs), Math.max(...xs), Math.min(...ys)];
    const out = { left, right, top, wider: (right - left) / width, higher: (Math.max(...ys) - top) / height };
    shapes.set(key, out);
    return out;
  };
  /** How much of the width of the screen it takes, with `far` around it. */
  const across = (e: number, far: Reach): number => {
    const { left, right } = shape(e);
    const [near, end] = [px(e, "left"), px(e, "right")];
    const from = !positioned(e) ? 0 : (near ?? (end === null ? 0 : aside(e) ? SCREEN.width - end - wide(e) : -end));
    return Math.min(SCREEN.width, from + right + far.side) - Math.max(0, from + left - far.side);
  };
  const extents = [true, false].map((later) => once((e) => extentOf(e, later)));
  /** From where to where it lies in that layout. How far its text goes on is for the page to know. */
  const extent = (e: number, slot: number) => extents[boxes[e]!.order > boxes[slot]!.order ? 0 : 1]!(e);
  const extentOf = (e: number, later: boolean): readonly [from: number, to: number] => {
    const from = top(e);
    if (fixed(e) !== null) return [from, from + high(e) * shape(e).higher];
    if (aside(e)) {
      const [box, below] = [holder(e), px(e, "bottom", SCREEN.height)];
      return [from, below !== null ? top(box) + high(box) - below : from + Math.max(high(e), solid(e) ? grown(e).down : 0) * shape(e).higher];
    }
    return [from, later && (stands(e) || solid(e)) ? Number.POSITIVE_INFINITY : from + high(e) * shape(e).higher];
  };
  const reaches = ([from, to]: readonly [number, number], far: Reach, slot: number) => from - far.top <= top(slot) + PART / 10 && to + far.bottom >= top(slot) + PART * 0.9;
  /** Whether it lies over the place of the slot there, with `far` around it. */
  const liesOver = (e: number, slot: number, far: Reach): boolean => {
    let [from, to] = extent(e, slot);
    if (!reaches([from, to], far, slot)) return false;
    let around = e;
    while (!inside(slot, around)) around = boxes[around]!.parent;
    const until = (i: number) => { const path: number[] = []; for (; i !== around; i = boxes[i]!.parent) path.push(i); return path; };
    const [mine, its] = [until(e), until(slot)];
    work.left -= 5 * (mine.length + its.length);
    const placed = [...mine, ...its].filter(aside);
    // Placed from the bottom: that is as far down as the box is high, and that is for the page to know.
    if (placed.some((i) => px(i, "top") === null && px(i, "bottom") !== null)) return false;
    if (!mine.some(whole) && !(rimmed(e) && far !== NONE)) return false;
    [from, to] = [from - far.top, to + far.bottom];
    for (const i of mine) if (i !== e && cuts(i)) [from, to] = [Math.max(from, top(i)), Math.min(to, top(i) + high(i))];
    if (!reaches([from, to], NONE, slot)) return false;
    const [one, other] = [mine.at(-1)!, its.at(-1)!];
    if (isRow(around) && !aside(one) && !aside(other)) {
      // Next to each other: it has to be pulled aside, or drawn that far.
      const later = boxes[one]!.order > boxes[other]!.order;
      const by = (px(one, "left") ?? 0) + shape(one).left + (later ? margin(one, "left") : -margin(one, "right"));
      const pulled = upright(around) ? Math.max(...["left", "right", "margin-left", "margin-right"].map((p) => -(px(one, p) ?? 0)), Math.abs(shape(one).left)) : later ? -by : by;
      if (pulled + far.side < 120) return false;
    }
    // Where a placed part or box stands across the page is not looked at, so then it has to be wide.
    return across(e, far) >= (placed.length ? WIDE : NARROW);
  };

  /** Whether this absolutely positioned layer spreads over the box that holds the slot. */
  const spans = (e: number, far: Reach): boolean => {
    // Slid up or down, out of the box around it.
    const moves = [get(e, "top"), get(e, "bottom"), pieces(get(e, "translate") ?? "")[1], ...pieces(get(e, "transform") ?? "").map((t) => (/^translatey\(/i.test(t) ? inBrackets(t) : /^translate(?:3d)?\(/i.test(t) ? listed(inBrackets(t))[1] : undefined))];
    if (moves.some((t) => t?.trim().endsWith("%") && Math.abs(Number.parseFloat(t)) >= 60)) return false;
    const [above, below] = [px(e, "top", SCREEN.height), px(e, "bottom", SCREEN.height)];
    const down = sized(e, "height") ?? (above !== null && below !== null ? SCREEN.height - above - below : edges(e, "top", "bottom"));
    return across(e, far) >= WIDE && down * shape(e).higher + far.top + far.bottom >= HIGH;
  };
  const spreadsOver = (e: number, slot: number, far: Reach): boolean => aside(e) && spans(e, far) && (inside(slot, holder(e)) || spreadsOver(holder(e), slot, far));
  /** From which line to which it stands in a grid; null when it takes the first free place. */
  const linesOf = (e: number, axis: "row" | "column"): readonly [string | number, string | number] | null => {
    const area = (get(e, "grid-area") ?? "").split("/").map((t) => t.trim());
    const [first, last] = axis === "row" ? [area[0], area[2]] : [area[1] ?? (/^[a-z]/i.test(area[0]!) ? area[0] : undefined), area[3]];
    const [own, end] = (get(e, `grid-${axis}`) ?? "").split("/").map((t) => t.trim());
    const [from, to] = [own || get(e, `grid-${axis}-start`) || first, end || last];
    if (!from || /^(?:auto|span)/i.test(from)) return null;
    const line = (t: string) => (/^-?\d+$/.test(t) ? (Number(t) < 0 ? Number.POSITIVE_INFINITY : Number(t)) : t);
    const start = line(from);
    const many = /^span\s+(\d+)$/i.exec(to ?? "");
    return [start, typeof start === "number" ? (many ? start + Number(many[1]) : to && typeof line(to) === "number" ? line(to) : start + 1) : start];
  };
  const lines = { row: once((e) => linesOf(e, "row")), column: once((e) => linesOf(e, "column")) };
  const sharesCell = (e: number, slot: number): boolean => {
    const parent = boxes[e]!.parent;
    if (parent < 0 || !/grid$/.test(word(parent, "display") ?? "") || !inside(slot, parent)) return false;
    const other = branch(slot, parent);
    return (["row", "column"] as const).every((axis) => {
      const [a, b] = [lines[axis](e), lines[axis](other)];
      return a && b && (typeof a[0] === "number" && typeof b[0] === "number" ? a[0] < Number(b[1]) && b[0] < Number(a[1]) : a[0] === b[0]);
    }) && hides(e, slot);
  };

  const slid = (e: number, height: number): number | null => {
    if (!["transform", "translate", "scale", "rotate"].some((p) => isSet(e, p))) return 0;
    reading(get(e, "transform") ?? "", 10);
    const m = transformed((p) => get(e, p), Math.max(1, wide(e)), height, { font: font(e), ...SCREEN, whole: null });
    return UNMOVED.every((n, i) => i === 3 || i === 7 || i === 11 || Math.abs(m[i]! - n) < 1e-6) ? m[7]! : null;
  };
  const isPastTheEnd = end && endOfPage({ boxes, within, slots: new Set(slots), word, isSet, px, font, room, line, natural, edges, margin, sized, isRow, inFlow, aside, holder, upright, slid, animated: (e) => plays(e, end.moving) }, end.bySite);

  const found = new Map<number, Box | null>();
  const isLifted: (e: number) => boolean = once((e) => whole(e) || (boxes[e]!.parent > 0 && isLifted(boxes[e]!.parent)));
  const candidates = boxes.flatMap((box, e) => {
    if (e === 0 || box.slot !== undefined || (looks[e]!.set.size === 0 && !MEDIA.has(box.tag)) || !(isLifted(e) || rimmed(e))) return [];
    const far = reach(e);
    const inward = around.has(e) ? reach(e, true) : NONE;
    const inGrid = /grid$/.test(word(box.parent, "display") ?? "") && lines.row(e) !== null;
    return [{ e, far, inward, always: inward.top > 0 || inGrid || (aside(e) && spans(e, far)) }];
  });
  for (const slot of slots) {
    const layer = candidates.find(({ e, far, inward, always }) => {
      if ((work.left -= 0.05) < 0) return true;
      if (!always && !reaches(extent(e, slot), far, slot)) return false;
      work.left -= 1;
      if (inside(e, slot)) return false;
      if (inside(slot, e)) {
        // An outline that is drawn into the element lies over what is in it.
        return inward.top > 0 && (inward.top >= top(slot) - top(e) + PART * 0.9 || inward.side >= 140) && !faint(e) && shown(e) && above(e, slot, true);
      }
      const over = (far: Reach) => spreadsOver(e, slot, far) || liesOver(e, slot, far);
      if ((over(NONE) || sharesCell(e, slot)) && above(e, slot) && shown(e) && blocks(e, slot)) return true;
      return far.top + far.bottom + far.side > 0 && over(far) && above(e, slot, rimmed(e)) && shown(e) && !faint(e);
    });
    if (layer) found.set(slot, boxes[layer.e]!);
    else if (isPastTheEnd?.(slot) && shown(slot)) found.set(slot, null);
  }
  return found;
}
