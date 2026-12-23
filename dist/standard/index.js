// What the Agent Page Standard (standard/README.md) asks a host to write around a page: the mark in <head>, the file
// that says a site has agent pages, and who wrote the words.
/** Version of the Agent Page Standard this release follows. */
export const AGENT_PAGE_STANDARD = "0.1";
/** Where a host serves `buildAgentPagesManifest()`, as application/json. */
export const AGENT_PAGES_PATH = "/.well-known/agent-pages.json";
/**
 * Who wrote the text, from the W3C Community Group report "AI Content Disclosure for HTML". `human-only`: no AI in the
 * text. `ai-assisted`: AI was involved and a person read it before it went live. `ai-autonomous`: nobody read it.
 */
export const DISCLOSURE_VALUES = ["human-only", "ai-assisted", "ai-autonomous"];
/** The value as the report compares it: any case, no spaces around it. Null when it is none of the three. */
export function parseDisclosure(value) {
    const v = typeof value === "string" ? value.toLowerCase() : "";
    return DISCLOSURE_VALUES.includes(v) ? v : null;
}
/** For the `<head>` of every published agent page: it says an agent made the design and it passed the check. */
export function agentPageMeta() {
    return `<meta name="agent-page" content="${AGENT_PAGE_STANDARD}">`;
}
/** The content of `/.well-known/agent-pages.json`. Addresses are full https: ones (http: only on localhost). */
export function buildAgentPagesManifest(input) {
    if (!input.name?.trim())
        throw new TypeError("buildAgentPagesManifest: name is required.");
    const address = (field) => {
        let url;
        try {
            url = new URL(input[field] ?? "");
        }
        catch {
            // Not an address: refused below.
        }
        const local = url?.protocol === "http:" && /^(?:localhost|127\.0\.0\.1|\[::1\])$/.test(url.hostname);
        if (url?.protocol !== "https:" && !local)
            throw new TypeError(`buildAgentPagesManifest: ${field} must be a full https:// address.`);
        return input[field];
    };
    return {
        standard: AGENT_PAGE_STANDARD,
        name: input.name.trim(),
        guide: address("guide"),
        report: address("report"),
        ...(input.mcp !== undefined ? { mcp: address("mcp") } : {}),
        ...(input.pages !== undefined ? { pages: address("pages") } : {}),
        implementation: "pagebyagent",
    };
}
//# sourceMappingURL=index.js.map