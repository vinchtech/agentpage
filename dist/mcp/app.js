import { DEFAULT_VIEW_TOOL_NAME, MCP_APP_MIME, buildPreviewViewerHtml, createDesignViewTool, previewViewerResourceMeta, previewViewerUri, toolUiMeta, } from "./app-viewer.js";
import { resolveToolNames } from "./names.js";
import { buildDesignSkill } from "./skill.js";
import { createDesignMcpTools, registerDesignMcpTools, } from "./tools.js";
/** `_meta` that opens the viewer, with the host's own keys added. */
function withViewer(uri, own) {
    const base = toolUiMeta(uri);
    return { ...base, ...own, ui: { ...base.ui, ...own?.ui } };
}
/** Create the design tools together with the viewer that shows previews and published pages in the chat. */
export function createDesignMcpApp(spec, adapter, options) {
    const { viewer, skill, ...toolOptions } = options;
    const { uri: baseUri, deployId, approve = true, behaviourScripts, liveUrl, prefersBorder, viewToolName, ...page } = viewer;
    const names = resolveToolNames(options.toolNames, options.toolPrefix);
    const viewName = viewToolName ?? `${options.toolPrefix ?? ""}${DEFAULT_VIEW_TOOL_NAME}`;
    const uri = previewViewerUri(baseUri, deployId);
    const connectDomains = [...(page.connectDomains ?? []), ...(page.httpFallbackUrl ? [page.httpFallbackUrl] : [])];
    const tools = [
        ...createDesignMcpTools(spec, adapter, {
            ...toolOptions,
            toolMeta: {
                ...options.toolMeta,
                preview: withViewer(uri, options.toolMeta?.preview),
                publish: withViewer(uri, options.toolMeta?.publish),
            },
        }),
        createDesignViewTool(spec, adapter, { name: viewName, targetField: options.targetField, resourceUri: uri, liveUrl }),
    ];
    const meta = previewViewerResourceMeta({ ...page, connectDomains, prefersBorder });
    const html = async () => buildPreviewViewerHtml({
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
//# sourceMappingURL=app.js.map