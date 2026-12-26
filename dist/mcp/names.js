// Default MCP tool names for the design workflow. Hosts rename them (e.g. `preview_listing_design`,
// `preview_page`) through `toolNames`, and the generated design guide always quotes the names in use.
export const DEFAULT_TOOL_NAMES = {
    guide: "get_design_guide",
    get: "get_design",
    preview: "preview_design",
    publish: "publish_design",
    remove: "remove_design",
    pages: "list_design_pages",
    images: "list_design_images",
    default: "use_default_page",
};
/** Merge explicit overrides and an optional prefix (e.g. `listing_`) into the final tool names. */
export function resolveToolNames(overrides, prefix = "") {
    const names = { ...DEFAULT_TOOL_NAMES };
    for (const key of Object.keys(names)) {
        names[key] = overrides?.[key] ?? `${prefix}${DEFAULT_TOOL_NAMES[key]}`;
    }
    return names;
}
//# sourceMappingURL=names.js.map