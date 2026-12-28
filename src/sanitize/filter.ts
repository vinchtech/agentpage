// What the functions of a filter make of one flat colour, as in the Filter Effects standard.
import type { Colour } from "./colours.js";
import { KEPT, toKeep, toRead, type Work } from "./work.js";

type Triple = [number, number, number];

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const each = (c: Triple, f: (n: number) => number): Triple => c.map((n) => clamp(f(n))) as Triple;
const rows = (m: readonly number[], [r, g, b]: Triple): Triple => [0, 3, 6].map((i) => clamp(m[i]! * r + m[i + 1]! * g + m[i + 2]! * b)) as Triple;

const saturate = (s: number) => [0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s, 0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s, 0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s];
const FUNCTIONS: Readonly<Record<string, (c: Triple, n: number) => Triple>> = {
  brightness: (c, n) => each(c, (v) => v * n),
  contrast: (c, n) => each(c, (v) => (v - 0.5) * n + 0.5),
  invert: (c, n) => each(c, (v) => v + Math.min(1, n) * (1 - 2 * v)),
  saturate: (c, n) => rows(saturate(n), c),
  grayscale(c, n) {
    const s = 1 - Math.min(1, n);
    return rows([0.2126 + 0.7874 * s, 0.7152 - 0.7152 * s, 0.0722 - 0.0722 * s, 0.2126 - 0.2126 * s, 0.7152 + 0.2848 * s, 0.0722 - 0.0722 * s, 0.2126 - 0.2126 * s, 0.7152 - 0.7152 * s, 0.0722 + 0.9278 * s], c);
  },
  sepia(c, n) {
    const s = 1 - Math.min(1, n);
    return rows([0.393 + 0.607 * s, 0.769 - 0.769 * s, 0.189 - 0.189 * s, 0.349 - 0.349 * s, 0.686 + 0.314 * s, 0.168 - 0.168 * s, 0.272 - 0.272 * s, 0.534 - 0.534 * s, 0.131 + 0.869 * s], c);
  },
  "hue-rotate"(c, turn) {
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    return rows([
      0.213 + 0.787 * cos - 0.213 * sin, 0.715 - 0.715 * cos - 0.715 * sin, 0.072 - 0.072 * cos + 0.928 * sin,
      0.213 - 0.213 * cos + 0.143 * sin, 0.715 + 0.285 * cos + 0.14 * sin, 0.072 - 0.072 * cos - 0.283 * sin,
      0.213 - 0.213 * cos - 0.787 * sin, 0.715 - 0.715 * cos + 0.715 * sin, 0.072 + 0.928 * cos + 0.072 * sin,
    ], c);
  },
};
const ANGLES: Readonly<Record<string, number>> = { deg: Math.PI / 180, grad: Math.PI / 200, rad: 1, turn: 2 * Math.PI };

/** What one function of a filter does; a number for how much of the colour is left. */
type Step = number | ((c: Triple) => Triple);

/** The functions in this filter that change a flat colour, or null when that is not known. */
function stepsIn(text: string): Step[] | null {
  const steps: Step[] = [];
  const CALL = /([a-z-]+)\(((?:[^()]|\((?:[^()]|\([^()]*\))*\))*)\)/g;
  if (text.replace(CALL, "").trim()) return null;
  for (const [, name, inner] of text.matchAll(CALL)) {
    // On one flat colour these two change nothing.
    if (name === "blur" || name === "drop-shadow") continue;
    const m = /^\s*(?:([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(%|deg|grad|rad|turn)?)?\s*$/.exec(inner!);
    if (!m) return null;
    const turns = name === "hue-rotate";
    const n = m[1] === undefined ? (turns ? 0 : 1) : Number(m[1]) * (m[2] === "%" ? 0.01 : (ANGLES[m[2] ?? ""] ?? 1));
    const change = FUNCTIONS[name!];
    if (name === "opacity") steps.push(clamp(n));
    else if (change) steps.push((c) => change(c, n));
    else return null;
  }
  return steps;
}

function filtered(steps: readonly Step[], colour: Colour): Colour {
  let c: Triple = [colour.r, colour.g, colour.b];
  let a = colour.a;
  for (const step of steps) {
    if (typeof step === "number") a *= step;
    else c = step(c);
  }
  return { r: c[0], g: c[1], b: c[2], a };
}

const CORNERS: readonly Colour[] = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ r: i & 1, g: (i >> 1) & 1, b: i >> 2, a: 1 }));

/**
 * Gives a colour with a filter over it, or null when that cannot be worked out. Behind an unknown colour (null) it is
 * known only when the filter makes everything the same, as brightness(0) does. Each filter is read once, and worked out
 * once for each colour.
 */
export function filterColours(work: Work): (text: string, colour: Colour | null) => Colour | null {
  const filters = new Map<string, { steps: readonly Step[] | null; known: Map<string, Colour | null> }>();
  const make = (steps: readonly Step[], colour: Colour | null): Colour | null => {
    work.spend((steps.length * (colour ? 1 : CORNERS.length)) / 3);
    if (colour) return filtered(steps, colour);
    const [first, ...rest] = CORNERS.map((c) => filtered(steps, c));
    return first && first.a === 1 && rest.every((c) => (["r", "g", "b"] as const).every((k) => Math.abs(c[k] - first[k]) < 0.01)) ? first : null;
  };
  return (text, colour) => {
    work.spend(1);
    let filter = filters.get(text);
    if (!filter) {
      work.spend(5 * toRead(text));
      filter = { steps: stepsIn(text.toLowerCase()), known: new Map() };
      work.keep(toKeep(text) + KEPT.inMap + KEPT.map + (filter.steps?.length ?? 0) * 2 * KEPT.object);
      filters.set(text, filter);
    }
    const { steps, known } = filter;
    if (!steps) return null;
    const key = colour ? `${colour.r} ${colour.g} ${colour.b} ${colour.a}` : "";
    let out = known.get(key);
    if (out === undefined) {
      work.keep(toKeep(key) + KEPT.inMap + 2 * KEPT.object);
      known.set(key, (out = make(steps, colour)));
    }
    return out;
  };
}
