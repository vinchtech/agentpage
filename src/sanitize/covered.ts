// Finds layers that lie over a protected part, so visitors cannot see or click it.
//
// Nothing is drawn here. It looks for the direct ways to do it: a large absolutely positioned layer (also one made with
// ::before or ::after), a block pulled up over the part before it, and a block in the same grid cell. Whether that layer
// is really on top follows from the browser's painting order. Small layers, and layers whose size depends on var() or
// on their content, are not found.
import { slotClasses, type PageSpec } from "../spec/index.js";
import { filtersAway, matchAll, type OutlineElement, type StyleOutline, type StyleRule, type StyleValue } from "./hidden.js";

/** What this check reads, on top of the properties that hide. */
export const COVERING_PROPERTIES = [
  "z-index", "pointer-events", "background", "background-color", "background-image", "min-width", "min-height",
  "min-inline-size", "min-block-size", "writing-mode", "grid-area", "grid-row", "grid-column", "isolation", "filter", "backdrop-filter", "-webkit-backdrop-filter", "mix-blend-mode", "will-change", "perspective", "clip-path",
] as const;

export interface CoveredFinding {
  /** The layer, as the author wrote it. */
  layer: string;
  screens: boolean;
  line: number;
  column: number;
}

type Look = Map<string, { value: StyleValue; specificity: number }>;
type Length = { value: number; unit: string };
interface Box extends OutlineElement {
  /** Place in the document; ::before and ::after come between the elements. */
  order: number;
  pseudo?: "before" | "after";
}

const MEDIA = new Set(["img", "picture", "video", "iframe"]);
/** Words in a background that are not a colour. */
const NOT_A_COLOUR = /^(?:none|initial|inherit|unset|revert|revert-layer|currentcolor|repeat|repeat-x|repeat-y|no-repeat|space|round|scroll|local|fixed|top|right|bottom|left|center|cover|contain|auto|border-box|padding-box|content-box|text|to|at|in|from|circle|ellipse|closest-side|closest-corner|farthest-side|farthest-corner|[a-z-]*gradient)$/i;

const isPositioned = (word: string | undefined) => word === "absolute" || word === "relative" || word === "sticky" || word === "fixed";

/** Whether this background certainly hides what is under it. */
function opaque(value: StyleValue | undefined): boolean {
  const words = value?.words.filter((w) => !NOT_A_COLOUR.test(w)) ?? [];
  return words.length > 0 && words.every((w) => /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(w) || (/^[a-z]+$/i.test(w) && !/^(?:transparent|var|rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|url)$/i.test(w)));
}

/** Whether this backdrop-filter leaves nothing to read of what is under it. How see-through it is itself comes after. */
function smears(value: StyleValue | undefined): boolean {
  const text = value?.text ?? "";
  const shares = [...text.matchAll(/opacity\(\s*([\d.]+)(%?)/gi)].map((m) => Number(m[1]) / (m[2] ? 100 : 1));
  return shares.every((n) => n >= 0.5) && filtersAway(text.replace(/opacity\([^)]*\)/gi, ""));
}

const pulledUp = (n: Length | undefined): boolean =>
  !!n && (n.unit === "px" ? n.value <= -120 : n.unit === "em" || n.unit === "rem" ? n.value <= -8 : /^(?:%|d?vh|svh|lvh|vw)$/.test(n.unit) && n.value <= -15);

export function findCovered<TContext>(
  outline: readonly OutlineElement[],
  css: StyleOutline,
  spec: PageSpec<TContext>,
  scopeClass: string,
  inline: (style: string) => Map<string, StyleValue>,
): CoveredFinding[] {
  if (!outline.some((el) => el.slot !== undefined && spec.protectedSlotNames.has(el.slot))) return [];
  const rules = css.rules.filter((r) => !r.print && !r.dynamic && !r.starting);
  const usual = coveredBy(outline, rules.filter((r) => !r.screen), spec, scopeClass, inline);
  const some = rules.some((r) => r.screen) ? coveredBy(outline, rules, spec, scopeClass, inline) : usual;
  return [...new Set([...usual.keys(), ...some.keys()])].map((slot) => {
    const layer = usual.get(slot) ?? some.get(slot)!;
    const name = `<${layer.tag}${layer.id ? ` id="${layer.id}"` : ""}${layer.classes.length ? ` class="${layer.classes.join(" ")}"` : ""}>`;
    return { layer: layer.pseudo ? `::${layer.pseudo} of ${name}` : name, screens: !usual.has(slot), line: layer.line, column: layer.column };
  });
}

