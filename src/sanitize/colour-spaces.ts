// The colour spaces that CSS can name a colour in, or mix two in. Everything goes through linear sRGB.

type Triple = [number, number, number];
type Matrix = readonly [...Triple, ...Triple, ...Triple];

interface Space {
  /** From its own three numbers to linear sRGB, and back. */
  into(v: Triple): Triple;
  from(v: Triple): Triple;
  /** Which of the three is an angle, and which one says how strong the colour is: without any, the angle means nothing. */
  hue?: number;
  strength?: (v: Triple) => number;
}

const times = (m: Matrix, [x, y, z]: Triple): Triple => [m[0] * x + m[1] * y + m[2] * z, m[3] * x + m[4] * y + m[5] * z, m[6] * x + m[7] * y + m[8] * z];

function inverse([a, b, c, d, e, f, g, h, i]: Matrix): Matrix {
  const det = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
  return [e * i - f * h, c * h - b * i, b * f - c * e, f * g - d * i, a * i - c * g, c * d - a * f, d * h - e * g, b * g - a * h, a * e - b * d].map((n) => n / det) as unknown as Matrix;
}

const each = (v: Triple, f: (n: number) => number) => v.map(f) as Triple;
/** For a number that may lie outside 0 to 1. */
const signed = (f: (n: number) => number) => (n: number) => Math.sign(n) * f(Math.abs(n));

export const decode = signed((n) => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4));
export const encode = signed((n) => (n <= 0.0031308 ? 12.92 * n : 1.055 * n ** (1 / 2.4) - 0.055));

const rgb = (m: Matrix, open: (n: number) => number, close: (n: number) => number): Space => {
  const back = inverse(m);
  return { into: (v) => times(m, each(v, open)), from: (v) => each(times(back, v), close) };
};
const power = (gamma: number) => [signed((n) => n ** gamma), signed((n) => n ** (1 / gamma))] as const;
const same = (n: number) => n;
/** Browsers still open rec2020 the way of televisions, not with the plain power of the newest CSS text. */
const [LIFT, START] = [1.09929682680944, 0.018053968510807];
const television = [signed((n) => (n < START * 4.5 ? n / 4.5 : ((n + LIFT - 1) / LIFT) ** (1 / 0.45))), signed((n) => (n < START ? n * 4.5 : LIFT * n ** 0.45 - (LIFT - 1)))] as const;

const SAME: Matrix = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const XYZ_D65: Matrix = [3.2409699419, -1.5373831776, -0.4986107603, -0.9692436363, 1.8759675015, 0.0415550574, 0.0556300797, -0.2039769589, 1.0569715142];
const XYZ_D50: Matrix = [3.1341359, -1.6173864, -0.4906619, -0.9787955, 1.9162544, 0.0334427, 0.0719554, -0.2289768, 1.4053861];

const srgb = rgb(SAME, decode, encode);
const xyz50 = rgb(XYZ_D50, same, same);

const LMS: Matrix = [4.0767416621, -3.3077115913, 0.2309699292, -1.2684380046, 2.6097574011, -0.3413193965, -0.0041960863, -0.7034186147, 1.707614701];
const OK: Matrix = [1, 0.3963377774, 0.2158037573, 1, -0.1055613458, -0.0638541728, 1, -0.0894841775, -1.291485548];
const [LMS_BACK, OK_BACK] = [inverse(LMS), inverse(OK)];
const oklab: Space = {
  into: (v) => times(LMS, each(times(OK, v), (n) => n ** 3)),
  from: (v) => times(OK_BACK, each(times(LMS_BACK, v), Math.cbrt)),
};

const WHITE: Triple = [0.9642956764, 1, 0.8251046025];
const [EDGE, SLOPE] = [216 / 24389, 24389 / 27];
const lab: Space = {
  into([l, a, b]) {
    const y = (l + 16) / 116;
    return xyz50.into([y + a / 500, y, y - b / 200].map((f, i) => (f ** 3 > EDGE ? f ** 3 : (116 * f - 16) / SLOPE) * WHITE[i]!) as Triple);
  },
  from(v) {
    const [x, y, z] = xyz50.from(v).map((n, i) => (n / WHITE[i]! > EDGE ? Math.cbrt(n / WHITE[i]!) : ((SLOPE * n) / WHITE[i]! + 16) / 116)) as Triple;
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  },
};

const turned = (h: number) => ((h % 360) + 360) % 360;
/** The same space with an angle and a distance instead of two axes. */
const polar = (space: Space, none: number): Space => ({
  into: ([l, c, h]) => space.into([l, c * Math.cos((h * Math.PI) / 180), c * Math.sin((h * Math.PI) / 180)]),
  from(v) {
    const [l, a, b] = space.from(v);
    return [l, Math.hypot(a, b), turned((Math.atan2(b, a) * 180) / Math.PI)];
  },
  hue: 2,
  strength: (v) => (v[1] <= none ? 0 : v[1]),
});

