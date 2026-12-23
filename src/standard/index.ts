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
export const DISCLOSURE_VALUES = ["human-only", "ai-assisted", "ai-autonomous"] as const;
export type Disclosure = (typeof DISCLOSURE_VALUES)[number];

/** The value as the report compares it: any case, no spaces around it. Null when it is none of the three. */
export function parseDisclosure(value: unknown): Disclosure | null {
  const v = typeof value === "string" ? value.toLowerCase() : "";
  return (DISCLOSURE_VALUES as readonly string[]).includes(v) ? (v as Disclosure) : null;
}

/** For the `<head>` of every published agent page: it says an agent made the design and it passed the check. */
export function agentPageMeta(): string {
  return `<meta name="agent-page" content="${AGENT_PAGE_STANDARD}">`;
}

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
export function buildAgentPagesManifest(input: AgentPagesManifestInput): AgentPagesManifest {
  if (!input.name?.trim()) throw new TypeError("buildAgentPagesManifest: name is required.");
  const address = (field: "guide" | "report" | "mcp" | "pages"): string => {
    let url: URL | undefined;
    try {
      url = new URL(input[field] ?? "");
    } catch {
      // Not an address: refused below.
    }
    const local = url?.protocol === "http:" && /^(?:localhost|127\.0\.0\.1|\[::1\])$/.test(url.hostname);
    if (url?.protocol !== "https:" && !local) throw new TypeError(`buildAgentPagesManifest: ${field} must be a full https:// address.`);
    return input[field]!;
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
