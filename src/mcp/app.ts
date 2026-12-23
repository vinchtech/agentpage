// The design tools and the `ui://` viewer as one piece: the tool names, target argument, viewer address and allowed
// origins are each given once, so the tools, the viewer and the resource cannot disagree.
import type { PageSpec } from "../spec/index.js";
import {
  DEFAULT_VIEW_TOOL_NAME,
  MCP_APP_MIME,
  buildPreviewViewerHtml,
  createDesignViewTool,
  previewViewerResourceMeta,
  previewViewerUri,
  toolUiMeta,
  type DesignViewToolOptions,
  type PreviewViewerOptions,
} from "./app-viewer.js";
import { resolveToolNames } from "./names.js";
import { buildDesignSkill, type DesignSkill, type DesignSkillOptions } from "./skill.js";
import {
  createDesignMcpTools,
  registerDesignMcpTools,
  type CreateDesignMcpToolsOptions,
  type DesignFields,
  type DesignHostAdapter,
  type DesignMcpTool,
  type McpServerLike,
} from "./tools.js";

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
  contents: { uri: string; mimeType: string; text: string; _meta: Record<string, unknown> }[];
  [key: string]: unknown;
}

/** `McpServerLike` that also takes resources (`@modelcontextprotocol/server` McpServer satisfies it). */
export interface McpAppServerLike extends McpServerLike {
  registerResource(
    name: string,
    uri: string,
    config: { title?: string; mimeType?: string; _meta?: Record<string, unknown> },
    read: () => Promise<ViewerResourceResult>,
  ): unknown;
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

/** `_meta` that opens the viewer, with the host's own keys added. */
function withViewer(uri: string, own: Record<string, unknown> | undefined): Record<string, unknown> {
  const base = toolUiMeta(uri);
  return { ...base, ...own, ui: { ...(base.ui as object), ...(own?.ui as object | undefined) } };
}

/** Create the design tools together with the viewer that shows previews and published pages in the chat. */
export function createDesignMcpApp<TContext = Record<string, unknown>, TCaller = unknown, TFields extends DesignFields = DesignFields>(
  spec: PageSpec<TContext>,
  adapter: DesignHostAdapter<TContext, TCaller, TFields>,
  options: CreateDesignMcpAppOptions<TContext>,
): DesignMcpApp<TCaller> {
  const { viewer, skill, ...toolOptions } = options;
  const { uri: baseUri, deployId, approve = true, behaviourScripts, liveUrl, prefersBorder, viewToolName, ...page } = viewer;
  const names = resolveToolNames(options.toolNames, options.toolPrefix);
  const viewName = viewToolName ?? `${options.toolPrefix ?? ""}${DEFAULT_VIEW_TOOL_NAME}`;
  const uri = previewViewerUri(baseUri, deployId);
  const connectDomains = [...(page.connectDomains ?? []), ...(page.httpFallbackUrl ? [page.httpFallbackUrl] : [])];

  const tools = [
    ...createDesignMcpTools<TContext, TCaller, TFields>(spec, adapter, {
      ...toolOptions,
      toolMeta: {
        ...options.toolMeta,
        preview: withViewer(uri, options.toolMeta?.preview),
        publish: withViewer(uri, options.toolMeta?.publish),
      },
    }),
    createDesignViewTool<TContext, TCaller, TFields>(spec, adapter, { name: viewName, targetField: options.targetField, resourceUri: uri, liveUrl }),
  ];

  const meta = previewViewerResourceMeta({ ...page, connectDomains, prefersBorder });
  const html = async () =>
    buildPreviewViewerHtml({
      ...page,
      connectDomains,
      viewToolName: viewName,
      targetField: options.targetField,
      ...(approve ? { publishToolName: names.publish } : {}),
      behaviourScripts: typeof behaviourScripts === "function" ? await behaviourScripts() : behaviourScripts,
    });
  const read = async () => ({ contents: [{ uri, mimeType: MCP_APP_MIME, text: await html(), _meta: meta }] });

  return {
    tools,
    ...(skill ? { skill: buildDesignSkill(tools, { ...skill, noun: options.noun }) } : {}),
    viewer: { uri, mimeType: MCP_APP_MIME, meta, html, read },
    register(server, getCaller, onError) {
      registerDesignMcpTools(server, tools, getCaller, onError);
      server.registerResource(`${viewName}_viewer`, uri, { title: page.title ?? "Design preview", mimeType: MCP_APP_MIME, _meta: meta }, read);
    },
  };
}
