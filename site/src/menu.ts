// Every page a reader can reach, in the order of the menus. The build fails when one of these is missing.

export type Tab = "Learn" | "Build" | "Standard" | "Directory" | "Check" | "Community";
export const V = "/standard/0.1";
export const SITE = "https://madebyagent.page";
export const REPO = "https://github.com/vinchtech/agentpage";

export const TABS: readonly [Tab, string][] = [
  ["Learn", "/learn"],
  ["Build", "/build"],
  ["Standard", V],
  ["Directory", "/directory"],
  ["Check", "/check"],
  ["Community", "/community"],
];

type Group = readonly [name: string, items: readonly (readonly [title: string, path: string])[]];

export const MENUS: Partial<Record<Tab, readonly Group[]>> = {
  Learn: [
    ["Start here", [["What is an agent page?", "/learn"], ["Why agent pages?", "/learn/why"], ["Films", "/films"], ["Is it safe?", "/learn/safety"], ["Examples", "/examples"]]],
    ["For you", [["If you run a site", "/learn/sites"], ["If you want a page", "/learn/your-page"], ["If you are an agent", "/learn/agents"]]],
    ["Running your own app", [["What is an admin agent?", "/learn/admin"]]],
  ],
  Build: [
    ["Start", [["Quick start", "/build"], ["Page rules", "/build/rules"], ["Tools for agents", "/build/tools"], ["Run your site", "/build/running"]]],
    ["More for your pages", [["Your own parts", "/build/parts"], ["Movement and media", "/build/behaviours"], ["Marks and lists", "/build/marks"]]],
    ["Without our package", [["Any language", "/build/any-language"], ["Run the tests", "/build/tests"]]],
  ],
  Standard: [
    ["Agent Page Standard 0.1", [["Overview", V], ["The page", `${V}/page`], ["The host", `${V}/host`], ["The agent", `${V}/agent`], ["How they talk", `${V}/talk`], ["Marks and lists", `${V}/marks`]]],
    ["With it", [["Tests", `${V}/tests`], ["Schemas", `${V}/schemas`], ["Versions", "/standard/versions"], ["How pagebyagent does", `${V}/pagebyagent`]]],
    ["Also here", [["Running a site", "/standard/running"], ["Admin MCP Standard", "/standard/admin"]]],
  ],
  Community: [["Take part", [["How the standard changes", "/community"], ["Proposals", "/community/proposals"], ["Security", "/community/security"]]]],
};
