// Reads CSS colours and compares them the way WCAG does.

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
const amount = (s: string | undefined, whole: number): number => (s === undefined || s === "none" ? 0 : s.endsWith("%") ? (Number.parseFloat(s) / 100) * whole : Number.parseFloat(s));
const degrees = (s: string | undefined): number => {
  const n = amount(s, 360);
  return s?.endsWith("turn") ? n * 360 : s?.endsWith("grad") ? n * 0.9 : s?.endsWith("rad") ? (n * 180) / Math.PI : n;
};
const encode = (n: number) => clamp(n <= 0.0031308 ? 12.92 * n : 1.055 * n ** (1 / 2.4) - 0.055);
const decode = (n: number) => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4);

function fromHex(hex: string): Colour {
  const full = hex.length <= 4 ? [...hex].map((c) => c + c).join("") : hex;
  const at = (i: number) => Number.parseInt(full.slice(i, i + 2), 16) / 255;
  return { r: at(0), g: at(2), b: at(4), a: full.length === 8 ? at(6) : 1 };
}

function fromOklab(l: number, a: number, b: number, alpha: number): Colour {
  const x = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const y = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const z = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return {
    r: encode(4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z),
    g: encode(-1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z),
    b: encode(-0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z),
    a: alpha,
  };
}

/** The colour this text is, or null for one that cannot be worked out here, such as color-mix() or currentcolor. */
export function parseColour(text: string): Colour | null {
  const value = text.trim().toLowerCase();
  if (value === "transparent") return { r: 0, g: 0, b: 0, a: 0 };
  const hex = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(value)?.[1] ?? NAMES.get(value);
  if (hex) return fromHex(hex);
  const call = /^(rgba?|hsla?|oklch|oklab)\(([^()]*)\)$/.exec(value);
  if (!call) return null;
  // Written short there may be no space between two of them, as in 80%.05.
  const NUMBER = /none|[+-]?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?(?:%|deg|turn|rad|grad)?/g;
  const args = call[2]!.match(NUMBER) ?? [];
  if (args.length < 3 || args.length > 4 || call[2]!.replace(NUMBER, "").replace(/[\s,/]/g, "")) return null;
  const [x, y, z] = args;
  const a = args[3] === undefined ? 1 : clamp(amount(args[3], 1));
  if (call[1]!.startsWith("rgb")) return { r: clamp(amount(x, 255) / 255), g: clamp(amount(y, 255) / 255), b: clamp(amount(z, 255) / 255), a };
  if (call[1]!.startsWith("hsl")) {
    const h = ((degrees(x) % 360) + 360) % 360;
    const s = clamp(amount(y, 100) / 100);
    const l = clamp(amount(z, 100) / 100);
    const at = (n: number) => {
      const k = (n + h / 30) % 12;
      return clamp(l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
    };
    return { r: at(0), g: at(8), b: at(4), a };
  }
  const l = clamp(amount(x, 1));
  if (call[1] === "oklab") return fromOklab(l, amount(y, 0.4), amount(z, 0.4), a);
  const chroma = amount(y, 0.4);
  const angle = (degrees(z) * Math.PI) / 180;
  return fromOklab(l, chroma * Math.cos(angle), chroma * Math.sin(angle), a);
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
