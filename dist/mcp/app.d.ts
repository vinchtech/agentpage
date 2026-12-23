import type { PageSpec } from "../spec/index.js";
import { type DesignViewToolOptions, type PreviewViewerOptions } from "./app-viewer.js";
import { type DesignSkill, type DesignSkillOptions } from "./skill.js";
import { type CreateDesignMcpToolsOptions, type DesignFields, type DesignHostAdapter, type DesignMcpTool, type McpServerLike } from "./tools.js";
export interface DesignMcpAppViewerOptions extends Omit<PreviewViewerOptions, "publishToolName" | "targetField" | "behaviourScripts"> {
    /** Address of the viewer, such as `ui://your-app/design-view.html`. */
    uri: string;
    /** Changes with every deploy: chat apps keep a viewer by its address. */
    deployId?: string | null;
    /** Show the Approve button (default true). */
    approve?: boolean;
    /** Sources of the behaviour bundles your spec enables, or a function that reads them when a chat app asks for the viewer. */
    behaviourScripts?: readonly string[] | (() => Promise<readonly string[]> | readonly string[]);
    /** Public URL of a live page (for "Open in browser" and "Copy link"), when it differs from the stored one. */
    liveUrl?: DesignViewToolOptions["liveUrl"];
    prefersBorder?: boolean;
}
export interface CreateDesignMcpAppOptions<TContext = Record<string, unknown>> extends CreateDesignMcpToolsOptions<TContext> {
    viewer: DesignMcpAppViewerOptions;
    /** Write a skill for the people who use these tools; see `buildDesignSkill`. The noun is the one of the tools. */
    skill?: Omit<DesignSkillOptions, "noun">;
}
export interface ViewerResourceResult {
    contents: {
        uri: string;
        mimeType: string;
        text: string;
        _meta: Record<string, unknown>;
    }[];
    [key: string]: unknown;
}
/** `McpServerLike` that also takes resources (`@modelcontextprotocol/server` McpServer satisfies it). */
export interface McpAppServerLike extends McpServerLike {
    registerResource(name: string, uri: string, config: {
        title?: string;
        mimeType?: string;
        _meta?: Record<string, unknown>;
    }, read: () => Promise<ViewerResourceResult>): unknown;
}
export interface DesignMcpApp<TCaller = unknown> {
    /** The design tools, and the tool the viewer loads pages with (`key: "view"`), which also answers `httpFallbackUrl`. */
    tools: DesignMcpTool<TCaller>[];
    viewer: {
        uri: string;
        mimeType: string;
        /** Resource `_meta`: allowed origins and permissions. */
        meta: Record<string, unknown>;
        html(): Promise<string>;
        /** Answer to `resources/read`. */
        read(): Promise<ViewerResourceResult>;
    };
    /** The skill, when you asked for one. Serve it with the MCP SDK's skills extension, and as a file on your site. */
    skill?: DesignSkill;
    /** Register the tools and the viewer on an MCP server. */
    register(server: McpAppServerLike, getCaller: (extra: unknown) => TCaller, onError?: (err: unknown, toolName: string) => void): void;
}
/** Create the design tools together with the viewer that shows previews and published pages in the chat. */
export declare function createDesignMcpApp<TContext = Record<string, unknown>, TCaller = unknown, TFields extends DesignFields = DesignFields>(spec: PageSpec<TContext>, adapter: DesignHostAdapter<TContext, TCaller, TFields>, options: CreateDesignMcpAppOptions<TContext>): DesignMcpApp<TCaller>;
//# sourceMappingURL=app.d.ts.map