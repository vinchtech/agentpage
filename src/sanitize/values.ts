// What a browser makes of a declaration: whether it takes it at all, and the numbers and words in it.
//
// The checks on hidden, covered and unreadable parts read their values here. A browser drops a value it does not know
// and keeps the declaration before it, so with `opacity: 0; opacity: bogus` the part is still gone.
import generate from "css-tree/generator";
import { Lexer } from "css-tree/lexer";
import type { CssNode, CssNodePlain } from "css-tree";
import { lightDark, parseColour } from "./colours.js";
import type { StyleValue } from "./hidden.js";
import { KEPT, toKeep, TooMuchWork, toRead, type Work } from "./work.js";

type PlainNode = CssNodePlain & Record<string, unknown>;

/** px per unit for absolute lengths. */
export const ABSOLUTE_UNITS: Record<string, number> = { px: 1, cm: 96 / 2.54, mm: 96 / 25.4, q: 96 / 101.6, in: 96, pt: 96 / 72, pc: 16 };

type Token = { value: string };
/** A colour takes one word, or a call up to its last bracket. */
function colour(token: Token | null, next: (i: number) => Token | null): number {
  if (!token) return 0;
  let text = token.value;
  let count = 1;
  for (let depth = text.endsWith("(") ? 1 : 0; depth > 0; count++) {
    const more = next(count)?.value;
    if (more === undefined) return 0;
    text += more;
    depth += more.endsWith("(") ? 1 : more === ")" ? -1 : 0;
  }
  return parseColour(lightDark(text, false).replace(/currentcolor/gi, "#000")) ? count : 0;
}

const TYPES = {
  colour,
  url: "<url-token> | url( <string> )",
  size: "<length [0,∞]> | <percentage [0,∞]>",
  move: "<length> | <percentage>",
  turn: "<angle> | <zero>",
  share: "<number> | <percentage>",
  place: "[ left | center | right | top | bottom | <move> ]{1,4}",
  "corner-radius": "<size>{1,4} [ / <size>{1,4} ]?",
  reach: "<size> | closest-side | closest-corner | farthest-side | farthest-corner",
  shape: `inset( <move>{1,4} [ round <corner-radius> ]? ) | circle( <reach>? [ at <place> ]? ) | ellipse( [ <reach>{2} ]? [ at <place> ]? )
    | polygon( [ [ nonzero | evenodd ] , ]? [ <move> <move> ]# )`,
  "shape-box": "border-box | padding-box | content-box | margin-box | fill-box | stroke-box | view-box",
  "transform-step": `matrix( <number>#{6} ) | matrix3d( <number>#{16} ) | translate( <move> [ , <move> ]? ) | translateX( <move> ) | translateY( <move> )
    | translateZ( <length> ) | translate3d( <move> , <move> , <length> ) | scale( <share> [ , <share> ]? ) | scaleX( <share> ) | scaleY( <share> )
    | scaleZ( <share> ) | scale3d( <share>#{3} ) | rotate( <turn> ) | rotateX( <turn> ) | rotateY( <turn> ) | rotateZ( <turn> )
    | rotate3d( <number> , <number> , <number> , <turn> ) | skew( <turn> [ , <turn> ]? ) | skewX( <turn> ) | skewY( <turn> ) | perspective( [ <length [0,∞]> | none ] )`,
  shadow: "inset? && <length>{2,4} && <colour>?",
  "filter-step": `blur( <length [0,∞]>? ) | brightness( <share>? ) | contrast( <share>? ) | grayscale( <share>? ) | invert( <share>? ) | opacity( <share>? )
    | saturate( <share>? ) | sepia( <share>? ) | hue-rotate( <turn>? ) | drop-shadow( [ <colour>? && <length>{2,3} ] ) | <url>`,
  stop: "<colour> <move>{0,2}",
  stops: "<stop> [ , [ <move> , ]? <stop> ]+",
  "turning-stop": "<colour> [ <turn> | <percentage> ]{0,2}",
  image: `<url> | linear-gradient( [ [ <angle> | to [ [ left | right ] || [ top | bottom ] ] ] , ]? <stops> )
    | radial-gradient( [ [ [ [ circle | ellipse ] || <reach>{1,2} ] [ at <place> ]? | at <place> ] , ]? <stops> )
    | repeating-linear-gradient( [ [ <angle> | to [ [ left | right ] || [ top | bottom ] ] ] , ]? <stops> )
    | repeating-radial-gradient( [ [ [ [ circle | ellipse ] || <reach>{1,2} ] [ at <place> ]? | at <place> ] , ]? <stops> )
    | conic-gradient( [ [ from <turn> [ at <place> ]? | at <place> ] , ]? <turning-stop> [ , [ [ <turn> | <percentage> ] , ]? <turning-stop> ]+ )`,
  "background-part": `none | <image> || <place> [ / [ cover | contain | [ <size> | auto ]{1,2} ] ]? || [ repeat | repeat-x | repeat-y | no-repeat | space | round ]{1,2}
    || [ scroll | fixed | local ] || [ border-box | padding-box | content-box ]{1,2} || <colour>`,
  "line-drawn": "solid | double | dotted | dashed | wavy",
  thick: "auto | from-font | <move>",
  "line-width": "thin | medium | thick | <length [0,∞]>",
  "line-style": "none | hidden | dotted | dashed | solid | double | groove | ridge | inset | outset",
  track: "<size> | <flex [0,∞]> | min-content | max-content | auto | minmax( [ <size> | <flex> | min-content | max-content | auto ]#{2} ) | fit-content( <size> )",
  names: "'[' <custom-ident>* ']'",
  tracks: "[ <names>? [ <track> | repeat( [ <integer> | auto-fill | auto-fit ] , [ <names>? <track> ]+ <names>? ) ] ]+ <names>?",
  easing: "linear | ease | ease-in | ease-out | ease-in-out | step-start | step-end | cubic-bezier( <number>#{4} ) | steps( <integer> [ , [ start | end | jump-start | jump-end | jump-none | jump-both ] ]? )",
  "animation-count": "infinite | <number [0,∞]>",
  "animation-way": "normal | reverse | alternate | alternate-reverse",
  "animation-fill": "none | forwards | backwards | both",
  "text-size": "<size> | xx-small | x-small | small | medium | large | x-large | xx-large | xxx-large | smaller | larger",
};

