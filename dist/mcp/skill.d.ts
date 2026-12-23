import type { DesignMcpTool } from "./tools.js";
export interface DesignSkillOptions {
    /** Name of the site or app, as people say it: "Example Shops". */
    site: string;
    /** What people call the thing they design: "shop page", "profile" (default "page"). */
    noun?: string;
    /** Skill name: a-z, 0-9 and hyphens, at most 64 characters. Default: the site and noun, as in `example-shops-page`. */
    name?: string;
    /** Extra situations in which the skill should start, as one or more sentences starting with "Also use". */
    when?: string;
    /** What makes a page good on this site. Not what is allowed: that belongs in the design guide. */
    tips?: readonly string[];
    /** Address of the MCP server, for people who have the skill but not the tools yet. */
    serverUrl?: string;
}
export interface DesignSkill {
    name: string;
    description: string;
    /** The content of `SKILL.md`: serve it on your site for people to install. */
    markdown: string;
    /** The skill's files by path, as the MCP SDK's `memorySkillFiles()` takes them. */
    files: Record<string, string>;
}
/** Write the skill for a set of design tools. Throws when its name or description breaks the Agent Skills format. */
export declare function buildDesignSkill<TCaller>(tools: readonly DesignMcpTool<TCaller>[], options: DesignSkillOptions): DesignSkill;
//# sourceMappingURL=skill.d.ts.map