import type { PageBundle } from "../behaviours/manifest.js";
import { type IconMap } from "../assets/icons.js";
import { type Issue, type IssueFormatter } from "../i18n/index.js";
import { type DesignPart, type IconUse, type SceneUse, type SlotUse, type TocEntry } from "../sanitize/index.js";
import { type Disclosure } from "../standard/index.js";
import { type PageSpec, type SlotFallback } from "../spec/index.js";
import type { PageHead } from "../edits/index.js";
import type { VideoEmbed } from "../sanitize/index.js";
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
/** Put an item's address in every `href="{url}"` of already sanitised HTML. */
export declare function fillItemHref(html: string, href: string): string;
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
/** One copy of a template slot's inner HTML, filled for one item. Call it per item from `resolveSlots`. */
export declare function renderTemplate(template: readonly DesignPart[], options: RenderTemplateOptions): string;
/** Render a page into Declarative Shadow DOM or scoped CSS HTML using one batched slot lookup. */
export declare function renderPage<TContext = Record<string, unknown>>(spec: PageSpec<TContext>, input: RenderPageInput, options?: RenderPageOptions<TContext>): Promise<RenderPageResult>;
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
export declare function checkPage<TContext = Record<string, unknown>>(spec: PageSpec<TContext>, input: RenderPageInput, options?: Omit<RenderPageOptions<TContext>, "skipCardinalityChecks">): Promise<PageCheck>;
/**
 * Deferred `<script>` tags for the behaviour bundles a page uses, core first (it runs the others).
 * `basePath` is where the host serves `pagebyagent copy-assets` output's `js/` folder. None for no bundles.
 */
export declare function behaviourScripts(bundles: readonly PageBundle[], basePath?: string): string;
//# sourceMappingURL=index.d.ts.map