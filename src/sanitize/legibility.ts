// Finds what makes a page hard to read or use: low contrast, tiny text, a focus ring that was taken away, and content
// that is wider than a phone.
//
// Like the other checks it works from the elements and the CSS, without drawing the page. It only reports what is
// certain: text over an image or gradient, or a size from calc(), is left alone. Everything here is a warning, except a
// link or button that cannot be read at all.
import type { IssueParams } from "../i18n/index.js";
import type { PageSpec } from "../spec/index.js";
import { contrast, over, parseColour, readable, toHex, type Colour } from "./colours.js";
import { animatedBy, inlineLayers, isImportant, LAYER, NOTHING, pageElements, THEME_STATE, type Hits, type OutlineElement, type ReadStyle, type StyleOutline, type StyleRule, type StyleValue } from "./hidden.js";
import { variablesFor } from "./shown.js";
import { isTooMuchToRead, longestFor, readerFor, TooLong } from "./values.js";
import { KEPT, toKeep, toRead, TooMuchWork, Work } from "./work.js";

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

/** The ones in which variables are filled in. */
const FILLED = [
  "color", "background-color", "background-image", "font-size", "font-weight", "width", "min-width", "max-width", "inline-size", "block-size", "height", "grid-template-columns", "white-space",
] as const;
type Filled = (typeof FILLED)[number];
/** The variables that the text and the background of a page depend on. The other ones make no difference here. */
export const readingVariables = (sets: readonly ReadonlyMap<string, StyleValue>[], work: Work): ReadonlySet<string> => variablesFor(new Set([...FILLED, "background"]), sets, work);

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
const NO_FILL = /^(?:none|initial|unset)$/;
const INK_WORDS = /^(?:inherit|unset|currentcolor|initial)$/;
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
/** So many variables may be set to each other in a row. With more, the page is too much to check. */
const MOST_LINKS = 500;
/** A colour or a picture that lies behind more of them, and that cannot be worked out, counts as not set. What is under it is judged then. */
const FAR = 8;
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
  inline: ReadStyle,
  work: Work,
) {
  const { elements, matches: hits } = pageElements(outline, scopeClass, spec.isolation, work);
  const reader = readerFor(work);
  const count = elements.length;
  const rules = css.rules.filter((r) => !r.print && !r.starting && !r.recent && !r.pseudo?.startsWith("first"));

  const isRoot = ({ classes, tests }: StyleRule["parts"][number]) =>
    classes.includes(scopeClass) || (tests?.some((t) => !t.not && t.any.some((s) => s.length === 1 && s[0]!.classes.includes(scopeClass))) ?? false);
  /** Whether its theme tests are about the root. `.card:not([data-theme])` also holds for elements that have no theme. */
  const onRoot = (rule: StyleRule): boolean => (rule.themes ?? []).every((t) => !t.not || t.part < 0 || rule.host || isRoot(rule.parts[t.part]!));
  const inTheme = (rule: StyleRule, theme: Theme | undefined): boolean => (rule.themes ?? []).every((t) => (t.is === undefined ? theme !== undefined : t.is === theme) !== t.not);
  const themed = new Map<StyleRule, Hits>();
  const matches = (rule: StyleRule): Hits => {
    if (!rule.themes || rule.host) return hits(rule);
    const before = themed.get(rule);
    if (before) return before;
    work.keepForAll(KEPT.inMap);
    const found = hits({ ...rule, parts: rule.parts.map((p, i) => (rule.themes!.some((t) => t.part === i) ? { ...p, root: true } : p)) });
    themed.set(rule, found);
    return found;
  };

  const styles = elements.map((el) => (el.style ? inlineLayers(el.style, inline) : []));
  const inStyles = styles.flatMap((layers) => layers.map(([declarations]) => declarations));
  const used = readingVariables([...rules.map((r) => r.declarations), ...inStyles], work);
  /** A declaration as the ones that it sets. A page has the same one for many elements. */
  const parted = (prop: string, text: string): readonly [string, string][] => {
    if (prop !== "background") return [[prop, text]];
    return reader.text("background", text, (t) => (IMAGE.test(t) || /var\([^)]*\)\s*\S/i.test(t) ? [["background-color", "?"], ["background-image", "?"]] : [["background-color", /^none$/i.test(t) ? "transparent" : t], ["background-image", "none"]]));
  };
  const wanted = (declarations: ReadonlyMap<string, StyleValue>) => [...declarations].filter(([prop]) => !prop.startsWith("--") || used.has(prop));

  // Elements with the same rules and the same style attribute look alike, so those are worked out once.
  const kinds = new Uint32Array(count);
  let last = 0;
  /** Sets the elements that this gives something for apart from the ones like them until now, and keeps those with the same together. */
  const setApart = (some: readonly number[], of: (e: number) => boolean | string | undefined): void => {
    const found = new Map<number, Map<boolean | string | undefined, number>>();
    for (const e of some) {
      const own = of(e);
      const known = found.get(kinds[e]!) ?? found.set(kinds[e]!, new Map()).get(kinds[e]!)!;
      if (!known.has(own)) known.set(own, ++last);
      kinds[e] = known.get(own)!;
    }
  };
  // Rules with the same selector set the same elements apart.
  for (const hits of new Set(rules.map((rule) => { const hits = matches(rule); if (rule.origin !== "host") work.spend(0.1); return hits; }))) {
    if (hits === NOTHING) continue;
    work.spend(1 + hits.at.length / 15);
    setApart(hits.at, (e) => hits.maybe.has(e));
  }
  setApart(elements.flatMap((el, e) => (el.style ? [e] : [])), (e) => elements[e]!.style);
  const firstOf = new Map<number, number>();
  kinds.forEach((kind, e) => { if (!firstOf.has(kind)) firstOf.set(kind, e); });
  /** One element of each kind. */
  const firsts = [...firstOf.values()];
  const isFirst = new Uint8Array(count);
  for (const e of firsts) isFirst[e] = 1;
  const firstsIn = new Map<Hits, readonly number[]>();
  /** Those of them that a rule is for. */
  const firstsOf = (hits: Hits): readonly number[] => {
    let out = firstsIn.get(hits);
    if (!out) {
      work.spend(hits.at.length / 50);
      out = hits.at.filter((e) => isFirst[e]);
      work.keep(KEPT.inMap + KEPT.object + out.length * KEPT.item);
      firstsIn.set(hits, out);
    }
    return out;
  };
  /** What was worked out for those, for all elements. */
  const forAll = <T>(list: readonly T[]): T[] => elements.map((_, e) => list[firstOf.get(kinds[e]!)!]!);

  /** What each element is set to by the rules that hold, with `background` split into its colour and its image. */
  const cascade = ({ dark, theme }: Moment): Look[] => {
    const looks: Look[] = elements.map(() => new Map());
    const set = (e: number, prop: string, value: StyleValue, specificity: number, rule?: StyleRule) => {
      for (const [name, written] of parted(prop, value.text ?? "")) {
        const now = looks[e]!.get(name);
        const next: Setting = { text: written, value, specificity, ...(rule ? { rule } : {}) };
        const wins = !now || specificity >= now.specificity;
        const best = wins ? next : now;
        const second = [now?.beaten, wins ? now : next].reduce<Setting | undefined>((most, s) => (s && s.text !== best.text && (!most || s.specificity >= most.specificity) ? s : most), undefined);
        // Without the one that it had beaten itself, or every one there was would be kept.
        const beaten = second && ("beaten" in second ? { text: second.text, value: second.value, specificity: second.specificity, ...(second.rule ? { rule: second.rule } : {}) } : second);
        if (!now) work.keep(KEPT.inMap + 2 * KEPT.object);
        looks[e]!.set(name, { text: best.text, value: best.value, specificity: best.specificity, ...(best.rule ? { rule: best.rule } : {}), ...(beaten ? { beaten } : {}) });
      }
    };
    for (const rule of rules) {
      if (rule.pseudo || (rule.screen && !(dark && rule.dark)) || rule.states.some((s) => s !== THEME_STATE) || !onRoot(rule) || !inTheme(rule, theme)) continue;
      const hits = matches(rule);
      if (hits === NOTHING) continue;
      const list = wanted(rule.declarations);
      if (rule.origin !== "host") work.spend(1 + firstsOf(hits).length * list.length);
      for (const e of firstsOf(hits)) {
        if (hits.maybe.has(e)) continue;
        for (const [prop, value] of list) set(e, prop, value, rule.specificity, rule);
      }
    }
    for (const e of firsts) {
      for (const [declarations, specificity] of styles[e]!) {
        work.spend(declarations.size);
        for (const [prop, value] of declarations) set(e, prop, value, specificity);
      }
    }
    return forAll(looks);
  };

  const up = (e: number, test: (i: number) => boolean): number => {
    for (let i = e; i >= 0; i = elements[i]!.parent) {
      work.spend(0.1);
      if (test(i)) return i;
    }
    return -1;
  };
  const inside = (e: number, around: number) => up(e, (i) => i === around) >= 0;

  // What a state that is not the visitor's own, such as :nth-child or [open], may change, or a rule that depends on what
  // the site has around the page: not certain, so left alone.
  const unsureOf = elements.map(() => new Set<string>());
  // Nothing weaker changes what always has `!important`.
  const fixed = new Map<number, Map<string, number>>();
  const fix = (e: number, prop: string, weight: number) => {
    const own = fixed.get(e) ?? fixed.set(e, new Map()).get(e)!;
    if (weight >= (own.get(prop) ?? 0)) own.set(prop, weight);
  };
  for (const rule of rules) {
    if (!isImportant(rule.specificity) || rule.pseudo || rule.screen || rule.states.length > 0) continue;
    const { at, maybe } = matches(rule);
    work.spend(1 + at.length / 50);
    for (const e of at) if (isFirst[e] && !maybe.has(e)) for (const prop of rule.declarations.keys()) fix(e, prop, rule.specificity);
  }
  for (const e of firsts) for (const [declarations, weight] of styles[e]!) if (isImportant(weight)) for (const prop of declarations.keys()) fix(e, prop, weight);
  /** Whether a rule of this weight can still change a property of an element. */
  const canSet = (e: number, prop: string, weight: number): boolean => {
    const own = fixed.get(e);
    return !own || weight >= Math.max(own.get(prop) ?? 0, prop.startsWith("background-") ? (own.get("background") ?? 0) : 0);
  };
  /** A ::before or ::after that may lie behind the text. */
  const decoratedOf = new Set<number>();
  /** Set on some screens: a width that only large screens keep is no problem. */
  const onScreensOf = elements.map(() => new Set<string>());
  /** Elements that get other colours on some sizes of the screen. */
  const repaintedOf = new Set<number>();
  for (const rule of rules) {
    const doubtful = rule.states.some((s) => (s === THEME_STATE ? !onRoot(rule) : !BY_VISITOR.has(s)));
    const flat = (["height", "width"] as const).some((p) => { const n = rule.declarations.get(p)?.numbers[0]; return n?.unit === "px" && n.value <= 8; });
    const layer = rule.pseudo && !flat && ["background", "background-color", "background-image"].some((p) => rule.declarations.has(p));
    const hits = matches(rule);
    if (hits === NOTHING || (!doubtful && !layer && !rule.screen && !hits.maybe.size)) continue;
    for (const e of firstsOf(hits)) {
      if (layer) decoratedOf.add(e);
      if (rule.pseudo) continue;
      if (rule.origin !== "host") work.spend(rule.declarations.size);
      const before = unsureOf[e]!.size + onScreensOf[e]!.size;
      if (rule.screen && !rule.dark && rule.states.every((s) => s === THEME_STATE) && PAINTS.some((p) => rule.declarations.has(p) && canSet(e, p, rule.specificity))) repaintedOf.add(e);
      for (const prop of rule.declarations.keys()) {
        if (!canSet(e, prop, rule.specificity)) continue;
        if (doubtful || hits.maybe.has(e)) unsureOf[e]!.add(prop === "background" || prop === "background-image" ? "background-color" : prop);
        if (rule.screen) onScreensOf[e]!.add(prop);
      }
      work.keep((unsureOf[e]!.size + onScreensOf[e]!.size - before) * KEPT.inSet);
    }
  }
  const [unsure, onScreens] = [forAll(unsureOf), forAll(onScreensOf)];
  const [decorated, repainted] = [decoratedOf, repaintedOf].map((some) => new Set(elements.flatMap((_, e) => (some.has(firstOf.get(kinds[e]!)!) ? [e] : [])))) as [Set<number>, Set<number>];

  // With a colour scheme the browser may pick other colours of its own, so those are not known then.
  const schemes = [...rules.map((r) => r.declarations), ...inStyles].map((d) => d.get("color-scheme")?.text);
  const light = schemes.every((s) => s === undefined || LIGHT_SCHEME.test(s));
  const browser = (colour: Colour): Colour | null => (light ? colour : null);

  const read = (looks: readonly Look[]) => {
    /** Per element the nearest one, itself first, that says something about a variable. All of its text is filled in alike. */
    const scope: number[] = [];
    const setting = new Map<unknown, boolean>();
    /** Whether a variable is in it. Elements that look alike share theirs. */
    const setsVariable = (set: { keys(): Iterable<string>; size: number }): boolean => {
      let out = setting.get(set);
      if (out === undefined) {
        work.spend(set.size / 10);
        setting.set(set, (out = [...set.keys()].some((prop) => prop.startsWith("--"))));
      }
      return out;
    };
    elements.forEach(({ parent }, e) => {
      const own = used.size > 0 && (setsVariable(looks[e]!) || setsVariable(unsure[e]!));
      scope.push(own || parent < 0 ? e : scope[parent]!);
    });
    /** Null when a variable has no value here. `links` is how many of them lead to it, one after the other. */
    type Filling = { text: string; links: number } | null;
    const filled = new Map<number, Map<string, Filling>>();
    /** var() filled in; null when a variable has no value here. The host may set it, so its fallback says nothing. */
    const fill = (e: number, text: string): Filling => {
      if (!reader.text("var(", text, (t) => t.includes("var("), 0.3)) return { text, links: -1 };
      const place = scope[e]!;
      const known = filled.get(place) ?? filled.set(place, new Map()).get(place)!;
      let out = known.get(text);
      if (out === undefined) {
        out = filledAt(place, text);
        work.keep(toKeep(text) + toKeep(out?.text ?? "") + KEPT.inMap + KEPT.object);
        known.set(text, out);
      }
      return out;
    };
    /** The variables that are being filled in, one for the other. */
    const open = new Set<string>();
    const filledAt = (e: number, written: string): Filling => {
      let text = written;
      let links = -1;
      for (;;) {
        work.spend(3 * toRead(text));
        const m = /var\(\s*(--[\w-]+)\s*(?:,((?:[^()]|\([^()]*\))*))?\)/.exec(text);
        if (!m) return { text, links };
        const from = up(e, (i) => looks[i]!.has(m[1]!) || unsure[i]!.has(m[1]!));
        const key = `${from} ${m[1]}`;
        // In a circle none of them has a value.
        if (from < 0 || unsure[from]!.has(m[1]!) || open.has(key)) return null;
        if (open.size >= MOST_LINKS) throw new TooMuchWork();
        open.add(key);
        const value = fill(from, looks[from]!.get(m[1]!)!.text);
        open.delete(key);
        if (value === null) return null;
        if (text.length + value.text.length > longestFor("--")) throw new TooLong(m[1]!);
        text = text.slice(0, m.index) + value.text.trim() + text.slice(m.index + m[0].length);
        links = Math.max(links, 1 + value.links);
      }
    };
    const text = (e: number, prop: Filled): string | null | undefined => {
      const entry = looks[e]!.get(prop);
      if (unsure[e]!.has(prop)) return null;
      const whole = entry && fill(e, entry.text);
      // Without a value for its variable a declaration does not count.
      if (!whole) return undefined;
      if (whole.text.length > longestFor(prop) && prop !== "background-color") throw new TooLong(prop);
      const out = reader.lower(whole.text).trim();
      const known = () => (prop === "background-image" ? out === "none" : (prop === "color" ? INK_WORDS : NO_FILL).test(out) || colourOf(out) !== null);
      if (whole.links > FAR && (prop === "color" || prop === "background-color" || prop === "background-image") && !known()) return undefined;
      return out;
    };
    const word = (e: number, prop: string) => looks[e]!.get(prop)?.value.words[0]?.toLowerCase();
    const animates = (e: number, prop: string) =>
      !isImportant(looks[e]!.get(prop === "background" ? "background-color" : prop)?.specificity ?? 0) &&
      ["animation", "animation-name"].some((p) => animatedBy(looks[e]!.get(p)?.value, css, work).has(prop));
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

    /** Works it out once per element. */
    const once = <T>(of: (e: number) => T): ((e: number) => T) => { const known: T[] = []; return (e) => (e in known ? known[e]! : (known[e] = of(e))); };
    const colours = new Map<string, Colour | null>();
    const colourOf = (written: string): Colour | null => {
      if (!colours.has(written)) {
        work.spend(3 * toRead(written));
        // A picture in a variable is only read as far as this: what is behind it is not known.
        const picture = IMAGE.test(written);
        if (!picture && isTooMuchToRead(written)) throw new TooMuchWork();
        work.keep(toKeep(written) + KEPT.inMap + KEPT.object);
        colours.set(written, picture ? null : parseColour(written));
      }
      return colours.get(written)!;
    };
    /** The colour of text in this element; null when that is not certain. */
    const textColour = (e: number): Colour | null => (e < 0 ? (spec.isolation === "shadow-dom" ? browser(BLACK) : null) : ownColour(e));
    const ownColour = once((e): Colour | null => {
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
      return written === "initial" ? browser(BLACK) : colourOf(written);
    });
    /** The element's own background colour; null when that is not certain or when it is an image. */
    const ownBackground = once((e): Colour | null => {
      if (decorated.has(e) || animates(e, "background-color") || animates(e, "background")) return null;
      const image = text(e, "background-image");
      if (image === null || (image !== undefined && image !== "none")) return null;
      const written = text(e, "background-color");
      const { tag, behaviour } = elements[e]!;
      if (written === undefined) {
        if (tag === "button") return behaviour ? null : browser(BUTTON_GREY);
        return tag === "mark" ? browser(MARK_YELLOW) : tag === "dialog" ? browser(WHITE) : { ...BLACK, a: 0 };
      }
      return written === null ? null : NO_FILL.test(written) ? { ...BLACK, a: 0 } : colourOf(written);
    });

    /** Whether there is text in it or in anything inside it. */
    const speaks = elements.map((el) => el.text);
    for (let e = count - 1; e > 0; e--) if (speaks[e]) speaks[elements[e]!.parent] = true;
    const holds = once((i) => i === 0 || /^(?:relative|absolute|sticky)$/.test(word(i, "position") ?? "") || looks[i]!.has("transform"));
    // The boxes with pictures and empty elements in them that are placed freely: text near those may stand on them.
    const loose = new Set<number>();
    elements.forEach((el, e) => {
      const placed = word(e, "position") === "absolute" || looks[e]!.has("grid-area") || (looks[e]!.has("grid-row") && looks[e]!.has("grid-column"));
      const paints = MEDIA.has(el.tag) || el.slot !== undefined || looks[e]!.has("background-color") || looks[e]!.has("background-image");
      if (placed && paints && !speaks[e]) loose.add(word(e, "position") === "absolute" ? up(el.parent, holds) : el.parent);
    });

    /** What an element does to the text in it and what is behind that: `ends` when it may lie over something else than its parent. */
    const veilOf = once((i): { ends: boolean; alpha: number } => {
      const shift = looks[i]!.get("margin-top")?.value.numbers[0] ?? looks[i]!.get("margin")?.value.numbers[0];
      const see = looks[i]!.get("opacity")?.value.numbers[0];
      return {
        ends: /^(?:absolute|sticky)$/.test(word(i, "position") ?? "") || looks[i]!.has("mix-blend-mode") || reader.text("repaints", looks[i]!.get("backdrop-filter")?.text ?? "", (t) => REPAINTS.test(t), 0.5) || (shift !== undefined && shift.value < 0),
        alpha: see && !elements[i]!.behaviour && !animates(i, "opacity") && !onScreens[i]!.has("opacity") ? (see.unit === "%" ? see.value / 100 : see.value) : 1,
      };
    });

    /** Text and what is behind it, both opaque, and the element that has that background; null when that is not certain. */
    const pair = (e: number): { fg: Colour; bg: Colour; on: number } | null => {
      let fg = textColour(e);
      if (!fg || looks[e]!.has("text-shadow")) return null;
      const veils: Colour[] = [];
      for (let i = e; i >= 0; i = elements[i]!.parent) {
        work.spend(0.2);
        const own = ownBackground(i);
        if (!own || loose.has(i)) return null;
        if (own.a > 0) veils.push(own);
        if (own.a >= 1) {
          let bg = veils.pop()!;
          while (veils.length) bg = over(veils.pop()!, bg);
          return { fg: over(fg, bg), bg, on: i };
        }
        const { ends, alpha } = veilOf(i);
        if (ends || alpha < 0.1 || (alpha < 1 && veils.length)) return null;
        if (alpha < 1) fg = { ...fg, a: fg.a * alpha };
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
        const [a, b] = [won, other].map((s) => colourOf(fill(i, s.text)?.text ?? ""));
        if (a && b && a.a === b.a && toHex(a) === toHex(b)) return null;
        const how =
          won.specificity === other.specificity ? "It comes after"
          : isImportant(won.specificity) !== isImportant(other.specificity) ? "With !important it goes before"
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

  /** Whether it is part of an <svg>. */
  const drawing: boolean[] = [];
  for (const { tag, parent } of elements) drawing.push(tag === "svg" || (parent >= 0 && drawing[parent]!));
  return { elements, matches, count, rules, up, inside, unsure, onScreens, repainted, cascade, read, drawing, work };
}
type PageReader = ReturnType<typeof pageReader>;

const nameOfRule = (rule: StyleRule | undefined): string =>
  !rule ? "the style attribute" : rule.origin === "host" ? `the site's own CSS (${rule.selector})` : `line ${rule.line} of the ${rule.origin === "shared" ? "shared " : ""}CSS (${rule.selector})`;

const nameOf = ({ tag, classes, within }: OutlineElement) => `<${tag}${classes[0] ? ` class="${classes.join(" ")}"` : ""}>${within === undefined ? "" : ` in the slot "${within}"`}`;

/** Keeps the first few findings of each kind. */
function collect(elements: readonly OutlineElement[]) {
  const findings: ReadingFinding[] = [];
  const full = (code: ReadingFinding["code"]) => findings.filter((f) => f.code === code).length >= MAX_PER_CODE;
  const report = (code: ReadingFinding["code"], e: number, params: IssueParams) => {
    if (!full(code)) findings.push({ code, params, line: elements[e]!.line, column: elements[e]!.column });
  };
  return { findings, report, full };
}

/** The ways this page can look: as it is served, in dark mode, and in each theme when its CSS asks for one. */
function momentsOf(rules: readonly StyleRule[], theme: Theme | undefined): Moment[] {
  const themed = rules.some((r) => r.themes);
  const themes = [theme, ...(themed ? (["light", "dark"] as const).filter((t) => t !== theme) : [])];
  const modes = rules.some((r) => r.dark) ? [false, true] : [false];
  return themes.flatMap((t) => modes.map((dark) => ({ theme: t, dark, where: `${themed && t ? ` in the ${t} theme` : ""}${dark ? " when the visitor uses dark mode" : ""}` })));
}

/** Reports text with too little contrast at these moments. `skip` says which text is left alone. */
function checkContrast(reader: PageReader, moments: readonly Moment[], { report, full }: ReturnType<typeof collect>, skip: (e: number, moment: number, ratio: number, needed: number) => boolean) {
  const { elements, up, drawing, repainted } = reader;
  const seen = new Set<string>();
  // What a page looks like at one moment is not kept for the next one.
  moments.forEach((moment, m) => reader.work.apart(() => {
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
      if (full(code)) return;
      const [text, background] = [toHex(found.fg), toHex(found.bg)];
      if (seen.has(code + text + background)) return;
      seen.add(code + text + background);
      report(code, e, { element: nameOf(el), text, background, where: moment.where, ratio: Math.floor(ratio * 100) / 100, needed, use: readable(found.fg, found.bg, needed), because: page.because(e, found.on) });
    });
  }));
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
  inline: ReadStyle,
  options: { theme?: Theme | undefined; hidden: ReadonlySet<number>; work?: Work },
): ReadingFinding[] {
  if (!drawn.some((el) => el.byHost && el.text)) return [];
  const { work = new Work() } = options;
  const reader = pageReader(drawn, css, spec, scopeClass, inline, work);
  const moments = momentsOf(reader.rules, options.theme);
  const bare = pageReader(drawn.map((el) => (el.byHost || el.style === undefined ? el : { ...el, style: undefined })), host, spec, scopeClass, inline, work);
  const alone = moments.map((moment) => bare.read(bare.cascade(moment)));
  const found = collect(reader.elements);
  checkContrast(reader, moments, found, (e, moment, ratio, needed) => {
    if (!reader.elements[e]!.byHost || options.hidden.has(e)) return true;
    const own = alone[moment]!.pair(e);
    const before = own ? contrast(own.fg, own.bg) : needed;
    return before < needed && ratio >= before - 0.01;
  });
  return found.findings;
}

