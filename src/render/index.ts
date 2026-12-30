// SSR renderer for pagebyagent.
// Re-sanitizes HTML and CSS by default (defense in depth), resolves all slots in a single
// batched call, wraps HTMX-interactive slots inside `<div class="ap-slot-live" data-slot-live="true">`,
// tracks `placedSlots` + `omittedFallbackSlots`, and emits either a Declarative Shadow DOM host
// or separate scoped HTML + CSS for host apps that keep pages in their own document.
//
// Shadow-dom mode: the host resets every inherited property (`all:initial`) and contains paint, so
// nothing of the host page leaks in and nothing of the page can cover the host page. `@font-face`
// goes before the host, in the document: browsers ignore it inside a shadow root. A host with its
// own behaviour prefix names it on the host element (`data-agentpage-prefix`), so the shared
// runtime bundles find its attributes. `behaviourScripts` writes the script tags for `usedBundles`.
import type { PageBundle } from "../behaviours/manifest.js";
import { renderSvgIcon, type IconMap } from "../assets/icons.js";
import { createIssue, enMessage, formatIssues, type Issue, type IssueFormatter } from "../i18n/index.js";
import {
  escAttr,
  ITEM_HREF,
  sanitizeCss,
  sanitizeHtml,
  toPortableHtml,
  type DesignPart,
  type IconUse,
  type SceneUse,
  type SlotUse,
  type TocEntry,
} from "../sanitize/index.js";
import { escStyleText, hostOutline, inlineOutline } from "../sanitize/css.js";
import { findCovered } from "../sanitize/covered.js";
import { findDrawn, pageOutline } from "../sanitize/drawn.js";
import { isOnePiece, onePiece, ownPiece, readPage, type PageNode } from "../sanitize/parsed.js";
import { findPartRules } from "../sanitize/shown.js";
import { findFaded } from "../sanitize/faded.js";
import { findHidden, mergeOutlines, PART, shiftingLayers, type StyleOutline, type StyleValue } from "../sanitize/hidden.js";
import { findHardToRead, findHardToReadInSlots } from "../sanitize/legibility.js";
import { longestFor, TooLong } from "../sanitize/values.js";
import { KEPT, toKeep, toRead, TooMuchWork, Work } from "../sanitize/work.js";
import { sceneCss } from "../scene/styles.js";
import { parseDisclosure, type Disclosure } from "../standard/index.js";
import { DEFAULT_BEHAVIOUR_PREFIX } from "../behaviours/manifest.js";
import { isFontAllowed, resolveSlotCardinality, type PageSpec, type SlotFallback } from "../spec/index.js";
import type { PageHead } from "../edits/index.js";
import type { VideoEmbed } from "../sanitize/index.js";
import { cleanHead } from "./head.js";
import { liftCss, markClasses, markPart } from "./parts.js";

export { HEAD_LIMITS, renderHead, type RenderHeadOptions } from "./head.js";
export { contentSecurityPolicy, type PolicyAdditions } from "./policy.js";
export { liftCss, markPart } from "./parts.js";

export interface RenderPageInput {
  html: string | null | undefined;
  css?: string | null | undefined;
  /** Author CSS shared by several pages (a shop's or site's own style): sanitised like `css` and placed before it. */
  sharedCss?: string | null | undefined;
  fonts?: readonly string[];
  /** Optional host/theme CSS custom properties applied on `:host` (shadow-dom) or `.${scopeClass}` (scoped-css). */
  themeVars?: Readonly<Record<string, string>>;
  lang?: string;
  /** Title, description, sharing image and language from the agent; ignored unless the spec has `head`. */
  head?: PageHead;
  /** Who wrote the text; goes on the page's root as `ai-disclosure`. Leave it out when nobody said. */
  disclosure?: Disclosure;
  theme?: "light" | "dark";
}

export type SlotResolutionMap = Map<SlotUse, string> | Record<string, string>;

export interface SlotTools {
  /** Draws an icon the way the rest of the page does: pass it on to `renderTemplate`. */
  renderIcon: (icon: IconUse) => string;
}

