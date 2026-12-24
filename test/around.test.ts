// What surrounds a page: earlier versions, lists of pages and images, the title and the security header.
import { describe, expect, it } from "vitest";
import { buildDesignSkill, createDesignMcpTools, designRevision, type DesignHostAdapter, type StoredLiveDesign, type StoredPreviewDesign } from "../src/mcp/index.js";
import { contentSecurityPolicy, renderHead, renderPage } from "../src/render/index.js";
import { definePageSpec } from "../src/spec/index.js";

const makeSpec = (head = true) =>
  definePageSpec({
    name: "t",
    isolation: "shadow-dom",
    head,
    links: { policy: "https-and-anchors" },
    media: {
      images: { validateSrc: (s) => (s.startsWith("img:") ? { ok: true, resolvedSrc: `https://cdn.example/${s.slice(4)}` } : { ok: false, reason: "use img:" }) },
      video: { embeds: { youtube: true } },
    },
  });

function setup({ head = true, ...more }: { head?: boolean } & Partial<DesignHostAdapter> = {}) {
  const live = new Map<string, StoredLiveDesign>();
  const previews = new Map<string, StoredPreviewDesign>();
  const history: { id: string; draft: StoredLiveDesign["draft"] }[] = [];
  const adapter: DesignHostAdapter = {
    resolveContext: (t) => (t === "x" ? { ok: true, context: {} } : { ok: false, status: "forbidden" }),
    getLive: (t) => live.get(t) ?? null,
    saveLive(t, draft) {
      if (live.has(t)) history.unshift({ id: `v${history.length + 1}`, draft: live.get(t)!.draft });
      live.set(t, { draft, url: "https://a.example/x" });
      return { url: "https://a.example/x" };
    },
    getPreview: (id) => previews.get(id) ?? null,
    savePreview(target, draft, _r, _c, { basedOn }) {
      const id = `p${previews.size + 1}`;
      previews.set(id, { id, target, draft, url: "https://a.example/v", basedOn });
      return { id, url: "https://a.example/v" };
    },
    listVersions: () => history.map(({ id }) => ({ id, updatedAt: "2026-01-01" })),
    getVersion: (_t, id) => history.find((v) => v.id === id)?.draft ?? null,
    ...more,
  };
  const tools = createDesignMcpTools(makeSpec(head), adapter);
  const run = (key: string, input: Record<string, unknown> = {}) => tools.find((t) => t.key === key)!.run({ target: "x", ...input }, {}) as Promise<Record<string, any>>;
  const publish = async (input: Record<string, unknown>) => run("publish", { from_preview: (await run("preview", input)).preview_id });
  return { live, tools, run, publish, adapter };
}
const HEAD = { title: "Ann's bowls", description: "Bowls made by hand." };

describe("earlier versions", () => {
  it("brings one back through a preview, and keeps what it replaces", async () => {
    const { live, run, publish } = setup();
    await publish({ html: "<h1>One</h1>", head: HEAD });
    await publish({ html: "<h1>Two</h1>", head: HEAD });
    expect((await run("get", { include_versions: true })).versions).toEqual([{ version_id: "v1", updated_at: "2026-01-01" }]);
    expect(await run("get", { version_id: "v1", include_source: true })).toMatchObject({ kind: "version", html: "<h1>One</h1>", head: HEAD });

    const preview = await run("preview", { from_version: "v1" });
    expect(preview.status).toBe("ok");
    expect(await run("publish", { from_preview: preview.preview_id })).toMatchObject({ status: "ok" });
    expect(live.get("x")!.draft).toMatchObject({ html: "<h1>One</h1>", head: HEAD });
    expect((await run("get", { include_versions: true })).versions).toHaveLength(2);
  });

  it("does not replace work that came after the preview, takes edits, and refuses unknown versions", async () => {
    const { run, publish } = setup();
    await publish({ html: "<h1>One</h1>" });
    await publish({ html: "<h1>Two</h1>" });
    const back = await run("preview", { from_version: "v1", edits: { html: [{ target: "One", replacement: "Once" }] } });
    await publish({ from_live: true, edits: { html: [{ target: "Two", replacement: "Three" }] } });
    expect(await run("publish", { from_preview: back.preview_id })).toMatchObject({ status: "invalid", errors: { revision: expect.any(String) } });
    expect((await run("preview", { from_version: "v9" })).errors).toHaveProperty("from_version");
    expect((await run("preview", { from_version: "v1", from_live: true })).errors).toHaveProperty("html");
    expect(await run("get", { version_id: "v9" })).toMatchObject({ status: "not_found" });
  });

  it("is not offered by a host that keeps no versions", () => {
    const { tools, adapter } = setup({ listVersions: undefined });
    expect(tools.find((t) => t.key === "get")!.inputSchema.shape).not.toHaveProperty("include_versions");
    expect(tools.find((t) => t.key === "preview")!.inputSchema.shape).not.toHaveProperty("from_version");
    expect(tools.map((t) => t.key)).toEqual(["guide", "get", "preview", "publish"]);
    expect(buildDesignSkill(tools, { site: "S" }).markdown).not.toContain("from_version");
    expect(adapter.getVersion).toBeDefined();
  });
});

