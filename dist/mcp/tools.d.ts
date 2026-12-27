import { z } from "zod";
import { type DesignDraft } from "../edits/index.js";
import { type IssueFormatter } from "../i18n/index.js";
import type { UnseenPart } from "../look/index.js";
import { type RenderPageInput, type RenderPageOptions, type RenderPageResult } from "../render/index.js";
import type { PageSpec } from "../spec/index.js";
import { type DesignGuideOptions } from "./guide.js";
import { type DesignToolNames } from "./names.js";
export type DesignFields = Record<string, unknown>;
/** `images` only when the adapter has `listImages`. */
export type DesignOperation = "guide" | "get" | "preview" | "publish" | "remove" | "images" | "default";
/** Where a draft came from, so hooks can tell a straight promotion from new content. */
export type DraftSource = "full" | "from_preview" | "from_live" | "from_version";
export interface StoredLiveDesign<TFields extends DesignFields = DesignFields> {
    draft: DesignDraft<TFields>;
    url: string;
    updatedAt?: string;
}
export interface StoredPreviewDesign<TFields extends DesignFields = DesignFields> {
    id: string;
    /** The target this preview belongs to; promotion to another target is refused. */
    target: string;
    draft: DesignDraft<TFields>;
    url: string;
    expiresAt?: string;
    /** Live URL once published (the preview page redirects there). */
    publishedUrl?: string;
    /** Whether the preview passed `verifyChallenge` when it was made (default treated as true). */
    verified?: boolean;
    /** `meta.basedOn` from `savePreview`. Without it, publishing cannot tell that the live page changed in the meantime. */
    basedOn?: string;
}
/** An earlier version of a page: one that was live before the current one. */
export interface DesignVersion {
    id: string;
    /** When it went live, or when it was replaced; say which in your own docs. */
    updatedAt?: string;
    /** What tells it apart, for example "before the summer sale". */
    note?: string;
}
export interface ListQuery {
    /** Words the person used, to narrow the list. Hosts that cannot search ignore it. */
    query?: string;
    /** `nextCursor` of the page of results before this one. */
    cursor?: string;
}
export interface DesignPageEntry {
    target: string;
    title?: string;
    /** Address of the live page. */
    url?: string;
    /** Whether it has a live design. */
    live: boolean;
    updatedAt?: string;
}
export interface DesignImageEntry {
    /** What the agent writes in `<img src>`. */
    src: string;
    /** Where the image itself can be seen, when that is another address. */
    url?: string;
    /** What it shows. */
    alt?: string;
    width?: number;
    height?: number;
}
export type ResolveContextResult<TContext> = {
    ok: true;
    context: TContext;
} | {
    ok: false;
    status: "not_found" | "forbidden" | "unauthenticated";
    message?: string;
};
export interface ChallengeInput {
    token?: string;
    answer?: string;
}
export type ChallengeResult = {
    ok: true;
} | {
    ok: false;
    code: string;
    message: string;
};
export type ModerationResult = {
    ok: true;
    notes?: readonly string[];
} | {
    ok: false;
    reason: string;
    issues?: readonly unknown[];
};
export interface HookInfo {
    operation: DesignOperation;
    source: DraftSource;
    /** True when the draft is an unedited stored preview being promoted. */
    unedited: boolean;
    previewId?: string;
    /** Set when the site's owner makes a page that nobody has claimed (`siteOwner`). Store it, so you can tell these pages apart. */
    bySiteOwner?: true;
}
/** Lets whoever runs the site make pages for listings that nobody has claimed yet, with the same tools and checks as everyone. */
export interface SiteOwner<TContext, TCaller> {
    /**
     * Whether this caller runs the site: compare the account they signed in with to one from your settings. A setting that
     * is missing has to give `false`. Only `true` counts.
     */
    isOwner(caller: TCaller): Promise<boolean> | boolean;
    /**
     * The page's context when nobody has claimed it, and otherwise `null`. Look it up every time: it is asked for every call,
     * and once more right before a page goes live.
     */
    unclaimed(target: string, operation: DesignOperation): Promise<TContext | null> | TContext | null;
}
export interface SaveMeta extends HookInfo {
    verified: boolean;
    /** Which versions this draft builds on. Store it with a preview and give it back from `getPreview`. */
    basedOn?: string;
    /** Whether `lookAtPage` answered. `false`: no browser has looked at this page yet, so do that later. Left out when there was nothing to look at. */
    looked?: boolean;
    /** Why it did not. Log it: when the look always fails, every page goes live without one. */
    lookError?: unknown;
}
/** Callbacks each host implements; everything else is shared. */
export interface DesignHostAdapter<TContext = Record<string, unknown>, TCaller = unknown, TFields extends DesignFields = DesignFields> {
    /** Authenticate the caller and load the target's context (used for slots, links and media rules). */
    resolveContext(target: string, caller: TCaller, operation: DesignOperation): Promise<ResolveContextResult<TContext>> | ResolveContextResult<TContext>;
    /**
     * Asked only when `resolveContext` says `forbidden`, so that has to be its answer for a page that exists and isn't the
     * caller's. The right ends by itself when `unclaimed` no longer gives a context.
     */
    siteOwner?: SiteOwner<TContext, TCaller>;
    getLive(target: string, ctx: TContext): Promise<StoredLiveDesign<TFields> | null> | StoredLiveDesign<TFields> | null;
    saveLive(target: string, draft: DesignDraft<TFields>, rendered: RenderPageResult, ctx: TContext, meta: SaveMeta): Promise<{
        url: string;
    }> | {
        url: string;
    };
    removeLive?(target: string, ctx: TContext): Promise<boolean | void> | boolean | void;
    /**
     * For a site with a default page. Adds a tool that only gives a link: the default page goes live when the person opens it,
     * signed in, and presses the button there. Never turn it on here, or an agent can choose it by itself. Opening the link
     * changes nothing. `personSaid` is what the agent says they asked for: show it on that page.
     */
    askForDefault?(target: string, personSaid: string, ctx: TContext, info: {
        bySiteOwner?: true;
    }): Promise<{
        url: string;
        expiresAt?: string;
    }> | {
        url: string;
        expiresAt?: string;
    };
    getPreview(previewId: string, ctx: TContext): Promise<StoredPreviewDesign<TFields> | null> | StoredPreviewDesign<TFields> | null;
    savePreview(target: string, draft: DesignDraft<TFields>, rendered: RenderPageResult, ctx: TContext, meta: SaveMeta): Promise<{
        id: string;
        url: string;
        expiresAt?: string;
    }> | {
        id: string;
        url: string;
        expiresAt?: string;
    };
    /** Record that a preview was published so its open tab redirects to `liveUrl`. */
    markPreviewPublished?(previewId: string, liveUrl: string, ctx: TContext): Promise<void> | void;
    /** Reverse CAPTCHA / agent verification. Skipped when promoting an unedited, verified preview. */
    verifyChallenge?(input: ChallengeInput, ctx: TContext, info: HookInfo): Promise<ChallengeResult> | ChallengeResult;
    /**
     * Opens the page in a browser of your own right before it goes live (`openAt` from `pagebyagent/look`), and gives back what
     * `lookAtParts` says. Only for a page with protected parts. When it fails, or takes longer than 30 seconds, the page goes live
     * all the same, with `looked: false` and `lookError` in the `meta` of `saveLive`.
     */
    lookAtPage?(draft: DesignDraft<TFields>, rendered: RenderPageResult, ctx: TContext): Promise<readonly UnseenPart[]>;
    /**
     * Reads what the page says and shows before it goes live, with a model or a person: the other checks can't see a scam, an
     * insult or a copy of somebody else's page (H27 and R17 of the standard). `rendered` has its `text`, `links` and `media`.
     * When your reviewer doesn't answer, throw: then nothing goes live. Without this function pages go live unread, and
     * `createDesignMcpTools` logs a warning, unless you set `reviewedElsewhere`.
     */
    beforePublish?(draft: DesignDraft<TFields>, rendered: RenderPageResult, ctx: TContext, info: HookInfo): Promise<ModerationResult> | ModerationResult;
    /** Validate host-specific `fields`; return field-path -> message errors. */
    validateFields?(fields: TFields | undefined, ctx: TContext): Promise<Record<string, string>> | Record<string, string>;
    /** Earlier versions of a page, newest first, without the live one. Together with `getVersion` this lets people go back. */
    listVersions?(target: string, ctx: TContext): Promise<readonly DesignVersion[]> | readonly DesignVersion[];
    /** One of those versions as it was stored, or null when this page has no such version. */
    getVersion?(target: string, versionId: string, ctx: TContext): Promise<DesignDraft<TFields> | null> | DesignDraft<TFields> | null;
    /** The pages this caller may edit, and no others. For the site's owner that includes the pages nobody has claimed. */
    listPages?(caller: TCaller, query: ListQuery): Promise<{
        pages: readonly DesignPageEntry[];
        nextCursor?: string;
    } | Extract<ResolveContextResult<TContext>, {
        ok: false;
    }>> | {
        pages: readonly DesignPageEntry[];
        nextCursor?: string;
    } | Extract<ResolveContextResult<TContext>, {
        ok: false;
    }>;
    /** The images this page may use. */
    listImages?(target: string, query: ListQuery, ctx: TContext): Promise<{
        images: readonly DesignImageEntry[];
        nextCursor?: string;
    }> | {
        images: readonly DesignImageEntry[];
        nextCursor?: string;
    };
    /** Render options (slot resolver, icons, fonts, base CSS) for previews and publishing. */
    renderOptions?(ctx: TContext): Omit<RenderPageOptions<TContext>, "context">;
    /**
     * What your site draws the page with besides the design itself: CSS shared by its pages, theme values, light or dark,
     * and its language. Without it, the check and the preview in the chat see another page than your visitors.
     */
    renderInput?(ctx: TContext): Pick<RenderPageInput, "sharedCss" | "themeVars" | "theme" | "lang">;
}
/** Who may do this: whoever `resolveContext` lets in, or the site's owner on a page that nobody has claimed. */
export declare function resolveAccess<TContext, TCaller, TFields extends DesignFields>(adapter: DesignHostAdapter<TContext, TCaller, TFields>, target: string, caller: TCaller, operation: DesignOperation): Promise<ResolveContextResult<TContext> & {
    bySiteOwner?: true;
}>;
/** A design as the site draws it: for the check and for the preview in the chat. */
export declare function pageInput<TContext, TCaller, TFields extends DesignFields>(adapter: DesignHostAdapter<TContext, TCaller, TFields>, { html, css, fonts, head, disclosure }: DesignDraft<TFields>, ctx: TContext): RenderPageInput;
export interface CreateDesignMcpToolsOptions<TContext = Record<string, unknown>> {
    /** Override individual tool names. */
    toolNames?: Partial<DesignToolNames>;
    /** Prefix for default tool names (e.g. `listing_` -> `listing_preview_design`). */
    toolPrefix?: string;
    /** Name of the target argument (default `target`). */
    targetField?: string;
    /** Description of the target argument (e.g. "Listing id (lst_...) or slug"). */
    targetDescription?: string;
    /** Human noun for descriptions (default "page"). */
    noun?: string;
    /** Options passed to `buildDesignGuide`. */
    guide?: Omit<DesignGuideOptions<TContext>, "toolNames" | "toolPrefix" | "targetField" | "context">;
    /**
     * Schema for host `fields` (default: any JSON object). Everything that is saved goes through it, also fields changed
     * with edits or brought back from an earlier version, so it has to accept its own output.
     */
    fieldsSchema?: z.ZodTypeAny;
    /** Locale formatter for diagnostics. */
    formatter?: IssueFormatter;
    /** Accept challenge_token / challenge_answer arguments (default: when adapter.verifyChallenge exists). */
    challengeArgs?: boolean;
    /**
     * Pages are read in another place than `beforePublish`, such as when `saveLive` keeps them waiting for a person. Turns off
     * the warning that nobody reads them.
     */
    reviewedElsewhere?: boolean;
    /** Extra `_meta` per tool name (e.g. MCP App `ui.resourceUri` from `toolUiMeta`). */
    toolMeta?: Partial<Record<keyof DesignToolNames, Record<string, unknown>>>;
}
export interface ToolAnnotations {
    title?: string;
    readOnlyHint?: boolean;
    destructiveHint?: boolean;
    idempotentHint?: boolean;
    openWorldHint?: boolean;
}
export type DesignToolStatus = "ok" | "invalid" | "not_found" | "forbidden" | "unauthenticated" | "challenge_failed" | "blocked" | "try_again_later";
export interface DesignToolResult {
    status: DesignToolStatus;
    [key: string]: unknown;
}
export interface DesignMcpTool<TCaller = unknown> {
    /** Which standard tool this is (`view` for the app-only viewer tool). */
    key: keyof DesignToolNames | "view";
    name: string;
    title: string;
    description: string;
    annotations: ToolAnnotations;
    inputSchema: z.ZodObject<z.ZodRawShape>;
    _meta?: Record<string, unknown>;
    run(input: unknown, caller: TCaller): Promise<DesignToolResult>;
}
/** MCP `CallToolResult` shape (structural, no SDK import). */
export interface CallToolResultLike {
    content: {
        type: "text";
        text: string;
    }[];
    structuredContent?: Record<string, unknown>;
    isError?: boolean;
    [key: string]: unknown;
}
/** Convert a tool result to an MCP `CallToolResult`. */
export declare function toCallToolResult(result: DesignToolResult): CallToolResultLike;
/** Create the standard design tools for a spec and host adapter. */
export declare function createDesignMcpTools<TContext = Record<string, unknown>, TCaller = unknown, TFields extends DesignFields = DesignFields>(spec: PageSpec<TContext>, adapter: DesignHostAdapter<TContext, TCaller, TFields>, options?: CreateDesignMcpToolsOptions<TContext>): DesignMcpTool<TCaller>[];
/** Minimal structural MCP server interface (`@modelcontextprotocol/server` McpServer satisfies it). */
export interface McpServerLike {
    registerTool(name: string, config: {
        title?: string;
        description?: string;
        inputSchema?: unknown;
        annotations?: ToolAnnotations;
        _meta?: Record<string, unknown>;
    }, handler: (args: unknown, extra: unknown) => Promise<CallToolResultLike>): unknown;
}
/**
 * Register design tools on an MCP server. `getCaller(extra)` maps the request (auth info, session) to the caller
 * passed to the adapter. Unexpected errors become a short `try_again_later` result and go to `onError`.
 */
export declare function registerDesignMcpTools<TCaller>(server: McpServerLike, tools: readonly DesignMcpTool<TCaller>[], getCaller: (extra: unknown) => TCaller, onError?: (err: unknown, toolName: string) => void): void;
//# sourceMappingURL=tools.d.ts.map