export interface RenderPageOptions<TContext = Record<string, unknown>> {
  context?: TContext;
  /** Override root/scope class (scoped-css mode). */
  scopeClass?: string;
  /** Batched slot resolver invoked once per render with all validated slot uses. */
  resolveSlots?: (uses: readonly SlotUse[], ctx: TContext, tools: SlotTools) => Promise<SlotResolutionMap> | SlotResolutionMap;
  /** Trusted HTML for a slot with `fallback` that the author left out; it goes above or below the page, inside its root. */
  renderFallback?: (slotName: string, ctx: TContext) => string;
  /** Load the page's icons, templates included, once before it renders: `createIconLoader()` from `pagebyagent/assets`. */
  loadIcons?: (icons: readonly IconUse[]) => Promise<IconMap> | IconMap;
  /** Render an allowlisted icon use to safe SVG HTML yourself, instead of `loadIcons`. */
  renderIcon?: (icon: IconUse) => string;
  /** Generate trusted `@font-face` CSS for the used font families. */
  fontFaceCss?: (usedFonts: readonly string[]) => string;
  /** Platform-owned base stylesheet emitted before author CSS inside the shadow root. */
  baseCss?: string;
  /** On a page about one item: its address, for `<a href="{url}">` (`links.itemHref`). */
  itemHref?: string;
  /** Optional text redaction/transform pass (e.g. hiding names on an anonymous page). */
  transformText?: (text: string) => string;
  /** Optional locale formatter for diagnostic issues (e.g. `nlFormatter`). */
  formatter?: IssueFormatter;
  /** Defense-in-depth re-sanitization during render (default true). */
  reSanitize?: boolean;
  /**
   * Skip the checks that only matter before a page goes live: slot counts, required links, text or protected parts that
   * the page's CSS hides, and what is hard to read or use (default true, so a stored page always renders).
   */
  skipCardinalityChecks?: boolean;
}

export interface OmittedFallbackSlot {
  name: string;
  fallback: Exclude<SlotFallback, "none">;
}

export interface RenderPageResult {
  /** Final HTML fragment: the Shadow DOM host wrapper, or in scoped-css mode a box that keeps the page in its place. */
  html: string;
  /** Trusted `@font-face` CSS for the used fonts (shadow-dom mode places it in a `<style>` before the host). */
  fontCss: string;
  /** Sanitized stylesheet (without `<style>` tags). Useful for scoped-css hosts emitting `<style>` in `<head>`. */
  css: string;
  /** Inner body HTML with slots/icons expanded (no host wrapper). */
  bodyHtml: string;
  /** The page's root element with `bodyHtml` in it: what stands in the shadow root, and in the box in scoped-css mode. */
  rootHtml: string;
  /** Set of slot names present in the author HTML. */
  placedSlots: Set<string>;
  /** Optional slots declaring `fallback: "above" | "below"` that were omitted by the author. */
  omittedFallbackSlots: OmittedFallbackSlot[];
  usedBehaviours: string[];
  /** Bundles the page needs: those of its behaviours, and `core` when it links to a part of itself inside a shadow root. */
  usedBundles: PageBundle[];
  /** The page's 3D scenes with their code, for a host that reviews pages before they go live. */
  scenes: SceneUse[];
  usedFonts: string[];
  usedIcons: IconUse[];
  /** The checked title, description, sharing image (its final address) and language: for `renderHead()`. Empty unless the spec has `head`. */
  head: PageHead;
  /** Addresses of the images, audio and video of the page, from the HTML, the CSS and `head`. */
  media: string[];
  /** Addresses the page links to. */
  links: string[];
  videos: VideoEmbed[];
  /** All text of the page, with the title and description from `head` first: read this one when you review a page. */
  text: string;
  /** The same with only the first `html.maxText` characters of the page, for a search index. */
  searchText: string;
  toc: TocEntry[];
  portableHtml: string;
  errors: Issue[];
  warnings: Issue[];
  /** HTML-only errors (subset of `errors`). */
  htmlErrors: Issue[];
  /** CSS-only errors (subset of `errors`). */
  cssErrors: Issue[];
  /** Errors in the title, description, sharing image or language (subset of `errors`). */
  headErrors: Issue[];
}

/** Warnings about hidden text per page; the first ones are enough to act on. */
const MAX_HIDDEN_WARNINGS = 20;
/** How much the checks on a whole page may do together. Landing pages with a few protected parts and drawings of a thousand parts take less than a tenth of it, and a page that answers to many sizes of the screen and of a container up to a third. Several switches with several rules such as `[data-open]` that move things around protected parts can take all of it. It does not grow with the limits of a spec. */
const MOST_STEPS = 800_000;
/** How much they may keep at the same time, in words of about eight bytes: about 36 MB. Most pages keep less than a tenth of it. */
const MOST_KEPT = 4_500_000;
/** Errors about values that are too long, for the CSS and for the style attributes; the first ones are enough to act on. */
const MAX_LONG = 5;
/** The values in this that are longer than the checks read, with the line of each. */
const longIn = (set: ReadonlyMap<string, StyleValue>): { property: string; line: number }[] => [...set].flatMap(([property, { line }]) => (line === undefined ? [] : [{ property, line }]));
function longValues(sheets: readonly StyleOutline[]): { property: string; line: number }[] {
  // The selectors of a rule share its declarations.
  const sets = new Set(sheets.flatMap(({ rules, frames }) => [...rules.map((r) => r.declarations), ...[...frames.values()].flatMap((list) => list.flatMap(({ declarations, unsure }) => (unsure ? [declarations, unsure] : [declarations])))]));
  return [...sets].flatMap(longIn).slice(0, MAX_LONG);
}
/** Where a property gets a value from a variable: that is what became too long. */
const lineOf = (property: string, sheets: readonly StyleOutline[]): number =>
  sheets.flatMap(({ rules }) => rules).find(({ declarations }) => declarations.get(property)?.text?.includes("var("))?.line ?? 1;
