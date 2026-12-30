// Reads CSS colours and compares them the way WCAG does.
import { decode, mix, NAMED, SPACES, toSrgb } from "./colour-spaces.js";

export interface Colour {
  /** 0 to 1, sRGB. */
  r: number;
  g: number;
  b: number;
  a: number;
}

const NAMES: ReadonlyMap<string, string> = new Map(
  `
  aliceblue:f0f8ff antiquewhite:faebd7 aqua:00ffff aquamarine:7fffd4 azure:f0ffff beige:f5f5dc bisque:ffe4c4 black:000000 blanchedalmond:ffebcd
  blue:0000ff blueviolet:8a2be2 brown:a52a2a burlywood:deb887 cadetblue:5f9ea0 chartreuse:7fff00 chocolate:d2691e coral:ff7f50 cornflowerblue:6495ed
  cornsilk:fff8dc crimson:dc143c cyan:00ffff darkblue:00008b darkcyan:008b8b darkgoldenrod:b8860b darkgray:a9a9a9 darkgreen:006400 darkgrey:a9a9a9
  darkkhaki:bdb76b darkmagenta:8b008b darkolivegreen:556b2f darkorange:ff8c00 darkorchid:9932cc darkred:8b0000 darksalmon:e9967a darkseagreen:8fbc8f
  darkslateblue:483d8b darkslategray:2f4f4f darkslategrey:2f4f4f darkturquoise:00ced1 darkviolet:9400d3 deeppink:ff1493 deepskyblue:00bfff
  dimgray:696969 dimgrey:696969 dodgerblue:1e90ff firebrick:b22222 floralwhite:fffaf0 forestgreen:228b22 fuchsia:ff00ff gainsboro:dcdcdc
  ghostwhite:f8f8ff gold:ffd700 goldenrod:daa520 gray:808080 green:008000 greenyellow:adff2f grey:808080 honeydew:f0fff0 hotpink:ff69b4 indianred:cd5c5c
  indigo:4b0082 ivory:fffff0 khaki:f0e68c lavender:e6e6fa lavenderblush:fff0f5 lawngreen:7cfc00 lemonchiffon:fffacd lightblue:add8e6 lightcoral:f08080
  lightcyan:e0ffff lightgoldenrodyellow:fafad2 lightgray:d3d3d3 lightgreen:90ee90 lightgrey:d3d3d3 lightpink:ffb6c1 lightsalmon:ffa07a
  lightseagreen:20b2aa lightskyblue:87cefa lightslategray:778899 lightslategrey:778899 lightsteelblue:b0c4de lightyellow:ffffe0 lime:00ff00
  limegreen:32cd32 linen:faf0e6 magenta:ff00ff maroon:800000 mediumaquamarine:66cdaa mediumblue:0000cd mediumorchid:ba55d3 mediumpurple:9370db
  mediumseagreen:3cb371 mediumslateblue:7b68ee mediumspringgreen:00fa9a mediumturquoise:48d1cc mediumvioletred:c71585 midnightblue:191970
  mintcream:f5fffa mistyrose:ffe4e1 moccasin:ffe4b5 navajowhite:ffdead navy:000080 oldlace:fdf5e6 olive:808000 olivedrab:6b8e23 orange:ffa500
  orangered:ff4500 orchid:da70d6 palegoldenrod:eee8aa palegreen:98fb98 paleturquoise:afeeee palevioletred:db7093 papayawhip:ffefd5 peachpuff:ffdab9
  peru:cd853f pink:ffc0cb plum:dda0dd powderblue:b0e0e6 purple:800080 rebeccapurple:663399 red:ff0000 rosybrown:bc8f8f royalblue:4169e1
  saddlebrown:8b4513 salmon:fa8072 sandybrown:f4a460 seagreen:2e8b57 seashell:fff5ee sienna:a0522d silver:c0c0c0 skyblue:87ceeb slateblue:6a5acd
  slategray:708090 slategrey:708090 snow:fffafa springgreen:00ff7f steelblue:4682b4 tan:d2b48c teal:008080 thistle:d8bfd8 tomato:ff6347 turquoise:40e0d0
  violet:ee82ee wheat:f5deb3 white:ffffff whitesmoke:f5f5f5 yellow:ffff00 yellowgreen:9acd32
  `
    .trim()
    .split(/\s+/)
    .map((pair) => pair.split(":") as [string, string]),
);

