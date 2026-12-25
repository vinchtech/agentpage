// Finds what lies over a protected part for certain, so visitors cannot see or click it.
//
// The order in which a browser paints a page follows from its CSS, and every protected part is lifted above what is around it
// (`liftCss`). So this is about a layer that is lifted higher, and a page that takes the lift away. Nothing is drawn here: a
// layer counts when it is as large as the box it is placed in or the grid cell it stands in, with the part in there as well,
// and so does the section around a part that has a negative z-index. Where anything else ends up depends on sizes that only a
// browser knows: `lookAtParts` asks one.
import { slotClasses, type PageSpec } from "../spec/index.js";
import { lightDark, parseColour } from "./colours.js";
import { all, answered, answersTo, atRest, holds, idOf, ofScreen, RECENT, renamed, type Condition, type Situation } from "./conditions.js";
import { filtersAway, PART, type OutlineElement, type StyleOutline, type StyleRule, type StyleValue } from "./hidden.js";
import { longhands, SHOWING_PROPERTIES, variables, variablesFor } from "./shown.js";
import { selectorStates } from "./states.js";
import { filledIn, inBrackets, listed, measure, pieces } from "./values.js";

/** What this check reads, on top of the properties that hide. */
export const COVERING_PROPERTIES = [
  "z-index", "background", "background-color", "background-image", "isolation", "backdrop-filter", "-webkit-backdrop-filter", "mix-blend-mode", "will-change",
  "order", "place-self", "align-self", "justify-self", "place-items", "align-items", "justify-items",
] as const;
const READS = new Set<string>([...SHOWING_PROPERTIES, ...COVERING_PROPERTIES]);