export function findHardToRead<TContext>(
  outline: readonly OutlineElement[],
  css: StyleOutline,
  spec: PageSpec<TContext>,
  scopeClass: string,
  inline: ReadStyle,
  options: { theme?: Theme | undefined; hidden?: ReadonlySet<number>; work?: Work } = {},
): ReadingFinding[] {
  const { work = new Work() } = options;
  const reader = pageReader(outline, css, spec, scopeClass, inline, work);
  const { elements, matches, count, rules, up, inside, unsure, onScreens, cascade, read, drawing } = reader;
  const found = collect(elements);
  const { findings, report } = found;
  const moments = momentsOf(rules, options.theme);
  checkContrast(reader, moments, found, (e) => options.hidden?.has(e) ?? false);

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
  // Per element whether another rule shows the focus there or on something around it, and the strongest outline that does.
  const shows = new Uint8Array(count);
  const ring: { specificity: number; at: number }[] = [];
  for (const [at, rule] of own.entries()) {
    if (!rule.states.some((s) => FOCUS.has(s)) || strip(rule)) continue;
    const always = SHOWS_FOCUS.some((p) => rule.declarations.has(p));
    if (!always && !rule.declarations.has("outline")) continue;
    if (rule.origin !== "host") work.spend(count / 10);
    const reached = new Uint8Array(count);
    const { at: found, maybe } = matches(rule);
    for (const e of found) reached[e] = maybe.has(e) ? 2 : 1;
    for (let e = 0; e < count; e++) {
      if (e > 0 && reached[elements[e]!.parent] === 1) reached[e] = 1;
      if (!reached[e]) continue;
      if (always) shows[e] = 1;
      else if (!ring[e] || rule.specificity >= ring[e]!.specificity) ring[e] = { specificity: rule.specificity, at };
    }
  }
  for (const [at, rule] of own.entries()) {
    if (!strip(rule) || rule.states.some((s) => !BY_VISITOR.has(s))) continue;
    const { at: found } = matches(rule);
    work.spend(1 + found.length / 20);
    const e = found.find((i) => FOCUSABLE.has(elements[i]!.tag) && !shows[i] && !(ring[i] && (ring[i]!.specificity > rule.specificity || (ring[i]!.specificity === rule.specificity && ring[i]!.at > at))));
    if (e === undefined) continue;
    report("focus-invisible", e, { element: nameOf(elements[e]!), line: rule.line });
    break;
  }

  // Wider than a phone, with nothing around it that scrolls.
  const values = readerFor(work);
  const contained = (e: number) => up(e, (i) => i > 0 && ["overflow", "overflow-x"].some((p) => { const value = looks[i]!.get(p)?.value; return value !== undefined && values.value("blocks", value, ({ words }) => words.some((w) => BLOCKS_WIDTH.has(w))); })) >= 0;
  const wide = new Set<number>();
  /** Whether something inside it says how it scrolls. */
  const scrolls = elements.map((_, i) => ["overflow", "overflow-x"].some((p) => looks[i]!.has(p)));
  const scrollsInside = elements.map(() => false);
  for (let e = count - 1; e > 0; e--) if (scrolls[e] || scrollsInside[e]) scrollsInside[elements[e]!.parent] = true;
  const tooWide = (e: number, what: string, fix: string) => {
    if (up(e, (i) => wide.has(i)) >= 0) return;
    wide.add(e);
    report("wider-than-phone", e, { element: nameOf(elements[e]!), what, fix });
  };
  /** In vertical text a line runs down the page, and inline-size is a height. */
  const upright = (e: number) => /^(?:vertical|sideways)/.test(page.word(up(e, (i) => i === 0 || looks[i]!.has("writing-mode")), "writing-mode") ?? "");
  const columnLists = new Map<string, Tracks>();
  const tracksOf = (columns: string): Tracks => {
    if (!columnLists.has(columns)) {
      work.spend(3 * toRead(columns));
      work.keep(toKeep(columns) + KEPT.inMap + KEPT.object);
      columnLists.set(columns, readTracks(columns));
    }
    return columnLists.get(columns)!;
  };
  for (let e = 1; e < count; e++) {
    const el = elements[e]!;
    const { parent, tag } = el;
    if (drawing[parent] || contained(parent) || elements[parent]!.behaviour || up(e, (i) => page.word(i, "position") === "absolute") >= 0) continue;
    const changes = (...props: string[]) => props.some((p) => onScreens[e]!.has(p) || unsure[e]!.has(p));
    if (changes("display", "width", "inline-size", "block-size", "writing-mode", "min-width", "max-width")) continue;
    const size = (p: Filled) => page.px(e, page.text(e, p));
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
      const least = columns ? leastWidth(tracksOf(columns), page.fontSize(e)) : 0;
      if (least >= PHONE) tooWide(e, `its columns need at least ${Math.round(least)}px`, "Use repeat(auto-fit, minmax(min(100%, 16rem), 1fr)), or set the columns only in a @media (min-width: …) rule.");
    }
    // A block with vertical text grows sideways with every line, also when it could scroll.
    if (upright(e) && !upright(parent) && !changes("max-block-size", "height") && !["width", "max-width", "block-size", "max-block-size"].some((p) => looks[e]!.has(p))) {
      let length = 0;
      for (let i = e; i < count && inside(i, e); i++, work.spend(0.2)) length += elements[i]!.textLength ?? 0;
      const font = page.fontSize(e) ?? 16;
      const lines = Math.ceil((length * font) / Math.max(size("height") ?? size("inline-size") ?? SCREEN_HEIGHT, font));
      if (lines * font * 1.5 >= PHONE) tooWide(e, `its vertical text takes about ${Math.round(lines * font * 1.5)}px`, "Give it max-width: 100% and overflow-x: auto, so people can scroll to the rest.");
    }
    if (tag === "pre" && !upright(e) && (el.longestLine ?? 0) * MONO_CHARACTER > PHONE && !contained(e) && !changes("overflow", "overflow-x", "white-space") && !values.text("wraps", page.text(e, "white-space") ?? "", (t) => /wrap|break|line/.test(t.replace("nowrap", "")), 0.5) && !scrollsInside[e]) tooWide(e, `its longest line has ${el.longestLine} characters`, "Add overflow-x: auto.");
  }
  return findings;
}