const clamp = (n: number) => Math.min(1, Math.max(0, n));
/** A number or percentage; `whole` is what 100% stands for. */
const amount = (s: string | undefined, whole: number): number => {
  if (s === undefined || s === "none") return 0;
  // Browsers hold on to the largest number they have. Infinity would make the colour one that is not a number.
  const n = Math.min(1e6, Math.max(-1e6, Number.parseFloat(s)));
  return s.endsWith("%") ? (n / 100) * whole : n;
};
const degrees = (s: string | undefined): number => {
  const n = amount(s, 360);
  return s?.endsWith("turn") ? n * 360 : s?.endsWith("grad") ? n * 0.9 : s?.endsWith("rad") ? (n * 180) / Math.PI : n;
};
function fromHex(hex: string): Colour {
  const full = hex.length <= 4 ? [...hex].map((c) => c + c).join("") : hex;
  const at = (i: number) => Number.parseInt(full.slice(i, i + 2), 16) / 255;
  return { r: at(0), g: at(2), b: at(4), a: full.length === 8 ? at(6) : 1 };
}

/** What stands between the commas that are not in a function of their own. */
function listed(text: string): string[] {
  const out = [""];
  let depth = 0;
  for (const c of text) {
    depth += c === "(" ? 1 : c === ")" ? -1 : 0;
    if (c === "," && depth === 0) out.push("");
    else out[out.length - 1] += c;
  }
  return out.map((s) => s.trim());
}

/** light-dark() filled in for a visitor with dark or with light colours. */
export function lightDark(text: string, dark: boolean): string {
  const from = text.toLowerCase().indexOf("light-dark(");
  if (from < 0) return text;
  let [to, depth] = [from + 11, 1];
  for (; to < text.length && depth > 0; to++) depth += text[to] === "(" ? 1 : text[to] === ")" ? -1 : 0;
  const both = depth ? [] : listed(text.slice(from + 11, to - 1));
  return both.length !== 2 ? text : lightDark(text.slice(0, from) + both[dark ? 1 : 0]! + text.slice(to), dark);
}

function mixed(text: string, inside: number): Colour | null {
  const parts = listed(text);
  const how = /^in\s+([\w-]+)(?:\s+(shorter|longer|increasing|decreasing)\s+hue)?$/.exec(parts[0]!);
  if (how) parts.shift();
  const space = how?.[1] ?? "oklab";
  // A part that is `none` takes the other colour's, which is not known any more once it is read.
  if (parts.length !== 2 || !SPACES.has(space) || /\bnone\b/.test(text)) return null;
  const read = parts.map((part) => {
    const share = /^(\d*\.?\d+)%\s*|\s*(?<=[\s)])(\d*\.?\d+)%$/.exec(part);
    // Cut out where it stands: a colour that is mixed itself can have the same share in it.
    return { colour: parseColour(share ? part.slice(0, share.index) + part.slice(share.index + share[0].length) : part, inside + 1), share: share ? Number(share[1] ?? share[2]) / 100 : undefined };
  });
  const [a, b] = read as [(typeof read)[0], (typeof read)[0]];
  const first = a.share ?? 1 - (b.share ?? 0.5);
  const second = b.share ?? 1 - first;
  const sum = first + second;
  if (!a.colour || !b.colour || first > 1 || second > 1 || sum <= 0) return null;
  const { v, alpha } = mix(space, { v: [a.colour.r, a.colour.g, a.colour.b], alpha: a.colour.a }, { v: [b.colour.r, b.colour.g, b.colour.b], alpha: b.colour.a }, second / sum, how?.[2] ?? "shorter");
  return { r: v[0], g: v[1], b: v[2], a: alpha * Math.min(1, sum) };
}

/** How deep color-mix() can stand in color-mix(). */
const MOST_MIXES = 32;

