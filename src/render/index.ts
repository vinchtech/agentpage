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
import { hostOutline, inlineOutline } from "../sanitize/css.js";
import { findCovered } from "../sanitize/covered.js";
import { drawnOutline, findDrawn } from "../sanitize/drawn.js";
import { findFaded } from "../sanitize/faded.js";
import { findHidden, findPartRules, mergeOutlines } from "../sanitize/hidden.js";
import { findHardToRead, findHardToReadInSlots } from "../sanitize/legibility.js";
import { sceneCss } from "../scene/styles.js";
import { parseDisclosure, type Disclosure } from "../standard/index.js";
import { DEFAULT_BEHAVIOUR_PREFIX } from "../behaviours/manifest.js";
import { resolveSlotCardinality, type PageSpec, type SlotFallback } from "../spec/index.js";
import type { PageHead } from "../edits/index.js";
import type { VideoEmbed } from "../sanitize/index.js";
import { cleanHead } from "./head.js";

export { HEAD_LIMITS, renderHead, type RenderHeadOptions } from "./head.js";
export { contentSecurityPolicy, type PolicyAdditions } from "./policy.js";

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
  /** Final HTML fragment (Shadow DOM host wrapper in shadow-dom mode, or scoped container in scoped-css mode). */
  html: string;
  /** Trusted `@font-face` CSS for the used fonts (shadow-dom mode places it in a `<style>` before the host). */
  fontCss: string;
  /** Sanitized stylesheet (without `<style>` tags). Useful for scoped-css hosts emitting `<style>` in `<head>`. */
  css: string;
  /** Inner body HTML with slots/icons expanded (no host wrapper). */
  bodyHtml: string;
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
  /** The text of the page, with the title and description from `head` first. */
  text: string;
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
const CUSTOM_PROP_NAME_RE = /^--[a-zA-Z_][a-zA-Z0-9_-]{0,47}$/;
const UNSAFE_THEME_VALUE_RE = /<\/style|javascript\s*:|vbscript\s*:|expression\s*\(|-moz-binding|behavior\s*:/i;

function serializeThemeVars(vars: Readonly<Record<string, string>> | undefined): string {
  if (!vars) return "";
  const decls: string[] = [];
  for (const [name, value] of Object.entries(vars)) {
    if (!CUSTOM_PROP_NAME_RE.test(name)) continue;
    if (value.length > 500 || UNSAFE_THEME_VALUE_RE.test(value)) continue;
    decls.push(`${name}:${value.replace(/</g, String.raw`\3c `)}`);
  }
  return decls.join(";");
}

function escStyleTag(css: string): string {
  return css.replace(/<\/style/gi, String.raw`\3c /style`).replace(/</g, String.raw`\3c `);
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
  const html = template
    .map((p) => {
      if (p.kind === "icon") return options.renderIcon?.(p.icon) ?? "";
      if (p.kind === "slot") return options.renderSlot(p.slot);
      return options.itemHref === undefined ? p.html : fillItemHref(p.html, options.itemHref);
    })
    .join("");
  if (!options.itemAttrs) return html;
  const attrs = Object.entries(options.itemAttrs).map(([k, v]) => ` ${k}="${escAttr(v)}"`).join("");
  return hasSingleRoot(template) ? html.replace(/<[a-zA-Z][\w-]*/, (tag) => `${tag}${attrs}`) : `<div${attrs}>${html}</div>`;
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

  const framed = (use: SlotUse, html: string): string => {
    if (spec.slots[use.name]?.interactive !== "htmx") return html;
    const cls = use.classes ? `ap-slot-live ${use.classes}` : "ap-slot-live";
    return `<div class="${escAttr(cls)}" data-slot-live="true"${use.id ? ` id="${escAttr(use.id)}"` : ""}>${html}</div>`;
  };
  const slotHtml = h.slots.map((use, i) => {
    const drawn = lookupSlotHtml(resolved, use, i);
    return drawn === undefined ? undefined : framed(use, drawn);
  });

  const placedSlots = new Set(h.slots.map((use) => use.name));
  const omittedFallbackSlots: OmittedFallbackSlot[] = [];
  for (const [name, def] of Object.entries(spec.slots)) {
    if (def.fallback && def.fallback !== "none" && !placedSlots.has(name)) {
      omittedFallbackSlots.push({ name, fallback: def.fallback });
    }
  }
  const outside = (side: OmittedFallbackSlot["fallback"]) =>
    options.renderFallback ? omittedFallbackSlots.filter((s) => s.fallback === side).map(({ name }) => ({ name, html: options.renderFallback!(name, ctx) })) : [];
  const [above, below] = [outside("above"), outside("below")];

  if (options.skipCardinalityChecks === false) {
    const common = { ...shared.outline, rules: shared.outline.rules.map((r) => ({ ...r, origin: "shared" as const })) };
    const css = mergeOutlines(common, c.outline);
    const found = findHidden(h.outline, css, spec, scopeClass, inlineOutline).map(({ kind, reason, line, column, cssLine, element }) => {
      const code = kind === "slot" ? "protected-slot-hidden" : "text-hidden";
      return { kind, element, line, column, cssLine, issue: createIssue(code, line, column, enMessage(code, { reason }), { reason }) };
    });
    const covered = findCovered(h.outline, css, spec, scopeClass, inlineOutline).map(({ layer, screens, line, column }) => {
      const params = { layer, where: screens ? " on some screens" : "" };
      return createIssue("protected-slot-covered", line, column, enMessage("protected-slot-covered", params), params);
    });
    h.errors.push(...formatIssues(covered, options.formatter));
    const theme = serializeThemeVars(input.themeVars);
    const host = hostOutline(`${options.baseCss ?? ""}\n${spec.isolation === "shadow-dom" ? ":host" : `.${scopeClass}`}{${theme}}`, spec.isolation);
    const known = found.filter((f) => f.kind === "slot").map(({ line, column, cssLine }) => ({ line, column, cssLine }));
    const hides = (list: Issue[], reason: string, line: number, column: number) =>
      list.push(...formatIssues([createIssue("protected-slot-hidden", line, column, enMessage("protected-slot-hidden", { reason }), { reason })], options.formatter));
    for (const { reason, line, column, inHtml, cssLine } of findFaded(h.outline, css, spec, scopeClass, inlineOutline, host)) {
      hides(inHtml ? h.errors : c.errors, reason, line, column);
      known.push({ line: inHtml ? line : -1, column, cssLine });
    }
    for (const { reason, line } of findPartRules(css, spec)) {
      hides(c.errors, reason, line, 1);
      known.push({ line: -1, column: 1, cssLine: line });
    }
    h.errors.push(...formatIssues(found.filter((f) => f.kind === "slot").map((f) => f.issue), options.formatter));
    // The same again on what the host draws, for what the placeholders of the slots do not show.
    const drawn = drawnOutline(h.outline, { placed: slotHtml, above, below }, spec);
    const gone = known.map(({ line, column }) => ({ line, column }));
    for (const { code, reason, line, column, cssLine } of findDrawn(drawn, host, [common, c.outline], spec, scopeClass, inlineOutline)) {
      if (code === "protected-slot-disabled") h.errors.push(...formatIssues([createIssue(code, line, column, enMessage(code))], options.formatter));
      else if (!known.some((k) => (k.line === line && k.column === column) || (cssLine !== undefined && k.cssLine === cssLine))) hides(h.errors, reason, line, column);
      if (code === "protected-slot-hidden") gone.push({ line, column });
    }
    h.warnings.push(...formatIssues(found.filter((f) => f.kind === "text").map((f) => f.issue).slice(0, MAX_HIDDEN_WARNINGS), options.formatter));
    // The host's own base styles count too: they may already keep images within the page.
    const all = mergeOutlines(host, common, c.outline);
    const unseen = (list: readonly { kind: string; element: number }[]) => new Set(list.filter((f) => f.kind === "text").map((f) => f.element));
    const reading = findHardToRead(h.outline, all, spec, scopeClass, inlineOutline, { theme: input.theme, hidden: unseen(found) });
    const filled = drawnOutline(h.outline, { placed: slotHtml, above, below }, spec, true);
    const inSlots = findHardToReadInSlots(filled, host, all, spec, scopeClass, inlineOutline, { theme: input.theme, hidden: unseen(findHidden(filled, all, spec, scopeClass, inlineOutline)) });
    // A part in the colour of its background was reported as hidden, and what the author wrote in a slot is in both.
    const told = (f: (typeof inSlots)[number]) =>
      gone.some((k) => k.line === f.line && k.column === f.column) || reading.some((r) => r.code === f.code && r.params.text === f.params.text && r.params.background === f.params.background);
    reading.push(...inSlots.filter((f) => !told(f)));
    for (const { code, params, line, column } of reading) {
      (code === "contrast-unreadable" ? h.errors : h.warnings).push(...formatIssues([createIssue(code, line, column, enMessage(code, params), params)], options.formatter));
    }
  }

  const bodyChunks: string[] = [];
  let slotCursor = 0;

  for (const part of h.parts) {
    if (part.kind === "html") {
      bodyChunks.push(options.itemHref === undefined ? part.html : fillItemHref(part.html, options.itemHref));
    } else if (part.kind === "icon") {
      bodyChunks.push(renderIcon(part.icon));
    } else {
      const use = part.slot;
      const idx = slotCursor++;
      const drawn = slotHtml[idx];
      const def = spec.slots[use.name];
      const checking = options.skipCardinalityChecks === false;
      // Checking a page without a resolver is fine: then the host draws the slots elsewhere.
      if (drawn === undefined && (options.resolveSlots || !checking)) {
        // Refused only while checking, so a page that is already live keeps rendering.
        const needed = checking && def && (def.protected || (resolveSlotCardinality(def, ctx).min ?? 0) > 0);
        (needed ? h.errors : h.warnings).push(...formatIssues([createIssue("slot-not-drawn", 0, 0, enMessage("slot-not-drawn", { name: use.name }), { name: use.name })], options.formatter));
      }
      bodyChunks.push(drawn ?? framed(use, ""));
    }
  }

  // Only now, because a slot may draw the place that a link goes to.
  if (options.skipCardinalityChecks === false && (h.slots.length === 0 || options.resolveSlots)) {
    const drawn = bodyChunks.join("");
    const missing = h.missingAnchors.filter(({ id }, i, all) => all.findIndex((a) => a.id === id) === i && !drawn.includes(` id="${escAttr(id)}"`));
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
  const fullCss = [options.baseCss ?? "", sceneRules, themeRule, fontCss, shared.css, c.css].filter(Boolean).join("\n");

  bodyChunks.unshift(...above.map((s) => s.html));
  bodyChunks.push(...below.map((s) => s.html));
  const bodyHtml = bodyChunks.join("");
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
    const baseStyleTag = options.baseCss ? `<style data-ap-base>${escStyleTag(options.baseCss)}</style>` : "";
    const sceneStyleTag = sceneRules ? `<style data-ap-scene>${sceneRules}</style>` : "";
    const themeStyleTag = themeRule ? `<style data-ap-theme>${escStyleTag(themeRule)}</style>` : "";
    const fontStyleTag = fontCss ? `<style data-ap-fonts>${escStyleTag(fontCss)}</style>` : "";
    const prefixAttr = spec.behaviourPrefix !== DEFAULT_BEHAVIOUR_PREFIX ? ` data-agentpage-prefix="${escAttr(spec.behaviourPrefix)}"` : "";
    const sharedStyleTag = shared.css ? `<style data-ap-shared>${escStyleTag(shared.css)}</style>` : "";
    const customStyleTag = c.css ? `<style data-ap-custom>${escStyleTag(c.css)}</style>` : "";
    const bundlesAttr = usedBundles.length > 0 ? ` data-ap-bundles="${escAttr(usedBundles.join(","))}"` : "";
    html =
      fontStyleTag +
      `<div class="ap-host" data-agentpage="true"${prefixAttr}${bundlesAttr} style="all:initial;display:block;contain:paint;isolation:isolate;position:relative;z-index:0">` +
      `<template shadowrootmode="open">${baseStyleTag}${sceneStyleTag}${themeStyleTag}${sharedStyleTag}${customStyleTag}${rootDiv}</template>` +
      `</div>`;
  } else {
    html = rootDiv;
  }

  return {
    html,
    fontCss,
    css: fullCss,
    bodyHtml,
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
    text: [head.title, head.description, head.imageAlt, h.text].filter(Boolean).join("\n"),
    toc: h.toc,
    portableHtml: toPortableHtml(h.parts),
    errors: [...h.errors, ...c.errors, ...headErrors],
    warnings: [...h.warnings, ...c.warnings],
    htmlErrors: h.errors,
    cssErrors: c.errors,
    headErrors,
  };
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