const BLENDS = `normal | multiply | screen | overlay | darken | lighten | color-dodge | color-burn | hard-light | soft-light | difference | exclusion
  | hue | saturation | color | luminosity`;
const PLACED = `auto | normal | stretch | anchor-center | [ first | last ]? baseline | space-between | space-around | space-evenly
  | [ safe | unsafe ]? [ center | start | end | self-start | self-end | flex-start | flex-end | left | right ]`;
const LONG = "auto | <size> | min-content | max-content | fit-content";
const SPACE = "[ <move> | auto ]";
/** What every browser takes, for the properties that can put a part out of sight. The notation is that of the CSS specifications. */
const GRAMMAR: Record<string, string> = {
  display: `none | contents | block | inline | inline-block | flow-root | flex | inline-flex | grid | inline-grid | table | inline-table | table-row-group
    | table-header-group | table-footer-group | table-row | table-cell | table-column | table-column-group | table-caption | list-item
    | -webkit-box | -webkit-inline-box | -webkit-flex | -webkit-inline-flex | [ block | inline ] || [ flow | flow-root | table | flex | grid ]`,
  visibility: "visible | hidden | collapse",
  opacity: "<share>",
  position: "static | relative | absolute | sticky | fixed",
  "z-index": "auto | <integer>",
  "pointer-events": "auto | none | all | visible | painted | fill | stroke",
  "top right bottom left inset-inline-start inset-inline-end inset-block-start inset-block-end": SPACE,
  "margin-top margin-right margin-bottom margin-left margin-inline-start margin-inline-end margin-block-start margin-block-end": SPACE,
  "inset margin": `${SPACE}{1,4}`,
  "inset-inline inset-block margin-inline margin-block": `${SPACE}{1,2}`,
  "padding-top padding-right padding-bottom padding-left padding-inline-start padding-inline-end padding-block-start padding-block-end": "<size>",
  padding: "<size>{1,4}",
  "padding-inline padding-block": "<size>{1,2}",
  "width height min-width min-height inline-size block-size min-inline-size min-block-size": LONG,
  "max-width max-height max-inline-size max-block-size": LONG.replace("auto", "none"),
  "aspect-ratio": "auto || [ <number [0,∞]> [ / <number [0,∞]> ]? ]",
  "box-sizing": "content-box | border-box",
  "container-type": "normal | size | inline-size",
  "overflow-x overflow-y": "visible | hidden | clip | scroll | auto",
  overflow: "[ visible | hidden | clip | scroll | auto ]{1,2}",
  transform: "none | <transform-step>+",
  translate: "none | <move> [ <move> <length>? ]?",
  rotate: "none | <turn> | [ x | y | z | <number>{3} ] && <turn>",
  scale: "none | <share>{1,3}",
  perspective: "none | <length [0,∞]>",
  "backface-visibility": "visible | hidden",
  "transform-style": "flat | preserve-3d",
  "filter backdrop-filter -webkit-backdrop-filter": "none | <filter-step>+",
  "clip-path": "none | <url> | <shape> || <shape-box>",
  "mix-blend-mode": `${BLENDS} | plus-lighter`,
  "background-blend-mode": `[ ${BLENDS} ]#`,
  "background-size": "[ cover | contain | [ <size> | auto ]{1,2} ]#",
  "background-repeat": "[ repeat-x | repeat-y | [ repeat | space | round | no-repeat ]{1,2} ]#",
  "background-position": "<place>#",
  "background-clip -webkit-background-clip": "[ border-box | padding-box | content-box | text ]#",
  "text-align": "start | end | left | right | center | justify | match-parent | -webkit-left | -webkit-right | -webkit-center",
  "text-align-last": "auto | start | end | left | right | center | justify",
  "text-decoration": "none | [ [ underline || overline || line-through ] || <line-drawn> || <thick> || <colour> ]",
  "text-decoration-line": "none | [ underline || overline || line-through ]",
  "text-decoration-thickness": "<thick>",
  "text-decoration-color -webkit-text-stroke-color": "<colour>",
  "-webkit-text-stroke-width border-top-width border-right-width border-bottom-width border-left-width": "<line-width>",
  "-webkit-text-stroke": "<line-width> || <colour>",
  "vertical-align": "baseline | sub | super | text-top | text-bottom | middle | top | bottom | <move>",
  "justify-content align-content justify-items align-items justify-self align-self": PLACED,
  "place-content place-items place-self": `[ ${PLACED} ]{1,2}`,
  "color-scheme": "normal | [ light | dark | only | <custom-ident> ]+",
  order: "<integer>",
  "word-spacing": "normal | <move>",
  isolation: "auto | isolate",
  "writing-mode": "horizontal-tb | vertical-rl | vertical-lr | sideways-rl | sideways-lr",
  "color -webkit-text-fill-color background-color outline-color": "<colour>",
  background: "<background-part>#",
  "background-image": "[ none | <image> ]#",
  "box-shadow": "none | <shadow>#",
  outline: "[ auto | <line-style> ] || <line-width> || <colour>",
  "outline-style": "auto | <line-style>",
  "outline-width": "<line-width>",
  "outline-offset": "<length>",
  border: "<line-width> || <line-style> || <colour>",
  "border-width": "<line-width>{1,4}",
  "border-style": "<line-style>{1,4}",
  "font-size": "<text-size>",
  font: `[ normal | italic | oblique | small-caps | bold | bolder | lighter | <number [1,1000]> ]{0,4} <text-size> [ / [ normal | <number [0,∞]> | <size> ] ]?
    [ <string> | <custom-ident>+ ]#`,
  "line-height": "normal | <number [0,∞]> | <size>",
  "letter-spacing": "normal | <length>",
  "text-indent": "<move>",
  float: "none | left | right | inline-start | inline-end",
  flex: "none | [ <number [0,∞]>{1,2} || [ content | auto | <size> ] ]",
  "flex-basis": "content | auto | <size> | min-content | max-content | fit-content",
  "flex-grow": "<number [0,∞]>",
  "flex-direction": "row | row-reverse | column | column-reverse",
  "grid-template-rows grid-template-columns": "none | <tracks>",
  "grid-auto-rows": "<track>+",
  animation: `[ none | <time [0,∞]> || <easing> || <time> || <animation-count> || <animation-way> || <animation-fill> || [ running | paused ] || [ <custom-ident> | <string> ] ]#`,
  "animation-name": "[ none | <custom-ident> | <string> ]#",
  "animation-duration": "<time [0,∞]>#",
  "animation-delay": "<time>#",
  "animation-direction": "<animation-way>#",
  "animation-iteration-count": "<animation-count>#",
  "animation-fill-mode": "<animation-fill>#",
  "animation-timing-function": "<easing>#",
  "animation-play-state": "[ running | paused ]#",
};
const properties = Object.fromEntries(Object.entries(GRAMMAR).flatMap(([names, syntax]) => names.split(" ").map((name) => [name, syntax])));
const grammar = new Lexer({ generic: true, types: TYPES, properties });
/** A longer value counts as one that some browsers drop. */
export const LONGEST = 2_000;
/** Deeper in brackets nobody knows what a browser makes of a value, so the page is refused. */
const DEEPEST = 200;