/** Per protected slot (its index in the outline), the layer over it. */
function coveredBy<TContext>(
  outline: readonly OutlineElement[],
  rules: readonly StyleRule[],
  spec: PageSpec<TContext>,
  scopeClass: string,
  inline: (style: string) => Map<string, StyleValue>,
): Map<number, Box> {
  const root: OutlineElement = { tag: "div", classes: [scopeClass], parent: -1, previous: -1, text: false, hidden: false, behaviour: false, line: 0, column: 0 };
  const boxes: Box[] = [root, ...outline].map((el, i) => {
    const def = el.slot === undefined ? undefined : spec.slots[el.slot];
    // Authors may lift a slot with the classes the host draws in it.
    const drawn = def ? slotClasses(def) : [];
    return i === 0 ? { ...el, order: 0 } : { ...el, classes: [...el.classes, ...drawn], parent: el.parent + 1, previous: el.previous < 0 ? -1 : el.previous + 1, order: i };
  });
  const count = boxes.length;
  const lastInside = boxes.map((_, i) => i);
  for (let i = count - 1; i > 0; i--) lastInside[boxes[i]!.parent] = Math.max(lastInside[boxes[i]!.parent]!, lastInside[i]!);

  const looks: Look[] = boxes.map(() => new Map());
  const pseudos = new Map<string, number>();
  for (const rule of rules) {
    const hit = matchAll(rule.parts, boxes.slice(0, count));
    for (let e = 0; e < count; e++) {
      if (!hit[e]) continue;
      let at = e;
      if (rule.pseudo) {
        const key = `${e}${rule.pseudo}`;
        at = pseudos.get(key) ?? boxes.push({ ...boxes[e]!, parent: e, previous: -1, slot: undefined, pseudo: rule.pseudo, order: rule.pseudo === "before" ? e + 0.25 : lastInside[e]! + 0.75 }) - 1;
        pseudos.set(key, at);
        looks[at] ??= new Map();
      }
      for (const [prop, value] of rule.declarations) {
        const now = looks[at]!.get(prop);
        if (!now || rule.specificity >= now.specificity) looks[at]!.set(prop, { value, specificity: rule.specificity });
      }
    }
  }
  for (let e = 0; e < count; e++) {
    const style = boxes[e]!.style;
    if (style) for (const [prop, value] of inline(style)) looks[e]!.set(prop, { value, specificity: Number.POSITIVE_INFINITY });
  }

  const get = (e: number, prop: string) => looks[e]!.get(prop)?.value;
  const word = (e: number, prop: string) => get(e, prop)?.words[0]?.toLowerCase();
  const number = (e: number, prop: string, i = 0): Length | undefined => get(e, prop)?.numbers[i];
  const isSet = (e: number, prop: string) => { const v = get(e, prop); return !!v && v.words[0] !== "none" && v.words[0] !== "normal"; };
  const inside = (e: number, around: number): boolean => {
    for (let i = e; i >= 0; i = boxes[i]!.parent) if (i === around) return true;
    return false;
  };
  const positioned = (e: number) => isPositioned(word(e, "position"));
  const moved = (e: number) => ["transform", "translate", "scale", "filter", "backdrop-filter", "perspective"].some((p) => isSet(e, p));

  /** z-index, where it counts: on positioned elements and on children of a grid or flex box. */
  const zIndex = (e: number): number | undefined => {
    const parent = boxes[e]!.parent;
    return positioned(e) || (parent >= 0 && /^(?:inline-)?(?:flex|grid)$/.test(word(parent, "display") ?? "")) ? number(e, "z-index")?.value : undefined;
  };
  const ownLayer = (e: number): boolean =>
    zIndex(e) !== undefined || moved(e) || (number(e, "opacity")?.value ?? 1) !== 1 || word(e, "isolation") === "isolate" || isSet(e, "mix-blend-mode") || isSet(e, "will-change") || isSet(e, "clip-path");

  /** Where the browser paints it: compare from left to right. In-flow content comes after negative z-index, before 0. */
  const paint = (e: number): [z: number, order: number][] => {
    const path: number[] = [];
    for (let i = e; i > 0; i = boxes[i]!.parent) path.unshift(i);
    const out: [number, number][] = [];
    let last: [number, number] | null = null;
    for (const i of path) {
      if (ownLayer(i)) {
        out.push([zIndex(i) ?? 0, boxes[i]!.order]);
        last = null;
      } else if (positioned(i)) last = [0, boxes[i]!.order];
      else if (i === e && !last) last = [-0.5, boxes[i]!.order];
    }
    return last ? [...out, last] : out;
  };
  const above = (a: number, b: number): boolean => {
    const [x, y] = [paint(a), paint(b)];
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
  /** Whether what is under it cannot be read any more, by its colour or its backdrop-filter. */
  const hides = (e: number, slot: number): boolean => {
    if (MEDIA.has(boxes[e]!.tag) || opaque(get(e, "background")) || opaque(get(e, "background-color"))) return true;
    if (!smears(get(e, "backdrop-filter")) && !smears(get(e, "-webkit-backdrop-filter"))) return false;
    // An element around both that is drawn on its own first keeps the filter inside. Without a background there, what the
    // filter shows is see-through and the text stays sharp.
    for (let i = boxes[e]!.parent; i > 0; i = boxes[i]!.parent) {
      if (inside(slot, i) && ["background", "background-color", "background-image"].some((p) => isSet(i, p) && word(i, p) !== "transparent")) return true;
      if (["filter", "backdrop-filter", "clip-path", "mask", "mask-image", "mix-blend-mode"].some((p) => isSet(i, p)) || (number(i, "opacity")?.value ?? 1) !== 1) return false;
    }
    return true;
  };
  /** It takes the clicks, or nothing shows through it. */
  const blocks = (e: number, slot: number): boolean => {
    for (let i = e; i >= 0; i = boxes[i]!.parent) {
      const events = word(i, "pointer-events");
      if (events === "none") break;
      if (events || i === 0) return true;
    }
    if (!hides(e, slot)) return false;
    for (let i = e; i >= 0; i = boxes[i]!.parent) {
      const o = number(i, "opacity");
      if (o && (o.unit === "%" ? o.value / 100 : o.value) < 0.5) return false;
    }
    return true;
  };

  /** The nearest writing-mode, for the logical sizes and sides. */
  const writing = (e: number): string => {
    for (let i = e; i >= 0; i = boxes[i]!.parent) {
      const mode = word(i, "writing-mode");
      if (mode && !/^(?:inherit|unset|revert|revert-layer)$/.test(mode)) return mode;
    }
    return "horizontal-tb";
  };
  const upright = (e: number) => /^(?:vertical|sideways)/.test(writing(e));

  /** The four distances of an absolutely positioned element; undefined for auto. */
  const sides = (e: number): Record<"top" | "right" | "bottom" | "left", Length | undefined> => {
    const all = get(e, "inset")?.numbers ?? [];
    const pair = (axis: "block" | "inline"): [Length | undefined, Length | undefined] => {
      const both = get(e, `inset-${axis}`)?.numbers ?? [];
      return [number(e, `inset-${axis}-start`) ?? both[0], number(e, `inset-${axis}-end`) ?? both[1] ?? both[0]];
    };
    const mode = writing(e);
    let [down, across] = [pair("block"), pair("inline")];
    // Vertical text swaps the two, and most of it starts at the right.
    if (upright(e)) [down, across] = [mode === "sideways-lr" ? [across[1], across[0]] : across, mode.endsWith("-rl") ? [down[1], down[0]] : down];
    return {
      top: number(e, "top") ?? down[0] ?? all[0],
      right: number(e, "right") ?? across[1] ?? all[1] ?? all[0],
      bottom: number(e, "bottom") ?? down[1] ?? all[2] ?? all[0],
      left: number(e, "left") ?? across[0] ?? all[3] ?? all[1] ?? all[0],
    };
  };
  const near = (n: Length | undefined) => !!n && n.value <= ({ px: 80, "%": 15 }[n.unit] ?? 5);
  const large = (e: number, props: readonly string[], px: number) =>
    props.some((p) => { const n = number(e, p); return !!n && (n.unit === "px" ? n.value >= px : /^(?:%|[dsl]?v[wh]|vmax)$/.test(n.unit) && n.value >= 60); });
  const spans = (e: number): boolean => {
    const s = sides(e);
    if ([...Object.values(s), ...(get(e, "transform")?.numbers ?? []), ...(get(e, "translate")?.numbers ?? [])].some((n) => n && n.unit === "%" && Math.abs(n.value) >= 60)) return false;
    const [across, down] = upright(e) ? ["block-size", "inline-size"] : ["inline-size", "block-size"];
    return ((near(s.left) && near(s.right)) || large(e, ["width", "min-width", across!, `min-${across}`], 900)) && ((near(s.top) && near(s.bottom)) || large(e, ["height", "min-height", down!, `min-${down}`], 400));
  };
  /** Whether this absolutely positioned layer spreads over the box that holds the slot. */
  const spreadsOver = (e: number, slot: number): boolean => {
    if (word(e, "position") !== "absolute" || !spans(e)) return false;
    let box = boxes[e]!.parent;
    while (box > 0 && !positioned(box) && !moved(box)) box = boxes[box]!.parent;
    return inside(slot, box) || spreadsOver(box, slot);
  };
  /** Whether it follows the slot directly and is pulled up over it. */
  const pulledOver = (e: number, slot: number): boolean => {
    const previous = boxes[e]!.previous;
    if (previous < 0 || word(e, "position") === "absolute" || !(positioned(e) || ownLayer(e))) return false;
    if (!inside(slot, previous) || lastInside[previous] !== slot) return false;
    // Under vertical text the parts of a page stand side by side.
    const beside = boxes[e]!.parent >= 0 && upright(boxes[e]!.parent) ? writing(boxes[e]!.parent) : null;
    const start = number(e, "margin-block-start") ?? number(e, "margin-block");
    if (beside) {
      const right = beside.endsWith("-rl");
      const x = /^translatex?$/.test(word(e, "transform") ?? "") ? number(e, "transform") : number(e, "translate");
      return [number(e, right ? "margin-right" : "margin-left") ?? start, positioned(e) ? number(e, right ? "right" : "left") : undefined, right && x ? { ...x, value: -x.value } : x].some(pulledUp);
    }
    const shift = /^translatey$/.test(word(e, "transform") ?? "") ? number(e, "transform") : word(e, "transform") === "translate" ? number(e, "transform", 1) : number(e, "translate", 1);
    return [number(e, "margin-top") ?? start ?? number(e, "margin"), positioned(e) ? number(e, "top") : undefined, shift].some(pulledUp);
  };
  const cell = (e: number): string | null => {
    const at = ["grid-area", "grid-row", "grid-column"].map((p) => get(e, p)).map((v) => v && [v.words, v.numbers]);
    return at[0] || (at[1] && at[2]) ? JSON.stringify(at) : null;
  };
  const sharesCell = (e: number, slot: number): boolean => {
    const parent = boxes[e]!.parent;
    if (parent < 0 || !/grid$/.test(word(parent, "display") ?? "") || !inside(slot, parent)) return false;
    let branch = slot;
    while (boxes[branch]!.parent !== parent) branch = boxes[branch]!.parent;
    const at = cell(e);
    return at !== null && at === cell(branch) && hides(e, slot);
  };

  const found = new Map<number, Box>();
  for (let slot = 1; slot < count; slot++) {
    const name = boxes[slot]!.slot;
    if (name === undefined || !spec.protectedSlotNames.has(name)) continue;
    const layer = boxes.findIndex(
      (box, e) =>
        e > 0 && box.slot === undefined && looks[e]!.size > 0 && !inside(slot, e) && !inside(e, slot) &&
        (spreadsOver(e, slot) || pulledOver(e, slot) || sharesCell(e, slot)) && above(e, slot) && shown(e) && blocks(e, slot),
    );
    if (layer > 0) found.set(slot - 1, boxes[layer]!);
  }
  return found;
}
