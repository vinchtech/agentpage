// Finds what makes a page hard to read or use: low contrast, tiny text, a focus ring that was taken away, and content
// that is wider than a phone.
//
// Like the other checks it works from the elements and the CSS, without drawing the page. It only reports what is
// certain: text over an image or gradient, or a size from calc(), is left alone. Everything here is a warning, except a
// link or button that cannot be read at all.
import type { IssueParams } from "../i18n/index.js";
import type { PageSpec } from "../spec/index.js";
import { contrast, over, parseColour, readable, toHex, type Colour } from "./colours.js";
import { LAYER, pageElements, THEME_STATE, type OutlineElement, type StyleOutline, type StyleRule, type StyleValue } from "./hidden.js";

/** Read as written, because their numbers and words alone do not say enough. */
export const TEXT_PROPERTIES: ReadonlySet<string> = new Set([
  "color", "background", "background-color", "background-image", "font", "font-size", "font-weight", "width", "min-width", "max-width", "inline-size", "block-size",
  "grid-template-columns", "grid-template", "white-space", "outline", "outline-style", "outline-width", "text-shadow", "-webkit-text-fill-color", "color-scheme",
  "filter", "clip-path", "mask", "mask-image", "-webkit-mask", "-webkit-mask-image", "mix-blend-mode", "backdrop-filter", "-webkit-backdrop-filter",
]);
/** What this check reads, on top of the properties of the other checks. */
export const READING_PROPERTIES = [
  ...TEXT_PROPERTIES, "outline-color", "box-shadow", "border", "border-color", "border-width", "border-style", "border-bottom", "border-bottom-color",
  "text-decoration", "text-decoration-line", "text-decoration-color", "text-decoration-thickness", "text-underline-offset", "contain", "rotate",
] as const;

export interface ReadingFinding {
  code: "contrast-low" | "contrast-unreadable" | "text-tiny" | "focus-invisible" | "wider-than-phone";
  params: IssueParams;
  line: number;
  column: number;
}

/** One declaration; `rule` is left out for a style attribute. */
type Setting = { text: string; value: StyleValue; specificity: number; rule?: StyleRule };
/** What holds, and the strongest declaration for the same element that lost from it and says something else. */
type Entry = Setting & { beaten?: Setting };
type Look = Map<string, Entry>;

type Theme = "light" | "dark";
/** One way the page can look, by its own theme and what the visitor's system asks for. */
interface Moment {
  theme: Theme | undefined;
  dark: boolean;
  /** For the message. */
  where: string;
}