/**
 * How long a value can be, in characters, as it is written and with its variables filled in. Every value that the checks
 * on a whole page read goes past this first, so no list or number of words in one is longer than half of it. A size grows
 * fast when its variables are made of others, as in a type scale with a grid on top. A shape needs a long one. So does a
 * list of transitions or animations when a spring, a linear() with a point for each percent, stands in it for every
 * property. A variable can hold any of those. A picture of 16 by 16 pixels in one background, each a gradient, needs the
 * longest. Shadows have no limit here, because no check reads one: they only ask whether there is one.
 */
const [USUAL, LONG_ONES, DRAWINGS, PICTURES] = [1_000, 4_000, 16_000, 24_000];
/** Sizes and distances. */
const LENGTHS = /^(?:(?:min-|max-)?(?:width|height|inline-size|block-size)|(?:margin|padding|inset)(?:-.+)?|top|right|bottom|left|(?:border|outline)(?:-.+)?-width|font-size|line-height|letter-spacing|word-spacing|text-indent|flex|flex-basis|translate|transform-origin|perspective)$/;
const LONGER = new Map([
  ..."filter backdrop-filter -webkit-backdrop-filter transform font grid grid-template grid-template-rows grid-template-columns grid-auto-rows".split(" ").map((prop) => [prop, LONG_ONES] as const),
  ...["background", "background-image"].map((prop) => [prop, PICTURES] as const),
  ..."clip-path mask mask-image -webkit-mask -webkit-mask-image animation animation-name animation-duration animation-delay animation-direction animation-iteration-count animation-fill-mode animation-play-state animation-timeline animation-timing-function transition transition-duration transition-delay".split(" ").map((prop) => [prop, DRAWINGS] as const),
  ...["box-shadow", "text-shadow"].map((prop) => [prop, Number.POSITIVE_INFINITY] as const),
]);
export const longestFor = (property: string): number => (property.startsWith("--") ? DRAWINGS : (LONGER.get(property) ?? (LENGTHS.test(property) ? LONG_ONES : USUAL)));

