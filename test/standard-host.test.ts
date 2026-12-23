import { describe, expect, it } from "vitest";
import { applyDesignEdits } from "../src/edits/index.js";
import { buildDesignGuide, createDesignMcpTools, designGuideToMarkdown, type DesignHostAdapter, type StoredLiveDesign, type StoredPreviewDesign } from "../src/mcp/index.js";
import { renderPage } from "../src/render/index.js";
import { sanitizeCss, sanitizeHtml } from "../src/sanitize/index.js";
import { definePageSpec } from "../src/spec/index.js";
import { agentPageMeta, buildAgentPagesManifest } from "../src/standard/index.js";

const specFor = (isolation: "shadow-dom" | "scoped-css") =>
  definePageSpec({
    name: "t",
    isolation,
    links: { policy: "https-and-anchors" },
    media: { images: { validateSrc: (src) => ({ ok: true, resolvedSrc: src }) } },
  });
const spec = specFor("shadow-dom");

describe("marks", () => {
  it("writes the page mark and the site file", () => {
    expect(agentPageMeta()).toBe('<meta name="agent-page" content="0.1">');
    const input = { name: "Shops", guide: "https://a.example/guide", report: "https://a.example/report" };
    expect(buildAgentPagesManifest(input)).toEqual({ standard: "0.1", ...input, implementation: "pagebyagent" });
    for (const bad of [{ guide: "/guide" }, { report: "http://a.example/r" }, { mcp: "" }, { name: " " }]) {
      expect(() => buildAgentPagesManifest({ ...input, ...bad })).toThrow(TypeError);
    }
  });

  it.each(["shadow-dom", "scoped-css"] as const)("puts the disclosure on the page's own root (%s)", async (mode) => {
    const html = "<p>Hi</p>";
    expect((await renderPage(specFor(mode), { html, disclosure: "ai-assisted" })).html).toMatch(/<div class="[^"]*" ai-disclosure="ai-assisted"><p>/);
    expect((await renderPage(specFor(mode), { html })).html).not.toContain("ai-disclosure");
    expect((await renderPage(specFor(mode), { html, disclosure: '"><b>' as never })).html).not.toContain("ai-disclosure");
  });

  it("accepts the three values on a part and refuses others", () => {
    expect(sanitizeHtml('<p ai-disclosure="Human-Only">Hi</p>', spec).html).toBe('<p ai-disclosure="human-only">Hi</p>');
    const bad = sanitizeHtml('<p ai-disclosure="none">Hi</p>', spec);
    expect(bad.errors.map((e) => e.code)).toEqual(["disclosure-invalid"]);
    expect(bad.html).toBe("<p>Hi</p>");
  });
});

describe("disclosure through the tools", () => {
  function setup() {
    const live = new Map<string, StoredLiveDesign>();
    const previews = new Map<string, StoredPreviewDesign>();
    const adapter: DesignHostAdapter = {
      resolveContext: () => ({ ok: true, context: {} }),
      getLive: (t) => live.get(t) ?? null,
      saveLive: (t, draft) => (live.set(t, { draft, url: "https://a.example/p" }), { url: "https://a.example/p" }),
      removeLive: (t) => live.delete(t),
      getPreview: (id) => previews.get(id) ?? null,
      savePreview(target, draft) {
        const id = `p${previews.size + 1}`;
        previews.set(id, { id, target, draft, url: "https://a.example/v" });
        return { id, url: "https://a.example/v" };
      },
    };
    const tools = createDesignMcpTools(spec, adapter, {});
    const run = (key: string, input: Record<string, unknown>) => tools.find((t) => t.key === key)!.run({ target: "x", ...input }, {}) as Promise<Record<string, any>>;
    return { live, run };
  }

  it("follows the text: kept for styling, dropped for new words, set when the person has read it", async () => {
    const { live, run } = setup();
    expect(await run("preview", { html: "<h1>One</h1>", css: "h1{color:red}", disclosure: "ai-assisted" })).toMatchObject({ disclosure: "ai-assisted" });
    expect(await run("preview", { from_preview: "p1", edits: { css: [{ target: "red", replacement: "blue" }] } })).toMatchObject({ disclosure: "ai-assisted" });
    const changed = await run("preview", { from_preview: "p1", edits: { html: [{ target: "One", replacement: "Two" }] } });
    expect(changed.disclosure).toBeUndefined();
    expect(changed.warnings.map((w: { code: string }) => w.code)).toContain("disclosure-dropped");
    expect(await run("publish", { from_preview: "p3", disclosure: "ai-assisted" })).toMatchObject({ disclosure: "ai-assisted" });
    expect(live.get("x")!.draft).toMatchObject({ html: "<h1>Two</h1>", disclosure: "ai-assisted" });
    expect(await run("get", {})).toMatchObject({ kind: "live", disclosure: "ai-assisted" });
  });

  it("refuses another value", async () => {
    expect(await setup().run("preview", { html: "<h1>One</h1>", disclosure: "no" })).toMatchObject({ status: "invalid" });
  });

  it("keeps saying nobody read it after an edit", () => {
    const r = applyDesignEdits({ html: "<p>One</p>", css: "", disclosure: "ai-autonomous" }, { html: [{ target: "One", replacement: "Two" }] });
    expect(r.ok && r.draft.disclosure).toBe("ai-autonomous");
  });
});

