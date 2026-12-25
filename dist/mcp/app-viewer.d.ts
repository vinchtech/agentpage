import { type RenderPageResult } from "../render/index.js";
import type { PageSpec } from "../spec/index.js";
import { type DesignFields, type DesignHostAdapter, type DesignMcpTool } from "./tools.js";
export declare const MCP_APP_MIME = "text/html;profile=mcp-app";
export declare const MCP_APPS_PROTOCOL_VERSION = "2026-01-26";
export declare const DEFAULT_VIEW_TOOL_NAME = "render_design_view";
/** Versioned viewer URI: `ui://app/design-view.<deploy>.html`, so hosts never keep a stale cached viewer. */
export declare function previewViewerUri(baseUri: string, deployId?: string | null): string;
/** `_meta` for a model-facing tool that opens the viewer (current and older MCP Apps keys). */
export declare function toolUiMeta(resourceUri: string): Record<string, unknown>;
export interface ViewerCspOptions {
    /** Origins images, fonts and media load from (the host site, its image CDN). */
    resourceDomains?: readonly string[];
    /** Origins the viewer may fetch (the HTTP fallback's origin). */
    connectDomains?: readonly string[];
    /** Origins allowed in iframes (default: YouTube nocookie + Vimeo players). */
    frameDomains?: readonly string[];
    /**
     * For pages with 3D scenes: public address of the `js/scene/` folder, such as `https://your-app.example/js/scene/`.
     * Its origin may be framed, and the scenes' files fetched from `resourceDomains`. Without it, or in a chat app that
     * allows no frames, a scene shows its poster or label.
     */
    sceneBaseUrl?: string;
}
/** Resource `_meta` (CSP + display) for the viewer resource. */
export declare function previewViewerResourceMeta(options?: ViewerCspOptions & {
    prefersBorder?: boolean;
}): Record<string, unknown>;
/** The data the viewer renders (what the view tool and the HTTP fallback return). */
export interface ViewerPayload {
    status: "ok";
    kind: "live" | "preview";
    title?: string;
    url?: string;
    previewId?: string;
    publishedUrl?: string;
    expiresAt?: string;
    /** Full stylesheet for the shadow root (base + theme + fonts + author CSS). */
    css: string;
    /** Root element HTML (`<div class="<rootClass>">…</div>`), already sanitized. */
    bodyHtml: string;
    bundles: string[];
    /** The site's own behaviour prefix, when it has one: the bundles find the page's attributes by it. */
    prefix?: string;
}
/** Convert a render result into a viewer payload. */
export declare function viewerPayloadFromRender<TContext>(spec: PageSpec<TContext>, rendered: RenderPageResult, extra: Omit<ViewerPayload, "status" | "css" | "bodyHtml" | "bundles" | "prefix">): ViewerPayload;
export interface DesignViewToolOptions {
    name?: string;
    targetField?: string;
    /** Public URL of the live design (for the "open" button). */
    liveUrl?: (target: string, liveStoredUrl: string) => string;
    /** Viewer resource URI, for `_meta.ui.resourceUri` on the app-only tool. */
    resourceUri?: string;
}
/**
 * App-only tool (`_meta.ui.visibility: ["app"]`) the viewer calls to get a rendered live design or preview.
 * Uses the same adapter and renderer as the design tools, so the view matches the real page.
 */
export declare function createDesignViewTool<TContext, TCaller, TFields extends DesignFields = DesignFields>(spec: PageSpec<TContext>, adapter: DesignHostAdapter<TContext, TCaller, TFields>, options?: DesignViewToolOptions): DesignMcpTool<TCaller>;
export interface PreviewViewerLabels {
    loading: string;
    error: string;
    desktop: string;
    phone: string;
    fullscreen: string;
    exitFullscreen: string;
    open: string;
    preview: string;
    published: string;
    problems: string;
    copyLink: string;
    copied: string;
    copyByHand: string;
    approve: string;
    approveConfirm: string;
    publish: string;
    publishing: string;
    publishFailed: string;
    /** No answer came back, so the design may or may not be live. */
    publishUnknown: string;
    requestChanges: string;
    requestChangesPrompt: string;
    /** Start of the chat message sent for the person, before the page and what they wrote. */
    requestChangesMessage: string;
    send: string;
    sent: string;
    sendFailed: string;
    cancel: string;
    close: string;
}
export interface PreviewViewerOptions extends ViewerCspOptions {
    /** Document title and brand text in the bar. */
    title?: string;
    /** App-only render tool name (default `render_design_view`). */
    viewToolName?: string;
    /**
     * Publish tool name, such as `publish_design`: adds an Approve button to previews, which publishes the one on screen
     * after a second click, through the same checks as when the agent calls it. The tool must be callable from views
     * (`_meta.ui.visibility`, when set, includes "app"). Leave out for no button.
     */
    publishToolName?: string;
    /** Target argument name in the design tools (default `target`). */
    targetField?: string;
    /** Absolute URL of the public GET fallback (`?target=…&preview_id=…` returns a `ViewerPayload`). */
    httpFallbackUrl?: string;
    /** Phone frame width in px (default 390). */
    phoneWidth?: number;
    /** Extra CSS for the shell around the page (light DOM). */
    shellCss?: string;
    /** `@font-face` CSS for the document head (shadow roots ignore @font-face). */
    fontFaceCss?: string;
    /** Behaviour bundle sources to inline (e.g. the contents of dist/bundles/agentpage-core.js). */
    behaviourScripts?: readonly string[];
    /** UI strings. */
    labels?: Partial<PreviewViewerLabels>;
    /** `lang` of the viewer document (default "en"). */
    lang?: string;
}
/** Escape JS so it can sit inside an inline <script> without closing it. */
export declare function safeInlineScript(code: string): string;
/** JSON safe to embed inside an inline <script>. */
export declare function safeInlineJson(value: unknown): string;
/** Build the single-file viewer HTML (serve it as the `ui://` resource with `MCP_APP_MIME`). */
export declare function buildPreviewViewerHtml(options?: PreviewViewerOptions): string;
//# sourceMappingURL=app-viewer.d.ts.map