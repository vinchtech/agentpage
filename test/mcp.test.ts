import { McpServer } from "@modelcontextprotocol/server";
import { Window } from "happy-dom";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import {
  buildDesignGuide,
  buildPreviewViewerHtml,
  createDesignMcpApp,
  createDesignMcpTools,
  createDesignViewTool,
  designGuideToMarkdown,
  MCP_APP_MIME,
  previewViewerResourceMeta,
  previewViewerUri,
  registerDesignMcpTools,
  toCallToolResult,
  toolUiMeta,
  type DesignHostAdapter,
  type DesignMcpTool,
  type StoredLiveDesign,
  type StoredPreviewDesign,
} from "../src/mcp/index.js";
import { definePageSpec } from "../src/spec/index.js";

type Ctx = { target: string; voteMin: number };
type Caller = { user: string };

const spec = definePageSpec<Ctx>({
  name: "listing",
  isolation: "shadow-dom",
  rootClass: "ap-page",
  enabledBundles: ["core", "motion"],
  customBehaviours: [{ name: "auction", description: "Live auction ticker.", childAttrs: ["bid"] }],
  slots: {
    vote: {
      tag: "shop-vote",
      cardinality: (ctx) => ({ min: ctx.voteMin, max: 2 }),
      protected: true,
      protectedClasses: ["shop-vote"],
      interactive: "htmx",
      description: "The upvote button.",
      styleHooks: [".shop-vote"],
    },
    maker: { tag: "shop-maker", fallback: "below", attrs: z.object({ handle: z.string().min(1) }) },
  },
  links: { policy: "https-and-anchors", maxExternal: 5, requiredAnchors: [{ href: "#visit", min: 1 }] },
  media: {
    images: { max: 12, validateSrc: (s) => (s.startsWith("img_") ? { ok: true, resolvedSrc: `https://img.example/${s}` } : { ok: false }) },
    video: { embeds: { youtube: true, vimeo: false, max: 2 } },
  },
  fonts: { allowedFamilies: new Set(["Inter", "Lora"]), maxFonts: 2 },
  icons: { allowedSets: new Set(["lucide"]) },
});

const GOOD_HTML = `<h1>Widget</h1>\n<p>Fast.</p>\n<shop-vote></shop-vote>\n<a href="#visit">Visit</a>`;
const GOOD_CSS = `h1 { font-family: Inter, sans-serif; color: #111; }`;

function memoryAdapter(overrides: Partial<DesignHostAdapter<Ctx, Caller>> = {}) {
  const live = new Map<string, StoredLiveDesign>();
  const previews = new Map<string, StoredPreviewDesign>();
  const published: { previewId: string; url: string }[] = [];
  let seq = 0;
  const adapter: DesignHostAdapter<Ctx, Caller> = {
    resolveContext(target, caller) {
      if (caller.user !== "owner") return { ok: false, status: "forbidden", message: "Not your page." };
      if (target === "missing") return { ok: false, status: "not_found" };
      return { ok: true, context: { target, voteMin: 1 } };
    },
    getLive: (target) => live.get(target) ?? null,
    saveLive(target, draft) {
      const url = `https://example.com/p/${target}`;
      live.set(target, { draft, url });
      return { url };
    },
    removeLive: (target) => live.delete(target),
    getPreview: (id) => previews.get(id) ?? null,
    savePreview(target, draft, _rendered, _ctx, meta) {
      const id = `prv_${++seq}`;
      const url = `https://example.com/preview/${id}`;
      previews.set(id, { id, target, draft, url, verified: meta.verified, basedOn: meta.basedOn });
      return { id, url };
    },
    markPreviewPublished(previewId, url) {
      published.push({ previewId, url });
      const p = previews.get(previewId);
      if (p) previews.set(previewId, { ...p, publishedUrl: url });
    },
    ...overrides,
  };
  return { adapter, live, previews, published };
}

function byKey<T>(tools: DesignMcpTool<T>[], key: string): DesignMcpTool<T> {
  const t = tools.find((x) => x.key === key);
  if (!t) throw new Error(`missing tool ${key}`);
  return t;
}

const owner: Caller = { user: "owner" };