/** What makes a background more than a colour. */
const IMAGE = /url\(|gradient\(|image/i;
/** The least that a list of grid columns takes, in px and in em. A track that can shrink counts as nothing. */
interface Tracks {
  px: number;
  em: number;
}
function readTracks(columns: string): Tracks {
  const sum: Tracks = { px: 0, em: 0 };
  const add = (list: string, times: number) => {
    for (const track of list.match(/[\w-]+\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)|[^\s()]+/g) ?? []) {
      const least = /^minmax\(\s*([^,()]+),/.exec(track)?.[1] ?? track;
      const [, n, unit = "none"] = /^([\d.]+)(px|rem|em|pt)?$/.exec(least.trim()) ?? [];
      if (n && unit !== "none") sum[unit === "em" ? "em" : "px"] += times * Number.parseFloat(n) * (unit === "rem" ? 16 : unit === "pt" ? 4 / 3 : 1);
    }
  };
  // A repeated list is read once: written out, it could be a thousand times as long.
  add(columns.replace(/repeat\(\s*(\d+|auto-fit|auto-fill)\s*,((?:[^()]|\((?:[^()]|\([^()]*\))*\))*)\)/g, (_, times: string, list: string) => {
    add(list, Math.min(Number(times) || 1, 1000));
    return " ";
  }), 1);
  return sum;
}
const leastWidth = ({ px, em }: Tracks, fontSize: number | null): number => px + em * (fontSize ?? 0);