/** The colour this text is, or null for one that cannot be worked out here, such as currentcolor or one from calc(). */
export function parseColour(text: string, inside = 0): Colour | null {
  const value = text.trim().toLowerCase();
  if (value === "transparent") return { r: 0, g: 0, b: 0, a: 0 };
  const hex = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(value)?.[1] ?? NAMES.get(value);
  if (hex) return fromHex(hex);
  if (inside < MOST_MIXES && value.startsWith("color-mix(") && value.endsWith(")")) return mixed(value.slice(10, -1), inside);
  const call = /^(rgba?|hsla?|hwb|oklch|oklab|lch|lab|color)\(([^()]*)\)$/.exec(value);
  if (!call) return null;
  let [, name, inner] = call as unknown as [string, string, string];
  if (name === "color") {
    const named = /^\s*([a-z][\w-]*)\s+/.exec(inner);
    if (!named || !NAMED.has(named[1]!)) return null;
    name = named[1]!;
    inner = inner.slice(named[0].length);
  }
  // Written short there may be no space between two of them, as in 80%.05.
  const NUMBER = /none|[+-]?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?(?:%|deg|turn|rad|grad)?/g;
  const args = inner.match(NUMBER) ?? [];
  if (args.length < 3 || args.length > 4 || inner.replace(NUMBER, "").replace(/[\s,/]/g, "")) return null;
  if (!wellWritten(name, inner, args)) return null;
  const [x, y, z] = args;
  const a = args[3] === undefined ? 1 : clamp(amount(args[3], 1));
  if (name.startsWith("rgb")) return { r: clamp(amount(x, 255) / 255), g: clamp(amount(y, 255) / 255), b: clamp(amount(z, 255) / 255), a };
  const share = (s: string | undefined) => clamp(amount(s, 100) / 100);
  const light = name.startsWith("ok") ? 1 : 100;
  const v: [number, number, number] =
    name.startsWith("hsl") || name === "hwb" ? [degrees(x), share(y), share(z)]
    : NAMED.has(name) ? [amount(x, 1), amount(y, 1), amount(z, 1)]
    : name.endsWith("lab") ? [clamp(amount(x, light) / light) * light, amount(y, light === 1 ? 0.4 : 125), amount(z, light === 1 ? 0.4 : 125)]
    : [clamp(amount(x, light) / light) * light, Math.max(0, amount(y, light === 1 ? 0.4 : 150)), degrees(z)];
  const [r, g, b] = toSrgb(name === "hsla" ? "hsl" : name, v);
  return { r, g, b, a };
}

/**
 * How the numbers in a colour are written: with commas between all of them, which only the older functions have, or with
 * spaces and a slash. Browsers drop any mix of the two, and shares next to plain numbers between commas.
 */
function wellWritten(name: string, inner: string, args: readonly string[]): boolean {
  const n = String.raw`(?:none|[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?(?:%|deg|turn|rad|grad)?)`;
  const share = (at: number) => args[at]?.endsWith("%") === true;
  if (args.some((arg, i) => /[a-z]$/.test(arg) && arg !== "none" && !(i === (name.endsWith("lch") ? 2 : name.startsWith("hsl") || name === "hwb" ? 0 : -1)))) return false;
  if (inner.includes(",")) {
    if (!/^(?:rgb|hsl)a?$/.test(name) || args.includes("none") || !new RegExp(`^\\s*${n}\\s*,\\s*${n}\\s*,\\s*${n}\\s*(?:,\\s*${n}\\s*)?$`).test(inner)) return false;
    return name.startsWith("hsl") ? !share(0) && share(1) && share(2) : share(0) === share(1) && share(1) === share(2);
  }
  return !(share(0) && (name.startsWith("hsl") || name === "hwb")) && !(name.endsWith("lch") && share(2)) && new RegExp(`^\\s*${n}\\s*${n}\\s*${n}\\s*(?:/\\s*${n}\\s*)?$`).test(inner);
}

/** `top` drawn over an opaque `under`. */
export function over(top: Colour, under: Colour): Colour {
  const mix = (t: number, u: number) => t * top.a + u * (1 - top.a);
  return { r: mix(top.r, under.r), g: mix(top.g, under.g), b: mix(top.b, under.b), a: 1 };
}

const luminance = ({ r, g, b }: Colour) => 0.2126 * decode(r) + 0.7152 * decode(g) + 0.0722 * decode(b);

/** WCAG contrast ratio of two opaque colours, 1 to 21. */
export function contrast(a: Colour, b: Colour): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

export const toHex = ({ r, g, b }: Colour): string => `#${[r, g, b].map((n) => Math.round(n * 255).toString(16).padStart(2, "0")).join("")}`;

/** The nearest shade of `text` that reaches this contrast, as hex. */
export function readable(text: Colour, background: Colour, needed: number): string {
  const [black, white] = [{ r: 0, g: 0, b: 0, a: 1 }, { r: 1, g: 1, b: 1, a: 1 }];
  const goal = contrast(black, background) > contrast(white, background) ? black : white;
  for (let a = 0.05; a < 1; a += 0.05) {
    const shade = parseColour(toHex(over({ ...goal, a }, text)))!;
    if (contrast(shade, background) >= needed) return toHex(shade);
  }
  return toHex(goal);
}