describe("lists", () => {
  it("lists pages and images as read-only tools, and says so in the guide and the skill", async () => {
    const asked: unknown[] = [];
    const { tools, run } = setup({
      listPages: (caller, query) => (asked.push([caller, query]), { pages: [{ target: "x", title: "Ann", live: true }], nextCursor: "n" }),
      listImages: (target, query) => (asked.push([target, query]), { images: [{ src: "img:a", url: "https://cdn.example/a", alt: "A bowl", width: 10 }] }),
    });
    expect(await run("pages", { query: "ann" })).toEqual({ status: "ok", pages: [{ target: "x", title: "Ann", live: true }], next_cursor: "n" });
    expect(await run("images", { cursor: "2" })).toEqual({ status: "ok", images: [{ src: "img:a", url: "https://cdn.example/a", alt: "A bowl" }] });
    expect(asked).toEqual([[{}, { query: "ann" }], ["x", { cursor: "2" }]]);
    expect(await run("images", { target: "someone-else" })).toMatchObject({ status: "forbidden" });
    for (const key of ["pages", "images"]) expect(tools.find((t) => t.key === key)!.annotations).toMatchObject({ readOnlyHint: true, destructiveHint: false });
    const guide = (await run("guide", { format: "markdown" })).markdown;
    const skill = buildDesignSkill(tools, { site: "S" }).markdown;
    for (const text of [guide, skill]) for (const name of ["list_design_pages", "list_design_images", "from_version"]) expect(text).toContain(name);
  });

  it("passes on that the person is not signed in", async () => {
    const { run } = setup({ listPages: () => ({ ok: false, status: "unauthenticated", message: "Sign in." }) });
    expect(await run("pages")).toEqual({ status: "unauthenticated", message: "Sign in." });
  });
});

describe("title and description", () => {
  it("changes only what is sent, without other edits, and takes away what is null", async () => {
    const { live, run, publish } = setup();
    await publish({ html: "<h1>One</h1>", head: { ...HEAD, image: "img:a.png", lang: "nl" }, disclosure: "ai-assisted" });
    const p = await run("preview", { from_live: true, head: { title: "New", image: null } });
    expect(p).toMatchObject({ status: "ok", head: { title: "New", description: HEAD.description, lang: "nl" } });
    expect(p.warnings.map((w: { code: string }) => w.code)).toContain("disclosure-dropped");
    await run("publish", { from_preview: p.preview_id });
    expect(live.get("x")!.draft.head).toEqual({ title: "New", description: HEAD.description, lang: "nl" });
  });

  it("stays when the page is made again without it", async () => {
    const { run, publish } = setup({ head: true });
    await publish({ html: "<h1>One</h1>", head: HEAD });
    expect(await run("preview", { html: "<h1>Two</h1>" })).toMatchObject({ status: "ok", head: HEAD });
    expect(await run("preview", { html: "<h1>Two</h1>", head: { title: "New" } })).toMatchObject({ head: { ...HEAD, title: "New" } });
    expect((await run("preview", { html: "<h1>Two</h1>", head: { description: null } })).head).toEqual({ ...HEAD, description: undefined });
  });

  it("counts as a change that someone else's preview may not undo", async () => {
    expect(await designRevision({ html: "a", css: "" })).not.toBe(await designRevision({ html: "a", css: "", head: { title: "T" } }));
    expect(await designRevision({ html: "a", css: "" })).toBe(await designRevision({ html: "a", css: "", head: {} }));
  });

  it("checks the text, the image and the language", async () => {
    const { run } = setup();
    const bad = await run("preview", { html: "<h1>One</h1>", head: { title: "x".repeat(121), image: "https://evil.example/a.png", lang: "English!" } });
    expect(bad.status).toBe("invalid");
    for (const part of ["head.title", "head.image", "head.lang"]) expect(bad.errors.head).toContain(part);
    const none = await run("preview", { html: "<h1>One</h1>" });
    expect(none.warnings.filter((w: { code: string }) => w.code === "head-missing")).toHaveLength(2);
  });

  it("is left out when the spec does not have it", async () => {
    const { tools, run } = setup({ head: false });
    expect(tools.find((t) => t.key === "preview")!.inputSchema.shape).not.toHaveProperty("head");
    expect(await run("preview", { html: "<h1>One</h1>", head: HEAD })).not.toHaveProperty("head");
    expect((await renderPage(makeSpec(false), { html: "<h1>One</h1>", head: HEAD })).head).toEqual({});
  });

  it("writes escaped tags, completes the image address and keeps previews out of search", async () => {
    const page = await renderPage(makeSpec(), { html: "<h1>One</h1>", head: { title: '</title><script>"\u202Ehi', description: "A\n  b", image: "img:a.png", imageAlt: "A bowl", lang: "nl" } });
    expect(page.text).toContain("A b");
    expect(page.html).toContain('lang="nl"');
    const tags = renderHead(page, { title: "Fallback", live: true, url: "https://a.example/x", siteName: "S & Co" });
    expect(tags).not.toMatch(/<script|\u202E/);
    for (const part of ["&lt;/title&gt;", 'content="A b"', 'rel="canonical" href="https://a.example/x"', 'og:image" content="https://cdn.example/a.png"', 'og:image:alt" content="A bowl"', "S &amp; Co", 'name="agent-page"']) expect(tags).toContain(part);

    for (const image of [undefined, ""]) {
      const none = renderHead({ head: {} }, { title: "T", live: true, url: "https://a.example/r/x", image });
      expect(none).not.toContain("og:image");
      expect(none).toContain('name="twitter:card" content="summary"');
    }
    const preview = renderHead({ head: {} }, { title: "Fallback", live: false, url: "https://a.example/x", image: "/share.png" });
    expect(preview).toContain("<title>Fallback</title>");
    expect(preview).toContain('content="noindex"');
    expect(preview).toContain('content="https://a.example/share.png"');
    expect(preview).not.toMatch(/canonical|agent-page|og:url/);
  });

  it("applies the host's text changes, such as hidden names", async () => {
    const page = await renderPage(makeSpec(), { html: "<h1>One</h1>", head: { title: "Ann's page" } }, { transformText: (t) => t.replaceAll("Ann", "Someone") });
    expect(page.head.title).toBe("Someone's page");
  });
});

