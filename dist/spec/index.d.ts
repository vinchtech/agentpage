import type { z } from "zod";
import { type BehaviourBundle } from "../behaviours/manifest.js";
export type IsolationMode = "shadow-dom" | "scoped-css";
export type Cardinality = {
    min?: number;
    max?: number;
};
export type SlotFallback = "none" | "above" | "below";
export type SlotInteractiveMode = "static" | "form" | "htmx";
export interface SlotDef<TContext = Record<string, unknown>> {
    /** Optional semantic custom element tag (e.g. "ship-vote", "c-product", "dv-timeline"). */
    tag?: string;
    /** Optional legacy attribute trigger (e.g. "data-g-buy"). */
    legacyAttr?: string;
    /** Optional Zod schema validating the slot's attributes. */
    attrs?: z.ZodTypeAny;
    /** Required/allowed occurrence count, optionally derived from the page context. */
    cardinality?: Cardinality | ((ctx: TContext) => Cardinality);
    /**
     * When true, author CSS is barred from hiding, shrinking, or disabling pointer events on this slot, and it may not
     * stand inside a `hidden` element or the folded part of a closed `<details>`. Hiding it by way of the elements
     * around it in CSS is not caught: that takes a look at the rendered page.
     */
    protected?: boolean;
    /** Classes rendered by the host for this slot that CSS anti-hiding also protects. */
    protectedClasses?: readonly string[];
    /** Optional auto-fallback placement when the author omits an optional inline slot. */
    fallback?: SlotFallback;
    /** Interaction model. "htmx" wraps server-rendered HTML in `<div data-slot-live="true">`. */
    interactive?: SlotInteractiveMode;
    /**
     * Template slot: the author's HTML inside the tag is kept (sanitised like the rest of the page) as `SlotUse.template`,
     * for the host to repeat once per item (a product, an event, …) with `renderTemplate`. Templates do not nest, and
     * only slots with `needsItem` may be placed inside one.
     */
    template?: boolean;
    /**
     * Shows part of one item, so it only works where there is one: inside a template slot. A function decides per page
     * whether that is required (return false on a page that is itself about one item, e.g. a product page).
     */
    needsItem?: boolean | ((ctx: TContext) => boolean);
    /** Human/LLM description for the MCP design guide. */
    description?: string;
    /** Documented CSS class hooks emitted by the host's slot renderer. */
    styleHooks?: readonly string[];
}
export interface RequiredAnchorDef<TContext = Record<string, unknown>> {
    /** Required in-page href (e.g. "#visit", "#contact"). */
    href: string;
    /** Minimum occurrences required (default 1). */
    min?: number;
    /** Optional URL rewriter (e.g. "#visit" -> canonical liveUrl). */
    rewriteTo?: (ctx: TContext) => string | null;
    /** Optional dynamic `rel` attribute stamper (e.g. "nofollow" / "sponsored" / "noopener"). */
    stampRel?: (ctx: TContext) => string;
    /**
     * An attribute on the link that carries a message for the host (e.g. "data-m-message": the text a contact form
     * starts with). It is read with the link, never written out, and reported in `anchors` on the result.
     */
    messageAttr?: string;
    /** Longest message kept (default 300 characters; whitespace is collapsed). */
    maxMessageLength?: number;
    /**
     * Rewrite one use of this anchor, knowing which use it is and its message. Returns the href and extra attributes
     * to write (names must be plain lowercase, never on*), or null to keep the anchor as written. Wins over rewriteTo.
     */
    rewrite?: (ctx: TContext, use: {
        index: number;
        message: string;
    }) => {
        href: string;
        attrs?: Record<string, string>;
    } | null;
}
/** What `links.resolve` answers for one link: write this, refuse it, or (undefined) leave it to the policy. */
export type LinkResolution = {
    /** The address to write: http(s), `#anchor` or a root-relative path. */
    href: string;
    /** `rel` to write (default: none). */
    rel?: string;
    /** Extra attributes to write; only plain `data-*` names (not `data-hx-*`). */
    attrs?: Record<string, string>;
} | {
    refuse: string;
} | undefined;
export interface LinkPolicyConfig<TContext = Record<string, unknown>> {
    policy: "https-and-anchors" | "single-destination" | "allowlist";
    /**
     * The host's own rule for links, asked about every http(s), `#anchor` and root-relative link before the policy above.
     * Use it for what only your app knows: which addresses are the same place, a cap of its own, an attribute to
     * write. `href` is what the author wrote. Unsafe schemes never get here, and the answer is checked too. An anchor
     * with a `messageAttr` keeps its own `rewrite`. A link resolved to a required anchor's address counts as that anchor.
     */
    resolve?: (href: string, ctx: TContext) => LinkResolution;
    /** Maximum distinct external links allowed (default 10 for https-and-anchors/allowlist). */
    maxExternal?: number;
    /** Allow root-relative paths like `/roles/123` (default false). */
    allowRelativePaths?: boolean;
    /**
     * Allow `<a href="{url}">` as the link to the current item: inside a template slot, and on pages for which this
     * returns true. The placeholder stays in the sanitised HTML; `renderTemplate` / `fillItemHref` put the address in.
     */
    itemHref?: boolean | ((ctx: TContext) => boolean);
    /** Allowed external hostnames (for "allowlist" policy). */
    allowedDomains?: readonly string[];
    /** Canonical external destination resolver for "single-destination" policy. */
    getCanonicalUrl?: (ctx: TContext) => string | null;
    /** Open external links in a new tab with `target="_blank"` (default false: the same tab). */
    openExternalInNewTab?: boolean;
    /** Dynamic `rel` stamper for allowed external links (e.g. Shippibility outbound rel policy). */
    stampExternalRel?: (ctx: TContext) => string;
    /** Required anchor links such as `#visit` or `#contact`. */
    requiredAnchors?: readonly RequiredAnchorDef<TContext>[];
    /** Refuse plain http:// links (default true; set false to accept http:// as well). */
    httpsOnly?: boolean;
    /** mailto: and tel: links: "refuse" (default, with `contactLinkHint` in the error) or "allow" (mailto only). */
    contactLinks?: "allow" | "refuse";
    /** What to say instead when a contact link is refused, e.g. 'Contact goes through <a href="#contact">.' */
    contactLinkHint?: string;
    /**
     * Point external links elsewhere, e.g. through the host's redirect page for click counting. The result's `links`
     * keeps the real address (for moderation and the link cap); only the written href changes.
     */
    rewriteExternal?: (href: string, ctx: TContext) => string;
}
export type MediaValidationResult = {
    ok: true;
    resolvedSrc: string;
    srcset?: string;
} | {
    ok: false;
    reason?: string;
};
export interface MediaAssetRule<TContext = Record<string, unknown>> {
    max?: number;
    validateSrc: (src: string, ctx: TContext) => MediaValidationResult;
}
export interface VideoEmbedRule<TContext = Record<string, unknown>> {
    youtube?: boolean;
    vimeo?: boolean;
    max?: number;
    /** Write each embed as a plain "▶ title" link to the video instead of a player (e.g. for e-mail or text views). */
    asLinks?: (ctx: TContext) => boolean;
    /** Class on those links (default "video-link"). */
    linkClass?: string;
    /** Warn when an embed has no title saying what it shows (default true). */
    warnMissingTitle?: boolean;
}
export interface MediaConfig<TContext = Record<string, unknown>> {
    /** `referrerPolicy` is written on every <img>, e.g. "no-referrer" for a private page showing images of other sites. */
    images: MediaAssetRule<TContext> & {
        referrerPolicy?: "no-referrer" | "origin" | "strict-origin";
    };
    audio?: MediaAssetRule<TContext>;
    video?: {
        maxUploaded?: number;
        validateSrc?: (src: string, ctx: TContext) => MediaValidationResult;
        embeds?: VideoEmbedRule<TContext>;
    };
}
export interface FontSpec {
    family: string;
    stack?: string;
    weights?: readonly (number | string)[];
}
export interface FontsConfig {
    /** Allowed lowercase or exact font family names. */
    allowedFamilies?: ReadonlySet<string>;
    /** Optional resolver returning metadata for an allowed font family. */
    resolveFamily?: (family: string) => FontSpec | null;
    /** Maximum distinct font families referenced in a page (default 8). */
    maxFonts?: number;
}
export interface IconsConfig {
    allowedSets?: ReadonlySet<string>;
    hasIcon?: (set: string, name: string) => boolean;
    maxIcons?: number;
}
export interface CustomBehaviourDef {
    name: string;
    childAttrs?: readonly string[];
    labelAttrs?: readonly string[];
    description?: string;
    /** Optional pattern the attribute value must match (e.g. a lens tag); otherwise the attribute is refused. */
    valuePattern?: RegExp;
}
export interface LegacyAliasesConfig {
    /** Legacy `data-<prefix>-*` prefixes accepted alongside canonical `data-b-*`. */
    behaviourPrefixes?: readonly string[];
    /** Legacy generic slot tags accepted alongside `slotTag` (e.g. `["mp-slot", "dv-slot", "s-slot"]`). */
    slotTags?: readonly string[];
    /** Legacy icon tags accepted alongside `iconTag` (e.g. `["m-icon", "mp-icon", "dv-icon", "s-icon", "c-icon"]`). */
    iconTags?: readonly string[];
    /** Keep the old unprefixed behaviour attributes (data-tab, data-filter-item, …) for pages written before prefixes. */
    plainDataAttributes?: boolean;
}
export interface CssConfig<TContext = Record<string, unknown>> {
    /**
     * Hooks mode: when this returns a list of class names, every class in a selector must be one of them, every
     * selector must start at one of them (or be `:host` / `:scope` on its own), ids are refused and the only
     * attribute selector is `[open]`. Use it for host-rendered templates whose classes are a documented API.
     */
    hooks?: (ctx: TContext) => readonly string[] | null | undefined;
    /** Allow `:has()` (default false). */
    allowHas?: boolean;
    /** Attribute names a selector may test (default: data-<behaviourPrefix>-*, aria-*, open, hidden, disabled, role, lang, dir). */
    attributeSelectorNames?: RegExp;
    /**
     * Allow quoted text in `content` (default false). When false, `content` takes only none/normal, the quote
     * keywords, an empty string and one counter()/counters() in a digit or bullet style, so a page can never draw
     * text (a fake badge, say) from CSS.
     */
    contentStrings?: boolean;
    /** Functions refused on top of the built-in allowlist, e.g. ["attr", "env"]. */
    refusedFunctions?: readonly string[];
    /** Allowed `position` keywords (default: static, relative, absolute, sticky and the global keywords; no sticky in hooks mode). */
    allowedPositions?: readonly string[];
    /**
     * Scoped-css mode: properties a rule for the page's root may not set, on top of the ones that would move, hide or
     * unclip it. For a host whose own lines are children of that root (a whole site's CSS scoped to its body).
     */
    rootRefusedProperties?: RegExp;
    /** Only allow url() / image-set() in image properties and custom properties (default true). */
    urlsOnlyInImageProperties?: boolean;
    allowContainerQueries?: boolean;
    allowInlineStyles?: boolean;
    allowedVariables?: readonly string[];
    maxBytes?: number;
    maxRules?: number;
    maxDeclarations?: number;
    zIndexLimit?: number;
    /** If true, only `allowedVariables` + author custom props are allowed; otherwise any valid `--*`. */
    strictHostVariables?: boolean;
    /** Optional host variable prefix (e.g. "--m-", "--dv-") whose unknown names are rejected when strictHostVariables is true. */
    hostVariablePrefix?: string;
}
export interface HtmlConfig {
    maxBytes?: number;
    maxElements?: number;
    maxDepth?: number;
    maxText?: number;
    maxAttributeLength?: number;
    maxPathLength?: number;
    maxBehaviours?: number;
    warnMissingH1?: boolean;
    /** Ids the host's own page uses around a scoped-css design (e.g. /^c-/): refused like an invalid id. */
    reservedIds?: RegExp;
}
export interface PageSpecInput<TContext = Record<string, unknown>> {
    name: string;
    isolation: IsolationMode;
    rootClass?: string;
    /** In scoped-css mode, spare bare `a` selectors from overriding this button class via `:where(:not(.<class>))`. */
    spareLinkSelectorClass?: string;
    behaviourPrefix?: string;
    enabledBundles?: readonly BehaviourBundle[];
    /** Explicit allowlist of canonical behaviour names; overrides `enabledBundles` if supplied. */
    enabledBehaviours?: readonly string[];
    /** App-specific plugin behaviours (e.g. `auction`, `add-to-cart`, `chart-hover`, `period`, `lens`). */
    customBehaviours?: readonly CustomBehaviourDef[];
    slotTag?: string;
    iconTag?: string;
    slots?: Record<string, SlotDef<TContext>>;
    legacyAliases?: LegacyAliasesConfig;
    links: LinkPolicyConfig<TContext>;
    media: MediaConfig<TContext>;
    fonts?: FontsConfig;
    icons?: IconsConfig;
    css?: CssConfig<TContext>;
    html?: HtmlConfig;
}
export interface ResolvedPageSpec<TContext = Record<string, unknown>> {
    readonly name: string;
    readonly isolation: IsolationMode;
    readonly rootClass: string;
    readonly spareLinkSelectorClass?: string;
    readonly behaviourPrefix: string;
    readonly allBehaviourPrefixes: readonly string[];
    readonly enabledBundles: readonly BehaviourBundle[];
    readonly enabledBehaviours: ReadonlySet<string>;
    readonly customBehaviours: ReadonlyMap<string, CustomBehaviourDef>;
    readonly allowedChildAttrs: ReadonlySet<string>;
    readonly allowedLabelAttrs: ReadonlySet<string>;
    readonly slotTag: string;
    readonly allSlotTags: ReadonlySet<string>;
    readonly iconTag: string;
    readonly allIconTags: ReadonlySet<string>;
    readonly slots: Readonly<Record<string, SlotDef<TContext>>>;
    readonly slotTagToName: ReadonlyMap<string, string>;
    readonly slotAttrToName: ReadonlyMap<string, string>;
    readonly protectedSlotNames: ReadonlySet<string>;
    readonly protectedSlotTags: ReadonlySet<string>;
    readonly protectedSlotClasses: ReadonlySet<string>;
    readonly legacyAliases: {
        readonly behaviourPrefixes: readonly string[];
        readonly slotTags: readonly string[];
        readonly iconTags: readonly string[];
        readonly plainDataAttributes: boolean;
    };
    readonly links: LinkPolicyConfig<TContext>;
    readonly media: MediaConfig<TContext>;
    readonly fonts: Required<Pick<FontsConfig, "maxFonts">> & Omit<FontsConfig, "maxFonts">;
    readonly icons: Required<Pick<IconsConfig, "maxIcons">> & Omit<IconsConfig, "maxIcons">;
    readonly css: Required<Pick<CssConfig<TContext>, "allowContainerQueries" | "allowInlineStyles" | "maxBytes" | "maxRules" | "maxDeclarations" | "zIndexLimit">> & Omit<CssConfig<TContext>, "allowContainerQueries" | "allowInlineStyles" | "maxBytes" | "maxRules" | "maxDeclarations" | "zIndexLimit">;
    readonly html: Required<Pick<HtmlConfig, "maxBytes" | "maxElements" | "maxDepth" | "maxText" | "maxAttributeLength" | "maxPathLength" | "maxBehaviours" | "warnMissingH1">> & Pick<HtmlConfig, "reservedIds">;
}
export type PageSpec<TContext = Record<string, unknown>> = ResolvedPageSpec<TContext>;
/** Resolve a slot's cardinality for the given render/validation context. */
export declare function resolveSlotCardinality<TContext>(slot: SlotDef<TContext>, ctx: TContext): Cardinality;
/** Whether this slot may only stand inside a template slot, for the given page. */
export declare function slotNeedsItem<TContext>(slot: SlotDef<TContext>, ctx: TContext): boolean;
/** Check whether a font family is allowed by the spec's font configuration. */
export declare function isFontAllowed<TContext>(spec: PageSpec<TContext>, rawFamily: string): boolean;
/** Build a normalized, immutable `PageSpec` shared by sanitization, rendering, behaviours, and MCP guides. */
export declare function definePageSpec<TContext = Record<string, unknown>>(input: PageSpecInput<TContext>): PageSpec<TContext>;
//# sourceMappingURL=index.d.ts.map