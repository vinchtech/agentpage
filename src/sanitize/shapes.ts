// What transforms and clips do to a box: where it goes, how small it gets and how much of it is left.
import { inBrackets, listed, pieces, type Reader, type Scale } from "./values.js";

/** Four rows of four numbers. A point is a column, so the matrix on the left works last. */
export type Matrix = readonly number[];

export const UNMOVED: Matrix = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const rows = [0, 1, 2, 3];
export const times = (a: Matrix, b: Matrix): Matrix => {
  const out: number[] = [];
  for (let r = 0; r < 16; r += 4) for (let c = 0; c < 4; c++) out.push(0 + a[r]! * b[c]! + a[r + 1]! * b[4 + c]! + a[r + 2]! * b[8 + c]! + a[r + 3]! * b[12 + c]!);
  return out;
};

const moved = (x: number, y: number, z = 0): Matrix => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z, 0, 0, 0, 1];
const sized = (x: number, y: number, z = 1): Matrix => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
const slanted = (x: number, y: number): Matrix => { const [a, b] = [x, y].map((d) => Math.tan((d * Math.PI) / 180)); return [1, a!, 0, 0, b!, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; };
export const seenFrom = (distance: number): Matrix => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, -1 / Math.max(1, distance), 1];
function turned(x: number, y: number, z: number, degrees: number): Matrix {
  const long = Math.hypot(x, y, z);
  if (long === 0) return UNMOVED;
  const [a, b, c] = [x / long, y / long, z / long];
  const [sin, cos] = [Math.sin((degrees * Math.PI) / 180), Math.cos((degrees * Math.PI) / 180)];
  const k = 1 - cos;
  return [a * a * k + cos, a * b * k - c * sin, a * c * k + b * sin, 0, b * a * k + c * sin, b * b * k + cos, b * c * k - a * sin, 0, c * a * k - b * sin, c * b * k + a * sin, c * c * k + cos, 0, 0, 0, 0, 1];
}

const nameOf = (call: string): string => call.slice(0, call.indexOf("(")).toLowerCase();

/** What the four properties together do to a box of this size, seen from its middle. */
export function transformed(get: (prop: string) => string | undefined, width: number, height: number, scale: Scale, read: Reader): Matrix {
  const number = (text: string | undefined, whole = 1) => (text === undefined ? null : read.measure(text, { ...scale, whole }));
  const across = (t: string | undefined) => number(t, width) ?? 0;
  const down = (t: string | undefined) => number(t, height) ?? 0;
  const step = (call: string): Matrix => {
    const { name, list } = read.text("call", call, (t) => ({ name: nameOf(t), list: listed(inBrackets(t)) }), 8);
    const n = (i: number, other = 0) => number(list[i]) ?? other;
    switch (name) {
      case "translate": case "translate3d": return moved(across(list[0]), down(list[1]), n(2));
      case "translatex": return moved(across(list[0]), 0);
      case "translatey": return moved(0, down(list[0]));
      case "translatez": return moved(0, 0, n(0));
      case "scale": return sized(n(0, 1), n(1, n(0, 1)));
      case "scale3d": return sized(n(0, 1), n(1, 1), n(2, 1));
      case "scalex": return sized(n(0, 1), 1);
      case "scaley": return sized(1, n(0, 1));
      case "scalez": return sized(1, 1, n(0, 1));
      case "rotate": case "rotatez": return turned(0, 0, 1, n(0));
      case "rotatex": return turned(1, 0, 0, n(0));
      case "rotatey": return turned(0, 1, 0, n(0));
      case "rotate3d": return turned(n(0), n(1), n(2), n(3));
      case "skew": return slanted(n(0), n(1));
      case "skewx": return slanted(n(0), 0);
      case "skewy": return slanted(0, n(0));
      case "perspective": return number(list[0]) === null ? UNMOVED : seenFrom(n(0));
      // These two are written column by column.
      case "matrix": return [n(0), n(2), 0, n(4), n(1), n(3), 0, n(5), 0, 0, 1, 0, 0, 0, 0, 1];
      case "matrix3d": return rows.flatMap((r) => rows.map((c) => n(c * 4 + r)));
      default: return UNMOVED;
    }
  };
  let all = UNMOVED;
  const move = read.pieces(get("translate") ?? "");
  all = times(all, moved(across(move[0]), down(move[1]), number(move[2]) ?? 0));
  const turn = read.pieces(get("rotate") ?? "");
  const angle = turn.find((t) => /[a-z]$|\)$/i.test(t) && number(t) !== null);
  if (angle) {
    const axis = ["x", "y", "z"].map((a) => (turn.some((t) => t.toLowerCase() === a) ? 1 : 0));
    const along = turn.filter((t) => t !== angle).map((t) => number(t) ?? Number.NaN);
    all = times(all, along.length === 3 && !along.some(Number.isNaN) ? turned(along[0]!, along[1]!, along[2]!, number(angle)!) : axis.some(Boolean) ? turned(axis[0]!, axis[1]!, axis[2]!, number(angle)!) : turned(0, 0, 1, number(angle)!));
  }
  const size = read.pieces(get("scale") ?? "").map((t) => number(t));
  if (typeof size[0] === "number") all = times(all, sized(size[0], size[1] ?? size[0], size[2] ?? 1));
  for (const call of read.pieces(get("transform") ?? "")) if (call.endsWith(")")) all = times(all, step(call));

  const origin = read.pieces(get("transform-origin") ?? "");
  if (origin.length === 0) return all;
  const [x, y] = place(origin, width, height, scale, read);
  return times(times(moved(x - width / 2, y - height / 2), all), moved(width / 2 - x, height / 2 - y));
}

