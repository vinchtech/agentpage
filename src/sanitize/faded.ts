// Finds protected parts that are still there but cannot be seen: text without a colour or in the colour of what is
// behind it, also when a blend mode makes it so, and animations on the part itself.
//
// The colours that the host gives a protected part come from its base styles, when it passes them. This only refuses
// what is certain: a colour that is mostly see-through, or the same colour for text and background.
import type { PageSpec } from "../spec/index.js";
import { blend } from "./blend.js";
import { contrast, lightDark, over, parseColour, type Colour } from "./colours.js";
import { aimsAtPart, pageElements, type OutlineElement, type StyleOutline, type StyleRule, type StyleValue } from "./hidden.js";

/** The second one wins where both are set. */
const INK = ["color", "-webkit-text-fill-color"] as const;
const PASSING = new Set(["hover", "active", "focus", "focus-visible", "focus-within"]);
/** Below this, two colours are the same to the eye. */
const SAME = 1.15;
/** The browser gives these their own text colour, and all but links their own background. */
const OWN_INK = new Set(["a", "button", "input", "select", "textarea", "mark"]);
const [BLACK, WHITE, LINK_BLUE] = ["#000", "#fff", "#0000ee"].map((c) => parseColour(c)!) as [Colour, Colour, Colour];
/** What makes an element a layer of its own, together with opacity and a z-index that counts: a blend mode stays inside. */
const LAYERS = ["isolation", "transform", "translate", "scale", "rotate", "perspective", "filter", "backdrop-filter", "clip-path", "mask", "mask-image", "-webkit-mask", "-webkit-mask-image", "will-change", "mix-blend-mode", "contain"];
const TAKES_OVER = /^(?:inherit|unset|currentcolor)$/i;
const VAR = /var\(\s*(--[\w-]+)\s*(?:,((?:[^()]|\([^()]*\))*))?\)/;

/** Works each element out only once. */
function once<T>(look: (i: number) => T): (i: number) => T {
  const known = new Map<number, T>();
  return (i) => {
    if (!known.has(i)) known.set(i, look(i));
    return known.get(i)!;
  };
}

/** What a rule for the part itself sets. */
interface OwnBlend {
  mode: string;
  ground: Colour | null | undefined;
  line: number;
}

export interface FadedFinding {
  reason: string;
  /** Line of the CSS, or of the HTML when `inHtml`. */
  line: number;
  column: number;
  inHtml?: boolean;
  /** Which element of the outline, when `inHtml`. */
  element?: number;
  /** Line of the CSS that does it. */
  cssLine: number;
}

export function findFaded<TContext>(
  outline: readonly OutlineElement[],
  css: StyleOutline,
  spec: PageSpec<TContext>,
  scopeClass: string,
  inline: (style: string) => Map<string, StyleValue>,
  /** The host's own styles, to know which parts have a background of their own. Without them `css` has it all. */
  host?: StyleOutline,
): FadedFinding[] {
  if (spec.protectedSlotNames.size === 0) return [];
  const findings = schemes(css, host).flatMap((dark) => fadedIn(dark, outline, css, spec, scopeClass, inline, host));
  return findings.filter((f, i) => findings.findIndex((g) => g.line === f.line && g.reason === f.reason) === i);
}

/** Whether visitors get the dark side of light-dark(): some of them, all or none. Null when it is not certain. */
function schemes(css: StyleOutline, host: StyleOutline | undefined): readonly (boolean | null)[] {
  if (!css.rules.some((r) => [...r.declarations.values()].some((v) => v.text?.includes("light-dark(")))) return [false];
  const set = [...css.rules, ...(host?.rules ?? [])].filter((r) => r.declarations.has("color-scheme"));
  const values = new Set(set.map((r) => r.declarations.get("color-scheme")!.text ?? ""));
  if (values.size === 0) return [false];
  if (values.size > 1 || set.some((r) => r.state || r.screen)) return [null];
  const [value] = [...values] as [string];
  const sides = [...(/\blight\b/i.test(value) ? [false] : []), ...(/\bdark\b/i.test(value) ? [true] : [])];
  return sides.length ? sides : /^normal$/i.test(value) ? [false] : [null];
}