const hueOf = ([r, g, b]: Triple): number => {
  const [max, d] = [Math.max(r, g, b), Math.max(r, g, b) - Math.min(r, g, b)];
  return d < 1e-6 ? 0 : turned(60 * (max === r ? (g - b) / d : max === g ? (b - r) / d + 2 : (r - g) / d + 4));
};
/** Saturation and lightness as 0 to 1. */
const hsl: Space = {
  into: ([h, s, l]) => srgb.into([0, 8, 4].map((n) => {
    const k = (n + turned(h) / 30) % 12;
    return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  }) as Triple),
  from(v) {
    const c = srgb.from(v);
    const [max, min] = [Math.max(...c), Math.min(...c)];
    const l = (max + min) / 2;
    return [hueOf(c), max - min < 1e-6 ? 0 : (max - l) / Math.min(l, 1 - l), l];
  },
  hue: 0,
  strength: (v) => v[1],
};
/** Whiteness and blackness as 0 to 1. */
const hwb: Space = {
  into([h, w, b]) {
    const sum = w + b;
    if (sum >= 1) return srgb.into([w / sum, w / sum, w / sum]);
    return srgb.into(each(srgb.from(hsl.into([h, 1, 0.5])), (n) => n * (1 - sum) + w));
  },
  from(v) {
    const c = srgb.from(v);
    return [hueOf(c), Math.min(...c), 1 - Math.max(...c)];
  },
  hue: 0,
  strength: (v) => (v[1] + v[2] >= 1 - 1e-6 ? 0 : 1),
};

/** The spaces of `color()`. */
export const NAMED: ReadonlyMap<string, Space> = new Map([
  ["srgb", srgb],
  ["srgb-linear", rgb(SAME, same, same)],
  ["display-p3", rgb([1.2249401763, -0.2249401763, 0, -0.0420569547, 1.0420569547, 0, -0.0196375546, -0.0786360456, 1.0982736001], decode, encode)],
  ["a98-rgb", rgb([1.3983557439, -0.3983557439, 0, 0, 1, 0, 0, -0.0429289898, 1.0429289898], ...power(563 / 256))],
  ["prophoto-rgb", rgb([2.0341926, -0.727420, -0.3067726, -0.2288109, 1.2317292, -0.0029183, -0.0085649, -0.1532733, 1.1618382], ...power(1.8))],
  ["rec2020", rgb([1.6604910021, -0.5876411388, -0.0728498633, -0.1245504745, 1.1328998971, -0.0083494226, -0.0181507634, -0.1005788980, 1.1187296614], ...television)],
  ["xyz", rgb(XYZ_D65, same, same)],
  ["xyz-d65", rgb(XYZ_D65, same, same)],
  ["xyz-d50", xyz50],
]);

export const SPACES: ReadonlyMap<string, Space> = new Map([...NAMED, ["oklab", oklab], ["lab", lab], ["oklch", polar(oklab, 4e-6)], ["lch", polar(lab, 0.0015)], ["hsl", hsl], ["hwb", hwb]]);

/** Three numbers of a space as sRGB, 0 to 1. What a screen cannot show is brought inside. */
export const toSrgb = (space: string, v: Triple): Triple => each(srgb.from(SPACES.get(space)!.into(v)), (n) => Math.min(1, Math.max(0, n)));

/** Two sRGB colours mixed in a space, with `share` of the second and their alphas, as color-mix() does it. */
export function mix(space: string, a: { v: Triple; alpha: number }, b: { v: Triple; alpha: number }, share: number, way: string): { v: Triple; alpha: number } {
  const s = SPACES.get(space)!;
  const [x, y] = [s.from(srgb.into(a.v)), s.from(srgb.into(b.v))];
  const alpha = a.alpha * (1 - share) + b.alpha * share;
  const v = x.map((n, i) => {
    if (i !== s.hue) return alpha === 0 ? 0 : (n * a.alpha * (1 - share) + y[i]! * b.alpha * share) / alpha;
    // A grey has no hue, so it takes the other one's.
    const [from, to] = [s.strength!(x) ? n : y[i]!, s.strength!(y) ? y[i]! : n];
    let turn = to - from;
    if (way === "longer" ? turn > 0 && turn < 180 : way === "decreasing" ? turn > 0 : way === "shorter" && turn > 180) turn -= 360;
    else if (way === "longer" ? turn > -180 && turn <= 0 : way === "increasing" ? turn < 0 : way === "shorter" && turn < -180) turn += 360;
    return from + turn * share;
  }) as Triple;
  return { v: toSrgb(space, v), alpha };
}
