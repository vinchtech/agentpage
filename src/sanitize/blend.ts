// What mix-blend-mode makes of a colour that lies on another one, as in the Compositing and Blending standard.
import type { Colour } from "./colours.js";

type Channel = (under: number, top: number) => number;
type Triple = [number, number, number];

const multiply: Channel = (u, t) => u * t;
const screen: Channel = (u, t) => u + t - u * t;
const hardLight: Channel = (u, t) => (t <= 0.5 ? multiply(u, 2 * t) : screen(u, 2 * t - 1));

const CHANNELS: ReadonlyMap<string, Channel> = new Map<string, Channel>([
  ["multiply", multiply],
  ["screen", screen],
  ["overlay", (u, t) => hardLight(t, u)],
  ["darken", Math.min],
  ["lighten", Math.max],
  ["color-dodge", (u, t) => (u === 0 ? 0 : t >= 1 ? 1 : Math.min(1, u / (1 - t)))],
  ["color-burn", (u, t) => (u >= 1 ? 1 : t <= 0 ? 0 : 1 - Math.min(1, (1 - u) / t))],
  ["hard-light", hardLight],
  ["soft-light", (u, t) => (t <= 0.5 ? u - (1 - 2 * t) * u * (1 - u) : u + (2 * t - 1) * ((u <= 0.25 ? ((16 * u - 12) * u + 4) * u : Math.sqrt(u)) - u))],
  ["difference", (u, t) => Math.abs(u - t)],
  ["exclusion", (u, t) => u + t - 2 * u * t],
  ["plus-lighter", (u, t) => Math.min(1, u + t)],
  ["plus-darker", (u, t) => Math.max(0, u + t - 1)],
]);

const light = ([r, g, b]: Triple) => 0.3 * r + 0.59 * g + 0.11 * b;
const strength = (c: Triple) => Math.max(...c) - Math.min(...c);

/** The same colour as light as this. */
function withLight(c: Triple, l: number): Triple {
  const moved = c.map((n) => n + l - light(c)) as Triple;
  const [min, max] = [Math.min(...moved), Math.max(...moved)];
  return moved.map((n) => {
    const up = min < 0 ? l + ((n - l) * l) / (l - min) : n;
    return max > 1 ? l + ((up - l) * (1 - l)) / (max - l) : up;
  }) as Triple;
}
/** The same colour as strong as this. */
const withStrength = (c: Triple, s: number): Triple => c.map((n) => (strength(c) ? ((n - Math.min(...c)) * s) / strength(c) : 0)) as Triple;

const WHOLE: ReadonlyMap<string, (under: Triple, top: Triple) => Triple> = new Map<string, (under: Triple, top: Triple) => Triple>([
  ["hue", (u, t) => withLight(withStrength(t, strength(u)), light(u))],
  ["saturation", (u, t) => withLight(withStrength(u, strength(t)), light(u))],
  ["color", (u, t) => withLight(t, light(u))],
  ["luminosity", (u, t) => withLight(u, light(t))],
]);

/** `top` blended with an opaque `under`; it stays as see-through as it was. Null for a mode that does not exist. */
export function blend(mode: string, under: Colour, top: Colour): Colour | null {
  const channel = CHANNELS.get(mode);
  if (channel) return { r: channel(under.r, top.r), g: channel(under.g, top.g), b: channel(under.b, top.b), a: top.a };
  const whole = WHOLE.get(mode)?.([under.r, under.g, under.b], [top.r, top.g, top.b]);
  return whole ? { r: whole[0], g: whole[1], b: whole[2], a: top.a } : null;
}