describe("security header", () => {
  const directives = (policy: string) => Object.fromEntries(policy.split("; ").map((d) => [d.split(" ")[0], d.split(" ").slice(1)]));

  it("allows what the page uses and nothing else", async () => {
    const page = await renderPage(
      makeSpec(),
      { html: '<img src="img:a.png" alt="A"><iframe src="https://www.youtube.com/watch?v=dQw4w9WgXcQ" title="A"></iframe>', css: ".a{background:url(img:b.png)}", fonts: ["Inter"] },
      { fontFaceCss: () => "@font-face{font-family:Inter;src:url('https://fonts.example/i.woff2')}" },
    );
    expect(page.errors).toEqual([]);
    const d = directives(contentSecurityPolicy(page));
    expect(d["default-src"]).toEqual(["'none'"]);
    expect(d["script-src"]).toEqual(["'self'"]);
    expect(d["img-src"]).toEqual(["'self'", "https://cdn.example"]);
    expect(d["font-src"]).toEqual(["'self'", "https://fonts.example"]);
    expect(d["frame-src"]).toEqual(["https://www.youtube-nocookie.com"]);
    expect(d["connect-src"]).toEqual(["'none'"]);
    expect(d["base-uri"]).toEqual(["'none'"]);
  });

  it("takes no source from an address that would write its own rules", async () => {
    const spec = definePageSpec({ name: "t", isolation: "shadow-dom", links: { policy: "https-and-anchors" }, media: { images: { validateSrc: (s) => ({ ok: true, resolvedSrc: s }) } } });
    const page = await renderPage(spec, { html: ["https://a;form-action/a.png", "https://a,b/a.png", "https://*.com/a.png", "https://img.example:8443/a.png"].map((src) => `<img src="${src}" alt="A">`).join("") });
    expect(directives(contentSecurityPolicy(page))["img-src"]).toEqual(["'self'", "https://img.example:8443"]);
  });

  it("adds the host's own sources and refuses what would break out of the header", async () => {
    const page = await renderPage(makeSpec(), { html: "<p>Hi</p>" });
    expect(directives(contentSecurityPolicy(page, { "connect-src": ["'self'"], "frame-ancestors": ["'none'"] }))).toMatchObject({ "connect-src": ["'self'"], "frame-ancestors": ["'none'"], "frame-src": ["'none'"] });
    expect(() => contentSecurityPolicy(page, { "img-src": ["https://a.example; script-src *"] })).toThrow(TypeError);
    expect(() => contentSecurityPolicy(page, { "img src": ["*"] })).toThrow(TypeError);
  });
});