/** A value that is longer than that once its variables are filled in. The check stops, and says which property it is. */
export class TooLong extends TooMuchWork {
  constructor(readonly property: string) {
    super();
  }
}
/** How deep the brackets in a colour can stand in each other. */
const DEEPEST_COLOUR = 32;
/** Whether a colour is longer, or deeper in brackets, than what is read here. Nobody writes one like that for a reason. */
export function isTooMuchToRead(text = ""): boolean {
  if (text.length > LONGEST) return true;
  let depth = 0;
  for (const c of text) if ((depth += c === "(" ? 1 : c === ")" ? -1 : 0) > DEEPEST_COLOUR) return true;
  return false;
}
/** What a calculation comes to: a plain number, or one of these. */
type Kind = "number" | "length" | "angle" | "time" | "%" | "length and %";
const SAMPLES: Record<Kind, string> = { number: "1", length: "1px", angle: "1deg", time: "1s", "%": "1%", "length and %": "1%" };
const kindOfUnit = (unit: string): Kind => (unit === "" ? "number" : unit === "%" ? "%" : /^(?:deg|grad|rad|turn)$/i.test(unit) ? "angle" : /^m?s$/i.test(unit) ? "time" : "length");
/** What two of them come to together; null when a browser drops that. */
const together = (a: Kind | null, b: Kind | null): Kind | null =>
  a === b ? a : a && b && [a, b].every((k) => k === "length" || k === "%" || k === "length and %") ? "length and %" : null;
/** How many values each calculation takes. */
const TAKES: Record<string, readonly [least: number, most: number]> = { calc: [1, 1], "": [1, 1], min: [1, 1e9], max: [1, 1e9], clamp: [3, 3], round: [1, 3], mod: [2, 2], rem: [2, 2] };
/**
 * The text with one plain value in the place of each calculation, of the kind that it comes to. Null when one of them
 * comes to nothing, as in 40px+2px without spaces or max(40px 2px). The syntax of the properties says nothing about that.
 */
