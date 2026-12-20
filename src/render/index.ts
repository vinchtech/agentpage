// SSR renderer for AgentPage.
// Re-sanitizes HTML and CSS by default (defense in depth), resolves all slots in a single
// batched call, wraps HTMX-interactive slots inside `<div class="ap-slot-live" data-slot-live="true">`,
// tracks `placedSlots` + `omittedFallbackSlots`, and emits either a Declarative Shadow DOM host
// or separate scoped HTML + CSS for host apps like cmsfor.app.
import type { BehaviourBundle } from "../behaviours/manifest.js";
import type { Issue, IssueFormatter } from "../i18n/index.js";
import {
  escAttr,
  sanitizeCss,
  sanitizeHtml,
  toPortableHtml,
  type IconUse,
  type SlotUse,
  type TocEntry,
} from "../sanitize/index.js";
import type { PageSpec, SlotFallback } from "../spec/index.js";

export interface RenderPageInput {
  html: string | null | undefined;
  css?: string | null | undefined;
  fonts?: readonly string[];
  /** Optional host/theme CSS custom properties applied on `:host` (shadow-dom) or `.${scopeClass}` (scoped-css). */
  themeVars?: Readonly<Record<string, string>>;
  lang?: string;
  theme?: "light" | "dark";
}

export type SlotResolutionMap = Map<SlotUse, string> | Record<string, string>;

export interface RenderPageOptions<TContext = Record<string, unknown>> {
  context?: TContext;
  /** Override root/scope class (e.g. `c-site` vs `c-post` in scoped-css mode). */
  scopeClass?: string;
  /** Batched slot resolver invoked once per render with all validated slot uses. */
  resolveSlots?: (uses: readonly SlotUse[], ctx: TContext) => Promise<SlotResolutionMap> | SlotResolutionMap;
  /** Render an allowlisted icon use to safe SVG HTML. */
  renderIcon?: (icon: IconUse) => string;
  /** Generate trusted `@font-face` CSS for the used font families. */
  fontFaceCss?: (usedFonts: readonly string[]) => string;
  /** Platform-owned base stylesheet emitted before author CSS inside the shadow root. */
  baseCss?: string;
  /** Optional text redaction/transform pass (e.g. blind candidate redaction in Derivite). */
  transformText?: (text: string) => string;
  /** Optional locale formatter for diagnostic issues (e.g. `nlFormatter`). */
  formatter?: IssueFormatter;
  /** Defense-in-depth re-sanitization during render (default true). */
  reSanitize?: boolean;
  /** Skip slot cardinality checks during render (default true for graceful degradation). */
  skipCardinalityChecks?: boolean;
}

export interface OmittedFallbackSlot {
  name: string;
  fallback: Exclude<SlotFallback, "none">;
}

export interface RenderPageResult {
  /** Final HTML fragment (Shadow DOM host wrapper in shadow-dom mode, or scoped container in scoped-css mode). */
  html: string;
  /** Sanitized stylesheet (without `<style>` tags). Useful for scoped-css hosts emitting `<style>` in `<head>`. */
  css: string;
  /** Inner body HTML with slots/icons expanded (no host wrapper). */
  bodyHtml: string;
  /** Set of slot names present in the author HTML. */
  placedSlots: Set<string>;
  /** Optional slots declaring `fallback: "above" | "below"` that were omitted by the author. */
  omittedFallbackSlots: OmittedFallbackSlot[];
  usedBehaviours: string[];
  usedBundles: BehaviourBundle[];
  usedFonts: string[];
  usedIcons: IconUse[];
  text: string;
  toc: TocEntry[];
  portableHtml: string;
  errors: Issue[];
  warnings: Issue[];
  /** HTML-only errors (subset of `errors`). */
  htmlErrors: Issue[];
  /** CSS-only errors (subset of `errors`). */
  cssErrors: Issue[];
}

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

