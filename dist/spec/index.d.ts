import type { z } from "zod";
import { type BehaviourBundle, type BehaviourContract, type BehaviourValueKind } from "../behaviours/manifest.js";
import { type BehaviourOptions } from "../behaviours/options.js";
export type IsolationMode = "shadow-dom" | "scoped-css";
export type Cardinality = {
    min?: number;
    max?: number;
};
export type SlotFallback = "none" | "above" | "below";
export type SlotInteractiveMode = "static" | "form" | "htmx";
export interface SlotDef<TContext = Record<string, unknown>> {
    /** Optional semantic custom element tag (e.g. "shop-product"). */
    tag?: string;
    /** Optional Zod schema validating the slot's attributes. */
    attrs?: z.ZodTypeAny;
    /** Required/allowed occurrence count, optionally derived from the page context. */
    cardinality?: Cardinality | ((ctx: TContext) => Cardinality);
    /**
     * When true, author CSS is barred from hiding, shrinking, or disabling pointer events on this slot, and it may not
     * stand inside a `hidden` element or the folded part of a closed `<details>`. `renderPage` with
     * `skipCardinalityChecks: false` (as preview and publish do) also refuses CSS that hides an element around it.
     * With `resolveSlots` it checks the HTML you draw in it too, against rules such as `a { visibility: hidden }`.
     * What you draw also stands above what is around it: its outermost elements get `data-ap-part`, and with that
     * `position: relative; z-index: 1`. Your own CSS wins from that. How large things are only a browser knows: see `lookAtPage`
     * in the adapter.
     */
    protected?: boolean;
    /** Classes the host draws in this slot, with or without a dot. CSS may not hide them, nor those in `styleHooks`. */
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
    /** Classes in the HTML you draw, for authors to style: `.shop-buy`, `shop-buy` or `.shop-buy button`. */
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
/** What `links.resolve` gets to know about a link besides its address. */
export interface LinkDetails {
    /** The other attributes of the `<a>`, checked and as they will be on the page, by name: `attrs["data-b-message"]`. Empty for the address that a behaviour uses. */
    readonly attrs: Readonly<Record<string, string>>;
    /** The behaviour attribute that the address is in, without its prefix, such as `share-url`. Left out for the `href` of an `<a>`. */
    readonly behaviour?: string;
}
export interface LinkPolicyConfig<TContext = Record<string, unknown>> {
    policy: "https-and-anchors" | "allowlist";
    /**
     * The host's own rule for links, asked about every http(s), `#anchor` and root-relative link before the policy above,
     * and about the address a share button shares. Use it for what only your app knows: which addresses are the same
     * place, a cap of its own, an attribute to write. It is asked once for each link, in their order, each time a page is
     * checked or drawn: keep a count in the context of that one time. `href` is what the author wrote, or the full address
     * when a browser reads something else in it (`https:/x.nl`, `/\x.nl`). Unsafe schemes never get here, and the answer is
     * checked too. A link resolved to a required anchor's address counts as that anchor. Say what the rule is in `description`.
     * `link` has the link's other attributes, so that a label of your own behaviour can go into what you write:
     * `(href, ctx, { attrs }) => href === "#contact" ? { href: "/contact", attrs: { "data-text": attrs["data-b-message"] ?? "" } } : undefined`.
     */
    resolve?: (href: string, ctx: TContext, link: LinkDetails) => LinkResolution;
    /** Your own link rules in plain words, for the design guide: what `resolve` refuses or changes. */
    description?: string;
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
    /** Open external links in a new tab with `target="_blank"` (default false: the same tab). */
    openExternalInNewTab?: boolean;
    /** Dynamic `rel` stamper for allowed external links. */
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
/** What the page uses a file for, so that one address can become a file of the right size for each. */
export interface MediaUse {
    /**
     * - `img`: the `src` of an `<img>`.
     * - `source`: a `<source>`, in a `<picture>` or in a player.
     * - `player`: the `src` of an `<audio>` or `<video>`.
     * - `poster`: the picture on a video or a 3D scene before it starts.
     * - `css`: a `url()` or `image-set()` in the CSS, a `style` attribute or an SVG.
     * - `behaviour`: an address in the attribute of a behaviour, such as the other image of `hover-swap`.
     * - `scene`: a file that a 3D scene loads.
     * - `head`: the image for shared links.
     */
    readonly use: "img" | "source" | "player" | "poster" | "css" | "behaviour" | "scene" | "head";
    /** With `behaviour`: the attribute that the address is in, without its prefix, such as `hover-swap`. */
    readonly behaviour?: string;
}
export type MediaValidationResult = {
    ok: true;
    resolvedSrc: string;
    /** Other sizes of an image, for `use: "img"` and `"source"`. On a `<source>` it takes the place of an address that the agent wrote on its own; with a list of sizes, the agent's own list stays. */
    srcset?: string;
} | {
    ok: false;
    reason?: string;
};
export interface MediaAssetRule<TContext = Record<string, unknown>> {
    max?: number;
    /** Says yes or no to one address, and which address to write. `use` says what the page uses it for. */
    validateSrc: (src: string, ctx: TContext, use: MediaUse) => MediaValidationResult;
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
        validateSrc?: (src: string, ctx: TContext, use: MediaUse) => MediaValidationResult;
        /**
         * With `"silent-loop"` every `<video>` gets `muted loop playsinline`, whatever the agent wrote, for a site that plays
         * its clips itself while they are in view. The guide says so. Without it the attributes are the agent's, and a video
         * without `controls` that no behaviour plays gets a warning.
         */
        attributes?: "silent-loop";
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
/**
 * 3D scenes: `<ap-scene>` holds real three.js code of the author's. It never runs in the page: a sandboxed frame without
 * an origin, cookies or network runs it, and gets only the files the rules here and in `media` accept. Needs the files
 * of `pagebyagent copy-assets --three` on the site.
 */
export interface ScenesConfig<TContext = Record<string, unknown>> {
    /** Scenes per page (default 3). Each one keeps the visitor's graphics card busy. */
    max?: number;
    /** Characters of code per scene (default 60000). The page's `html.maxBytes` counts it too. */
    maxCode?: number;
    /** Files per scene (default 40). */
    maxFiles?: number;
    /** Rule for models, environment maps and other data files (.glb, .hdr, .json). Images, audio and video follow `media`. */
    files?: MediaAssetRule<TContext>;
}
/** With `holds` and `replaces` the checks know what your own behaviour shows, opens or takes away. */
export interface CustomBehaviourDef extends BehaviourContract {
    name: string;
    childAttrs?: readonly string[];
    labelAttrs?: readonly string[];
    /** The most characters that a value of `labelAttrs` may have. A longer one is refused. Without it a label has room for 120, and what is longer is cut with a warning. */
    maxLabel?: number;
    description?: string;
    /** Optional pattern the attribute value must match (e.g. a lens tag); otherwise the attribute is refused. */
    valuePattern?: RegExp;
}
export interface CssConfig<TContext = Record<string, unknown>> {
    /**
     * Hooks mode: when this returns a list of class names, every class in a selector must be one of them, every
     * selector must start at one of them (or be `:host` / `:scope` on its own), ids are refused and the only
     * attribute selector is `[open]`. Use it for host-rendered templates whose classes are a documented API.
     */
    hooks?: (ctx: TContext) => readonly string[] | null | undefined;
    /**
     * Keep `!important` in the page's CSS (default false: it is taken out, with a warning). Only with `isolation: "shadow-dom"`,
     * where it cannot reach the site around the page. It is still taken out where it could keep a rule of yours or the
     * visitor's from working: in `:host` rules, `@keyframes` and layers named `ap-…`, with `revert-layer`, and on animations,
     * transitions and scroll-behavior. The checks on protected slots, hidden text and contrast follow it as browsers do.
     */
    allowImportant?: boolean;
    /** Allow `:has()` (default false). */
    allowHas?: boolean;
    /** Attribute names a selector may test (default: data-<behaviourPrefix>-*, the enabled behaviours' own state attributes such as data-revealed, aria-*, open, hidden, disabled, role, lang, dir). */
    attributeSelectorNames?: RegExp;
    /**
     * Allow quoted text in `content` (default false). When false, `content` takes only none/normal, the quote
     * keywords, an empty string and one counter()/counters() in a digit or bullet style, so a page can never draw
     * text (a fake badge, say) from CSS. Text that CSS draws is not in the page's `text` for review.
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
    /** Optional host variable prefix (e.g. "--shop-") whose unknown names are rejected when strictHostVariables is true. */
    hostVariablePrefix?: string;
}
export interface HtmlConfig {
    maxBytes?: number;
    maxElements?: number;
    maxDepth?: number;
    /** How much of the page's text goes into `searchText` (default 20,000 characters). `text`, for review, is always whole. */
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
    sceneTag?: string;
    slots?: Record<string, SlotDef<TContext>>;
    links: LinkPolicyConfig<TContext>;
    media: MediaConfig<TContext>;
    fonts?: FontsConfig;
    icons?: IconsConfig;
    /** 3D scenes with three.js (default: none). `true` for the defaults. */
    scenes?: boolean | ScenesConfig<TContext>;
    css?: CssConfig<TContext>;
    html?: HtmlConfig;
    /**
     * Let the agent write the page's title, description, sharing image and language (default false: your site has its own).
     * Store them with the design (`draft.head`), and put them in `<head>` with `renderHead()`.
     */
    head?: boolean;
}
export interface ResolvedPageSpec<TContext = Record<string, unknown>> {
    readonly name: string;
    readonly isolation: IsolationMode;
    readonly rootClass: string;
    readonly spareLinkSelectorClass?: string;
    readonly behaviourPrefix: string;
    readonly enabledBundles: readonly BehaviourBundle[];
    readonly enabledBehaviours: ReadonlySet<string>;
    readonly customBehaviours: ReadonlyMap<string, CustomBehaviourDef>;
    readonly allowedChildAttrs: ReadonlySet<string>;
    readonly allowedLabelAttrs: ReadonlySet<string>;
    /** The label attributes for which a behaviour says how long they may be (`maxLabel`). */
    readonly labelLimits: ReadonlyMap<string, number>;
    /** The child attributes that hold words or an address (`holds` of the enabled behaviours). */
    readonly childValues: ReadonlyMap<string, BehaviourValueKind>;
    /** The child attributes on parts that an enabled behaviour fills itself (`replaces`). */
    readonly replacedParts: ReadonlySet<string>;
    readonly head: boolean;
    readonly slotTag: string;
    readonly iconTag: string;
    readonly sceneTag: string;
    /** Null when the page may not have 3D scenes. */
    readonly scenes: (Required<Omit<ScenesConfig<TContext>, "files">> & Pick<ScenesConfig<TContext>, "files">) | null;
    readonly slots: Readonly<Record<string, SlotDef<TContext>>>;
    readonly slotTagToName: ReadonlyMap<string, string>;
    readonly protectedSlotNames: ReadonlySet<string>;
    readonly protectedSlotTags: ReadonlySet<string>;
    readonly protectedSlotClasses: ReadonlySet<string>;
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
/** The classes the host draws in this slot, as named in `protectedClasses` and `styleHooks`. */
export declare function slotClasses<TContext>(slot: SlotDef<TContext>): string[];
/** Whether this slot may only stand inside a template slot, for the given page. */
export declare function slotNeedsItem<TContext>(slot: SlotDef<TContext>, ctx: TContext): boolean;
/** What a behaviour holds and replaces, whether it is built in or the site's own. */
export declare function behaviourContract(spec: {
    customBehaviours: ReadonlyMap<string, CustomBehaviourDef>;
}, name: string): BehaviourContract & BehaviourOptions;
/** Whether the site takes files of this kind at all. */
export declare function takesKind<TContext>({ audio, video }: MediaConfig<TContext>, kind: BehaviourValueKind): boolean;
/** Check whether a font family is allowed by the spec's font configuration. */
export declare function isFontAllowed<TContext>(spec: PageSpec<TContext>, rawFamily: string): boolean;
/** What `media.video.attributes: "silent-loop"` writes on every `<video>`. */
export declare const SILENT_LOOP: readonly ["muted", "loop", "playsinline"];
/** Build a normalized, immutable `PageSpec` shared by sanitization, rendering, behaviours, and MCP guides. */
export declare function definePageSpec<TContext = Record<string, unknown>>(input: PageSpecInput<TContext>): PageSpec<TContext>;
//# sourceMappingURL=index.d.ts.map