it("warns about an image without alt, not about decoration", () => {
  const codes = (html: string) => sanitizeHtml(html, spec).warnings.map((w) => w.code).filter((c) => c === "image-alt");
  expect(codes('<img src="/a.png">')).toEqual(["image-alt"]);
  expect(codes('<img src="/a.png" alt=""><img src="/a.png" alt="A cup">')).toEqual([]);
});

it("treats every spoken ARIA text as page text", () => {
  const r = sanitizeHtml('<p aria-description="Call Alice">Hi</p>', spec, { transformText: (t) => t.replaceAll("Alice", "someone") });
  expect(r.html).toContain('aria-description="Call someone"');
  expect(r.text).toContain("Call someone");
});

describe("the guide names what is checked", () => {
  const guide = buildDesignGuide(spec);
  const refused = (css: string) => sanitizeCss(css, spec).errors.map((e) => e.code);

  it("lists only properties that pass, and shows them to the agent", () => {
    for (const p of guide.css.properties.filter((x) => !x.endsWith("*") && x !== "content")) {
      expect(refused(`.a{${p}:inherit}`).filter((c) => c === "property-not-allowed"), p).toEqual([]);
    }
    for (const p of ["writing-mode", "offset-path"]) {
      expect(guide.css.properties).not.toContain(p);
      expect(refused(`.a{${p}:none}`)).toEqual(["property-not-allowed"]);
    }
    expect(designGuideToMarkdown(guide)).toContain(guide.css.properties.join(", "));
  });

  it("lists only attributes that pass", () => {
    const notAllowed = (html: string) => sanitizeHtml(html, spec).errors.filter((e) => e.code === "attr-not-allowed");
    for (const a of guide.html.attributes.global) expect(notAllowed(`<p ${a}="x">Hi</p>`), a).toEqual([]);
    for (const [tag, attrs] of Object.entries(guide.html.attributes.byElement)) {
      for (const a of attrs) expect(notAllowed(`<${tag} ${a}="1"></${tag}>`), `${tag} ${a}`).toEqual([]);
    }
    expect(notAllowed("<button popovertarget=x>Hi</button>")).toHaveLength(1);
  });

  it("gives the limits as they are enforced", () => {
    const limits = guide.css.limits.join("\n");
    expect(limits).toMatch(/At most 20 selectors per rule.*at most 5 parts.*16 names/);
    expect(limits).toMatch(/nest at most 2 deep/);
    expect(limits).toMatch(/text-indent not below -200/);
    const list = (n: number) => `${Array.from({ length: n }, (_, i) => `.a${i}`).join(",")}{color:red}`;
    expect(refused(list(20))).toEqual([]);
    expect(refused(list(21))).toEqual(["too-many-selectors"]);
    expect(refused(".a .b .c .d .e{color:red}")).toEqual([]);
    expect(refused(".a .b .c .d .e .f{color:red}")).toEqual(["selector-too-complex"]);
    expect(refused(".a{text-indent:-200px}")).toEqual([]);
    expect(refused(".a{text-indent:-201px}")).toEqual(["hidden-text"]);
  });
});