function lookupSlotHtml(resolved: SlotResolutionMap, use: SlotUse, index: number): string {
  if (resolved instanceof Map) {
    return resolved.get(use) ?? "";
  }
  return resolved[`${use.name}#${index}`] ?? resolved[use.name] ?? "";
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

  // Batch-resolve all slots once per render
  const resolved: SlotResolutionMap =
    h.slots.length > 0 && options.resolveSlots ? await options.resolveSlots(h.slots, ctx) : new Map();

  const placedSlots = new Set<string>();
  const bodyChunks: string[] = [];
  let slotCursor = 0;

  for (const part of h.parts) {
    if (part.kind === "html") {
      bodyChunks.push(part.html);
    } else if (part.kind === "icon") {
      bodyChunks.push(options.renderIcon ? options.renderIcon(part.icon) : "");
    } else {
      const use = part.slot;
      const idx = slotCursor++;
      placedSlots.add(use.name);
      const slotHtml = lookupSlotHtml(resolved, use, idx);
      const def = spec.slots[use.name];
      if (def?.interactive === "htmx") {
        const cls = use.classes ? `ap-slot-live ${use.classes}` : "ap-slot-live";
        const idAttr = use.id ? ` id="${escAttr(use.id)}"` : "";
        bodyChunks.push(`<div class="${escAttr(cls)}" data-slot-live="true"${idAttr}>${slotHtml}</div>`);
      } else {
        bodyChunks.push(slotHtml);
      }
    }
  }

  const omittedFallbackSlots: OmittedFallbackSlot[] = [];
  for (const [name, def] of Object.entries(spec.slots)) {
    if (def.fallback && def.fallback !== "none" && !placedSlots.has(name)) {
      omittedFallbackSlots.push({ name, fallback: def.fallback });
    }
  }

  // Merge declared fonts + CSS-detected fonts (preserving order, deduped case-insensitively)
  const usedFonts: string[] = [];
  const seenFonts = new Set<string>();
  for (const f of [...(input.fonts ?? []), ...c.usedFonts]) {
    const key = f.toLowerCase();
    if (!seenFonts.has(key)) {
      seenFonts.add(key);
      usedFonts.push(f);
    }
  }

  const themeDecl = serializeThemeVars(input.themeVars);
  const themeRule = themeDecl
    ? spec.isolation === "shadow-dom"
      ? `:host{${themeDecl}}`
      : `.${scopeClass}{${themeDecl}}`
    : "";
  const fontCss = options.fontFaceCss && usedFonts.length > 0 ? options.fontFaceCss(usedFonts) : "";
  const fullCss = [options.baseCss ?? "", themeRule, fontCss, c.css].filter(Boolean).join("\n");

  const bodyHtml = bodyChunks.join("");
  const langAttr = input.lang ? ` lang="${escAttr(input.lang)}"` : "";
  const themeAttr = input.theme === "dark" || input.theme === "light" ? ` data-theme="${input.theme}"` : "";
  const rootDiv = `<div class="${escAttr(scopeClass)}"${langAttr}${themeAttr}>${bodyHtml}</div>`;

  let html: string;
  if (spec.isolation === "shadow-dom") {
    const baseStyleTag = options.baseCss ? `<style data-ap-base>${escStyleTag(options.baseCss)}</style>` : "";
    const themeStyleTag = themeRule ? `<style data-ap-theme>${escStyleTag(themeRule)}</style>` : "";
    const fontStyleTag = fontCss ? `<style data-ap-fonts>${escStyleTag(fontCss)}</style>` : "";
    const customStyleTag = c.css ? `<style data-ap-custom>${escStyleTag(c.css)}</style>` : "";
    const bundlesAttr = h.usedBundles.length > 0 ? ` data-ap-bundles="${escAttr(h.usedBundles.join(","))}"` : "";
    html =
      `<div class="ap-host" data-agentpage="true"${bundlesAttr} style="contain:paint;isolation:isolate;position:relative;z-index:0">` +
      `<template shadowrootmode="open">${baseStyleTag}${themeStyleTag}${fontStyleTag}${customStyleTag}${rootDiv}</template>` +
      `</div>`;
  } else {
    html = rootDiv;
  }

  return {
    html,
    css: fullCss,
    bodyHtml,
    placedSlots,
    omittedFallbackSlots,
    usedBehaviours: h.usedBehaviours,
    usedBundles: h.usedBundles,
    usedFonts,
    usedIcons: h.icons,
    text: h.text,
    toc: h.toc,
    portableHtml: toPortableHtml(h.parts),
    errors: [...h.errors, ...c.errors],
    warnings: [...h.warnings, ...c.warnings],
    htmlErrors: h.errors,
    cssErrors: c.errors,
  };
}
