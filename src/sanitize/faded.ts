// Finds protected parts that are still there but cannot be seen: text without a colour or in the colour of what is
// behind it, and animations on the part itself.
//
// The colours that the host gives a protected part come from its base styles, when it passes them. This only refuses
// what is certain: a colour that is mostly see-through, or the same colour for text and background.
import type { PageSpec } from "../spec/index.js";
import { contrast, over, parseColour, type Colour } from "./colours.js";
import { aimsAtPart, pageElements, type OutlineElement, type StyleOutline, type StyleRule, type StyleValue } from "./hidden.js";

/** The second one wins where both are set. */
const INK = ["color", "-webkit-text-fill-color"] as const;
const PASSING = new Set(["hover", "active", "focus", "focus-visible", "focus-within"]);
/** Below this, two colours are the same to the eye. */
const SAME = 1.15;
/** The browser gives these their own text colour, and all but links their own background. */
const OWN_INK = new Set(["a", "button", "input", "select", "textarea", "mark"]);
const TAKES_OVER = /^(?:inherit|unset|currentcolor)$/i;
const VAR = /var\(\s*(--[\w-]+)\s*(?:,((?:[^()]|\([^()]*\))*))?\)/;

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
  /** The host's own styles, to know which parts have a background of their own. */
  host?: StyleOutline,
): FadedFinding[] {
  if (spec.protectedSlotNames.size === 0) return [];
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
  const colours = (value: StyleValue | undefined): Colour[] => (value?.text ? written(value.text).map(parseColour).filter((c) => c !== null) : []);
  const background = (look: ReadonlyMap<string, StyleValue>): StyleValue | undefined => look.get("background-color") ?? look.get("background");

  /** What is wrong with this ink; `behind` is null when that is not known. */
  const wrong = (look: ReadonlyMap<string, StyleValue>, behind: Colour | null): string | null => {
    const prop = look.has("-webkit-text-fill-color") ? "-webkit-text-fill-color" : "color";
    const ink = colours(look.get(prop));
    if (ink.some((c) => c.a < 0.5)) return `${prop}: a see-through colour`;
    return behind && ink.length === 1 && contrast(over(ink[0]!, behind), behind) < SAME ? `${prop}: the same colour as its background` : null;
  };

  // How the page looks where a part stands: the ink it passes on, and the colour behind it.
  const { elements, matches } = pageElements(outline, scopeClass);
  const looks = elements.map(() => new Map<string, { value: StyleValue; specificity: number; line: number }>());
  const NEEDED = new Set<string>([...INK, "background", "background-color", "background-image"]);
  const put = (e: number, prop: string, value: StyleValue, specificity: number, line: number) => {
    const now = looks[e]!.get(prop);
    if (now && specificity < now.specificity) return;
    looks[e]!.set(prop, { value, specificity, line });
    // The shorthand sets the longer ones too.
    if (prop === "background") for (const p of ["background-color", "background-image"]) if (specificity >= (looks[e]!.get(p)?.specificity ?? 0)) looks[e]!.delete(p);
  };
  for (const rule of rules) {
    if (rule.state || rule.screen || ![...rule.declarations.keys()].some((p) => NEEDED.has(p))) continue;
    const hit = matches(rule);
    for (let e = 0; e < elements.length; e++) if (hit[e]) for (const [p, v] of rule.declarations) if (NEEDED.has(p)) put(e, p, v, rule.specificity, rule.line);
  }
  elements.forEach((el, e) => {
    if (el.style) for (const [p, v] of inline(el.style)) if (NEEDED.has(p)) put(e, p, v, Number.POSITIVE_INFINITY, el.line);
  });
  const backdrop = (e: number): Colour | null => {
    for (let i = e; i >= 0; i = elements[i]!.parent) {
      if (looks[i]!.has("background-image")) return null;
      const value = (looks[i]!.get("background-color") ?? looks[i]!.get("background"))?.value;
      if (!value && elements[i]!.tag !== "a" && OWN_INK.has(elements[i]!.tag)) return null;
      if (!value) continue;
      const [colour, ...more] = colours(value);
      if (value.text === "none" || colour?.a === 0) continue;
      return colour && !more.length && colour.a === 1 ? colour : null;
    }
    return null;
  };

  const findings: FadedFinding[] = [];
  const placed = elements.flatMap((el, e) => (el.part?.text || (el.slot !== undefined && spec.protectedSlotNames.has(el.slot)) ? [e] : []));
  // One that the page leaves out is drawn above or below it, in the page's root.
  const spots = placed.length > 0 ? placed : [0];
  for (const e of spots) {
    for (const prop of ["-webkit-text-fill-color", "color"] as const) {
      let at = e;
      const passes = (i: number) => {
        const set = looks[i]!.get(prop)?.value.text;
        return set === undefined ? prop !== "color" || !OWN_INK.has(elements[i]!.tag) : TAKES_OVER.test(set);
      };
      while (at >= 0 && passes(at)) at = elements[at]!.parent;
      if (at < 0 || !looks[at]!.has(prop)) continue;
      const { value, line } = looks[at]!.get(prop)!;
      const reason = wrong(new Map([[prop, value]]), backdrop(e));
      if (reason) findings.push({ reason: `${reason}, in line ${line} of the CSS`, line: elements[e]!.line, column: elements[e]!.column, inHtml: true, element: e, cssLine: line });
      break;
    }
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
  const hostPaints = host?.rules.some((r) => aimsAtPart(r, spec) && background(r.declarations)) ?? false;
  for (const rule of own) {
    if (!INK.some((p) => rule.declarations.has(p)) && !background(rule.declarations)) continue;
    const look = new Map([...(always.get(JSON.stringify(rule.parts)) ?? []), ...rule.declarations]);
    const back = background(look);
    const [colour, ...more] = colours(back);
    // Without one in the page's CSS it is the host's, or else what lies behind the part.
    const behind = !back ? (hostPaints || rule.screen || rule.state ? [null] : behinds) : back.text === "none" || colour?.a === 0 ? behinds : [colour && !more.length && colour.a === 1 ? colour : null];
    const reason = behind.map((b) => wrong(look, b)).find((r) => r !== null);
    if (reason) findings.push({ reason: back ? reason : reason.replace(/its background$/, "what is behind it. If the part has a background of its own, set that here too"), line: rule.line, column: 1, cssLine: rule.line });
  }
  return findings.filter((f, i) => findings.findIndex((g) => g.line === f.line && g.reason === f.reason) === i);
}