/** Where the middle of a box ends up, its size on the narrowest side against before, and whether it shows its back. */
export function seen(m: Matrix): { x: number; y: number; size: number; back: boolean } {
  const near = m[15]!;
  // Behind the eye of whoever looks at it.
  if (near <= 0.01) return { x: 0, y: 0, size: 0, back: false };
  const [a, b, c, d] = [m[0]! / near, m[1]! / near, m[4]! / near, m[5]! / near];
  const [sum, area] = [a * a + b * b + c * c + d * d, Math.abs(a * d - b * c)];
  const longest = Math.sqrt((sum + Math.sqrt(Math.max(0, sum * sum - 4 * area * area))) / 2);
  const deep = m[0]! * (m[5]! * m[10]! - m[6]! * m[9]!) - m[1]! * (m[4]! * m[10]! - m[6]! * m[8]!) + m[2]! * (m[4]! * m[9]! - m[5]! * m[8]!);
  return { x: m[3]! / near, y: m[7]! / near, size: longest === 0 ? 0 : area / longest, back: (a * d - b * c) * deep < 0 };
}

/** A position such as `left 20px bottom`, `50% 10%` or `center`, from the top left corner. */
function place(written: readonly string[], width: number, height: number, scale: Scale, read: Reader): [number, number] {
  const at: (number | undefined)[] = [undefined, undefined];
  const rest: string[] = [];
  const length = (t: string, whole: number) => read.measure(t, { ...scale, whole }) ?? whole / 2;
  written.forEach((t, i) => {
    const side = { left: [0, 0], right: [0, 1], top: [1, 0], bottom: [1, 1] }[t.toLowerCase()];
    if (!side) return void (written.length > 2 && /^(?:left|right|top|bottom)$/i.test(written[i - 1] ?? "") ? undefined : rest.push(t));
    const whole = side[0] ? height : width;
    const next = written.length > 2 ? written[i + 1] : undefined;
    const off = next !== undefined && !/^[a-z]+$/i.test(next) ? length(next, whole) : 0;
    at[side[0]!] = side[1] ? whole - off : off;
  });
  for (const t of rest) {
    const axis = at[0] === undefined ? 0 : at[1] === undefined ? 1 : -1;
    if (axis >= 0) at[axis] = length(t, axis ? height : width);
  }
  return [at[0] ?? width / 2, at[1] ?? height / 2];
}

/** How much of a box this clip-path leaves, from 0 to 1. What an SVG shape leaves is not known, so that counts as nothing. */
export function shareLeft(clip: string, width: number, height: number, scale: Scale, read: Reader): number {
  const shape = read.pieces(clip).find((t) => t.endsWith(")"));
  if (!shape) return 1;
  const { name, inner } = read.text("shape", shape, (t) => ({ name: nameOf(t), inner: inBrackets(t) }), 1);
  const x = (t: string | undefined) => (t === undefined ? 0 : (read.measure(t, { ...scale, whole: width }) ?? 0));
  const y = (t: string | undefined) => (t === undefined ? 0 : (read.measure(t, { ...scale, whole: height }) ?? 0));
  let holds: (px: number, py: number) => boolean;
  if (name === "inset") {
    const [top = "0", right = top, bottom = top, left = right] = read.pieces(read.text("before round", inner, (t) => t.split(/\bround\b/i)[0]!));
    const [x0, x1, y0, y1] = [x(left), width - x(right), y(top), height - y(bottom)];
    holds = (px, py) => px >= x0 && px <= x1 && py >= y0 && py <= y1;
  } else if (name === "circle" || name === "ellipse") {
    const [sizes = "", at] = read.text("around at", inner, (t) => t.split(/\bat\b/i));
    const [cx, cy] = place(at ? read.pieces(at) : [], width, height, scale, read);
    const ends = { x: [Math.abs(cx), Math.abs(width - cx)], y: [Math.abs(cy), Math.abs(height - cy)] };
    const far = (t: string | undefined, whole: number, own: readonly number[]) =>
      (/^farthest/i.test(t ?? "") ? Math.max(...own) : t === undefined || /^closest/i.test(t) ? Math.min(...own) : (read.measure(t, { ...scale, whole }) ?? 0));
    const [first, second] = read.pieces(sizes);
    const [rx, ry] = name === "circle"
      ? Array.from({ length: 2 }, () => far(first, Math.hypot(width, height) / Math.SQRT2, [...ends.x, ...ends.y]))
      : [far(first, width, ends.x), far(second, height, ends.y)];
    holds = (px, py) => rx! > 0 && ry! > 0 && ((px - cx) / rx!) ** 2 + ((py - cy) / ry!) ** 2 <= 1;
  } else if (name === "polygon") {
    const points = read.text("points", inner, (t) => listed(t).filter((point) => !/^(?:nonzero|evenodd)$/i.test(point)).map(pieces), 16).map(([a, b]) => [x(a), y(b)] as const);
    holds = (px, py) => {
      let inside = false;
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [[ax, ay], [bx, by]] = [points[i]!, points[j]!];
        if (ay > py !== by > py && px < ((bx - ax) * (py - ay)) / (by - ay) + ax) inside = !inside;
      }
      return inside;
    };
  } else return 0;
  const STEPS = 12;
  let left = 0;
  for (let i = 0; i < STEPS * STEPS; i++) if (holds((((i % STEPS) + 0.5) / STEPS) * width, ((Math.floor(i / STEPS) + 0.5) / STEPS) * height)) left++;
  return left / (STEPS * STEPS);
}