describe("buildDesignGuide", () => {
  it("documents exactly what the spec allows (zero drift)", () => {
    const guide = buildDesignGuide(spec, { context: { target: "x", voteMin: 1 }, rules: ["No contact details."] });
    expect(guide.name).toBe("listing");
    expect(guide.isolation).toBe("shadow-dom");
    expect(guide.rules).toEqual(["No contact details."]);

    // Slots: names, syntax, dynamic cardinality resolved from context, protected + fallback notes, attrs schema
    expect(guide.slots.map((s) => s.name)).toEqual(Object.keys(spec.slots));
    const vote = guide.slots.find((s) => s.name === "vote")!;
    expect(vote).toMatchObject({ syntax: "<shop-vote></shop-vote>", required: true, protected: true, interactive: "htmx", cardinality: { min: 1, max: 2 } });
    expect(vote.notes.join(" ")).toMatch(/Protected/);
    expect(vote.styleHooks).toEqual([".shop-vote"]);
    const maker = guide.slots.find((s) => s.name === "maker")!;
    expect(maker).toMatchObject({ required: false, fallback: "below" });
    expect(maker.attributes).toMatchObject({ type: "object", properties: { handle: { type: "string" } } });

    // Without context, dynamic cardinality is not guessed
    const noCtx = buildDesignGuide(spec);
    expect(noCtx.slots.find((s) => s.name === "vote")!.cardinality).toBe("depends on the page");

    // Behaviours: every enabled behaviour, nothing else, with canonical prefix; custom behaviours listed
    const listed = Object.values(guide.behaviours.bundles).flat().map((b) => b!.name);
    const builtinEnabled = [...spec.enabledBehaviours].filter((n) => !spec.customBehaviours.has(n));
    expect(listed.sort()).toEqual(builtinEnabled.sort());
    expect(Object.keys(guide.behaviours.bundles).sort()).toEqual(["core", "motion"]);
    expect(guide.behaviours.bundles.core![0]!.attribute).toMatch(/^data-b-/);
    expect(guide.behaviours.custom).toEqual([
      { attribute: "data-b-auction", name: "auction", description: "Live auction ticker.", childAttributes: ["data-b-bid"] },
    ]);

    // Links, media, fonts, icons and limits come straight from the spec
    expect(guide.links).toMatchObject({ policy: "https-and-anchors", maxExternal: 5, requiredAnchors: [{ href: "#visit", min: 1 }] });
    expect(guide.media.images.max).toBe(12);
    expect(guide.media.audio.allowed).toBe(false);
    expect(guide.html.elements).not.toContain("audio");
    expect(guide.html.elements).not.toContain("video");
    expect(guide.media.video).toMatchObject({ youtube: true, vimeo: false, maxEmbeds: 2, uploaded: false });
    expect(guide.fonts).toMatchObject({ max: 2, families: ["inter", "lora"] });
    expect(guide.icons.sets).toEqual([{ prefix: "lucide" }]);
    expect(guide.html.maxBytes).toBe(spec.html.maxBytes);
    expect(guide.css).toMatchObject({ maxBytes: spec.css.maxBytes, zIndexLimit: spec.css.zIndexLimit, inlineStyles: false });

    // Workflow quotes the configured tool names
    const renamed = buildDesignGuide(spec, { toolNames: { preview: "preview_listing_design" } });
    expect(renamed.workflow.join("\n")).toContain("preview_listing_design");
    const custom = buildDesignGuide(spec, { workflow: ["1. preview_page", "2. save_page"], includeEdits: false });
    expect(custom.workflow).toEqual(["1. preview_page", "2. save_page"]);
    expect(custom.edits).toBeUndefined();
    expect(custom.links.description).toContain("open in the same tab");
    const newTab = buildDesignGuide(
      definePageSpec({
        name: "same-tab",
        isolation: "shadow-dom",
        slots: {},
        links: { policy: "https-and-anchors", openExternalInNewTab: true },
        media: { images: { validateSrc: () => ({ ok: false }) } },
      }),
    );
    expect(newTab.links.description).toContain("open in a new tab");
    const strictGuide = buildDesignGuide(
      definePageSpec<{ tpl: boolean }>({
        name: "strict",
        isolation: "shadow-dom",
        slots: {},
        links: { policy: "https-and-anchors", httpsOnly: true, contactLinks: "refuse", contactLinkHint: "Use #contact.", description: "At most 2 links to the shop." },
        media: { images: { validateSrc: () => ({ ok: false }) } },
        css: { allowHas: false, contentStrings: false, refusedFunctions: ["attr"], allowedPositions: ["static", "relative", "absolute"], hooks: (c) => (c.tpl ? [".m-hero", ".m-button"] : null) },
      }),
      { context: { tpl: true } },
    );
    expect(strictGuide.css.refused.join("|")).toMatch(/:has\(\).*text in content.*attr\(\).*position: sticky/);
    expect(strictGuide.css.allowed[0]).toContain("only the page's documented classes");
    expect(strictGuide.links.description).toMatch(/not http:\/\/.*No mailto: or tel: links\. Use #contact\. At most 2 links to the shop\./);
    expect(designGuideToMarkdown(custom)).not.toContain("## Edits");
  });

  it("renders markdown with every section", () => {
    const md = designGuideToMarkdown(buildDesignGuide(spec, { context: { target: "x", voteMin: 1 }, example: { html: "<h1>Hi</h1>" } }));
    for (const heading of ["## Workflow", "## HTML", "## CSS", "## Slots", "### vote (required)", "## Links", "## Behaviours", "## Media", "## Fonts", "## Icons", "## Edits", "## Example"]) {
      expect(md).toContain(heading);
    }
    expect(md).toContain("`data-b-auction`");
    expect(md).toContain("at least 1 link(s) to `#visit`");
  });
});

describe("createDesignMcpTools", () => {
  it("exposes standard tools with annotations and renamable names", () => {
    const { adapter } = memoryAdapter();
    const tools = createDesignMcpTools(spec, adapter, { toolPrefix: "listing_", toolNames: { publish: "submit_listing" } });
    expect(tools.map((t) => t.name)).toEqual([
      "listing_get_design_guide",
      "listing_get_design",
      "listing_preview_design",
      "submit_listing",
      "listing_remove_design",
    ]);
    expect(byKey(tools, "guide").annotations.readOnlyHint).toBe(true);
    expect(byKey(tools, "remove").annotations.destructiveHint).toBe(true);
    expect(byKey(tools, "publish").annotations.destructiveHint).toBe(true);
    expect(byKey(tools, "preview").annotations.destructiveHint).toBe(false);
    const noRemove = createDesignMcpTools(spec, { ...adapter, removeLive: undefined });
    expect(noRemove.some((t) => t.key === "remove")).toBe(false);
  });

  it("gives a link for the default page, puts nothing live, and only for who may edit it", async () => {
    const asked: string[] = [];
    const { adapter, live } = memoryAdapter({ askForDefault: (target, said) => (asked.push(`${target}: ${said}`), { url: `https://example.com/default/${target}` }) });
    expect(createDesignMcpTools(spec, memoryAdapter().adapter).some((t) => t.key === "default")).toBe(false);
    const tool = byKey(createDesignMcpTools(spec, adapter), "default");
    const said = "Just give me the standard page";
    expect(await tool.run({ target: "w1" }, owner)).toMatchObject({ status: "invalid" });
    expect(await tool.run({ target: "w1", person_said: said }, { user: "stranger" })).toMatchObject({ status: "forbidden" });
    expect(asked).toEqual([]);
    expect(await tool.run({ target: "w1", person_said: said }, owner)).toMatchObject({ status: "ok", live: false, press_url: "https://example.com/default/w1" });
    expect(asked).toEqual([`w1: ${said}`]);
    expect(live.size).toBe(0);
    live.set("w1", { draft: { html: GOOD_HTML, css: "" }, url: "https://example.com/p/w1" });
    expect(await tool.run({ target: "w1", person_said: said }, owner)).toMatchObject({ status: "blocked", reason: expect.stringContaining("live") });
    expect(asked).toHaveLength(1);
  });

  it("runs the full preview -> edit -> publish -> live edit lifecycle", async () => {
    const challenges: string[] = [];
    const { adapter, live, published } = memoryAdapter({
      verifyChallenge(input, _ctx, info) {
        challenges.push(`${info.operation}:${info.source}:${info.unedited}`);
        return input.answer === "42" ? { ok: true } : { ok: false, code: "wrong_answer", message: "Incorrect answer." };
      },
    });
    const tools = createDesignMcpTools(spec, adapter);
    const preview = byKey(tools, "preview");
    const publish = byKey(tools, "publish");
    const get = byKey(tools, "get");

    // 1. Full preview
    const p1 = await preview.run({ target: "w1", html: GOOD_HTML, css: GOOD_CSS, fonts: ["Inter"], challenge_answer: "42" }, owner);
    expect(p1).toMatchObject({ status: "ok", preview_id: "prv_1", preview_url: "https://example.com/preview/prv_1" });
    expect(p1.placed_slots).toEqual(["vote"]);
    expect(p1.auto_placed_slots).toEqual([{ name: "maker", fallback: "below" }]);

    // 2. Surgical edit on the preview
    const p2 = await preview.run(
      { target: "w1", from_preview: "prv_1", edits: { html: [{ target: "<p>Fast.</p>", replacement: "<p>Very fast.</p>" }] }, challenge_answer: "42" },
      owner,
    );
    expect(p2).toMatchObject({ status: "ok", preview_id: "prv_2" });
    const got = await get.run({ target: "w1", preview_id: "prv_2", include_source: true }, owner);
    expect(got.html).toContain("<p>Very fast.</p>");
    expect(got.fonts).toEqual(["Inter"]);

    // 3. Publish the unedited preview: no challenge, preview tab redirect hook fires
    challenges.length = 0;
    const pub = await publish.run({ target: "w1", from_preview: "prv_2" }, owner);
    expect(pub).toMatchObject({ status: "ok", url: "https://example.com/p/w1", source: "from_preview", preview_id: "prv_2" });
    expect(challenges).toEqual([]);
    expect(published).toEqual([{ previewId: "prv_2", url: "https://example.com/p/w1" }]);
    expect(live.get("w1")!.draft.html).toContain("Very fast.");
    const prvAfter = await get.run({ target: "w1", preview_id: "prv_2" }, owner);
    expect(prvAfter.published_url).toBe("https://example.com/p/w1");
    expect(prvAfter.html).toBeUndefined();
    expect(prvAfter.html_bytes).toBeGreaterThan(0);

    // 4. Edit the live page, preview, then publish
    const p3 = await preview.run(
      { target: "w1", from_live: true, edits: { css: [{ target: "color: #111;", replacement: "color: #222;" }] }, challenge_answer: "42" },
      owner,
    );
    expect(p3).toMatchObject({ status: "ok", preview_id: "prv_3" });
    const pub2 = await publish.run({ target: "w1", from_live: true, edits: { html: [{ target: "<h1>Widget</h1>", replacement: "<h1>Widget 2</h1>" }] }, challenge_answer: "42" }, owner);
    expect(pub2).toMatchObject({ status: "ok", source: "from_live" });
    expect(challenges).toContain("publish:from_live:false");
    expect(live.get("w1")!.draft.html).toContain("<h1>Widget 2</h1>");

    // 5. Get live with source, then remove
    const liveGot = await get.run({ target: "w1", include_source: true }, owner);
    expect(liveGot).toMatchObject({ status: "ok", kind: "live", live: true, url: "https://example.com/p/w1" });
    expect(await byKey(tools, "remove").run({ target: "w1" }, owner)).toMatchObject({ status: "invalid" });
    expect(await byKey(tools, "remove").run({ target: "w1", confirm: true }, owner)).toEqual({ status: "ok", removed: true });
    expect(await get.run({ target: "w1" }, owner)).toEqual({ status: "ok", kind: "live", live: false, revision: "none" });
  });

  it("rejects invalid HTML, CSS, fonts, slots and edits with line/column diagnostics", async () => {
    const { adapter, previews } = memoryAdapter();
    const preview = byKey(createDesignMcpTools(spec, adapter), "preview");

    const bad = await preview.run(
      {
        target: "w1",
        html: `<h1>Hi</h1>\n<p onclick="x()">Bad</p>\n<a href="#visit">v</a>`,
        css: `.a { position: fixed; }`,
        fonts: ["Comic Sans MS"],
      },
      owner,
    );
    expect(bad.status).toBe("invalid");
    const errors = bad.errors as Record<string, string>;
    expect(Object.keys(errors).sort()).toEqual(["css", "fonts", "html"]);
    const htmlErrors = bad.html_errors as { code: string; line: number; column: number }[];
    expect(htmlErrors.some((e) => e.code === "attr-event-handler" && e.line === 2)).toBe(true);
    expect(htmlErrors.some((e) => e.code === "slot-missing")).toBe(true);
    const cssErrors = bad.css_errors as { code: string; line: number; column: number }[];
    expect(cssErrors[0]).toMatchObject({ code: "position-not-allowed", line: 1 });
    expect(cssErrors[0]!.column).toBeGreaterThan(0);
    expect(errors.fonts).toMatch(/Comic Sans MS/);
    expect(previews.size).toBe(0);

    // Mode errors
    expect(await preview.run({ target: "w1" }, owner)).toMatchObject({ status: "invalid", errors: { html: expect.any(String) } });
    expect(await preview.run({ target: "w1", html: GOOD_HTML, from_live: true }, owner)).toMatchObject({ status: "invalid" });
    expect(await preview.run({ target: "w1", from_preview: "prv_9" }, owner)).toMatchObject({ status: "invalid", errors: { edits: expect.any(String) } });
    expect(await preview.run({ target: "w1", from_preview: "prv_9", edits: { html: [{ target: "a", replacement: "b" }] } }, owner)).toMatchObject({
      status: "invalid",
      errors: { from_preview: "Unknown or expired preview id." },
    });
    expect(await preview.run({ target: "w1", from_live: true, edits: { css: [{ target: "x", replacement: "y" }] } }, owner)).toMatchObject({
      status: "invalid",
      errors: { from_live: expect.stringMatching(/no live design/) },
    });

    // Edit target errors carry the field path
    await preview.run({ target: "w1", html: GOOD_HTML, css: GOOD_CSS }, owner);
    const missEdit = await preview.run({ target: "w1", from_preview: "prv_1", edits: { html: [{ target: "<h2>nope</h2>", replacement: "" }] } }, owner);
    expect(missEdit).toMatchObject({ status: "invalid", errors: { "edits.html.0": expect.stringMatching(/Target not found/) } });

    // Preview of another target cannot be reused
    expect(await preview.run({ target: "w2", from_preview: "prv_1", edits: { html: [{ target: "Fast.", replacement: "Slow." }] } }, owner)).toMatchObject({
      status: "invalid",
      errors: { from_preview: expect.stringMatching(/another page/) },
    });

    // Schema errors and auth
    expect(await preview.run({ target: "", html: "x" }, owner)).toMatchObject({ status: "invalid", errors: { target: expect.any(String) } });
    expect(await preview.run({ target: "w1", html: GOOD_HTML }, { user: "intruder" })).toEqual({ status: "forbidden", message: "Not your page." });
    expect(await preview.run({ target: "missing", html: GOOD_HTML }, owner)).toEqual({ status: "not_found" });
  });

  it("holds fields that come in through edits to the host's rules", async () => {
    const { adapter, live } = memoryAdapter();
    live.set("w1", { draft: { html: GOOD_HTML, css: GOOD_CSS, fields: { price: 10 } }, url: "u" });
    const publish = byKey(createDesignMcpTools(spec, adapter, { fieldsSchema: z.object({ price: z.number().max(100) }).strict() }), "publish");
    const run = (fields: Record<string, unknown>) => publish.run({ target: "w1", from_live: true, edits: { fields } }, owner);
    expect(await run({ price: 1000 })).toMatchObject({ status: "invalid" });
    expect(await run({ verified: true })).toMatchObject({ status: "invalid" });
    expect(live.get("w1")!.draft.fields).toEqual({ price: 10 });
    expect(await run({ price: 20 })).toMatchObject({ status: "ok" });
    expect(live.get("w1")!.draft.fields).toEqual({ price: 20 });
  });

  it("checks a design with what the site draws around it", async () => {
    const { adapter } = memoryAdapter();
    const html = GOOD_HTML.replace("<shop-vote></shop-vote>", '<div class="away"><shop-vote></shop-vote></div>');
    const run = (host: typeof adapter) => byKey(createDesignMcpTools(spec, host), "publish").run({ target: "w1", html, css: GOOD_CSS }, owner);
    expect(await run({ ...adapter, renderInput: () => ({ sharedCss: ".away{display:none}" }) })).toMatchObject({ status: "invalid" });
    expect(await run(adapter)).toMatchObject({ status: "ok" });
  });

  it("blocks publishing through beforePublish moderation", async () => {
    const beforePublish = vi.fn((..._args: unknown[]) => ({ ok: false as const, reason: "Hidden text aimed at AI.", issues: [{ rule: 3 }] }));
    const { adapter, live } = memoryAdapter({ beforePublish });
    const tools = createDesignMcpTools(spec, adapter);
    const p = await byKey(tools, "preview").run({ target: "w1", html: GOOD_HTML, css: GOOD_CSS }, owner);
    const pub = await byKey(tools, "publish").run({ target: "w1", from_preview: p.preview_id }, owner);
    expect(pub).toEqual({ status: "blocked", reason: "Hidden text aimed at AI.", issues: [{ rule: 3 }] });
    expect(beforePublish).toHaveBeenCalledOnce();
    expect(beforePublish.mock.calls[0]![3]).toMatchObject({ operation: "publish", source: "from_preview", unedited: true });
    expect(live.size).toBe(0);
  });

  it("puts nothing live when the review doesn't answer", async () => {
    const { adapter, live } = memoryAdapter({ beforePublish: () => Promise.reject(new Error("model is down")) });
    const publish = byKey(createDesignMcpTools(spec, adapter), "publish");
    await expect(publish.run({ target: "w1", html: GOOD_HTML, css: GOOD_CSS }, owner)).rejects.toThrow("model is down");
    expect(live.size).toBe(0);
  });

  it("warns once when nobody reads the pages", async () => {
    vi.resetModules();
    const fresh = await import("../src/mcp/tools");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const { adapter } = memoryAdapter();
      fresh.createDesignMcpTools(spec, { ...adapter, beforePublish: () => ({ ok: true }) });
      fresh.createDesignMcpTools(spec, adapter, { reviewedElsewhere: true });
      expect(warn).not.toHaveBeenCalled();
      fresh.createDesignMcpTools(spec, adapter);
      fresh.createDesignMcpTools(spec, adapter);
      expect(warn).toHaveBeenCalledOnce();
      expect(warn.mock.calls[0]![0]).toContain("beforePublish");
    } finally {
      warn.mockRestore();
    }
  });

  describe("with a browser that looks at the page", () => {
    const drawn = { renderOptions: () => ({ resolveSlots: () => ({ vote: "<button>Vote</button>" }) }) };
    const start = (lookAtPage: DesignHostAdapter<Ctx, Caller>["lookAtPage"], overrides: Partial<DesignHostAdapter<Ctx, Caller>> = drawn) => {
      const { adapter, live } = memoryAdapter({ ...overrides, lookAtPage });
      const saveLive = vi.spyOn(adapter, "saveLive");
      const tools = createDesignMcpTools(spec, adapter);
      const run = (key: string) => byKey(tools, key).run({ target: "w1", html: GOOD_HTML, css: GOOD_CSS }, owner);
      return { run, live, meta: () => saveLive.mock.calls[0]![4] };
    };

    it("refuses to publish a page on which visitors do not see a protected slot", async () => {
      const look = vi.fn(async () => [{ slot: "vote", at: 1, widths: [320, 440], why: '<img class="wide"> lies over it' }]);
      const { run, live } = start(look);
      expect(await run("preview")).toMatchObject({ status: "ok" });
      expect(look).not.toHaveBeenCalled();
      const res = await run("publish");
      expect(res).toMatchObject({ status: "invalid", html_errors: [{ code: "protected-slot-unseen", params: { name: "vote #2", widths: "320, 440" } }] });
      expect((res.html_errors as { message: string }[])[0]!.message).toContain('<img class="wide"> lies over it');
      expect(live.size).toBe(0);
    });

    it("publishes when the browser finds nothing, and when it does not answer, with the reason", async () => {
      const seen = start(async () => []);
      expect(await seen.run("publish")).toMatchObject({ status: "ok" });
      expect(seen.meta()).toMatchObject({ looked: true });
      const broken = start(async () => { throw new Error("no browser left"); });
      expect(await broken.run("publish")).toMatchObject({ status: "ok" });
      expect(broken.meta()).toMatchObject({ looked: false, lookError: new Error("no browser left") });
      const forgotten = start((async () => {}) as never);
      expect(await forgotten.run("publish")).toMatchObject({ status: "ok" });
      expect(forgotten.meta()).toMatchObject({ looked: false, lookError: expect.any(TypeError) });
      vi.useFakeTimers();
      try {
        const silent = start(() => new Promise(() => {}));
        const res = silent.run("publish");
        await vi.advanceTimersByTimeAsync(30_000);
        expect(await res).toMatchObject({ status: "ok" });
        expect(silent.meta()).toMatchObject({ looked: false, lookError: expect.any(Error) });
      } finally {
        vi.useRealTimers();
      }
    });

    it("does not open a page without protected parts", async () => {
      const look = vi.fn(async () => []);
      const { run, meta } = start(look, {});
      expect(await run("publish")).toMatchObject({ status: "ok" });
      expect(look).not.toHaveBeenCalled();
      expect(meta()).not.toHaveProperty("looked");
    });
  });

  it("enforces verifyChallenge on new content and skips it only for unedited verified previews", async () => {
    const verifyChallenge = vi.fn((input: { token?: string; answer?: string }) =>
      input.token === "t" && input.answer === "ok" ? ({ ok: true } as const) : ({ ok: false, code: "missing", message: "Solve the challenge." } as const),
    );
    const { adapter, previews } = memoryAdapter({ verifyChallenge });
    const tools = createDesignMcpTools(spec, adapter);
    expect(Object.keys(byKey(tools, "preview").inputSchema.shape)).toContain("challenge_token");

    const fail = await byKey(tools, "preview").run({ target: "w1", html: GOOD_HTML }, owner);
    expect(fail).toEqual({ status: "challenge_failed", code: "missing", message: "Solve the challenge." });
    expect(previews.size).toBe(0);

    const okPrev = await byKey(tools, "preview").run({ target: "w1", html: GOOD_HTML, challenge_token: "t", challenge_answer: "ok" }, owner);
    expect(okPrev.status).toBe("ok");
    expect(previews.get(okPrev.preview_id as string)!.verified).toBe(true);

    verifyChallenge.mockClear();
    // Edited promotion must re-verify
    const editedPub = await byKey(tools, "publish").run(
      { target: "w1", from_preview: okPrev.preview_id, edits: { html: [{ target: "Fast.", replacement: "Faster." }] } },
      owner,
    );
    expect(editedPub.status).toBe("challenge_failed");
    expect(verifyChallenge).toHaveBeenCalledOnce();

    // Unedited promotion skips it
    verifyChallenge.mockClear();
    const pub = await byKey(tools, "publish").run({ target: "w1", from_preview: okPrev.preview_id }, owner);
    expect(pub.status).toBe("ok");
    expect(verifyChallenge).not.toHaveBeenCalled();

    // A preview stored as unverified is challenged even when unedited
    previews.set("prv_u", { id: "prv_u", target: "w1", draft: { html: GOOD_HTML, css: "" }, url: "u", verified: false });
    expect((await byKey(tools, "publish").run({ target: "w1", from_preview: "prv_u" }, owner)).status).toBe("challenge_failed");
  });

  it("returns the guide as JSON or markdown and registers on a structural MCP server", async () => {
    const { adapter } = memoryAdapter();
    const tools = createDesignMcpTools(spec, adapter, { toolMeta: { preview: toolUiMeta("ui://x/view.html") } });
    const guideTool = byKey(tools, "guide");
    const json = await guideTool.run({ target: "w1" }, owner);
    expect((json.guide as { slots: { cardinality: unknown }[] }).slots[0]!.cardinality).toEqual({ min: 1, max: 2 });
    const md = await guideTool.run({ format: "markdown" }, owner);
    expect(toCallToolResult(md).content[0]!.text).toMatch(/^# listing design guide/);

    const registered: { name: string; config: Record<string, unknown>; handler: (a: unknown, e: unknown) => Promise<unknown> }[] = [];
    const server = {
      registerTool(name: string, config: Record<string, unknown>, handler: (a: unknown, e: unknown) => Promise<never>) {
        registered.push({ name, config, handler });
      },
    };
    const onError = vi.fn();
    const boom: DesignMcpTool<Caller> = { ...guideTool, name: "boom", run: () => Promise.reject(new Error("db down")) };
    registerDesignMcpTools(server, [...tools, boom], (extra) => (extra as { caller: Caller }).caller, onError);
    expect(registered.map((r) => r.name)).toContain("preview_design");
    expect(registered.find((r) => r.name === "preview_design")!.config._meta).toEqual({ ui: { resourceUri: "ui://x/view.html" }, "ui/resourceUri": "ui://x/view.html" });
    const res = (await registered.find((r) => r.name === "preview_design")!.handler({ target: "w1", html: GOOD_HTML }, { caller: owner })) as {
      structuredContent: { status: string };
      isError?: boolean;
    };
    expect(res.structuredContent.status).toBe("ok");
    expect(res.isError).toBeUndefined();
    const err = (await registered.find((r) => r.name === "boom")!.handler({}, { caller: owner })) as { isError: boolean; structuredContent: unknown };
    expect(err).toMatchObject({ isError: true, structuredContent: { status: "try_again_later" } });
    expect(onError).toHaveBeenCalledOnce();
  });
});

describe("MCP App viewer", () => {
  it("versions the viewer URI and builds CSP metadata", () => {
    expect(previewViewerUri("ui://app/design-view", "a1b2-c3d4-e5f6-7890")).toBe("ui://app/design-view.a1b2c3d4e5f6.html");
    expect(previewViewerUri("ui://app/design-view.html")).toBe("ui://app/design-view.html");
    expect(MCP_APP_MIME).toBe("text/html;profile=mcp-app");
    const meta = previewViewerResourceMeta({ resourceDomains: ["https://img.example/x", "javascript:alert(1)"], connectDomains: ["https://example.com/api"] });
    expect(meta).toEqual({
      ui: {
        prefersBorder: false,
        csp: {
          resourceDomains: ["https://img.example"],
          connectDomains: ["https://example.com"],
          frameDomains: ["https://www.youtube-nocookie.com", "https://player.vimeo.com"],
        },
        permissions: { clipboardWrite: {} },
      },
    });
  });

  it("builds self-contained HTML with CSP and no script breakouts", () => {
    const html = buildPreviewViewerHtml({
      title: `Evil </script><script>alert(1)</script>`,
      httpFallbackUrl: "https://example.com/api/view",
      resourceDomains: ["https://img.example"],
      behaviourScripts: [`window.x = "</script><script>alert(2)</script>";`],
      labels: { open: "Open </script>" },
      fontFaceCss: `@font-face{font-family:"X"}</style><script>`,
    });
    expect(html.startsWith("<!DOCTYPE html>")).toBe(true);
    expect(html).toContain('<meta http-equiv="Content-Security-Policy"');
    expect(html).toContain("default-src &#39;none&#39;".replace(/&#39;/g, "'"));
    expect(html).toContain("connect-src https://example.com");
    expect(html).toContain("img-src data: blob: https://img.example");
    expect(html).toContain("frame-src https://www.youtube-nocookie.com https://player.vimeo.com");
    // Only our own three script elements (config, behaviour bundle, controller) ever close
    expect(html.match(/<\/script>/gi)!.length).toBe(3);
    expect(html).not.toMatch(/<\/script><script>alert/i);
    expect(html).toContain("<\\/script><script>alert(2)");
    expect(html).not.toContain("</style><script>");
    expect(html).toContain("&lt;/script&gt;");
    expect(html).toContain('"httpFallbackUrl":"https://example.com/api/view"');
    expect(html).toContain('"protocolVersion":"2026-01-26"');
    expect(html).toContain("ui/initialize");
    expect(html).not.toMatch(/src="https?:/);
  });

  describe("in a chat app", () => {
    type Msg = { id?: number; method: string; params: Record<string, unknown> };

    async function openViewer(hostContext: Record<string, unknown>, hostCapabilities: Record<string, unknown> = {}, options: Parameters<typeof buildPreviewViewerHtml>[0] = {}) {
      const win = new Window();
      const doc = win.document;
      const html = buildPreviewViewerHtml(options);
      doc.head.innerHTML = `<style id="v-page-fonts"></style>`;
      doc.body.innerHTML = html.slice(html.indexOf("<header"), html.indexOf("</main>") + 7);
      const sent: Msg[] = [];
      const parent = { postMessage: (m: Msg) => sent.push(m) };
      Object.defineProperty(win, "parent", { value: parent });
      const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join("\n");
      new Function("window", "document", "ResizeObserver", "navigator", scripts)(win, doc, undefined, {});
      const receive = async (data: Record<string, unknown>) => {
        const ev = new win.MessageEvent("message", { data: { jsonrpc: "2.0", ...data } });
        Object.defineProperty(ev, "source", { value: parent });
        win.dispatchEvent(ev);
        await new Promise((r) => setTimeout(r, 0));
      };
      const init = sent.find((m) => m.method === "ui/initialize")!;
      await receive({ id: init.id, result: { hostCapabilities, hostContext } });
      const button = doc.getElementById("v-fullscreen") as unknown as HTMLButtonElement;
      const requests = () => sent.filter((m) => m.method === "ui/request-display-mode");
      const el = (id: string) => doc.getElementById(id) as unknown as HTMLTextAreaElement;
      const last = (method: string) => sent.filter((m) => m.method === method).at(-1);
      return { init, button, receive, requests, el, last };
    }

    const both = { displayMode: "inline", availableDisplayModes: ["inline", "fullscreen"] };

    it("declares both modes and switches there and back", async () => {
      const v = await openViewer(both);
      expect(v.init.params.appCapabilities).toEqual({ availableDisplayModes: ["inline", "fullscreen"] });
      expect(v.button.hidden).toBe(false);
      v.button.click();
      expect(v.requests()[0]!.params).toEqual({ mode: "fullscreen" });
      await v.receive({ id: v.requests()[0]!.id, result: { mode: "fullscreen" } });
      expect(v.button.textContent).toBe("Exit full screen");
      v.button.click();
      expect(v.requests()[1]!.params).toEqual({ mode: "inline" });
      // The person can also leave full screen through the host's own controls.
      await v.receive({ method: "ui/notifications/host-context-changed", params: { displayMode: "inline" } });
      expect(v.button.textContent).toBe("Full screen");
      expect(v.button.hidden).toBe(false);
    });

    it("stays inline when the host declines", async () => {
      const v = await openViewer(both);
      v.button.click();
      await v.receive({ id: v.requests()[0]!.id, result: { mode: "inline" } });
      expect(v.button.textContent).toBe("Full screen");
    });

    it("hides the button when the host has no full screen", async () => {
      expect((await openViewer({})).button.hidden).toBe(true);
      expect((await openViewer({ availableDisplayModes: ["inline"] })).button.hidden).toBe(true);
    });

    const all = { serverTools: {}, message: { text: {} }, updateModelContext: { text: {} } };
    const page = { status: "ok", kind: "preview", previewId: "prv_1", url: "https://example.com/preview/prv_1", css: "", bodyHtml: "<h1>Hi</h1>", bundles: [] };
    async function openPreview(caps: Record<string, unknown>, options: Parameters<typeof buildPreviewViewerHtml>[0] = { publishToolName: "publish_design" }, shown: Record<string, unknown> = page) {
      const v = await openViewer({}, caps, options);
      await v.receive({ method: "ui/notifications/tool-input", params: { arguments: { target: "w1" } } });
      await v.receive({ method: "ui/notifications/tool-result", params: { structuredContent: { ...shown } } });
      return v;
    }

    it("shows the page when the chat passes on only the text of an answer", async () => {
      const v = await openViewer({}, all);
      await v.receive({ method: "ui/notifications/tool-input", params: { arguments: { target: "w1" } } });
      await v.receive({ method: "ui/notifications/tool-result", params: { content: [{ type: "text", text: JSON.stringify({ status: "ok", preview_id: "prv_1" }) }] } });
      const call = v.last("tools/call")!;
      expect(call.params.arguments).toEqual({ target: "w1", preview_id: "prv_1" });
      await v.receive({ id: call.id, result: { content: [{ type: "text", text: JSON.stringify(page) }] } });
      expect(v.el("v-state").hidden).toBe(true);
      expect(v.el("v-stage").hidden).toBe(false);
    });

    it("says why a page can't be shown", async () => {
      const answers: [Record<string, unknown>, string][] = [
        [{ result: { content: [{ type: "text", text: "Too large for the widget." }], isError: true } }, "Too large for the widget."],
        [{ result: { structuredContent: { status: "not_found" } } }, "not_found"],
        [{ result: { content: [] } }, "The chat passed on an empty answer."],
        [{ error: { code: -32000, message: "Not allowed here." } }, "Not allowed here."],
      ];
      for (const [answer, reason] of answers) {
        const v = await openViewer({}, all);
        await v.receive({ method: "ui/notifications/tool-input", params: { arguments: { target: "w1" } } });
        await v.receive({ method: "ui/notifications/tool-result", params: { structuredContent: { status: "ok", preview_id: "prv_1" } } });
        await v.receive({ id: v.last("tools/call")!.id, ...answer });
        expect(v.el("v-state").textContent).toContain(reason);
      }
    });

    it("publishes the preview on screen, only after a second click", async () => {
      const v = await openPreview(all);
      v.el("v-approve").click();
      expect(v.last("tools/call")).toBeUndefined();
      v.el("v-panel-cancel").click();
      expect(v.el("v-panel").hidden).toBe(true);

      v.el("v-approve").click();
      v.el("v-panel-ok").click();
      const call = v.last("tools/call")!;
      expect(call.params).toEqual({ name: "publish_design", arguments: { target: "w1", from_preview: "prv_1" } });
      expect(v.el("v-panel-ok").disabled).toBe(true);
      await v.receive({ id: call.id, result: { structuredContent: { status: "ok", url: "https://example.com/p/w1" } } });
      expect(v.el("v-panel").hidden).toBe(true);
      expect(v.el("v-approve").hidden).toBe(true);
      expect(v.el("v-banner").textContent).toContain("https://example.com/p/w1");
      expect(JSON.stringify(v.last("ui/update-model-context")!.params)).toContain("prv_1");
    });

    it("shows why publishing was refused and lets the person try again", async () => {
      const v = await openPreview(all);
      v.el("v-approve").click();
      v.el("v-panel-ok").click();
      await v.receive({ id: v.last("tools/call")!.id, result: { isError: true, structuredContent: { status: "blocked", reason: "Not allowed here" } } });
      expect(v.el("v-panel-note").textContent).toBe("Not allowed here");
      expect(v.el("v-panel-ok").disabled).toBe(false);
      expect(v.el("v-banner").textContent).toBe("Preview, not published yet");
    });

    it("offers approving only where it works", async () => {
      expect((await openPreview(all)).el("v-approve").hidden).toBe(false);
      expect((await openPreview(all, {})).el("v-approve").hidden).toBe(true);
      expect((await openPreview({})).el("v-approve").hidden).toBe(true);
      expect((await openPreview(all, undefined, { ...page, publishedUrl: "https://example.com/p/w1" })).el("v-approve").hidden).toBe(true);
      expect((await openPreview(all, undefined, { ...page, kind: "live" })).el("v-approve").hidden).toBe(true);
    });

    it("sends what should change into the chat, and keeps the text when that fails", async () => {
      expect((await openPreview({})).el("v-changes").hidden).toBe(true);
      const v = await openPreview(all);
      v.el("v-changes").click();
      v.el("v-panel-ok").click();
      expect(v.last("ui/message")).toBeUndefined();
      v.el("v-panel-input").value = "Bigger title";
      v.el("v-panel-ok").click();
      expect(v.last("ui/message")!.params).toEqual({ role: "user", content: [{ type: "text", text: "Please change this design (w1, prv_1):\nBigger title" }] });
      await v.receive({ id: v.last("ui/message")!.id, error: { code: -32000, message: "denied" } });
      expect(v.el("v-panel-note").hidden).toBe(false);
      expect(v.el("v-panel-input").value).toBe("Bigger title");
      v.el("v-panel-ok").click();
      await v.receive({ id: v.last("ui/message")!.id, result: {} });
      expect(v.el("v-panel").hidden).toBe(true);
    });

    it("shows the link to copy by hand when the chat blocks the clipboard", async () => {
      const v = await openPreview({});
      v.el("v-copy").click();
      await new Promise((r) => setTimeout(r, 5));
      expect(v.el("v-panel-input").value).toBe("https://example.com/preview/prv_1");
      expect(v.el("v-panel-ok").hidden).toBe(true);
    });
  });

  describe("when two people change the same page", () => {
    const edit = (target: string, replacement: string) => ({ html: [{ target, replacement }] });
    async function start(overrides: Partial<DesignHostAdapter<Ctx, Caller>> = {}) {
      const memory = memoryAdapter(overrides);
      const tools = createDesignMcpTools(spec, memory.adapter);
      const run = (key: string, input: Record<string, unknown>) => byKey(tools, key).run({ target: "w1", ...input }, owner);
      const first = await run("preview", { html: GOOD_HTML, css: GOOD_CSS });
      await run("publish", { from_preview: first.preview_id });
      return { ...memory, run, first };
    }

    it("keeps the newer work, and replaces it only when told to", async () => {
      const { run, live } = await start();
      const mine = await run("preview", { from_live: true, edits: edit("Fast.", "Mine.") });
      const theirs = await run("preview", { from_live: true, edits: edit("Fast.", "Theirs.") });
      await run("publish", { from_preview: theirs.preview_id });
      const refused = await run("publish", { from_preview: mine.preview_id });
      expect(refused).toMatchObject({ status: "invalid", errors: { revision: expect.stringContaining("get_design") }, live_url: "https://example.com/p/w1" });
      expect(live.get("w1")!.draft.html).toContain("Theirs.");
      expect(await run("publish", { from_preview: mine.preview_id, overwrite: true })).toMatchObject({ status: "ok" });
      expect(live.get("w1")!.draft.html).toContain("Mine.");
    });

    it("lets one person go on from their own previews, published or not", async () => {
      const { run, first } = await start();
      const second = await run("preview", { from_preview: first.preview_id, edits: edit("Fast.", "Two.") });
      const third = await run("preview", { from_preview: second.preview_id, edits: edit("Two.", "Three.") });
      for (const p of [second, third, third]) expect(await run("publish", { from_preview: p.preview_id })).toMatchObject({ status: "ok" });
    });

    it("publishes after a long row of small edits, and still sees newer work", async () => {
      const { run } = await start();
      const row = async (word: string) => {
        let last = await run("preview", { from_live: true, edits: edit("Fast.", `${word} 0.`) });
        for (let i = 0; i < 45; i++) last = await run("preview", { from_preview: last.preview_id, edits: edit(`${word} ${i}.`, `${word} ${i + 1}.`) });
        return last.preview_id;
      };
      const [mine, theirs] = [await row("Mine"), await row("Theirs")];
      expect(await run("publish", { from_preview: mine })).toMatchObject({ status: "ok" });
      expect(await run("publish", { from_preview: theirs })).toMatchObject({ status: "invalid" });
    });

    it("compares full html with the revision it started from", async () => {
      const { run } = await start();
      const { revision } = await run("get", {});
      expect(await run("publish", { html: GOOD_HTML.replace("Fast.", "New."), css: GOOD_CSS, revision })).toMatchObject({ status: "ok" });
      expect(await run("publish", { html: GOOD_HTML.replace("Fast.", "Old."), css: GOOD_CSS, revision })).toMatchObject({ status: "invalid" });
      const late = await run("preview", { html: GOOD_HTML.replace("Fast.", "Old."), css: GOOD_CSS, revision });
      expect(await run("publish", { from_preview: late.preview_id })).toMatchObject({ status: "invalid" });
    });

    it("does not bring back a removed page, and looks again after a review", async () => {
      const { run, first, live } = await start();
      await run("remove", { confirm: true });
      expect(await run("publish", { from_preview: first.preview_id })).toMatchObject({ status: "ok" }); // It was made when nothing was live.
      const change = await run("preview", { from_live: true, edits: edit("Fast.", "Slow.") });
      await run("remove", { confirm: true });
      expect(await run("publish", { from_preview: change.preview_id })).toMatchObject({ status: "invalid", live_revision: "none" });
      expect(live.has("w1")).toBe(false);

      const other = await start({ beforePublish: () => ({ ok: true }) });
      other.adapter.beforePublish = () => {
        other.live.set("w1", { draft: { html: "<h1>Theirs</h1>", css: "" }, url: "u" });
        return { ok: true };
      };
      const slow = await other.run("preview", { from_live: true, edits: edit("Fast.", "Slow.") });
      expect(await other.run("publish", { from_preview: slow.preview_id })).toMatchObject({ status: "invalid" });
    });

    it("publishes as before for a host that does not store basedOn", async () => {
      const { run, previews } = await start();
      const mine = await run("preview", { from_live: true, edits: edit("Fast.", "Mine.") });
      const theirs = await run("preview", { from_live: true, edits: edit("Fast.", "Theirs.") });
      for (const [id, p] of previews) previews.set(id, { ...p, basedOn: undefined });
      for (const p of [theirs, mine]) expect(await run("publish", { from_preview: p.preview_id })).toMatchObject({ status: "ok" });
    });
  });

  it("sets up the tools and the viewer from one set of names and addresses", async () => {
    const { adapter } = memoryAdapter();
    const viewer = { uri: "ui://app/design-view.html", deployId: "abc123", httpFallbackUrl: "https://example.com/api/view", behaviourScripts: async () => ["/*core*/"] };
    const app = createDesignMcpApp(spec, adapter, { toolPrefix: "listing_", targetField: "listing", toolMeta: { publish: { ui: { visibility: ["model", "app"] }, own: 1 } }, viewer });
    const uri = "ui://app/design-view.abc123.html";
    const view = app.tools.find((t) => t.key === "view")!;
    expect(view.name).toBe("listing_render_design_view");
    expect(byKey(app.tools, "preview")._meta).toEqual({ ui: { resourceUri: uri }, "ui/resourceUri": uri });
    expect(byKey(app.tools, "publish")._meta).toEqual({ ui: { resourceUri: uri, visibility: ["model", "app"] }, "ui/resourceUri": uri, own: 1 });
    expect(app.viewer.meta).toMatchObject({ ui: { csp: { connectDomains: ["https://example.com"] } } });
    const [resource] = (await app.viewer.read()).contents;
    expect(resource).toMatchObject({ uri, mimeType: MCP_APP_MIME, _meta: app.viewer.meta });
    for (const part of ['"viewTool":"listing_render_design_view"', '"publishTool":"listing_publish_design"', '"targetField":"listing"', "/*core*/"]) expect(resource!.text).toContain(part);
    const p = await byKey(app.tools, "preview").run({ listing: "w1", html: GOOD_HTML, css: GOOD_CSS }, owner);
    expect(await view.run({ listing: "w1", preview_id: p.preview_id }, owner)).toMatchObject({ status: "ok", kind: "preview" });

    expect(await createDesignMcpApp(spec, adapter, { viewer: { uri, approve: false } }).viewer.html()).not.toContain('"publishTool"');
    // The real server type and its own checks accept it.
    app.register(new McpServer({ name: "test", version: "1" }), () => owner);
  });

  it("renders live designs and previews through the app-only view tool", async () => {
    const { adapter } = memoryAdapter();
    const tools = createDesignMcpTools(spec, adapter);
    const view = createDesignViewTool(spec, adapter, { resourceUri: "ui://app/design-view.html" });
    expect(view._meta).toEqual({ ui: { visibility: ["app"], resourceUri: "ui://app/design-view.html" } });

    const p = await byKey(tools, "preview").run({ target: "w1", html: GOOD_HTML, css: GOOD_CSS }, owner);
    const pv = await view.run({ target: "w1", preview_id: p.preview_id }, owner);
    expect(pv).toMatchObject({ status: "ok", kind: "preview", previewId: p.preview_id, bundles: [] });
    expect(pv.bodyHtml).toMatch(/^<div class="ap-page"><h1>Widget<\/h1>/);
    expect(pv.css).toContain("h1{font-family:Inter");

    expect(await view.run({ target: "w1" }, owner)).toEqual({ status: "not_found" });
    await byKey(tools, "publish").run({ target: "w1", from_preview: p.preview_id }, owner);
    expect(await view.run({ target: "w1" }, owner)).toMatchObject({ status: "ok", kind: "live", url: "https://example.com/p/w1" });
    expect(await view.run({ target: "w1" }, { user: "intruder" })).toMatchObject({ status: "forbidden" });
  });
});

describe("the site's owner", () => {
  /** Bob made "his"; nobody has claimed "free" yet. */
  function directory(overrides: Partial<DesignHostAdapter<Ctx, Caller>> = {}) {
    const claims = new Map([["his", "bob"]]);
    const asked: string[] = [];
    const metas: unknown[] = [];
    const base = memoryAdapter();
    const adapter: DesignHostAdapter<Ctx, Caller> = {
      ...base.adapter,
      resolveContext(target, caller) {
        if (!caller.user) return { ok: false, status: "unauthenticated" };
        if (target === "missing") return { ok: false, status: "not_found" };
        return claims.get(target) === caller.user ? { ok: true, context: { target, voteMin: 1 } } : { ok: false, status: "forbidden" };
      },
      siteOwner: {
        isOwner: (caller) => caller.user === "site",
        unclaimed(target) {
          asked.push(target);
          return claims.has(target) ? null : { target, voteMin: 1 };
        },
      },
      saveLive(target, draft, rendered, ctx, meta) {
        metas.push(meta);
        return base.adapter.saveLive(target, draft, rendered, ctx, meta);
      },
      ...overrides,
    };
    const app = createDesignMcpApp(spec, adapter, { viewer: { uri: "ui://t/v.html" } });
    const call = (key: DesignMcpTool["key"], user: string, target: string, input: Record<string, unknown> = {}) =>
      app.tools.find((t) => t.key === key)!.run({ target, ...input }, { user });
    return { ...base, claims, asked, metas, call };
  }
  const good = { html: GOOD_HTML, css: GOOD_CSS };

  it("makes, changes and removes a page nobody has claimed, and says who did it", async () => {
    const { call, metas, live } = directory();
    const preview = await call("preview", "site", "free", good);
    expect(preview).toMatchObject({ status: "ok", acting_as: "site_owner" });
    expect(await call("view", "site", "free", { preview_id: preview.preview_id })).toMatchObject({ status: "ok", kind: "preview" });
    expect(await call("publish", "site", "free", { from_preview: preview.preview_id })).toMatchObject({ status: "ok", acting_as: "site_owner" });
    expect(metas).toEqual([expect.objectContaining({ bySiteOwner: true })]);
    expect(await call("get", "site", "free")).toMatchObject({ live: true, acting_as: "site_owner" });
    expect(await call("remove", "site", "free", { confirm: true })).toMatchObject({ status: "ok" });
    expect(live.has("free")).toBe(false);
  });

  it("gives the same page checks as everyone gets", async () => {
    const { call, live } = directory();
    expect(await call("publish", "site", "free", { html: `${GOOD_HTML}<script>1</script>`, css: "" })).toMatchObject({ status: "invalid" });
    expect(live.size).toBe(0);
  });

  it("can do nothing with a claimed page, by any tool", async () => {
    const { call, live } = directory();
    await call("publish", "bob", "his", good);
    const inputs = { guide: {}, get: { include_source: true }, preview: good, publish: good, remove: { confirm: true }, view: {} };
    for (const [key, input] of Object.entries(inputs)) {
      const out = await call(key as DesignMcpTool["key"], "site", "his", input);
      expect(out, key).toEqual({ status: "forbidden", message: expect.stringContaining("claimed") });
    }
    expect(live.has("his")).toBe(true);
  });

  it("loses the page when someone claims it, who can then change and remove it", async () => {
    const { call, claims, metas } = directory();
    const { preview_id } = await call("preview", "site", "free", good);
    await call("publish", "site", "free", good);
    claims.set("free", "ann");
    expect(await call("publish", "site", "free", { from_preview: preview_id })).toMatchObject({ status: "forbidden" });
    const changed = await call("publish", "ann", "free", { from_live: true, edits: { html: [{ target: "Fast.", replacement: "Mine." }] } });
    expect(changed).toMatchObject({ status: "ok" });
    expect(changed).not.toHaveProperty("acting_as");
    expect(metas.at(-1)).not.toHaveProperty("bySiteOwner");
    expect(await call("remove", "ann", "free", { confirm: true })).toMatchObject({ status: "ok" });
  });

  it("doesn't publish when the page is claimed during the review", async () => {
    const seen: unknown[] = [];
    const site = directory({
      beforePublish(_draft, _rendered, _ctx, info) {
        seen.push(info.bySiteOwner);
        site.claims.set("free", "ann");
        return { ok: true };
      },
    });
    expect(await site.call("publish", "site", "free", good)).toMatchObject({ status: "forbidden" });
    expect(seen).toEqual([true]);
    expect(site.live.size).toBe(0);
  });

  it("changes nothing for anyone else, or without the setting", async () => {
    const { call, asked } = directory();
    expect(await call("publish", "eve", "free", good)).toEqual({ status: "forbidden" });
    expect(await call("publish", "", "free", good)).toEqual({ status: "unauthenticated" });
    expect(await call("publish", "site", "missing", good)).toEqual({ status: "not_found" });
    expect(await call("publish", "bob", "his", good)).toMatchObject({ status: "ok" });
    expect(asked).toEqual([]);
    expect(await directory({ siteOwner: undefined }).call("publish", "site", "free", good)).toEqual({ status: "forbidden" });
    // A mistake such as returning the account instead of comparing it lets nobody in.
    const loose = directory({ siteOwner: { isOwner: (caller) => caller.user as unknown as boolean, unclaimed: (target) => ({ target, voteMin: 1 }) } });
    expect(await loose.call("publish", "eve", "free", good)).toEqual({ status: "forbidden" });
  });
});