export interface CoveredFinding {
  /** Left out, something lies over the part. */
  code?: "protected-slot-conditions";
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
/** `sets`: the longer declarations it stands for, when that does not depend on the element. */
interface Declared { prop: string; text: string; sets: readonly (readonly [string, string])[] | null }
/** Elements with the same rules (by number) and the same style attribute. */
interface Kind { rules: readonly number[]; style: readonly Declared[] }
/** What the rules say about elements of one kind in the same surroundings, and what was read from it before. */
interface Look {
  set: ReadonlyMap<string, string>;
  vars: ReadonlyMap<string, string>;
  words: Map<string, string | undefined>;
  solid?: boolean;
}
const NO_VARIABLES: ReadonlyMap<string, string> = new Map();
const VAR = /var\(/i;
/** As longhands(), but the place in a grid stays as it was written. */
const split = (prop: string, text: string) => (/^grid-(?:area|row|column)/.test(prop) ? [[prop, text] as const] : longhands(prop, text, false));

const MEDIA = new Set(["img", "picture", "video", "iframe"]);
/** A layer fills a box when it takes this much of it, in a small box and in one that is much higher than the screen. */
const NEARLY = 0.9;
const BOXES = [{ width: 320, height: 200 }, { width: 1920, height: 5_000 }];
/** What draws an element as one piece, in the order of its own place. */
const LIFTS = ["transform", "translate", "scale", "rotate", "perspective", "filter", "backdrop-filter", "clip-path", "opacity"];
/** What gives an element another shape or puts it somewhere else than its sides say. */
const SHAPES = ["transform", "translate", "scale", "rotate", "clip-path", "mask"];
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

/** `outline` has the protected parts as the host draws them, or their placeholders; `css` has all rules, the host's with `liftCss` first. */
export function findCovered<TContext>(
  outline: readonly OutlineElement[],
  css: StyleOutline,
  spec: PageSpec<TContext>,
  scopeClass: string,
  inline: (style: string) => Map<string, StyleValue>,
): CoveredFinding[] {
  const parts = outline.flatMap((el, i) => (el.attributes?.has(PART) ? [i + 1] : []));
  if (parts.length === 0) return [];
  const paths = [new Set([0])];
  outline.forEach(({ parent }, i) => paths.push(new Set([...paths[parent + 1]!, i + 1])));
  const root: OutlineElement = { tag: "div", classes: [scopeClass], parent: -1, previous: -1, text: false, hidden: false, behaviour: false, line: 0, column: 0 };
  const boxes: Box[] = [root, ...outline].map((el, i) => {
    const def = el.slot === undefined ? undefined : spec.slots[el.slot];
    // Authors may lift a slot with the classes the host draws in it.
    const drawn = def ? slotClasses(def) : [];
    return i === 0 ? { ...el, order: 0 } : { ...el, classes: [...el.classes, ...drawn], parent: el.parent + 1, previous: el.previous < 0 ? -1 : el.previous + 1, order: i };
  });
  const count = boxes.length;
  const around = new Set<number>();
  for (const part of parts) for (let e = part; e >= 0 && !around.has(e); e = boxes[e]!.parent) around.add(e);
  const lastInside = boxes.map((_, i) => i);
  for (let i = count - 1; i > 0; i--) lastInside[boxes[i]!.parent] = Math.max(lastInside[boxes[i]!.parent]!, lastInside[i]!);

  // Which boxes a rule is for, while nobody does anything to the page: a menu that opens later may lie over a part.
  const states = selectorStates(boxes.slice(), spec.behaviourPrefix, around, spec.isolation);
  const pseudos = new Map<string, number>();
  const boxOf = (e: number, pseudo: StyleRule["pseudo"]): number => {
    const key = `${e}${pseudo}`;
    if (pseudo && !pseudos.has(key)) {
      pseudos.set(key, boxes.push({ ...boxes[e]!, parent: e, previous: -1, slot: undefined, style: undefined, part: undefined, pseudo, order: pseudo === "before" ? e + 0.25 : lastInside[e]! + 0.75 }) - 1);
      paths.push(new Set([...paths[e]!, boxes.length - 1]));
    }
    return pseudo ? pseudos.get(key)! : e;
  };
  const styles = boxes.map(({ style }, e) => (e < count && style ? inline(style) : null));
  const used = variablesFor(READS, [...css.rules.map((r) => r.declarations), ...styles.filter((d) => d !== null)]);
  const declared = (declarations: ReadonlyMap<string, StyleValue>): Declared[] =>
    [...declarations].flatMap(([prop, { text }]) => (text === undefined || text === "calc()" || !(READS.has(prop) || used.has(prop)) ? [] : [{ prop, text, sets: prop.startsWith("--") || VAR.test(text) ? null : split(prop, text) }]));
  const { line, column } = outline[parts[0]! - 1]!;
  const tooMany: CoveredFinding = { code: "protected-slot-conditions", layer: "", line, column };
  const rules: { specificity: number; hits: readonly number[]; list: readonly Declared[]; when: Condition; own: boolean }[] = [];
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
    for (const { boxes, match } of hits.values()) rules.push({ specificity: rule.specificity, hits: boxes, list, when: all(rule.when, match, rule.recent ? RECENT : true, ...asked), own: rule.origin === "host" });
    if (rules.length > MOST_RULES) return [tooMany];
  }
  const moving = (props: readonly string[]) => new Set([...css.keyframes].filter(([, sets]) => props.some((p) => sets.has(p))).map(([name]) => name));
  const animated = { lifting: moving(LIFTS), stacking: moving(["z-index"]) };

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
  /** Per part what visitors have to see of it, with the element that a click there has to land in. All of the part when the host draws nothing here. */
  const seen = parts.map((part) => {
    const inPart = boxes.flatMap((el, e) => (el.part && paths[e]!.has(part) ? [e] : []));
    const words = inPart.filter((e) => boxes[e]!.part!.text || !inPart.some((i) => i !== e && paths[i]!.has(e)));
    const pressed = (word: number): number => {
      const around = [...paths[word]!].filter((i) => paths[i]!.has(part)).reverse();
      return around.find((i) => boxes[i]!.tag === "label") ?? around.find((i) => boxes[i]!.part?.control) ?? part;
    };
    return { part, words: (words.length ? words : [part]).map((word) => ({ word, target: pressed(word) })) };
  });
  const found = new Map<number, { layer: Box; times: number }>();
  for (const on of ways.values()) {
    const over = covering(boxes, paths, around, kindOf, rules.map((r, n) => (on[n] ? r : null)), animated, work);
    let own: typeof over | undefined;
    for (const { part, words } of seen) {
      for (const { word, target } of words) {
        // What the host itself stacks in a part is its own business.
        const layer = over(word, target).find((e) => !paths[e]!.has(part) || !(own ??= covering(boxes, paths, around, kindOf, rules.map((r, n) => (on[n] && r.own ? r : null)), animated, work))(word, target).includes(e));
        if (layer === undefined) continue;
        found.set(part, { layer: found.get(part)?.layer ?? boxes[layer]!, times: (found.get(part)?.times ?? 0) + 1 });
        break;
      }
    }
    if (work.left < 0) return [tooMany];
  }
  return [...found.values()].map(({ layer: { tag, id, classes, pseudo, line, column }, times }) => {
    const when = times < ways.size ? { when: [...asked.keys()].every(ofScreen) ? ("on some screens" as const) : ("in some situations" as const) } : {};
    const name = `<${tag}${id ? ` id="${id}"` : ""}${classes.length ? ` class="${classes.join(" ")}"` : ""}>`;
    return { layer: pseudo ? `::${pseudo} of ${name}` : name, ...when, line, column };
  });
}

/** Finds with these rules what lies over the words in an element of a protected part, or takes the clicks that have to land in `target`. */
function covering(
  boxes: readonly Box[],
  /** Per box: itself and what is around it, from the outside in. */
  paths: readonly ReadonlySet<number>[],
  /** The protected parts and everything around them. */
  around: ReadonlySet<number>,
  kindOf: readonly Kind[],
  /** Null for the ones that do not hold. */
  rules: readonly ({ specificity: number; list: readonly Declared[] } | null)[],
  /** Names of the @keyframes that draw an element as one piece while they run, and of those that change its z-index. */
  animated: { lifting: ReadonlySet<string>; stacking: ReadonlySet<string> },
  work: { left: number },
): (under: number, target: number) => number[] {
  /** Reads a text, which costs as much as it is long. */
  const reading = (text: string): string => { work.left -= 1 + text.length / 50; return text; };
  const lookOf = ({ rules: numbers, style }: Kind, above: ReadonlyMap<string, string>): Look => {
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
    const textOf = ({ prop, text }: Declared): string => filledIn(text, (name) => vars.get(name) ?? null) ?? (prop.startsWith("background") ? "#000" : "unset");
    each((prop) => !prop.startsWith("--"), (d) => d.sets ?? split(d.prop, textOf(d)));
    const said = [...set].flatMap(([prop, { text }]) => (/^(?:initial|unset|revert|revert-layer)$/i.test(text) ? [] : [[prop, text] as const]));
    return { set: new Map(said), vars, words: new Map() };
  };
  work.left -= 2 * boxes.length;
  const looks: Look[] = [];
  const known = new Map<Kind, Map<ReadonlyMap<string, string>, Look>>();
  boxes.forEach(({ parent }, e) => {
    const vars = looks[parent]?.vars ?? NO_VARIABLES;
    const alike = known.get(kindOf[e]!) ?? known.set(kindOf[e]!, new Map()).get(kindOf[e]!)!;
    looks.push(alike.get(vars) ?? alike.set(vars, lookOf(kindOf[e]!, vars)).get(vars)!);
  });

  /** Works it out once per element. */
  const once = <T>(of: (e: number) => T): ((e: number) => T) => { const known: T[] = []; return (e) => (e in known ? known[e]! : (known[e] = of(e))); };
  const get = (e: number, prop: string): string | undefined => looks[e]!.set.get(prop);
  const word = (e: number, prop: string): string | undefined => {
    const { set, words } = looks[e]!;
    if (!words.has(prop)) words.set(prop, pieces(reading(set.get(prop) ?? ""))[0]?.toLowerCase());
    return words.get(prop);
  };
  const isSet = (e: number, prop: string) => !/^(?:|none|normal|auto)$/i.test(get(e, prop) ?? "");
  const number = (e: number, prop: string): number | null => { const text = get(e, prop); return text === undefined ? null : measure(reading(text), { font: 16, width: 0, height: 0, whole: 1 }); };
  const inside = (e: number, around: number): boolean => paths[e]!.has(around);
  /** With `display: contents` only what is in it is drawn. */
  const boxless = (e: number) => word(e, "display") === "contents";
  const boxAround = (e: number): number => { let i = boxes[e]!.parent; while (i > 0 && boxless(i)) i = boxes[i]!.parent; return i; };
  const laidOut = (e: number, how: RegExp): boolean => e > 0 && how.test(word(boxAround(e), "display") ?? "");
  const position = (e: number) => (boxless(e) ? "" : (word(e, "position") ?? ""));
  const positioned = (e: number) => /^(?:absolute|relative|sticky|fixed)$/.test(position(e));
  const out = (e: number) => /^(?:absolute|fixed)$/.test(position(e));
  const moved = (e: number) => ["transform", "translate", "scale", "rotate", "filter", "backdrop-filter", "perspective"].some((p) => isSet(e, p));
  const opacity = (e: number) => number(e, "opacity") ?? 1;

  /** Whether it has one of these animations. */
  const plays = (e: number, names: ReadonlySet<string>) => names.size > 0 && ["animation", "animation-name"].some((p) => pieces(reading(get(e, p) ?? "")).some((t) => names.has(t)));
  /** z-index, where it counts: on positioned elements and on children of a grid or flex box. One that changes gets the worst. */
  const zIndex = (e: number): number | undefined =>
    !(positioned(e) || laidOut(e, /(?:flex|grid)$/)) ? undefined : plays(e, animated.stacking) ? (around.has(e) ? -Infinity : Infinity) : (number(e, "z-index") ?? undefined);
  /** Whether it is painted as one piece with everything in it. */
  const ownLayer = once((e) => !boxless(e) && (
    zIndex(e) !== undefined || moved(e) || opacity(e) !== 1 || word(e, "isolation") === "isolate" || /^(?:sticky|fixed)$/.test(position(e)) || word(e, "transform-style") === "preserve-3d" ||
    ["mix-blend-mode", "will-change", "clip-path", "mask"].some((p) => isSet(e, p)) || plays(e, animated.lifting)));

  type Place = readonly (readonly [z: number, e: number])[];
  /** Where the browser paints it: compare from left to right. In-flow content comes after negative z-index and before 0. */
  const paint: (e: number) => Place = once((e) => {
    const place: [number, number][] = [];
    let last: [number, number] | null = null;
    for (const i of paths[e]!) {
      if (ownLayer(i)) {
        place.push([zIndex(i) ?? 0, i]);
        last = null;
      } else if (positioned(i)) last = [0, i];
    }
    if (last) place.push(last);
    return ownLayer(e) || positioned(e) ? place : [...place, [-0.5, e]];
  });
  const reordered = looks.some(({ set }) => set.has("order"));
  /** Whether it comes after the other one in the document, or in the order that a grid or flex box gives them. */
  const later = (a: number, b: number): boolean => {
    const [x, y] = reordered ? [[...paths[a]!], [...paths[b]!]] : [[], []];
    const at = x.findIndex((e, i) => e !== y[i]);
    const turn = (e: number | undefined) => (e !== undefined && !out(e) && laidOut(e, /(?:flex|grid)$/) ? (number(e, "order") ?? 0) : 0);
    return (y[at] === undefined ? 0 : turn(x[at]) - turn(y[at])) > 0 || (turn(x[at]) === turn(y[at]) && boxes[a]!.order > boxes[b]!.order);
  };
  /** Whether it is painted over the words in the other one. */
  const above = (e: number, under: number): boolean => {
    const [x, y]: Place[] = [paint(e), [...paint(under), [-0.5, under]]];
    const at = x!.findIndex(([z, i], n) => z !== y![n]?.[0] || i !== y![n]?.[1]);
    if (at < 0 || !y![at]) return false;
    return x![at]![0] === y![at]![0] ? later(x![at]![1], y![at]![1]) : x![at]![0] > y![at]![0];
  };

  const shown = (e: number): boolean => {
    let seen: string | undefined;
    for (let i = e; i >= 0; i = boxes[i]!.parent) {
      if (boxes[i]!.hidden || word(i, "display") === "none") return false;
      seen ??= word(i, "visibility");
    }
    return seen === undefined || seen === "visible";
  };
  const solid = (e: number): boolean =>
    MEDIA.has(boxes[e]!.tag) || (looks[e]!.solid ??= ["background", "background-color", "background-image"].some((p) => { const text = get(e, p); return !!text && through(listed(reading(text))) < 0.05; }));
  /** Whether the words under it cannot be read any more, by its colour or its backdrop-filter. */
  const hides = (e: number, under: number): boolean => {
    if (solid(e)) return true;
    if (!smears(get(e, "backdrop-filter")) && !smears(get(e, "-webkit-backdrop-filter"))) return false;
    // An element around both that is drawn on its own first keeps the filter inside. Without a background there, what the
    // filter shows is see-through and the text stays sharp.
    for (let i = boxes[e]!.parent; i > 0; i = boxes[i]!.parent) {
      if (inside(under, i) && ["background", "background-color", "background-image"].some((p) => isSet(i, p) && word(i, p) !== "transparent")) return true;
      if (["filter", "backdrop-filter", "clip-path", "mask", "mix-blend-mode"].some((p) => isSet(i, p)) || opacity(i) !== 1) return false;
    }
    return true;
  };
  const faint = (e: number): boolean => { for (let i = e; i >= 0; i = boxes[i]!.parent) if (opacity(i) < 0.5) return true; return false; };
  const takesClicks = (e: number): boolean => {
    for (let i = e; i >= 0; i = boxes[i]!.parent) {
      const events = word(i, "pointer-events");
      if (events) return events !== "none";
    }
    return true;
  };

  /** The box that an absolutely positioned one takes its place from. */
  const holder = (e: number): number => {
    let i = boxes[e]!.parent;
    while (i > 0 && !moved(i) && !/transform|translate|scale|rotate|filter|perspective/.test(get(i, "will-change") ?? "") && (position(e) === "fixed" || !positioned(i))) i = boxes[i]!.parent;
    return i;
  };
  /** Whether it takes all of that box, whatever the size of it. */
  const fills = once((e) =>
    out(e) &&
    BOXES.every((box) => ([["width", "left", "right"], ["height", "top", "bottom"]] as const).every(([size, start, end]) => {
      const whole = box[size];
      const px = (prop: string): number | null => { const text = get(e, prop); return text === undefined ? null : measure(reading(text), { font: 16, width: box.width, height: 800, whole }); };
      const [from, to] = [px(start), px(end)];
      if (from === null && to === null) return false;
      const own = px(size) ?? (from !== null && to !== null ? whole - from - to : 0);
      const long = Math.max(px(`min-${size}`) ?? 0, Math.min(own, px(`max-${size}`) ?? Number.POSITIVE_INFINITY));
      const at = from ?? whole - to! - long;
      return Math.min(whole, at + long) - Math.max(0, at) >= NEARLY * whole;
    })));
  const stretched = (e: number, props: readonly string[]) => props.every((p) => !isSet(e, p) || /^(?:100%|stretch)$/.test(get(e, p)!));
  /** The place in a grid that it was given by row and column, and whether it takes all of it. */
  const cell = once((e) => {
    const [area = "", row = "", column = ""] = ["grid-area", "grid-row", "grid-column"].map((p) => (get(e, p) ?? "").replace(/\s/g, ""));
    if (!laidOut(e, /grid$/) || /auto|span/.test(area + row + column) || !(/^[a-z]|\//i.test(area) || (row && column)) || (out(e) && holder(e) !== boxAround(e))) return null;
    const free = stretched(e, ["place-self", "align-self", "justify-self", "width", "height", "max-width", "max-height"]) && !isSet(e, "aspect-ratio") && stretched(boxAround(e), ["place-items", "align-items", "justify-items"]);
    // A picture is stretched only by its own size.
    return { at: `${area} ${row} ${column}`, whole: out(e) ? fills(e) : free && (!MEDIA.has(boxes[e]!.tag) || (isSet(e, "width") && isSet(e, "height"))) };
  });
  /** Whether it takes all of the place that the other one is in. */
  const spreadsOver = (e: number, over: number): boolean => {
    if (e <= 0) return false;
    if (!cell(e)) return fills(e) && (inside(over, holder(e)) || spreadsOver(holder(e), over));
    const beside = [...paths[over]!].find((i) => i > 0 && boxAround(i) === boxAround(e) && !boxless(i));
    return cell(e)!.whole && beside !== undefined && cell(beside)?.at === cell(e)!.at;
  };

  const layers = boxes.flatMap(({ slot }, e) => (e > 0 && slot === undefined && (fills(e) || cell(e)?.whole) ? [e] : []));
  return (under, target) =>
    [...[...paths[under]!].reverse(), ...layers].filter((e) => {
      if ((work.left -= 0.1) < 0 || e === under || boxless(e) || !above(e, under) || !shown(e)) return false;
      // With another shape, or somewhere else, it can miss the part.
      if (!inside(under, e) && (!spreadsOver(e, under) || [...paths[e]!].some((i) => !inside(under, i) && SHAPES.some((p) => isSet(i, p))))) return false;
      return (takesClicks(e) && !inside(e, target)) || (hides(e, under) && !faint(e));
    });
}