function withoutMath(text: string): string | null {
  const start = /(?<![\w-])(?:calc|min|max|clamp|round|mod|rem)\(/gi;
  if (!start.test(text)) return text;
  let out = "";
  let from = 0;
  start.lastIndex = 0;
  for (let m = start.exec(text); m; m = start.exec(text)) {
    const tokens = [...text.slice(m.index).matchAll(/\s+|([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(%|[a-z]+)?|([a-z-]*)\(|[a-z-]+|[^\s]/gi)];
    let i = 0;
    let depth = 0;
    const gap = () => { let some = false; while (tokens[i] && !tokens[i]![0].trim()) { i++; some = true; } return some; };
    const value = (): Kind | null => {
      gap();
      const t = tokens[i++];
      if (!t) return null;
      if (t[1] !== undefined) return kindOfUnit(t[2] ?? "");
      if (t[3] === undefined) return /^(?:pi|e|infinity|-infinity|nan)$/i.test(t[0]) ? "number" : null;
      const name = t[3].toLowerCase();
      if (name === "env") {
        for (let open = 1; open > 0 && i < tokens.length; i++) open += tokens[i]![0].endsWith("(") ? 1 : tokens[i]![0] === ")" ? -1 : 0;
        return "length";
      }
      const takes = Object.hasOwn(TAKES, name) ? TAKES[name]! : null;
      if (!takes || ++depth > DEEPEST) return null;
      if (name === "round") { gap(); if (/^(?:nearest|up|down|to-zero)$/i.test(tokens[i]?.[0] ?? "")) { i++; gap(); if (tokens[i++]?.[0] !== ",") return null; } }
      let kind = sum();
      let count = 1;
      for (; tokens[i]?.[0] === ","; count++) { i++; kind = together(kind, sum()); }
      depth--;
      if (tokens[i++]?.[0] !== ")" || count < takes[0] || count > takes[1]) return null;
      return kind;
    };
    const product = (): Kind | null => {
      let kind = value();
      for (gap(); /^[*/]$/.test(tokens[i]?.[0] ?? ""); gap()) {
        const by = tokens[i++]![0];
        const other = value();
        if (other === null || (by === "/" ? other !== "number" : other !== "number" && kind !== "number")) return null;
        kind = kind === "number" ? other : kind;
      }
      return kind;
    };
    const sum = (): Kind | null => {
      let kind = product();
      for (;;) {
        gap();
        if (!/^[+-]$/.test(tokens[i]?.[0] ?? "")) return kind;
        const before = !tokens[i - 1]?.[0].trim();
        i++;
        // Without a space on both sides it is a sign.
        if (!before || !gap()) return null;
        kind = together(kind, product());
      }
    };
    const kind = value();
    if (kind === null) return null;
    const end = m.index + (tokens[i]?.index ?? text.length - m.index);
    out += `${text.slice(from, m.index)}${SAMPLES[kind]}`;
    from = end;
    start.lastIndex = end;
  }
  return out + text.slice(from);
}

/** Functions that some browsers in use still drop. */
const RECENT = /(?:^|[^\w-])(?:abs|sign)\(/i;

/**
 * Whether every browser takes this value; undefined for a property that is not in the table. One with var() only turns
 * out later, and then nothing before it holds either.
 */
export function isKnown(property: string, text: string): boolean | undefined {
  if (!Object.hasOwn(properties, property)) return undefined;
  if (text.length > LONGEST || RECENT.test(text)) return false;
  if (/var\(/i.test(text)) return true;
  const plain = withoutMath(text);
  return plain !== null && !grammar.matchProperty(property, plain).error;
}

const listChildren = (node: PlainNode | null | undefined): PlainNode[] => (Array.isArray(node?.children) ? (node.children as PlainNode[]) : []);

/** The numbers and words of a value, functions included. */
function styleValue(nodes: readonly PlainNode[], into: StyleValue = { numbers: [], words: [], scales: [] }): StyleValue {
  for (const n of nodes) {
    if (n.type === "Identifier" || n.type === "Function") {
      const word = String(n.name).toLowerCase();
      into.words.push(word);
      if (word !== n.name && n.type === "Identifier") (into.names ??= []).push(String(n.name));
    }
    if (n.type === "Hash") into.words.push(`#${String(n.value).toLowerCase()}`);
    if (n.type === "Number") into.numbers.push({ value: Number.parseFloat(String(n.value)), unit: Number.parseFloat(String(n.value)) === 0 ? "px" : "" });
    else if (n.type === "Percentage") into.numbers.push({ value: Number.parseFloat(String(n.value)), unit: "%" });
    else if (n.type === "Dimension") {
      const unit = String(n.unit).toLowerCase();
      const value = Number.parseFloat(String(n.value));
      into.numbers.push(unit in ABSOLUTE_UNITS ? { value: Math.round(value * ABSOLUTE_UNITS[unit]! * 1000) / 1000, unit: "px" } : { value, unit });
    } else if (n.type === "Function") {
      const inner = styleValue(listChildren(n));
      if (/^scale/i.test(String(n.name))) into.scales.push(...inner.numbers.map((x) => (x.unit === "%" ? x.value / 100 : x.value)));
      into.numbers.push(...inner.numbers);
      into.words.push(...inner.words);
      into.scales.push(...inner.scales);
      if (inner.names) (into.names ??= []).push(...inner.names);
    }
  }
  return into;
}

/** The value of a property as it is written, without its comments. */
export const valueText = (value: PlainNode): string => generate(value as unknown as CssNode).trim();

export interface Declarations {
  /** What holds in every browser, in the order it was written. */
  known: Map<string, StyleValue>;
  /** Values that only some browsers take, written after the known one. */
  recent: Map<string, StyleValue>;
}

/** A picture can be written out in its address. No check looks into that, so it takes no part in how long a value is. */
const withoutData = (text: string): string => (text.length <= LONGEST ? text : text.replace(/url\((?:"[^"]*"|'[^']*'|[^"')]*)\)/gi, (address) => (address.length > 100 ? 'url("data")' : address)));

/** What these declarations set together. A later one for the same property wins, when browsers take it. */
export function declarations(written: readonly PlainNode[], wanted: ReadonlySet<string>): Declarations {
  const out: Declarations = { known: new Map(), recent: new Map() };
  for (const d of written) {
    const name = String(d.property ?? "");
    const prop = name.startsWith("--") ? name : name.toLowerCase();
    if (d.type !== "Declaration" || !(wanted.has(prop) || prop.startsWith("--"))) continue;
    const whole = valueText(d.value as PlainNode);
    const value: StyleValue = { ...styleValue(listChildren(d.value as PlainNode | undefined)), text: withoutData(whole) };
    if (value.text!.length > longestFor(prop)) value.line = (d.loc as { start?: { line?: number } } | null | undefined)?.start?.line ?? 1;
    const sure = isKnown(prop, whole) !== false;
    const set = (p: string, v: StyleValue) => {
      out.recent.delete(p);
      if (sure) out.known.delete(p);
      (sure ? out.known : out.recent).set(p, v);
    };
    set(prop, value);
    // The first length in `font` is its size; the names after it say nothing here.
    if (prop === "font") {
      const weight = /(?:^|\s)(bold|[1-9]00)\s/.exec(value.text!)?.[1];
      set("font-weight", { numbers: [], words: [], scales: [], text: weight ?? "normal" });
      set("font-size", { numbers: value.numbers.filter((n) => n.unit !== "").slice(0, 1), words: [], scales: [], ...(value.text!.includes("(") ? { text: "calc()" } : {}) });
    }
  }
  return out;
}

/** The parts of a value that stand side by side: two in `0 100%`, one in `min(1px, 2px)`. A comma or slash is one too. */
export function pieces(text: string): string[] {
  const out: string[] = [];
  let depth = 0;
  for (const [t] of text.matchAll(/"[^"]*"|'[^']*'|[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?(?:%|[a-z]+)?|[#\w-]+\(?|\s+|[^\s]/gi)) {
    if (depth > 0) out[out.length - 1] += t;
    else if (t.trim()) out.push(t);
    depth += t.endsWith("(") ? 1 : t === ")" ? -1 : 0;
  }
  return out;
}

/** The parts of a list, each without the commas around it. */
export function listed(text: string): string[] {
  const out = [""];
  for (const piece of pieces(text)) {
    if (piece === ",") out.push("");
    else out[out.length - 1] += `${out[out.length - 1] ? " " : ""}${piece}`;
  }
  return out;
}

/** What is between the brackets of a function. */
export const inBrackets = (call: string): string => call.slice(call.indexOf("(") + 1, -1);

/** What a length is counted from. */
export interface Scale {
  /** The size of the text, in px. */
  font: number;
  /** The screen, in px. */
  width: number;
  height: number;
  /** The container that cqw and the like are counted from; the screen when there is none. */
  box?: { width: number; height: number };
  /** What 100% stands for; null when the page does not tell, such as the height of a box that grows with its text. */
  whole: number | null;
}

const MATH: Record<string, (n: number[]) => number> = {
  "": ([n]) => n!, calc: ([n]) => n!,
  // Of two sizes of which one is not known, the smaller one is at most the other.
  min: (n) => Math.min(...n.filter((x) => !Number.isNaN(x))), max: (n) => Math.max(...n),
  clamp: ([low, n, high]) => Math.max(low!, Math.min(n!, high!)),
  round: (n) => { const [a, by = 1] = n.length > 2 ? n.slice(1) : n; return Math.round(a! / by) * by; },
  mod: ([a, b]) => ((a! % b!) + b!) % b!, rem: ([a, b]) => a! % b!,
  abs: ([n]) => Math.abs(n!), sign: ([n]) => Math.sign(n!), env: () => 0,
};
const ANGLES_AND_TIMES: Record<string, number> = { deg: 1, grad: 0.9, rad: 180 / Math.PI, turn: 360, s: 1000, ms: 1 };

function perUnit(unit: string, { font, whole, box, ...screen }: Scale): number {
  if (unit === "") return 1;
  if (unit === "%") return (whole ?? Number.NaN) / 100;
  const view = /^(?:[sld]?v|cq)(w|i|h|b|min|max)$/.exec(unit)?.[1];
  const { width, height } = unit.startsWith("cq") ? (box ?? screen) : screen;
  if (view) return (view === "min" ? Math.min(width, height) : view === "max" ? Math.max(width, height) : view === "w" || view === "i" ? width : height) / 100;
  const own = { em: font, rem: 16, ex: font / 2, ch: font / 2, cap: font * 0.7, ic: font, lh: font * 1.5, rlh: 24 }[unit];
  return own ?? ABSOLUTE_UNITS[unit] ?? ANGLES_AND_TIMES[unit] ?? Number.NaN;
}

/** A value of one number, worked out: a length in px, an angle in degrees or a time in ms. Null for a word, and for what is not known. */
export function measure(text: string, scale: Scale): number | null {
  const tokens = [...text.matchAll(/([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(%|[a-z]+)?|([a-z-]*)\(|[a-z-]{2,}|[^\s]/gi)];
  let i = 0;
  let depth = 0;
  const sign = (...signs: string[]) => { const t = tokens[i]?.[0]; return t !== undefined && signs.includes(t) ? tokens[i++]![0] : null; };
  /** How `round()` goes, when it says so. */
  const ROUND: Record<string, (n: number) => number> = { up: Math.ceil, down: Math.floor, "to-zero": Math.trunc };
  const one = (): number => {
    const t = tokens[i++];
    if (t?.[1] !== undefined) return Number(t[1]) * perUnit((t[2] ?? "").toLowerCase(), scale);
    if (t?.[3] === undefined) return Number.NaN;
    const n: number[] = [];
    const way = /^round$/i.test(t[3]) ? ROUND[tokens[i]?.[0].toLowerCase() ?? ""] : undefined;
    if (++depth > DEEPEST) throw new TooMuchWork();
    do n.push(sum()); while (sign(","));
    depth--;
    sign(")");
    if (way) return way(n[1]! / (n[2] ?? 1)) * (n[2] ?? 1);
    return MATH[t[3].toLowerCase()]?.(n) ?? Number.NaN;
  };
  const product = (): number => {
    let n = one();
    for (let by = sign("*", "/"); by; by = sign("*", "/")) n = by === "*" ? n * one() : n / one();
    return n;
  };
  const sum = (): number => {
    let n = product();
    for (let by = sign("+", "-"); by; by = sign("+", "-")) n = by === "+" ? n + product() : n - product();
    return n;
  };
  const n = sum();
  return i < tokens.length || !Number.isFinite(n) ? null : n;
}

/** What an answer about a text takes to keep. The texts in it are pieces of the one that was read, or short. */
const sizeOfAnswer = (answer: unknown): number =>
  Array.isArray(answer) ? KEPT.object + answer.length * (KEPT.item + 4) : answer instanceof Set || answer instanceof Map ? KEPT.map + answer.size * (KEPT.inMap + 4) : typeof answer === "object" && answer !== null ? 2 * KEPT.object : typeof answer === "string" ? toKeep(answer) : 0;
/** Shorter texts are read again faster than they are looked up. */
const SHORT = 40;
/**
 * Reads the values of one page. The same value is on many elements and in many situations, so whatever a check wants to
 * know about one is worked out once, and that counts for as long as the value is. No check looks through a value itself
 * for each element, each pair of elements or each situation.
 */
export class Reader {
  private readonly lists = new Map<string, readonly string[]>();
  private readonly numbers = new Map<string, Map<string, number | null>>();
  /** Per question what the answer was, by the text or by the value that it is about. */
  private readonly texts = new Map<unknown, Map<string, unknown>>();
  private readonly values = new Map<unknown, WeakMap<StyleValue, unknown>>();

  constructor(private readonly work: Work) {}

  /** `question` names what `look` works out: a word, or the object that it looks things up in. `cost` is for each stretch that `toRead` counts. */
  text<T>(question: unknown, text: string, look: (text: string) => T, cost = 3): T {
    const known = this.texts.get(question) ?? this.texts.set(question, new Map()).get(question)!;
    // One that was put together again is compared with the one before.
    this.work.spend(0.05 + text.length / 2_000);
    if (!known.has(text)) {
      this.work.spend(cost * toRead(text));
      const answer = look(text);
      this.work.keepForAll(toKeep(text) + KEPT.inMap + sizeOfAnswer(answer));
      known.set(text, answer);
    }
    return known.get(text) as T;
  }

  /** The same about the numbers and words of a value. */
  value<T>(question: unknown, value: StyleValue, look: (value: StyleValue) => T): T {
    const known = this.values.get(question) ?? this.values.set(question, new WeakMap()).get(question)!;
    if (!known.has(value)) {
      this.work.spend((1 + value.words.length + value.numbers.length) / 5);
      const answer = look(value);
      this.work.keepForAll(KEPT.inMap + sizeOfAnswer(answer));
      known.set(value, answer);
    }
    return known.get(value) as T;
  }

  /** A long text as a short one that stands for it, to put in the name of something that is kept. */
  mark(text: string | undefined): string | undefined {
    return text === undefined || text.length <= SHORT ? text : `#${this.text("mark", text, () => ++this.marks, 0.1)}#`;
  }
  private marks = 0;

  lower(text: string): string {
    return text.length <= SHORT ? text.toLowerCase() : this.text("lower", text, (t) => t.toLowerCase(), 1);
  }

  pieces(text: string): readonly string[] {
    if (text.length <= SHORT) {
      this.work.spend(text.length / 20);
      return pieces(text);
    }
    this.work.spend(0.05 + text.length / 2_000);
    let out = this.lists.get(text);
    if (!out) {
      this.work.spend(2 * toRead(text));
      out = pieces(text);
      this.work.keepForAll(toKeep(text) + KEPT.inMap + sizeOfAnswer(out));
      this.lists.set(text, out);
    }
    return out;
  }

  measure(text: string, scale: Scale): number | null {
    if (text.length <= SHORT) {
      this.work.spend(0.3 + text.length / 10);
      return measure(text, scale);
    }
    this.work.spend(0.3 + text.length / 2_000);
    const known = this.numbers.get(text) ?? this.numbers.set(text, new Map()).get(text)!;
    const key = `${scale.font} ${scale.width} ${scale.height} ${scale.whole} ${scale.box?.width} ${scale.box?.height}`;
    let out = known.get(key);
    if (out === undefined) {
      this.work.spend(3 * toRead(text));
      this.work.keepForAll(toKeep(key) + KEPT.inMap + (known.size ? 0 : KEPT.map + toKeep(text)));
      known.set(key, (out = measure(text, scale)));
    }
    return out;
  }
}

const readers = new WeakMap<Work, Reader>();
/** The checks of one page count their work together, and share what they read. */
export const readerFor = (work: Work): Reader => readers.get(work) ?? readers.set(work, new Reader(work)).get(work)!;

/** The text with its variables filled in; null when one of them has no value, and then the declaration does not count. */
export function filledIn(property: string, text: string, valueOf: (name: string) => string | null, work: Work): string | null {
  work.spend(toRead(text) / 2);
  let out = "";
  let from = 0;
  for (let at = text.search(/var\(/i); at >= 0; ) {
    let end = at + 4;
    for (let depth = 1; depth > 0 && end < text.length; end++) depth += text[end] === "(" ? 1 : text[end] === ")" ? -1 : 0;
    const [, name, fallback] = /^\s*(--[\w-]+)\s*(?:,([\s\S]*))?$/.exec(text.slice(at + 4, end - 1)) ?? [];
    const value = (name ? valueOf(name) : null) ?? (fallback === undefined ? null : filledIn(property, fallback, valueOf, work));
    if (value === null) return null;
    // Variables in variables can grow without end. Browsers stop as well, but later.
    if (out.length + at - from + value.length > longestFor(property)) throw new TooLong(property);
    work.spend(toRead(value) / 2);
    out += `${text.slice(from, at)} ${value} `;
    from = end;
    const next = text.slice(end).search(/var\(/i);
    at = next < 0 ? -1 : end + next;
  }
  const whole = (out + text.slice(from)).trim();
  if (whole.length > longestFor(property)) throw new TooLong(property);
  return whole;
}

const [NO_LENGTH, ONCE] = [/^[-+]?[0.]+(?:[a-z]+|%)?$/i, /^(?:0*1(?:\.0*)?|100%)$/];
/** Whether `transform`, `translate`, `scale`, `rotate`, `clip-path` or `mask` with this value leaves everything where it is. */
export function movesNothing(property: string, text: string): boolean {
  const words = pieces(text.trim());
  return words.every((word) => {
    if (/^none$/i.test(word)) return true;
    const call = /^(translate|rotate|skew|scale)(?:[xyz]|3d)?\(/i.exec(word);
    if (!call) return (property === "scale" ? ONCE : property === "translate" || property === "rotate" ? NO_LENGTH : /^$/).test(word);
    return listed(inBrackets(word)).every((part) => (/^scale$/i.test(call[1]!) ? ONCE : NO_LENGTH).test(part.trim()));
  });
}