const WHITE: Colour = { r: 1, g: 1, b: 1, a: 1 };
const BLACK: Colour = { r: 0, g: 0, b: 0, a: 1 };
/** A backdrop-filter that gives what is behind it another colour. A blur does not. */
const REPAINTS = /(?:brightness|contrast|invert|saturate|grayscale|sepia|hue-rotate|url)\(/i;
const LINK_BLUE = parseColour("#0000ee")!;
const BUTTON_GREY = parseColour("#efefef")!;
const MARK_YELLOW = parseColour("#ff0")!;
const TAKES_OVER = /^(?:inherit|unset|currentcolor)$/;
const HEADING_EM: Readonly<Record<string, number>> = { h1: 2, h2: 1.5, h3: 1.17, h4: 1, h5: 0.83, h6: 0.67 };
const BOLD = new Set(["h1", "h2", "h3", "h4", "h5", "h6", "b", "strong", "th"]);
const MEDIA = new Set(["img", "picture", "video", "iframe", "svg"]);
const FOCUSABLE = new Set(["a", "button", "summary"]);
/** The visitor causes these; without them the element looks as the other rules say. */
const BY_VISITOR = new Set(["hover", "focus", "focus-visible", "focus-within", "active", "target", "visited"]);
const FOCUS = new Set(["focus", "focus-visible", "focus-within"]);
const SHOWS_FOCUS = ["box-shadow", "border", "border-color", "border-width", "border-style", "border-bottom", "border-bottom-color", "background", "background-color", "color", "text-decoration", "text-decoration-line", "text-decoration-color", "text-decoration-thickness", "text-underline-offset", "transform", "scale", "filter"];
/** Without a colour of their own these do not take over the one around them. */
const OWN_INK = new Set(["a", "button", "mark", "dialog"]);
const BLOCKS_WIDTH = new Set(["auto", "scroll", "hidden", "clip"]);
/** Wider than this does not fit on any common phone. */
const PHONE = 400;
/** At this size and below, text is too small for many people. */
const TINY = 11;
const MONO_CHARACTER = 7.8;
/** Vertical text without a height of its own breaks its lines at about the height of the screen. */
const SCREEN_HEIGHT = 700;
/** Below this, text cannot be read. Between this and what the guidelines ask it takes effort. */
const UNREADABLE = 2;
/** With one of these the browser's own colours stay as they are in light mode. */
const LIGHT_SCHEME = /^(?:normal|(?:only\s+)?light|light\s+only)$/i;
const PAINTS = ["color", "background", "background-color", "background-image", "opacity"];
/** Per kind; the first ones are enough to act on. */
const MAX_PER_CODE = 5;

const byWeight = (a: { specificity: number }, b: { specificity: number }) => a.specificity >= b.specificity;

/** Works out what the elements of a page look like at a given moment. */
function pageReader<TContext>(
  outline: readonly OutlineElement[],
  css: StyleOutline,
  spec: PageSpec<TContext>,
  scopeClass: string,
  inline: (style: string) => Map<string, StyleValue>,
) {
  const { elements, matches: hits } = pageElements(outline, scopeClass, spec.isolation);
  const count = elements.length;
  const rules = css.rules.filter((r) => !r.print && !r.starting && !r.recent && !r.pseudo?.startsWith("first"));

  const isRoot = ({ classes, tests }: StyleRule["parts"][number]) =>
    classes.includes(scopeClass) || (tests?.some((t) => !t.not && t.any.some((s) => s.length === 1 && s[0]!.classes.includes(scopeClass))) ?? false);
  /** Whether its theme tests are about the root. `.card:not([data-theme])` also holds for elements that have no theme. */
  const onRoot = (rule: StyleRule): boolean => (rule.themes ?? []).every((t) => !t.not || t.part < 0 || rule.host || isRoot(rule.parts[t.part]!));
  const inTheme = (rule: StyleRule, theme: Theme | undefined): boolean => (rule.themes ?? []).every((t) => (t.is === undefined ? theme !== undefined : t.is === theme) !== t.not);
  const matches = (rule: StyleRule): Uint8Array =>
    rule.themes && !rule.host ? hits({ ...rule, parts: rule.parts.map((p, i) => (rule.themes!.some((t) => t.part === i) ? { ...p, root: true } : p)) }) : hits(rule);

  /** What each element is set to by the rules that hold, with `background` split into its colour and its image. */
  const cascade = ({ dark, theme }: Moment): Look[] => {
    const looks: Look[] = elements.map(() => new Map());
    const set = (e: number, prop: string, value: StyleValue, specificity: number, rule?: StyleRule) => {
      const text = value.text ?? "";
      const parts: [string, string][] =
        prop === "background" ? (/url\(|gradient\(|image|var\([^)]*\)\s*\S/i.test(text) ? [["background-color", "?"], ["background-image", "?"]] : [["background-color", /^none$/i.test(text) ? "transparent" : text], ["background-image", "none"]])
        : [[prop, text]];
      for (const [name, written] of parts) {
        const now = looks[e]!.get(name);
        const next: Setting = { text: written, value, specificity, ...(rule ? { rule } : {}) };
        const wins = !now || specificity >= now.specificity;
        const best = wins ? next : now;
        const beaten = [now?.beaten, wins ? now : next].reduce<Setting | undefined>((most, s) => (s && s.text !== best.text && (!most || s.specificity >= most.specificity) ? s : most), undefined);
        looks[e]!.set(name, { text: best.text, value: best.value, specificity: best.specificity, ...(best.rule ? { rule: best.rule } : {}), ...(beaten ? { beaten } : {}) });
      }
    };
    for (const rule of rules) {
      if (rule.pseudo || (rule.screen && !(dark && rule.dark)) || rule.states.some((s) => s !== THEME_STATE) || !onRoot(rule) || !inTheme(rule, theme)) continue;
      const hit = matches(rule);
      for (let e = 0; e < count; e++) if (hit[e] === 1) for (const [prop, value] of rule.declarations) set(e, prop, value, rule.specificity, rule);
    }
    for (let e = 0; e < count; e++) {
      const style = elements[e]!.style;
      if (style) for (const [prop, value] of inline(style)) set(e, prop, value, Number.POSITIVE_INFINITY);
    }
    return looks;
  };

  const up = (e: number, test: (i: number) => boolean): number => {
    for (let i = e; i >= 0; i = elements[i]!.parent) if (test(i)) return i;
    return -1;
  };
  const inside = (e: number, around: number) => up(e, (i) => i === around) >= 0;

  // What a state that is not the visitor's own, such as :nth-child or [open], may change, or a rule that depends on what
  // the site has around the page: not certain, so left alone.
  const unsure = elements.map(() => new Set<string>());
  /** A ::before or ::after that may lie behind the text. */
  const decorated = new Set<number>();
  /** Set on some screens: a width that only large screens keep is no problem. */
  const onScreens = elements.map(() => new Set<string>());
  /** Elements that get other colours on some sizes of the screen. */
  const repainted = new Set<number>();
  for (const rule of rules) {
    const doubtful = rule.states.some((s) => (s === THEME_STATE ? !onRoot(rule) : !BY_VISITOR.has(s)));
    const flat = (["height", "width"] as const).some((p) => { const n = rule.declarations.get(p)?.numbers[0]; return n?.unit === "px" && n.value <= 8; });
    const layer = rule.pseudo && !flat && ["background", "background-color", "background-image"].some((p) => rule.declarations.has(p));
    const hit = matches(rule);
    if (!doubtful && !layer && !rule.screen && !hit.includes(2)) continue;
    for (let e = 0; e < count; e++) {
      if (!hit[e]) continue;
      if (layer) decorated.add(e);
      if (rule.pseudo) continue;
      if (rule.screen && !rule.dark && rule.states.every((s) => s === THEME_STATE) && PAINTS.some((p) => rule.declarations.has(p))) repainted.add(e);
      for (const prop of rule.declarations.keys()) {
        if (doubtful || hit[e] === 2) unsure[e]!.add(prop === "background" || prop === "background-image" ? "background-color" : prop);
        if (rule.screen) onScreens[e]!.add(prop);
      }
    }
  }

  // With a colour scheme the browser may pick other colours of its own, so those are not known then.
  const schemes = [...rules.map((r) => r.declarations), ...elements.flatMap((el) => (el.style ? [inline(el.style)] : []))].map((d) => d.get("color-scheme")?.text);
  const browser = (colour: Colour): Colour | null => (schemes.every((s) => s === undefined || LIGHT_SCHEME.test(s)) ? colour : null);

  const read = (looks: readonly Look[]) => {
    /** var() filled in; null when a variable has no value here. The host may set it, so its fallback says nothing. */
    const fill = (e: number, text: string, depth = 0): string | null => {
      const m = /var\(\s*(--[\w-]+)\s*(?:,((?:[^()]|\([^()]*\))*))?\)/.exec(text);
      if (!m) return text;
      if (depth > 8) return null;
      const from = up(e, (i) => looks[i]!.has(m[1]!) || unsure[i]!.has(m[1]!));
      if (from >= 0 && unsure[from]!.has(m[1]!)) return null;
      const value = from >= 0 ? fill(from, looks[from]!.get(m[1]!)!.text, depth + 1) : null;
      return value === null ? null : fill(e, text.slice(0, m.index) + value.trim() + text.slice(m.index + m[0].length), depth + 1);
    };
    const text = (e: number, prop: string): string | null | undefined => {
      const entry = looks[e]!.get(prop);
      return unsure[e]!.has(prop) ? null : entry && fill(e, entry.text)?.trim().toLowerCase();
    };
    const word = (e: number, prop: string) => looks[e]!.get(prop)?.value.words[0]?.toLowerCase();
    const animates = (e: number, prop: string) =>
      ["animation", "animation-name"].some((p) => looks[e]!.get(p)?.value.words.some((w) => css.keyframes.get(w)?.has(prop)));
    /** px, or null when that depends on the screen. */
    const px = (e: number, written: string | null | undefined): number | null => {
      const m = /^([\d.]+)(px|rem|em|pt)?$/.exec(written ?? "");
      if (!m || (!m[2] && Number(m[1]) !== 0)) return null;
      const n = Number.parseFloat(m[1]!);
      if (m[2] === "em") { const own = fontSize(e); return own === null ? null : n * own; }
      return m[2] === "rem" ? n * 16 : m[2] === "pt" ? (n * 4) / 3 : n;
    };
    const sizes = new Map<number, number | null>();
    const fontSize = (e: number): number | null => {
      if (e < 0) return 16;
      if (sizes.has(e)) return sizes.get(e)!;
      const { tag, parent } = elements[e]!;
      const around = () => fontSize(parent);
      const written = looks[e]!.get("font-size");
      let size: number | null;
      if (unsure[e]!.has("font-size") || (written && !written.text && !written.value.numbers.length)) size = null;
      else if (!written) { const own = around(); size = own === null ? null : own * (HEADING_EM[tag] ?? 1); }
      else {
        // The `font` shorthand leaves only the number.
        const n = written.value.numbers[0];
        const t = written.text ? text(e, "font-size") : n ? `${n.value}${n.unit}` : null;
        const m = /^([\d.]+)(em|%)$/.exec(t ?? "");
        if (m) { const own = around(); size = own === null ? null : (own * Number(m[1])) / (m[2] === "%" ? 100 : 1); }
        else size = t === "inherit" ? around() : px(e, t);
      }
      sizes.set(e, size);
      return size;
    };
    const bold = (e: number): boolean => {
      const at = up(e, (i) => looks[i]!.has("font-weight") || BOLD.has(elements[i]!.tag));
      if (at < 0) return false;
      const weight = text(at, "font-weight");
      return weight === undefined ? true : weight === "bold" || weight === "bolder" || Number(weight) >= 700;
    };

    /** The colour of text in this element; null when that is not certain. */
    const textColour = (e: number): Colour | null => {
      if (e < 0) return spec.isolation === "shadow-dom" ? browser(BLACK) : null;
      if (animates(e, "color") || looks[e]!.has("-webkit-text-fill-color")) return null;
      const written = text(e, "color");
      const { tag, parent, behaviour } = elements[e]!;
      if (written === undefined) {
        if (tag === "a") return browser(LINK_BLUE);
        if (tag === "button") return behaviour ? null : browser(BLACK);
        return tag === "mark" || tag === "dialog" ? browser(BLACK) : textColour(parent);
      }
      if (written === null) return null;
      if (TAKES_OVER.test(written)) return textColour(parent);
      return written === "initial" ? browser(BLACK) : parseColour(written);
    };
    /** The element's own background colour; null when that is not certain or when it is an image. */
    const ownBackground = (e: number): Colour | null => {
      if (decorated.has(e) || animates(e, "background-color") || animates(e, "background")) return null;
      const image = text(e, "background-image");
      if (image === null || (image !== undefined && image !== "none")) return null;
      const written = text(e, "background-color");
      const { tag, behaviour } = elements[e]!;
      if (written === undefined) {
        if (tag === "button") return behaviour ? null : browser(BUTTON_GREY);
        return tag === "mark" ? browser(MARK_YELLOW) : tag === "dialog" ? browser(WHITE) : { ...BLACK, a: 0 };
      }
      return written === null ? null : /^(?:none|initial|unset)$/.test(written) ? { ...BLACK, a: 0 } : parseColour(written);
    };

    // Pictures and empty boxes that are placed freely: text near them may stand on them.
    const loose = elements.flatMap((el, e) => {
      const placed = word(e, "position") === "absolute" || looks[e]!.has("grid-area") || (looks[e]!.has("grid-row") && looks[e]!.has("grid-column"));
      const paints = MEDIA.has(el.tag) || el.slot !== undefined || looks[e]!.has("background-color") || looks[e]!.has("background-image");
      if (!placed || !paints || el.text || elements.some((o, i) => o.text && i > e && inside(i, e))) return [];
      const box = word(e, "position") === "absolute" ? up(el.parent, (i) => i === 0 || /^(?:relative|absolute|sticky)$/.test(word(i, "position") ?? "") || looks[i]!.has("transform")) : el.parent;
      return [{ e, box }];
    });

    /** Text and what is behind it, both opaque, and the element that has that background; null when that is not certain. */
    const pair = (e: number): { fg: Colour; bg: Colour; on: number } | null => {
      let fg = textColour(e);
      if (!fg || looks[e]!.has("text-shadow")) return null;
      const veils: Colour[] = [];
      for (let i = e; i >= 0; i = elements[i]!.parent) {
        const own = ownBackground(i);
        if (!own || loose.some((l) => l.box === i && !inside(e, l.e))) return null;
        if (own.a > 0) veils.push(own);
        if (own.a >= 1) {
          let bg = veils.pop()!;
          while (veils.length) bg = over(veils.pop()!, bg);
          return { fg: over(fg, bg), bg, on: i };
        }
        // From here on it may lie over something other than its parent.
        const shift = looks[i]!.get("margin-top")?.value.numbers[0] ?? looks[i]!.get("margin")?.value.numbers[0];
        if (/^(?:absolute|sticky)$/.test(word(i, "position") ?? "") || looks[i]!.has("mix-blend-mode") || REPAINTS.test(looks[i]!.get("backdrop-filter")?.text ?? "") || (shift && shift.value < 0)) return null;
        const see = looks[i]!.get("opacity")?.value.numbers[0];
        if (see && !elements[i]!.behaviour && !animates(i, "opacity") && !onScreens[i]!.has("opacity")) {
          const alpha = see.unit === "%" ? see.value / 100 : see.value;
          if (alpha < 0.1 || (alpha < 1 && veils.length)) return null;
          fg = { ...fg, a: fg.a * Math.min(1, alpha) };
        }
      }
      return null;
    };

    /** Which rule decided the text colour or the background, when another one for the same element wanted something else. */
    const because = (e: number, on: number): string => {
      const lost = (i: number, prop: string): string | null => {
        const won = looks[i]!.get(prop);
        const other = won?.beaten;
        // That the page goes before the site's own defaults is no surprise, except for text that the site drew itself.
        if (!won || !other || (other.rule?.origin === "host" && !(elements[i]!.byHost && prop === "color"))) return null;
        const [a, b] = [won, other].map((s) => parseColour(fill(i, s.text) ?? ""));
        if (a && b && a.a === b.a && toHex(a) === toHex(b)) return null;
        const how =
          won.specificity === other.specificity ? "It comes after"
          : won.rule && Math.floor(won.specificity / LAYER) !== Math.floor(other.specificity / LAYER) && won.rule.layer !== other.rule?.layer ? "Its layer goes before"
          : "It weighs more than";
        return ` The ${prop === "color" ? "text colour" : "background"} comes from ${nameOfRule(won.rule)}. ${how} ${nameOfRule(other.rule)}, which sets another one.`;
      };
      for (let i = e; i >= 0; i = elements[i]!.parent) {
        const reason = lost(i, "color");
        if (reason) return reason;
        const set = text(i, "color");
        if (set === undefined ? OWN_INK.has(elements[i]!.tag) : set === null || !TAKES_OVER.test(set)) break;
      }
      return lost(on, "background-color") ?? "";
    };
    return { text, word, px, fontSize, bold, pair, because };
  };

  const drawing = elements.map((_, e) => up(e, (i) => elements[i]!.tag === "svg") >= 0);
  return { elements, matches, count, rules, up, inside, unsure, onScreens, repainted, cascade, read, drawing };
}
type PageReader = ReturnType<typeof pageReader>;

const nameOfRule = (rule: StyleRule | undefined): string =>
  !rule ? "the style attribute" : rule.origin === "host" ? `the site's own CSS (${rule.selector})` : `line ${rule.line} of the ${rule.origin === "shared" ? "shared " : ""}CSS (${rule.selector})`;

const nameOf = ({ tag, classes, within }: OutlineElement) => `<${tag}${classes[0] ? ` class="${classes.join(" ")}"` : ""}>${within === undefined ? "" : ` in the slot "${within}"`}`;

/** Keeps the first few findings of each kind. */
function collect(elements: readonly OutlineElement[]) {
  const findings: ReadingFinding[] = [];
  const report = (code: ReadingFinding["code"], e: number, params: IssueParams) => {
    if (findings.filter((f) => f.code === code).length < MAX_PER_CODE) findings.push({ code, params, line: elements[e]!.line, column: elements[e]!.column });
  };
  return { findings, report };
}

/** The ways this page can look: as it is served, in dark mode, and in each theme when its CSS asks for one. */
function momentsOf(rules: readonly StyleRule[], theme: Theme | undefined): Moment[] {
  const themed = rules.some((r) => r.themes);
  const themes = [theme, ...(themed ? (["light", "dark"] as const).filter((t) => t !== theme) : [])];
  const modes = rules.some((r) => r.dark) ? [false, true] : [false];
  return themes.flatMap((t) => modes.map((dark) => ({ theme: t, dark, where: `${themed && t ? ` in the ${t} theme` : ""}${dark ? " when the visitor uses dark mode" : ""}` })));
}

/** Reports text with too little contrast at these moments. `skip` says which text is left alone. */
function checkContrast(reader: PageReader, moments: readonly Moment[], report: ReturnType<typeof collect>["report"], skip: (e: number, moment: number, ratio: number, needed: number) => boolean) {
  const { elements, up, drawing, repainted } = reader;
  const seen = new Set<string>();
  moments.forEach((moment, m) => {
    const page = reader.read(reader.cascade(moment));
    elements.forEach((el, e) => {
      if (!el.text || drawing[e]) return;
      const found = page.pair(e);
      if (!found) return;
      const size = page.fontSize(e);
      const needed = size === null || size >= 24 || (size >= 18.66 && page.bold(e)) ? 3 : 4.5;
      const ratio = contrast(found.fg, found.bg);
      if (ratio >= needed || skip(e, m, ratio, needed)) return;
      // Colours that a size of the screen changes may never meet like this, so then nothing is refused.
      const certain = up(e, (i) => repainted.has(i) || i === found.on) === found.on && !repainted.has(found.on);
      const code = ratio < UNREADABLE && certain && up(e, (i) => elements[i]!.tag === "a" || elements[i]!.tag === "button") >= 0 ? "contrast-unreadable" : "contrast-low";
      const [text, background] = [toHex(found.fg), toHex(found.bg)];
      if (seen.has(code + text + background)) return;
      seen.add(code + text + background);
      report(code, e, { element: nameOf(el), text, background, where: moment.where, ratio: Math.floor(ratio * 100) / 100, needed, use: readable(found.fg, found.bg, needed), because: page.because(e, found.on) });
    });
  });
}

/**
 * Text in the slots, as the host draws it, that the page's colours make hard to read. What is no better with the host's
 * own styles alone is the host's to change. `drawn` is the outline with everything in the slots, and `hidden` says which
 * elements nobody sees.
 */
export function findHardToReadInSlots<TContext>(
  drawn: readonly OutlineElement[],
  host: StyleOutline,
  css: StyleOutline,
  spec: PageSpec<TContext>,
  scopeClass: string,
  inline: (style: string) => Map<string, StyleValue>,
  options: { theme?: Theme | undefined; hidden: ReadonlySet<number> },
): ReadingFinding[] {
  if (!drawn.some((el) => el.byHost && el.text)) return [];
  const reader = pageReader(drawn, css, spec, scopeClass, inline);
  const moments = momentsOf(reader.rules, options.theme);
  const bare = pageReader(drawn.map((el) => (el.byHost || el.style === undefined ? el : { ...el, style: undefined })), host, spec, scopeClass, inline);
  const alone = moments.map((moment) => bare.read(bare.cascade(moment)));
  const { findings, report } = collect(reader.elements);
  checkContrast(reader, moments, report, (e, moment, ratio, needed) => {
    if (!reader.elements[e]!.byHost || options.hidden.has(e)) return true;
    const own = alone[moment]!.pair(e);
    const before = own ? contrast(own.fg, own.bg) : needed;
    return before < needed && ratio >= before - 0.01;
  });
  return findings;
}

export function findHardToRead<TContext>(
  outline: readonly OutlineElement[],
  css: StyleOutline,
  spec: PageSpec<TContext>,
  scopeClass: string,
  inline: (style: string) => Map<string, StyleValue>,
  options: { theme?: Theme | undefined; hidden?: ReadonlySet<number> } = {},
): ReadingFinding[] {
  const reader = pageReader(outline, css, spec, scopeClass, inline);
  const { elements, matches, count, rules, up, inside, unsure, onScreens, cascade, read, drawing } = reader;
  const { findings, report } = collect(elements);
  const moments = momentsOf(rules, options.theme);
  checkContrast(reader, moments, report, (e) => options.hidden?.has(e) ?? false);

  const looks = cascade(moments[0]!);
  const page = read(looks);

  const tiny = new Set<number>();
  elements.forEach((el, e) => {
    if (!el.text || drawing[e] || onScreens[e]!.has("font-size") || up(e, (i) => /^su[bp]$/.test(elements[i]!.tag)) >= 0) return;
    const size = page.fontSize(e);
    if (size === null || size <= 1 || size >= TINY || tiny.has(size)) return;
    tiny.add(size);
    report("text-tiny", e, { element: nameOf(elements[e]!), size: Math.round(size * 10) / 10 });
  });

  // A focus ring that is taken away, and nothing that takes its place.
  const strip = (r: StyleRule) => {
    const none = (p: string) => /^(?:none|0(?:px)?)$|\bnone\b/i.test(r.declarations.get(p)?.text ?? "");
    return none("outline") || none("outline-style") || none("outline-width");
  };
  const own = rules.filter((r) => !r.pseudo && !r.states.includes("not"));
  for (const [at, rule] of own.entries()) {
    if (!strip(rule) || rule.states.some((s) => !BY_VISITOR.has(s))) continue;
    const hit = matches(rule);
    const instead = own.filter((r, i) => r.states.some((s) => FOCUS.has(s)) && !strip(r) && (SHOWS_FOCUS.some((p) => r.declarations.has(p)) || (r.declarations.has("outline") && (r.specificity > rule.specificity || (i > at && byWeight(r, rule)))))).map(matches);
    const e = elements.findIndex((el, i) => FOCUSABLE.has(el.tag) && hit[i] && !instead.some((m) => m[i] || up(i, (o) => m[o] === 1) >= 0));
    if (e < 0) continue;
    report("focus-invisible", e, { element: nameOf(elements[e]!), line: rule.line });
    break;
  }

  // Wider than a phone, with nothing around it that scrolls.
  const contained = (e: number) => up(e, (i) => i > 0 && ["overflow", "overflow-x"].some((p) => looks[i]!.get(p)?.value.words.some((w) => BLOCKS_WIDTH.has(w)))) >= 0;
  const wide = new Set<number>();
  const tooWide = (e: number, what: string, fix: string) => {
    if (up(e, (i) => wide.has(i)) >= 0) return;
    wide.add(e);
    report("wider-than-phone", e, { element: nameOf(elements[e]!), what, fix });
  };
  /** In vertical text a line runs down the page, and inline-size is a height. */
  const upright = (e: number) => /^(?:vertical|sideways)/.test(page.word(up(e, (i) => i === 0 || looks[i]!.has("writing-mode")), "writing-mode") ?? "");
  for (let e = 1; e < count; e++) {
    const el = elements[e]!;
    const { parent, tag } = el;
    if (drawing[parent] || contained(parent) || elements[parent]!.behaviour || up(e, (i) => page.word(i, "position") === "absolute") >= 0) continue;
    const changes = (...props: string[]) => props.some((p) => onScreens[e]!.has(p) || unsure[e]!.has(p));
    if (changes("display", "width", "inline-size", "block-size", "writing-mode", "min-width", "max-width")) continue;
    const size = (p: string) => page.px(e, page.text(e, p));
    const limit = page.text(e, "max-width");
    const limited = limit !== undefined && limit !== "none" && (size("max-width") ?? 0) < PHONE;
    const min = size("min-width");
    const inlineSize = upright(e) ? "block-size" : "inline-size";
    const width = size("width") ?? size(inlineSize);
    const sized = looks[e]!.has("width") || looks[e]!.has(inlineSize);
    if (min !== null && min >= PHONE) tooWide(e, `min-width is ${page.text(e, "min-width")}`, "Leave min-width out, or set it only in a @media (min-width: …) rule.");
    else if (width !== null && width >= PHONE && !limited && !/flex$/.test(page.word(parent, "display") ?? "")) tooWide(e, `its width is ${page.text(e, "width") ?? page.text(e, inlineSize)}`, "Add max-width: 100%.");
    else if (el.width !== undefined && el.width >= PHONE && !sized && !limited) tooWide(e, `its width attribute is ${el.width}`, `Add ${tag} { max-width: 100%; height: auto; } to the CSS.`);
    else if (!changes("grid-template-columns", "grid-template")) {
      const columns = page.text(e, "grid-template-columns");
      const least = columns ? leastWidth(columns, (t) => page.px(e, t)) : 0;
      if (least >= PHONE) tooWide(e, `its columns need at least ${Math.round(least)}px`, "Use repeat(auto-fit, minmax(min(100%, 16rem), 1fr)), or set the columns only in a @media (min-width: …) rule.");
    }
    // A block with vertical text grows sideways with every line, also when it could scroll.
    if (upright(e) && !upright(parent) && !changes("max-block-size", "height") && !["width", "max-width", "block-size", "max-block-size"].some((p) => looks[e]!.has(p))) {
      let length = 0;
      for (let i = e; i < count && inside(i, e); i++) length += elements[i]!.textLength ?? 0;
      const font = page.fontSize(e) ?? 16;
      const lines = Math.ceil((length * font) / Math.max(size("height") ?? size("inline-size") ?? SCREEN_HEIGHT, font));
      if (lines * font * 1.5 >= PHONE) tooWide(e, `its vertical text takes about ${Math.round(lines * font * 1.5)}px`, "Give it max-width: 100% and overflow-x: auto, so people can scroll to the rest.");
    }
    if (tag === "pre" && !upright(e) && (el.longestLine ?? 0) * MONO_CHARACTER > PHONE && !contained(e) && !changes("overflow", "overflow-x", "white-space") && !/wrap|break|line/.test((page.text(e, "white-space") ?? "").replace("nowrap", ""))
      && !elements.some((_, i) => i > e && inside(i, e) && ["overflow", "overflow-x"].some((p) => looks[i]!.has(p)))) tooWide(e, `its longest line has ${el.longestLine} characters`, "Add overflow-x: auto.");
  }
  return findings;
}

/** The least that these grid columns take, in px. A track that can shrink counts as nothing. */
function leastWidth(columns: string, px: (text: string) => number | null): number {
  const open = /repeat\(\s*(\d+|auto-fit|auto-fill)\s*,((?:[^()]|\((?:[^()]|\([^()]*\))*\))*)\)/g;
  const flat = columns.replace(open, (_, times: string, tracks: string) => ` ${Array(Math.min(Number(times) || 1, 1000)).fill(tracks).join(" ")} `);
  let total = 0;
  for (const track of flat.match(/[\w-]+\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)|[^\s()]+/g) ?? []) {
    const least = /^minmax\(\s*([^,()]+),/.exec(track)?.[1] ?? track;
    total += px(least.trim()) ?? 0;
  }
  return total;
}