/** What it takes to parse HTML, for each time that `toRead` counts it: to see if it is one piece, to read it, and to make one piece of it first. */
const PARSE = { check: 6, read: 10, settle: 20 };
/** The words of memory that an element of that HTML takes without its attributes, one that a check is about, a rule for one selector, a copy of that, and an error. */
const [NODE_KEPT, ELEMENT_KEPT, RULE_KEPT, COPY_KEPT, ERROR_KEPT] = [16, 100, 40, 20, 100];
const CUSTOM_PROP_NAME_RE = /^--[a-zA-Z_][a-zA-Z0-9_-]{0,47}$/;
const UNSAFE_THEME_VALUE_RE = /<\/style|javascript\s*:|vbscript\s*:|expression\s*\(|-moz-binding|behavior\s*:/i;

function serializeThemeVars(vars: Readonly<Record<string, string>> | undefined): string {
  if (!vars) return "";
  const decls: string[] = [];
  for (const [name, value] of Object.entries(vars)) {
    if (!CUSTOM_PROP_NAME_RE.test(name)) continue;
    if (value.length > 500 || UNSAFE_THEME_VALUE_RE.test(value)) continue;
    decls.push(`${name}:${value}`);
  }
  return decls.join(";");
}

/** Undefined when the host has no answer; an empty string is an answer too. */
function lookupSlotHtml(resolved: SlotResolutionMap, use: SlotUse, index: number): string | undefined {
  if (resolved instanceof Map) {
    return resolved.get(use);
  }
  return resolved[`${use.name}#${index}`] ?? resolved[use.name];
}

/** Whether the page links to a part of itself. */
function hasPageLinks(html: string): boolean {
  const ids = new Set(Array.from(html.matchAll(/\sid="([^"]+)"/g), (m) => m[1]));
  return ids.size > 0 && Array.from(html.matchAll(/\shref="#([^"]+)"/g)).some((m) => ids.has(m[1]));
}

const ITEM_HREF_ATTR = `href="${ITEM_HREF}"`;

/** Put an item's address in every `href="{url}"` of already sanitised HTML. */
export function fillItemHref(html: string, href: string): string {
  return html.split(ITEM_HREF_ATTR).join(`href="${escAttr(href)}"`);
}

export interface RenderTemplateOptions {
  /** Trusted HTML for a slot inside the template, for this item. */
  renderSlot: (use: SlotUse) => string;
  renderIcon?: (icon: IconUse) => string;
  /** This item's address, for `<a href="{url}">`. */
  itemHref?: string;
  /**
   * Attributes for the item's element, such as `{ "data-b-tags": …, "data-b-sort-values": … }` so filter and sort work
   * without the author writing them. They go on the template's root element; a template with several gets a `<div>`.
   */
  itemAttrs?: Readonly<Record<string, string>>;
}

const TAG_RE = /<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|[^">])*)>/g;
const VOID_TAGS = new Set(["area", "br", "col", "hr", "img", "input", "source", "track", "wbr"]);

/** Whether generated (balanced) HTML parts are exactly one element, with nothing beside it. */
function hasSingleRoot(template: readonly DesignPart[]): boolean {
  let depth = 0;
  let roots = 0;
  for (const p of template) {
    if (p.kind !== "html") {
      if (depth === 0) return false;
      continue;
    }
    let from = 0;
    for (const m of p.html.matchAll(TAG_RE)) {
      if (depth === 0 && p.html.slice(from, m.index).trim()) return false;
      from = m.index + m[0].length;
      if (m[1]) depth--;
      else {
        if (depth === 0) roots++;
        if (!VOID_TAGS.has(m[2]!.toLowerCase()) && !m[3]!.endsWith("/")) depth++;
      }
    }
    if (depth === 0 && p.html.slice(from).trim()) return false;
  }
  return roots === 1;
}

/** One copy of a template slot's inner HTML, filled for one item. Call it per item from `resolveSlots`. */
export function renderTemplate(template: readonly DesignPart[], options: RenderTemplateOptions): string {
  const html = ownPiece(
    template
      .map((p) => {
        if (p.kind === "icon") return options.renderIcon?.(p.icon) ?? "";
        if (p.kind === "slot") return p.slot.protected ? markPart(options.renderSlot(p.slot), p.slot.name) : options.renderSlot(p.slot);
        return options.itemHref === undefined ? p.html : fillItemHref(p.html, options.itemHref);
      })
      .join(""),
  );
  if (!options.itemAttrs) return html;
  const attrs = Object.entries(options.itemAttrs).map(([k, v]) => ` ${k}="${escAttr(v)}"`).join("");
  return hasSingleRoot(template) ? html.replace(/<[a-zA-Z][\w-]*/, (tag) => `${tag}${attrs}`) : `<div${attrs}>${html}</div>`;
}

/**
 * A slot that cannot stand where the author put it: what the host draws there ends an element around it, as a <button> does
 * with the <button> that it is in. `pieces` is the page's HTML, which is not one piece, `inside` has per slot the tags around it, from the outside in.
 */
function misplacedSlot(pieces: readonly string[], slots: readonly { at: number; inside: readonly string[] }[], work: Work): { slot: number; outer: string } | undefined {
  // HTML of the host that is broken by itself is no fault of the page.
  const whole = pieces.slice();
  for (const { at, inside } of slots) {
    work.spend(PARSE.check * toRead(whole[at]!));
    if (isOnePiece(whole[at]!, inside.at(-1))) continue;
    work.spend(PARSE.settle * toRead(whole[at]!));
    whole[at] = onePiece(whole[at]!);
  }
  const holds = (count: number) => {
    const left = new Set(slots.slice(count).map((s) => s.at));
    const html = whole.map((piece, i) => (left.has(i) ? "" : piece)).join("");
    work.spend(PARSE.check * toRead(html));
    return isOnePiece(html);
  };
  if (holds(slots.length)) return undefined;
  let [from, to] = [0, slots.length];
  while (to - from > 1) {
    const middle = (from + to) >> 1;
    if (holds(middle)) from = middle;
    else to = middle;
  }
  const { at, inside } = slots[from]!;
  const ends = (n: number) => {
    work.spend(PARSE.check * toRead(whole[at]!) + inside.length);
    return !isOnePiece(`${inside.slice(n).map((tag) => `<${tag}>`).join("")}${whole[at]}${inside.slice(n).map((tag) => `</${tag}>`).reverse().join("")}`);
  };
  let n = inside.length - 1;
  while (n > 0 && !ends(n)) n--;
  return { slot: from, outer: inside[n] ?? "div" };
}

/** Render a page into Declarative Shadow DOM or scoped CSS HTML using one batched slot lookup. */
export async function renderPage<TContext = Record<string, unknown>>(
  spec: PageSpec<TContext>,
  input: RenderPageInput,
  options: RenderPageOptions<TContext> = {},
): Promise<RenderPageResult> {
  const ctx = (options.context ?? {}) as TContext;
  const scopeClass = options.scopeClass ?? spec.rootClass;

  const h = sanitizeHtml(input.html, spec, {
    context: ctx,
    transformText: options.transformText,
    formatter: options.formatter,
    skipCardinalityChecks: options.skipCardinalityChecks ?? true,
  });

  const c = sanitizeCss(input.css, spec, {
    context: ctx,
    scopeClass,
    formatter: options.formatter,
  });

  const checked = cleanHead(input.head, spec, ctx, { checking: options.skipCardinalityChecks === false, transformText: options.transformText });
  const { head } = checked;
  const headErrors = formatIssues(checked.errors, options.formatter);
  h.warnings.push(...formatIssues(checked.warnings, options.formatter));

  // Its problems were reported when it was saved; here it is only cleaned.
  const shared = sanitizeCss(input.sharedCss, spec, { context: ctx, scopeClass, formatter: options.formatter });

  const loaded = options.loadIcons && !options.renderIcon && h.icons.length > 0 ? await options.loadIcons(h.icons) : undefined;
  const renderIcon =
    options.renderIcon ??
    ((icon: IconUse) => {
      const entry = loaded?.get(`${icon.set}:${icon.name}`);
      return entry ? renderSvgIcon(icon, entry) : "";
    });

  // Batch-resolve all slots once per render
  const resolved: SlotResolutionMap =
    h.slots.length > 0 && options.resolveSlots ? await options.resolveSlots(h.slots, ctx, { renderIcon }) : new Map();

  /** A slot that is on the page more than once often has the same HTML every time. */
  const known = new Map<string, string>();
  const marked = (name: string, html: string): string => {
    const key = `${name} ${html}`;
    let out = known.get(key);
    if (out === undefined) known.set(key, (out = spec.protectedSlotNames.has(name) ? markPart(html, name) : markClasses(html, spec.protectedSlotClasses)));
    return out;
  };
  const framed = (use: SlotUse, html: string): string => {
    if (spec.slots[use.name]?.interactive !== "htmx") return html;
    const cls = use.classes ? `ap-slot-live ${use.classes}` : "ap-slot-live";
    return `<div class="${escAttr(cls)}" data-slot-live="true"${use.id ? ` id="${escAttr(use.id)}"` : ""}>${html}</div>`;
  };
  const slotHtml = h.slots.map((use, i) => {
    const drawn = lookupSlotHtml(resolved, use, i);
    return drawn === undefined ? undefined : marked(use.name, framed(use, drawn));
  });

  const placedSlots = new Set(h.slots.map((use) => use.name));
  const omittedFallbackSlots: OmittedFallbackSlot[] = [];
  for (const [name, def] of Object.entries(spec.slots)) {
    if (def.fallback && def.fallback !== "none" && !placedSlots.has(name)) {
      omittedFallbackSlots.push({ name, fallback: def.fallback });
    }
  }
  // Nothing for one that the host draws outside the page.
  const outside = (side: OmittedFallbackSlot["fallback"]) =>
    omittedFallbackSlots.filter((s) => s.fallback === side).map(({ name }) => ({ name, html: marked(name, options.renderFallback?.(name, ctx) ?? "") })).filter((s) => s.html.trim());
  const [above, below] = [outside("above"), outside("below")];

  let slotCursor = 0;
  const pieces = h.parts.map((part) => {
    if (part.kind === "html") return options.itemHref === undefined ? part.html : fillItemHref(part.html, options.itemHref);
    if (part.kind === "icon") return renderIcon(part.icon);
    return slotHtml[slotCursor++] ?? framed(part.slot, "");
  });

  const lift = liftCss(spec.isolation === "scoped-css" ? scopeClass : undefined);
  const tooLong = (property: string, line: number, column: number): Issue[] => {
    const params = { property, max: longestFor(property) };
    return formatIssues([createIssue("css-value-too-long", line, column, enMessage("css-value-too-long", params), params)], options.formatter);
  };
  /** The check found that all of this is one closed piece. */
  let whole = false;
  const checkWhole = (work: Work): void => {
    // A page can have the same style attribute on many elements, and every check reads it.
    const styles = new Map<string, Map<string, StyleValue>>();
    const inline = (style: string, recent = false, important = false): Map<string, StyleValue> => {
      const key = `${recent} ${important} ${style}`;
      if (!styles.has(key)) styles.set(key, inlineOutline(style, recent, important));
      return styles.get(key)!;
    };
    const common = { ...shared.outline, rules: shared.outline.rules.map((r) => ({ ...r, origin: "shared" as const })) };
    const css = mergeOutlines(hostOutline(lift, spec.isolation), common, c.outline);
    // First of all, so that no check reads a value that is longer than it can be.
    const long = longValues([common, c.outline]);
    for (const { property, line } of long) c.errors.push(...tooLong(property, line, 1));
    const longStyles = h.outline.flatMap(({ style, line, column }) => (style ? [inline(style), inline(style, true), inline(style, false, true), inline(style, true, true)].flatMap((set) => longIn(set).map(({ property }) => tooLong(property, line, column))) : []));
    h.errors.push(...longStyles.slice(0, MAX_LONG).flat());
    if (long.length + longStyles.length > 0) return;
    const tagsAround = (el: number): string[] => (el < 0 ? [] : [...tagsAround(h.outline[el]!.parent), h.outline[el]!.tag]);
    const inTemplate = (el: number): boolean => el >= 0 && (h.outline[el]!.slot !== undefined || inTemplate(h.outline[el]!.parent));
    const places = h.outline.filter((el) => el.slot !== undefined && !inTemplate(el.parent));
    // What the host draws counts too: a page can have many slots.
    const written = pieces.join("");
    work.spend(PARSE.check * toRead(written));
    whole = isOnePiece(written);
    const misplaced = whole ? undefined : misplacedSlot(pieces, h.parts.flatMap((p, at) => (p.kind === "slot" ? [at] : [])).map((at, i) => ({ at, inside: tagsAround(places[i]!.parent) })), work);
    if (misplaced) {
      const { name, line, column } = h.slots[misplaced.slot]!;
      const params = { name, outer: misplaced.outer };
      h.errors.push(...formatIssues([createIssue("slot-misplaced", line, column, enMessage("slot-misplaced", params), params)], options.formatter));
    }
    const icons = h.parts.flatMap((p, i) => (p.kind === "icon" ? [Boolean(pieces[i]!.trim())] : []));
    const read = new Map<string, PageNode[]>();
    const nodesOf = (html: string): PageNode[] => {
      work.spend(toRead(html));
      const known = read.get(html);
      if (known) return known;
      work.spend((whole ? PARSE.read : PARSE.settle) * toRead(html));
      const nodes = readPage(html, spec.isolation === "shadow-dom");
      work.keepForAll(toKeep(html) + nodes.reduce((sum, { attrs }) => sum + NODE_KEPT + attrs.length * KEPT.object, 0));
      read.set(html, nodes);
      return nodes;
    };
    /** The elements that the browser makes of exactly this HTML. */
    const outlineWith = (show: Parameters<typeof pageOutline>[2]) => {
      const elements = pageOutline({ parts: h.parts, outline: h.outline, placed: slotHtml, icons, above, below }, spec, show, nodesOf);
      if (!elements && !h.errors.some((e) => e.code === "html-copied")) h.errors.push(...formatIssues([createIssue("html-copied", 1, 1, enMessage("html-copied"))], options.formatter));
      work.keepForAll((elements?.length ?? 0) * ELEMENT_KEPT);
      return elements ?? [];
    };
    // What a check keeps is only for itself, apart from what it says is for all of them.
    const page = outlineWith("slots");
    const filled = outlineWith("all");
    const hidden = work.apart(() => findHidden(page, css, scopeClass, spec.isolation, inline, work));
    const theme = serializeThemeVars(input.themeVars);
    const host = hostOutline(`${lift}${options.baseCss ?? ""}\n${spec.isolation === "shadow-dom" ? ":host" : `.${scopeClass}`}{${theme}}`, spec.isolation);
    // The parts as the host draws them, or their placeholders when it does not draw them here.
    const drawn = outlineWith("parts");
    const all = mergeOutlines(host, common, c.outline);
    const shifting = spec.protectedSlotNames.size > 0 ? shiftingLayers(all, drawn, (el) => el.part !== undefined || (el.slot !== undefined && spec.protectedSlotNames.has(el.slot)), work) : null;
    if (shifting) {
      const { line, matters, ...params } = shifting;
      const code = matters ? "css-layer-order" : "css-layer-order-varies";
      (matters ? c.errors : c.warnings).push(...formatIssues([createIssue(code, line, 1, enMessage(code, params), params)], options.formatter));
    }
    // With layers, each of these lists and one for the parts has its own copy of a rule.
    work.keepForAll((common.rules.length + c.outline.rules.length) * (RULE_KEPT + (all.layers.length > 0 ? 3 * COPY_KEPT : 0)));
    for (const { code = "protected-slot-covered", layer, when, line, column } of work.apart(() => findCovered(drawn, all, spec, scopeClass, inline, work))) {
      const params = { layer, where: when ? ` ${when}` : "" };
      work.keepForAll(ERROR_KEPT);
      h.errors.push(...formatIssues([createIssue(code, line, column, enMessage(code, params), params)], options.formatter));
    }
    const known: { line: number; column: number; cssLine: number | undefined }[] = [];
    const refuse = (list: Issue[], code: "protected-slot-hidden" | "protected-slot-disabled" | "protected-slot-conditions" | "protected-slot-unsure" | "protected-slot-hover", line: number, column: number, reason: string) => {
      work.keepForAll(ERROR_KEPT);
      list.push(...formatIssues([createIssue(code, line, column, enMessage(code, { reason }), { reason })], options.formatter));
    };
    for (const { code, reason, line, column, inHtml, cssLine } of work.apart(() => findFaded(page, css, spec, scopeClass, inline, host, work))) {
      refuse(inHtml ? h.errors : c.errors, code ?? "protected-slot-hidden", line, column, reason);
      known.push({ line: inHtml ? line : -1, column, cssLine });
    }
    for (const { reason, line } of work.apart(() => findPartRules(css, spec, scopeClass, work))) {
      refuse(c.errors, "protected-slot-hidden", line, 1, reason);
      known.push({ line: -1, column: 1, cssLine: line });
    }
    const gone = known.map(({ line, column }) => ({ line, column }));
    for (const { code, reason, line, column, cssLine } of work.apart(() => findDrawn(drawn, host, [common, c.outline], spec, scopeClass, inline, work))) {
      if (code !== "protected-slot-hidden" || !known.some((k) => (k.line === line && k.column === column) || (cssLine !== undefined && k.cssLine === cssLine))) refuse(code === "protected-slot-unsure" || code === "protected-slot-hover" ? h.warnings : h.errors, code, line, column, reason);
      if (code === "protected-slot-hidden") gone.push({ line, column });
    }
    h.warnings.push(...formatIssues(hidden.slice(0, MAX_HIDDEN_WARNINGS).map(({ reason, line, column }) => createIssue("text-hidden", line, column, enMessage("text-hidden", { reason }), { reason })), options.formatter));
    // The host's own base styles count here too: they may already keep images within the page.
    const unseen = (list: readonly { element: number }[]) => new Set(list.map((f) => f.element));
    const reading = work.apart(() => findHardToRead(page, all, spec, scopeClass, inline, { theme: input.theme, hidden: unseen(hidden), work }));
    const hiddenInSlots = work.apart(() => findHidden(filled, all, scopeClass, spec.isolation, inline, work));
    const inSlots = work.apart(() => findHardToReadInSlots(filled, host, all, spec, scopeClass, inline, { theme: input.theme, hidden: unseen(hiddenInSlots), work }));
    // A part in the colour of its background was reported as hidden, and what the author wrote in a slot is in both.
    const reported = (f: (typeof inSlots)[number]) =>
      gone.some((k) => k.line === f.line && k.column === f.column) || reading.some((r) => r.code === f.code && r.params.text === f.params.text && r.params.background === f.params.background);
    reading.push(...inSlots.filter((f) => !reported(f)));
    for (const { code, params, line, column } of reading) {
      (code === "contrast-unreadable" ? h.errors : h.warnings).push(...formatIssues([createIssue(code, line, column, enMessage(code, params), params)], options.formatter));
    }
  };
  if (options.skipCardinalityChecks === false) {
    try {
      checkWhole(new Work(MOST_STEPS, MOST_KEPT));
    } catch (error) {
      if (!(error instanceof TooMuchWork)) throw error;
      // The checks stopped halfway, so nobody knows what this page hides.
      if (error instanceof TooLong) c.errors.push(...tooLong(error.property, lineOf(error.property, [c.outline, shared.outline]), 1));
      else c.errors.push(...formatIssues([createIssue("page-too-complex", 1, 1, enMessage("page-too-complex"))], options.formatter));
    }
  }

  h.slots.forEach(({ name }, i) => {
    const def = spec.slots[name];
    const checking = options.skipCardinalityChecks === false;
    // Checking a page without a resolver is fine: then the host draws the slots elsewhere.
    if (slotHtml[i] !== undefined || (checking && !options.resolveSlots)) return;
    // Refused only while checking, so a page that is already live keeps rendering.
    const needed = checking && def && (def.protected || (resolveSlotCardinality(def, ctx).min ?? 0) > 0);
    (needed ? h.errors : h.warnings).push(...formatIssues([createIssue("slot-not-drawn", 0, 0, enMessage("slot-not-drawn", { name }), { name })], options.formatter));
  });

  // Only now, because a slot may draw the place that a link goes to.
  if (options.skipCardinalityChecks === false && (h.slots.length === 0 || options.resolveSlots)) {
    const drawn = pieces.join("");
    const ids = new Set(h.missingAnchors.length > 0 ? Array.from(drawn.matchAll(/ id="([^"]*)"/g), (m) => m[1]) : []);
    // Each one once.
    const missing = h.missingAnchors.filter(({ id }) => !ids.has(escAttr(id)) && ids.add(escAttr(id)));
    h.warnings.push(...formatIssues(missing.slice(0, 5).map(({ id, line, column }) => createIssue("link-anchor-missing", line, column, enMessage("link-anchor-missing", { id }), { id })), options.formatter));
  }

  // Merge declared fonts + CSS-detected fonts (preserving order, deduped case-insensitively)
  const usedFonts: string[] = [];
  const seenFonts = new Set<string>();
  for (const f of [...(input.fonts ?? []), ...shared.usedFonts, ...c.usedFonts, ...h.usedFonts]) {
    const key = f.toLowerCase();
    if (!seenFonts.has(key)) {
      seenFonts.add(key);
      usedFonts.push(f);
    }
  }

  // Theme values go through the same CSS sanitizer as the author's CSS (no url() to elsewhere, no
  // unknown host variables), so a stored theme can never carry more than the page CSS may.
  const themeDecl = serializeThemeVars(input.themeVars);
  const themeRule = themeDecl
    ? sanitizeCss(`:host{${themeDecl}}`, spec, { context: ctx, scopeClass, formatter: options.formatter }).css
    : "";
  const fontCss = options.fontFaceCss && usedFonts.length > 0 ? options.fontFaceCss(usedFonts) : "";
  const sceneRules = h.scenes.length > 0 ? sceneCss(spec.behaviourPrefix) : "";
  const written = [...above.map((s) => s.html), ...pieces, ...below.map((s) => s.html)].join("");
  const bodyHtml = whole && above.length + below.length === 0 ? written : onePiece(written);
  const partRules = bodyHtml.includes(` ${PART}="`) ? lift : "";
  const fullCss = [partRules, options.baseCss ?? "", sceneRules, themeRule, fontCss, shared.css, c.css].filter(Boolean).join("\n");
  // In a shadow root the browser does not find `#part` itself; the runtime, in the core bundle, does.
  const usedBundles: PageBundle[] =
    spec.isolation === "shadow-dom" && !h.usedBundles.includes("core") && hasPageLinks(bodyHtml) ? ["core", ...h.usedBundles] : h.usedBundles;
  const lang = input.lang ?? head.lang;
  const langAttr = lang ? ` lang="${escAttr(lang)}"` : "";
  const themeAttr = input.theme === "dark" || input.theme === "light" ? ` data-theme="${input.theme}"` : "";
  // On the root itself, inside the shadow root: a disclosure does not pass from the host element into it.
  const disclosure = parseDisclosure(input.disclosure);
  const disclosureAttr = disclosure ? ` ai-disclosure="${disclosure}"` : "";
  const rootDiv = `<div class="${escAttr(scopeClass)}"${langAttr}${themeAttr}${disclosureAttr}>${bodyHtml}</div>`;

  let html: string;
  if (spec.isolation === "shadow-dom") {
    const partStyleTag = partRules ? `<style data-ap-parts>${partRules}</style>` : "";
    const baseStyleTag = options.baseCss ? `<style data-ap-base>${escStyleText(options.baseCss)}</style>` : "";
    const sceneStyleTag = sceneRules ? `<style data-ap-scene>${sceneRules}</style>` : "";
    const themeStyleTag = themeRule ? `<style data-ap-theme>${escStyleText(themeRule)}</style>` : "";
    const fontStyleTag = fontCss ? `<style data-ap-fonts>${escStyleText(fontCss)}</style>` : "";
    const prefixAttr = spec.behaviourPrefix !== DEFAULT_BEHAVIOUR_PREFIX ? ` data-agentpage-prefix="${escAttr(spec.behaviourPrefix)}"` : "";
    const sharedStyleTag = shared.css ? `<style data-ap-shared>${escStyleText(shared.css)}</style>` : "";
    const customStyleTag = c.css ? `<style data-ap-custom>${escStyleText(c.css)}</style>` : "";
    const bundlesAttr = usedBundles.length > 0 ? ` data-ap-bundles="${escAttr(usedBundles.join(","))}"` : "";
    html =
      fontStyleTag +
      `<div class="ap-host" data-agentpage="true"${prefixAttr}${bundlesAttr} style="all:initial;display:block;contain:paint;isolation:isolate;position:relative;z-index:0">` +
      `<template shadowrootmode="open">${partStyleTag}${baseStyleTag}${sceneStyleTag}${themeStyleTag}${sharedStyleTag}${customStyleTag}${rootDiv}</template>` +
      `</div>`;
  } else {
    // The page's own selectors only reach its root and what is in it, so no page can turn this box off.
    html = `<div style="contain:paint">${rootDiv}</div>`;
  }

  const withHead = (text: string) => [head.title, head.description, head.imageAlt, text].filter(Boolean).join("\n");
  return {
    html,
    fontCss,
    css: fullCss,
    bodyHtml,
    rootHtml: rootDiv,
    placedSlots,
    omittedFallbackSlots,
    usedBehaviours: h.usedBehaviours,
    usedBundles,
    scenes: h.scenes,
    usedFonts,
    usedIcons: h.icons,
    head,
    media: [...new Set([...h.media, ...shared.media, ...c.media, ...(head.image ? [head.image] : [])])],
    links: h.links,
    videos: h.videos,
    text: withHead(h.text),
    searchText: withHead(h.searchText),
    toc: h.toc,
    portableHtml: toPortableHtml(h.parts),
    errors: [...h.errors, ...c.errors, ...headErrors],
    warnings: [...h.warnings, ...c.warnings],
    htmlErrors: h.errors,
    cssErrors: c.errors,
    headErrors,
  };
}

export interface PageCheck extends RenderPageResult {
  /** Nothing in `errors`: the page may be saved and shown. */
  ok: boolean;
  /** Errors in `fonts` (subset of `errors`). */
  fontErrors: Issue[];
}

/**
 * Everything a page has to pass before it is saved: call it wherever a design comes in. The design tools use the same
 * one. Give it what the site draws the page with, so its slots (`resolveSlots`), base CSS, shared CSS and theme: a
 * protected part can only be judged as it will stand there. Checking HTML and CSS alone with `sanitizeHtml` and
 * `sanitizeCss` does not see what a wrapper or a layer does to it.
 */
export async function checkPage<TContext = Record<string, unknown>>(
  spec: PageSpec<TContext>,
  input: RenderPageInput,
  options: Omit<RenderPageOptions<TContext>, "skipCardinalityChecks"> = {},
): Promise<PageCheck> {
  const page = await renderPage(spec, input, { ...options, skipCardinalityChecks: false });
  const fonts = input.fonts ?? [];
  const wrong = fonts.flatMap((family, i) => (isFontAllowed(spec, family) ? [] : [createIssue("font-not-allowed", 0, i + 1, enMessage("font-not-allowed", { family }), { family })]));
  if (new Set(fonts.map((f) => f.toLowerCase())).size > spec.fonts.maxFonts) {
    wrong.push(createIssue("font-too-many", 0, 0, enMessage("font-too-many", { max: spec.fonts.maxFonts }), { max: spec.fonts.maxFonts }));
  }
  const fontErrors = formatIssues(wrong, options.formatter);
  const errors = [...page.errors, ...fontErrors];
  return { ...page, errors, fontErrors, ok: errors.length === 0 };
}

/**
 * Deferred `<script>` tags for the behaviour bundles a page uses, core first (it runs the others).
 * `basePath` is where the host serves `pagebyagent copy-assets` output's `js/` folder. None for no bundles.
 */
export function behaviourScripts(bundles: readonly PageBundle[], basePath = "/js"): string {
  if (!bundles.length) return "";
  const base = basePath.replace(/\/+$/, "");
  const order: PageBundle[] = ["core", ...bundles.filter((b) => b !== "core")];
  return order.map((b) => `<script src="${escAttr(`${base}/agentpage-${b}.js`)}" defer></script>`).join("\n");
}