function fadedIn<TContext>(
  dark: boolean | null,
  outline: readonly OutlineElement[],
  css: StyleOutline,
  spec: PageSpec<TContext>,
  scopeClass: string,
  inline: (style: string) => Map<string, StyleValue>,
  host: StyleOutline | undefined,
): FadedFinding[] {
  const rules = css.rules.filter((r) => !r.print && !r.pseudo && !r.starting && !(r.states.length > 0 && r.states.every((s) => PASSING.has(s))));

  // Every value a variable has anywhere: which one holds inside the part is not certain.
  const variables = new Map<string, Set<string>>();
  for (const rule of css.rules) for (const [prop, value] of rule.declarations) if (prop.startsWith("--") && value.text) variables.set(prop, (variables.get(prop) ?? new Set()).add(value.text));
  const written = (text: string, depth = 0): string[] => {
    const m = VAR.exec(text);
    if (!m) return [text];
    if (depth > 5) return [];
    const values = [...(variables.get(m[1]!) ?? []), ...(m[2] === undefined ? [] : [m[2]])].slice(0, 20);
    return values.flatMap((v) => written(text.slice(0, m.index) + v.trim() + text.slice(m.index + m[0].length), depth + 1)).slice(0, 40);
  };
  // Mixed with the text colour around it, which is not known here: every one lies between what black and white give.
  const mixedWithInk = (text: string): string[] => (/color-mix\(.*currentcolor/i.test(text) ? ["#000", "#fff"].map((c) => text.replace(/currentcolor/gi, c)) : [text]);
  const colours = (value: StyleValue | undefined): Colour[] => (value?.text ? written(value.text).flatMap(mixedWithInk).map((v) => parseColour(dark === null ? v : lightDark(v, dark))).filter((c) => c !== null) : []);
  const background = (look: ReadonlyMap<string, StyleValue>): StyleValue | undefined => look.get("background-color") ?? look.get("background");

  const alike = (ink: Colour, behind: Colour) => contrast(over(ink, behind), behind) < SAME;
  /** What is wrong with this ink; `behind` is null when that is not known. */
  const wrong = (look: ReadonlyMap<string, StyleValue>, behind: Colour | null): string | null => {
    const prop = look.has("-webkit-text-fill-color") ? "-webkit-text-fill-color" : "color";
    const ink = colours(look.get(prop));
    if (ink.some((c) => c.a < 0.5)) return `${prop}: a see-through colour`;
    return behind && ink.length > 0 && ink.every((c) => alike(c, behind)) ? `${prop}: the same colour as its background` : null;
  };

  // How the page looks where a part stands: the ink it passes on, and the colour behind it.
  const { elements, matches } = pageElements(outline, scopeClass);
  const looks = elements.map(() => new Map<string, { value: StyleValue; specificity: number; line: number; around?: boolean }>());
  const NEEDED = new Set<string>([...INK, "background", "background-color", "background-image", ...LAYERS, "opacity", "z-index", "position", "display"]);
  const put = (e: number, prop: string, value: StyleValue, specificity: number, line: number, around = false) => {
    const now = looks[e]!.get(prop);
    if (now && specificity < now.specificity) return;
    looks[e]!.set(prop, { value, specificity, line, around });
    // The shorthand sets the longer ones too.
    if (prop === "background") for (const p of ["background-color", "background-image"]) if (specificity >= (looks[e]!.get(p)?.specificity ?? 0)) looks[e]!.delete(p);
  };
  for (const rule of rules) {
    if (rule.state || rule.screen || ![...rule.declarations.keys()].some((p) => NEEDED.has(p))) continue;
    const hit = matches(rule);
    for (let e = 0; e < elements.length; e++) if (hit[e]) for (const [p, v] of rule.declarations) if (NEEDED.has(p)) put(e, p, v, rule.specificity, rule.line, rule.host);
  }
  elements.forEach((el, e) => {
    if (el.style) for (const [p, v] of inline(el.style)) if (NEEDED.has(p)) put(e, p, v, Number.POSITIVE_INFINITY, el.line);
  });
  /** The colour that an element itself lays down; undefined for none, null when it is not known. */
  const ground = once((i): Colour | null | undefined => {
    if (looks[i]!.has("background-image")) return null;
    const value = (looks[i]!.get("background-color") ?? looks[i]!.get("background"))?.value;
    if (!value) return elements[i]!.tag !== "a" && OWN_INK.has(elements[i]!.tag) ? null : undefined;
    const [colour, ...more] = colours(value);
    if (value.text === "none" || colour?.a === 0) return undefined;
    return colour && !more.length && colour.a === 1 ? colour : null;
  });
  const backdrop = (e: number): Colour | null => {
    for (let i = e; i >= 0; i = elements[i]!.parent) {
      const colour = ground(i);
      if (colour !== undefined) return colour;
    }
    return null;
  };

  const word = (i: number, prop: string) => looks[i]!.get(prop)?.value.words[0];
  /** The page's root has its own layer in a shadow root, and what `:host`, `html` or `body` paint lies outside it. */
  const outside = (i: number) => i === 0 && !!(looks[0]!.get("background-color") ?? looks[0]!.get("background"))?.around;
  const layered = once((i): boolean => {
    if (LAYERS.some((p) => looks[i]!.has(p) && !/^(?:none|normal|auto|initial|unset|size|style)$/.test(word(i, p) ?? "")) || (looks[i]!.get("opacity")?.value.numbers[0]?.value ?? 1) !== 1) return true;
    const parent = elements[i]!.parent;
    const placed = /^(?:relative|absolute)$/.test(word(i, "position") ?? "") || (parent >= 0 && /^(?:inline-)?(?:flex|grid)$/.test(word(parent, "display") ?? ""));
    return /^(?:sticky|fixed)$/.test(word(i, "position") ?? "") || (placed && !!looks[i]!.get("z-index")?.value.numbers.length);
  });
  /** The blend mode in this value; null when it is not known, undefined for none. */
  const modeIn = (value: StyleValue | undefined): string | null | undefined => {
    if (!value?.text) return undefined;
    const [mode, ...more] = written(value.text.toLowerCase());
    return more.length || !mode ? null : /^(?:normal|initial|unset|inherit|revert|revert-layer)$/.test(mode) ? undefined : mode;
  };
  /** What a layer blends with: the colour behind it, as far as the layer around it goes. */
  const under = once((from): Colour | null | undefined => {
    for (let i = from; i >= 0; i = elements[i]!.parent) {
      if (outside(i)) return spec.isolation === "shadow-dom" || layered(i) ? undefined : ground(i);
      const colour = ground(i);
      if (colour !== undefined) return colour;
      if (layered(i)) return undefined;
    }
    return spec.isolation === "shadow-dom" ? undefined : null;
  });
  /** What an element does to what is in it: its colour, its blend mode and what that works on. */
  const around = once((i): { ground: Colour | null | undefined; far: boolean; mode: string | null | undefined; back: Colour | null | undefined; line: number } => {
    const [colour, far, mode] = [ground(i), outside(i), looks[i]!.get("mix-blend-mode")];
    const back = far ? (spec.isolation === "shadow-dom" ? undefined : colour) : under(elements[i]!.parent);
    return { ground: colour, far, mode: modeIn(mode?.value), back, line: mode?.line ?? 0 };
  });
  /** Those of an element and the ones around it that do something, from the inside out. Neighbours share theirs. */
  const steps = once((e): ReturnType<typeof around>[] => {
    const parent = elements[e]!.parent;
    const rest = parent >= 0 ? steps(parent) : [];
    const own = around(e);
    return own.ground === undefined && own.mode === undefined ? rest : [own, ...rest];
  });
  /**
   * Whether blend modes give this ink the colour of what is behind it, and the last one that had to do with it. `own`
   * is what a rule for the part itself sets, which then stands inside element `e`.
   */
  const blendedAway = (e: number, ink: Colour, own?: OwnBlend): { mode: string; line: number } | null => {
    let behind = own?.ground;
    let by: { mode: string; line: number } | null = null;
    const lay = (mode: string | null | undefined, line: number, back: Colour | null | undefined): boolean => {
      if (mode === undefined) return true;
      if (mode === null || !back) return mode !== null && back === undefined;
      const top = blend(mode, back, ink);
      if (!top) return true;
      ink = top;
      if (behind) behind = blend(mode, back, behind)!;
      by = { mode, line };
      return true;
    };
    if (behind === null || (own && !lay(own.mode, own.line, under(e)))) return null;
    for (const { ground: colour, far, mode, back, line } of steps(e)) {
      if (behind === undefined && !far) behind = colour;
      if (behind === null || !lay(mode, line, back)) return null;
      if (behind === undefined && far) behind = colour;
    }
    return by && behind && alike(ink, behind) ? by : null;
  };
  const blends = looks.some((l) => l.has("mix-blend-mode"));
  const blended = (e: number, inks: readonly Colour[], own?: OwnBlend): { reason: string; line: number } | null => {
    let by: ReturnType<typeof blendedAway> = null;
    for (const ink of inks) if (!(by = blendedAway(e, ink, own))) return null;
    return by && { reason: `mix-blend-mode: ${by.mode}, which gives the text and what is behind it the same colour`, line: by.line };
  };

  const findings: FadedFinding[] = [];
  const placed = elements.flatMap((el, e) => (el.part?.text || (el.slot !== undefined && spec.protectedSlotNames.has(el.slot)) ? [e] : []));
  // One that the page leaves out is drawn above or below it, in the page's root.
  const spots = placed.length > 0 ? placed : [0];
  /** The text colour that holds in an element; null when no rule sets one. */
  const inkAt = (e: number) => {
    for (const prop of ["-webkit-text-fill-color", "color"] as const) {
      let at = e;
      const passes = (i: number) => {
        const set = looks[i]!.get(prop)?.value.text;
        return set === undefined ? prop !== "color" || !OWN_INK.has(elements[i]!.tag) : TAKES_OVER.test(set);
      };
      while (at >= 0 && passes(at)) at = elements[at]!.parent;
      if (at >= 0 && looks[at]!.has(prop)) return { prop, ...looks[at]!.get(prop)! };
      // The browser's own.
      if (at >= 0 && prop === "color") return { prop, browser: elements[at]!.tag === "a" ? LINK_BLUE : null };
    }
    return null;
  };
  /** The colours that text there can have. One that nobody set is the browser's: black, unless the host may set it. */
  const inksAt = once((e): Colour[] => {
    const ink = inkAt(e);
    if (ink && "value" in ink) return colours(ink.value);
    if (ink) return ink.browser ? [ink.browser] : [];
    const behind = backdrop(e);
    return host || !behind || (spec.isolation === "scoped-css" && contrast(BLACK, behind) < contrast(WHITE, behind)) ? [] : [BLACK];
  });
  for (const e of spots) {
    const { line, column } = elements[e]!;
    const ink = inkAt(e);
    const faded = ink && "value" in ink ? wrong(new Map([[ink.prop, ink.value]]), backdrop(e)) : null;
    const found = faded ? { reason: faded, line: (ink as { line: number }).line } : blends ? blended(e, inksAt(e)) : null;
    if (found) findings.push({ reason: `${found.reason}, in line ${found.line} of the CSS`, line, column, inHtml: true, element: e, cssLine: found.line });
  }

  // Rules for the part itself, together with the others for the same selector.
  const own = rules.filter((r) => aimsAtPart(r, spec));
  const always = new Map<string, Map<string, StyleValue>>();
  for (const rule of own) {
    if (rule.state || rule.screen) continue;
    const key = JSON.stringify(rule.parts);
    always.set(key, new Map([...(always.get(key) ?? []), ...rule.declarations]));
  }
  const behinds = spots.map(backdrop);
  /** One of the places that have the same around them. */
  const kinds = once(() => [...new Map(spots.map((e) => [layered(e) ? e : steps(e), e])).values()]);
  const hostPaints = host?.rules.some((r) => aimsAtPart(r, spec) && background(r.declarations)) ?? false;
  for (const rule of own) {
    if (!INK.some((p) => rule.declarations.has(p)) && !background(rule.declarations) && !rule.declarations.has("mix-blend-mode")) continue;
    const look = new Map([...(always.get(JSON.stringify(rule.parts)) ?? []), ...rule.declarations]);
    const back = background(look);
    const [colour, ...more] = colours(back);
    // Without one in the page's CSS it is the host's, or else what lies behind the part.
    const behind = !back ? (hostPaints || rule.screen || rule.state ? [null] : behinds) : back.text === "none" || colour?.a === 0 ? behinds : [colour && !more.length && colour.a === 1 ? colour : null];
    const reason = behind.map((b) => wrong(look, b)).find((r) => r !== null);
    if (reason) findings.push({ reason: back ? reason : reason.replace(/its background$/, "what is behind it. If the part has a background of its own, set that here too"), line: rule.line, column: 1, cssLine: rule.line });
    const mode = modeIn(look.get("mix-blend-mode"));
    if (reason || !mode || rule.state || rule.screen || (!back && hostPaints)) continue;
    const ink = look.get("-webkit-text-fill-color") ?? look.get("color");
    const own = { mode, line: rule.line, ground: !back || back.text === "none" || colour?.a === 0 ? undefined : colour && !more.length && colour.a === 1 ? colour : null };
    const inks = ink && colours(ink);
    let gone: ReturnType<typeof blended> = null;
    for (const e of inks ? kinds(0) : spots) if ((gone = blended(e, inks ?? inksAt(e), own))) break;
    if (gone) findings.push({ reason: gone.reason, line: rule.line, column: 1, cssLine: rule.line });
  }
  return findings;
}
