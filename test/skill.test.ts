import { Client, InMemoryTransport } from "@modelcontextprotocol/client";
import { SkillsClient } from "@modelcontextprotocol/client/ext/skills";
import { McpServer } from "@modelcontextprotocol/server";
import { memorySkillFiles, SkillsExtension } from "@modelcontextprotocol/server/ext/skills";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { buildDesignSkill, createDesignMcpApp, createDesignMcpTools, registerDesignMcpTools, type DesignHostAdapter } from "../src/mcp/index.js";
import { definePageSpec } from "../src/spec/index.js";

const spec = definePageSpec({ name: "shop", isolation: "shadow-dom", links: { policy: "https-and-anchors" }, media: { images: { validateSrc: () => ({ ok: false }) } } });
const adapter: DesignHostAdapter = {
  resolveContext: () => ({ ok: true, context: {} }),
  getLive: () => null,
  saveLive: () => ({ url: "https://a.example/p" }),
  getPreview: () => null,
  savePreview: () => ({ id: "p1", url: "https://a.example/v" }),
};
const site = "Example Shops";

describe("design skill", () => {
  it("names the tools as the host has them, and no others", () => {
    const tools = createDesignMcpTools(spec, adapter, { toolPrefix: "shop_", toolNames: { publish: "go_live" } });
    const { name, markdown, files } = buildDesignSkill(tools, { site, noun: "shop page", tips: ["Show opening\nhours."], serverUrl: "https://a.example/mcp" });
    expect(name).toBe("example-shops-shop-page");
    expect(files).toEqual({ "example-shops-shop-page/SKILL.md": markdown });
    const named = new Set([...markdown.matchAll(/`([a-z_]+)`/g)].map((m) => m[1]!).filter((n) => n.includes("_design") || n === "go_live"));
    expect([...named].sort()).toEqual(tools.map((t) => t.name).sort());
    expect(markdown).not.toContain("remove");
    expect(markdown).toContain("On Example Shops:\n\n- Show opening hours.\n");
    expect(markdown).toContain("https://a.example/mcp");

    const removable = buildDesignSkill(createDesignMcpTools(spec, { ...adapter, removeLive: () => true }), { site });
    expect(removable.markdown).toContain("`remove_design`");
    expect(removable.markdown).not.toContain("use_default_page");
    expect(buildDesignSkill(createDesignMcpTools(spec, { ...adapter, askForDefault: () => ({ url: "https://a.example/d" }) }), { site }).markdown).toContain("`use_default_page`");
  });

  it("refuses what the format does not allow", () => {
    const tools = createDesignMcpTools(spec, adapter);
    expect(buildDesignSkill(tools, { site: "Café Ünique!" }).name).toBe("cafe-unique-page");
    for (const bad of [{ site: " " }, { site: "店" , noun: "页" }, { site, name: "My Skill" }, { site, name: "a--b" }, { site, name: "a".repeat(65) }, { site, when: "x".repeat(1000) }]) {
      expect(() => buildDesignSkill(tools, bad)).toThrow(TypeError);
    }
    expect(() => buildDesignSkill([], { site })).toThrow(TypeError);
  });

  it("reaches an MCP client complete, next to the tools and the viewer", async () => {
    const when = 'Also use for: "make my shop nicer" # not a comment';
    const app = createDesignMcpApp(spec, adapter, { noun: "shop", viewer: { uri: "ui://a/v.html" }, skill: { site, when } });
    const skills = await SkillsExtension.load(memorySkillFiles(app.skill!.files), { strict: true });
    const server = new McpServer({ name: "t", version: "1" }, { extensions: [skills] });
    app.register(server, () => ({}));
    const client = new Client({ name: "c", version: "1" });
    const [a, b] = InMemoryTransport.createLinkedPair();
    await Promise.all([server.connect(a), client.connect(b)]);

    const reader = new SkillsClient(client);
    expect(reader.supported).toBe(true);
    const [entry, ...more] = (await reader.list()).skills;
    expect(more).toEqual([]);
    expect(entry).toMatchObject({ uri: "skill://example-shops-shop/SKILL.md", frontmatter: { name: "example-shops-shop", description: app.skill!.description } });
    expect(app.skill!.description).toContain(when);
    expect(await reader.read(entry!)).toMatchObject({ verified: true, text: app.skill!.markdown });
    expect((await client.listTools()).tools.length).toBe(app.tools.length);
    expect((await client.readResource({ uri: app.viewer.uri })).contents).toHaveLength(1);
    await client.close();
  });

  it("answers a wrong argument with a status and the field, not with the words of the MCP library", async () => {
    const tools = createDesignMcpTools(spec, adapter);
    const own = { ...tools[0]!, name: "own", inputSchema: z.object({ size: z.number() }), run: async (input: unknown) => ({ status: "ok" as const, input }) };
    const server = new McpServer({ name: "t", version: "1" });
    registerDesignMcpTools(server, [...tools, own], () => ({}));
    const client = new Client({ name: "c", version: "1" });
    const [a, b] = InMemoryTransport.createLinkedPair();
    await Promise.all([server.connect(a), client.connect(b)]);

    const listed = (await client.listTools()).tools;
    for (const t of [...tools, own]) expect(listed.find(({ name }) => name === t.name)!.inputSchema).toMatchObject({ properties: z.toJSONSchema(t.inputSchema, { io: "input" }).properties });

    const wrong = await client.callTool({ name: "preview_design", arguments: { target: 5 } });
    expect(wrong).toMatchObject({ isError: true, structuredContent: { status: "invalid", errors: { target: expect.any(String) } } });
    expect(JSON.parse((wrong.content as { text: string }[])[0]!.text)).toEqual(wrong.structuredContent);
    expect(await client.callTool({ name: "preview_design" })).toMatchObject({ structuredContent: { status: "invalid" } });
    // A tool of the site's own never gets what its schema refuses.
    expect(await client.callTool({ name: "own", arguments: { size: "big" } })).toMatchObject({ structuredContent: { status: "invalid", errors: { size: expect.any(String) } } });
    expect(await client.callTool({ name: "own", arguments: { size: 2, more: 1 } })).toMatchObject({ structuredContent: { status: "ok", input: { size: 2 } } });
    await client.close();
  });

  it("is only there when asked for", () => {
    expect(createDesignMcpApp(spec, adapter, { viewer: { uri: "ui://a/v.html" } }).skill).toBeUndefined();
  });
});
