/** Version of the Agent Page Standard this release follows. */
export declare const AGENT_PAGE_STANDARD = "0.1";
/** Where a host serves `buildAgentPagesManifest()`, as application/json. */
export declare const AGENT_PAGES_PATH = "/.well-known/agent-pages.json";
/**
 * Who wrote the text, from the W3C Community Group report "AI Content Disclosure for HTML". `human-only`: no AI in the
 * text. `ai-assisted`: AI was involved and a person read it before it went live. `ai-autonomous`: nobody read it.
 */
export declare const DISCLOSURE_VALUES: readonly ["human-only", "ai-assisted", "ai-autonomous"];
export type Disclosure = (typeof DISCLOSURE_VALUES)[number];
/** The value as the report compares it: any case, no spaces around it. Null when it is none of the three. */
export declare function parseDisclosure(value: unknown): Disclosure | null;
/** For the `<head>` of every published agent page: it says an agent made the design and it passed the check. */
export declare function agentPageMeta(): string;
export interface AgentPagesManifestInput {
    /** Name of the site. */
    name: string;
    /** Where the design guide can be read without signing in. */
    guide: string;
    /** Where visitors report a page. */
    report: string;
    /** Address of the MCP server. */
    mcp?: string;
    /** XML sitemap of the pages whose owner said yes to being listed, and no others. */
    pages?: string;
}
export interface AgentPagesManifest extends AgentPagesManifestInput {
    standard: string;
    implementation: string;
}
/** The content of `/.well-known/agent-pages.json`. Addresses are full https: ones (http: only on localhost). */
export declare function buildAgentPagesManifest(input: AgentPagesManifestInput): AgentPagesManifest;
//# sourceMappingURL=index.d.ts.map