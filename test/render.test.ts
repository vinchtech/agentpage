import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { renderPage, renderTemplate } from "../src/render/index.js";
import { buildDesignGuide } from "../src/mcp/index.js";
import { sanitizeHtml } from "../src/sanitize/index.js";
import { definePageSpec } from "../src/spec/index.js";

describe("renderPage", () => {
  it("renders a scoped-css page with batched slot resolution", async () => {
    const cmsSpec = definePageSpec({
      name: "blog",
      isolation: "scoped-css",
      rootClass: "c-post",
      spareLinkSelectorClass: "button",
      slots: {
        product: {
          tag: "c-product",
          attrs: z.object({ slug: z.string().min(1) }),
        },
        post: {
          tag: "c-post",
          attrs: z.object({ slug: z.string().min(1) }),
        },
      },
      links: { policy: "https-and-anchors" },
      media: { images: { validateSrc: (s) => (s.startsWith("/media/") ? { ok: true, resolvedSrc: s } : { ok: false }) } },
    });

    const resolveSlots = vi.fn(async (uses) => {
      const m = new Map();
      for (const u of uses) {
        m.set(u, `<aside class="card">${u.name}:${u.attrs.slug}</aside>`);
      }
      return m;
    });

    const res = await renderPage(
      cmsSpec,
      {
        html: `<h1 id="top">Post Title</h1><p>Intro</p><c-product slug="widget"></c-product><c-post slug="other"></c-post><a href="https://example.com">Link</a>`,
        css: `:scope { max-width: 720px; } a { color: #05a; }`,
      },
      { resolveSlots },
    );

    expect(resolveSlots).toHaveBeenCalledTimes(1);
    expect(resolveSlots.mock.calls[0]?.[0]).toHaveLength(2);
    expect(res.errors).toEqual([]);
    expect(res.html).toBe(
      `<div style="contain:paint"><div class="c-post"><h1 id="top">Post Title</h1><p>Intro</p><aside class="card">product:widget</aside><aside class="card">post:other</aside><a href="https://example.com/" rel="nofollow ugc noopener">Link</a></div></div>`,
    );
    expect(res.css).toContain(".c-post{max-width:720px}");
    expect(res.css).toContain(".c-post a:where(:not(.button)){color:#05a}");
    expect(res.toc).toEqual([{ level: 1, id: "top", text: "Post Title" }]);
    expect(res.portableHtml).toContain("<h1>Post Title</h1>");
    expect(res.portableHtml).not.toContain("<aside");
  });

  it("renders a Shadow DOM page with protected slot, omitted fallback slots, and lazy bundles", async () => {
    const appSpec = definePageSpec({
      name: "hybrid-shadow",
      isolation: "shadow-dom",
      rootClass: "ap-page",
      enabledBundles: ["core", "media", "motion", "showcase"],
      slots: {
        vote: { tag: "shop-vote", cardinality: { min: 1 }, protected: true, protectedClasses: ["shop-vote"], interactive: "htmx" },
        maker: { tag: "shop-maker", fallback: "below" },
        notice: { fallback: "above" },
      },
      links: { policy: "https-and-anchors" },
      media: { images: { validateSrc: (s) => (s.startsWith("/media/") ? { ok: true, resolvedSrc: s } : { ok: false }) } },
      fonts: { allowedFamilies: new Set(["Inter"]) },
    });

    const res = await renderPage(
      appSpec,
      {
        html: `<div data-b-tabs data-b-weather="snow"><h1>Showcase</h1><ap-icon name="lucide:star"></ap-icon><shop-vote class="v"></shop-vote></div>`,
        css: `.hero { font-family: Inter, sans-serif; color: #fff; }`,
        themeVars: { "--bg": "#000", "--evil": "red</style><script>" },
        theme: "dark",
        lang: "en",
      },
      {
        baseCss: `.ap-page { margin: 0; }`,
        fontFaceCss: (fonts) => fonts.map((f) => `@font-face{font-family:"${f}"}`).join(""),
        renderIcon: (i) => `<svg data-icon="${i.set}:${i.name}"></svg>`,
        resolveSlots: () => ({ vote: `<button hx-post="/vote">12</button>` }),
      },
    );

    expect(res.errors).toEqual([]);
    expect(res.placedSlots).toEqual(new Set(["vote"]));
    expect(res.omittedFallbackSlots).toEqual([
      { name: "maker", fallback: "below" },
      { name: "notice", fallback: "above" },
    ]);
    expect(res.usedBehaviours.sort()).toEqual(["tabs", "weather"]);
    expect(res.usedBundles.sort()).toEqual(["core", "showcase"]);
    expect(res.usedFonts).toEqual(["Inter"]);
    expect(res.html).toContain('<template shadowrootmode="open">');
    expect(res.html).toContain('contain:paint;isolation:isolate;position:relative;z-index:0');
    expect(res.html).toContain('data-ap-bundles="core,showcase"');
    expect(res.html).toContain('<style data-ap-base>.ap-page { margin: 0; }</style>');
    expect(res.html).toContain('<style data-ap-theme>:host{--bg:#000}</style>');
    expect(res.html).not.toContain("--evil");
    expect(res.html).toContain('<style data-ap-fonts>@font-face{font-family:"Inter"}</style>');
    expect(res.html).toContain('<div data-ap-part="vote" class="ap-slot-live v" data-slot-live="true"><button hx-post="/vote">12</button></div>');
    expect(res.html).toContain('<svg data-icon="lucide:star"></svg>');
    expect(res.html).toContain('data-theme="dark"');
    expect(res.html).toContain('lang="en"');
  });
});

describe("renderPage shadow host", () => {
  const spec = definePageSpec({
    name: "host-sim",
    isolation: "shadow-dom",
    rootClass: "x-page",
    behaviourPrefix: "x",
    slots: {},
    links: { policy: "https-and-anchors" },
    media: { images: { validateSrc: () => ({ ok: false }) } },
    fonts: { allowedFamilies: new Set(["Inter"]) },
    css: { strictHostVariables: true, hostVariablePrefix: "--x-", allowedVariables: ["--x-bg"] },
  });

  it("names its prefix, puts @font-face before the host and sanitises the theme", async () => {
    const r = await renderPage(
      spec,
      { html: "<div data-x-tabs><button data-x-tab>A</button><section data-x-tab-panel>1</section></div>", css: "p{font-family:Inter}", themeVars: { "--x-bg": "url(https://evil.example/t.png)", "--x-other": "red" } },
      { fontFaceCss: (fonts) => fonts.map((f) => `@font-face{font-family:"${f}"}`).join("") },
    );
    expect(r.html).toContain('data-agentpage-prefix="x"');
    expect(r.html).toContain("all:initial;display:block;contain:paint");
    expect(r.html.indexOf("@font-face")).toBeLessThan(r.html.indexOf("<template"));
    expect(r.html).not.toContain("evil.example");
    expect(r.html).not.toContain("--x-other");
    expect(r.usedBundles).toEqual(["core"]);
  });

  it("loads the icons of the page and its templates once, and draws them in both", async () => {
    const withList = definePageSpec({ name: "icons", isolation: "shadow-dom", slots: { list: { tag: "x-list", template: true } }, links: { policy: "https-and-anchors" }, media: { images: { validateSrc: () => ({ ok: false }) } }, icons: { allowedSets: new Set(["lucide"]) } });
    const loadIcons = vi.fn(async (icons: readonly { name: string }[]) => new Map(icons.map((i) => [`lucide:${i.name}`, [`<path id="${i.name}"/>`] as const])));
    const r = await renderPage(withList, { html: `<ap-icon name="lucide:star"></ap-icon><x-list><p><ap-icon name="lucide:sun"></ap-icon></p></x-list>` }, {
      loadIcons,
      resolveSlots: (uses, _ctx, { renderIcon }) => new Map(uses.map((u) => [u, renderTemplate(u.template!, { renderIcon, renderSlot: () => "" })])),
    });
    expect(r.errors).toEqual([]);
    expect(loadIcons).toHaveBeenCalledTimes(1);
    expect(r.bodyHtml).toContain('id="star"');
    expect(r.bodyHtml).toMatch(/<p><svg[^>]*data-icon="lucide:sun"/);
  });

  it("asks for the core bundle when a shadow page links to a part of itself", async () => {
    const bundles = async (html: string, isolation: "shadow-dom" | "scoped-css" = "shadow-dom") => (await renderPage({ ...spec, isolation }, { html })).usedBundles;
    expect(await bundles(`<a href="#part">Go</a><h2 id="part">Part</h2>`)).toEqual(["core"]);
    expect(await bundles(`<a href="#hosts-own">Go</a><h2 id="part">Part</h2>`)).toEqual([]);
    expect(await bundles(`<a href="#part">Go</a><h2 id="part">Part</h2>`, "scoped-css")).toEqual([]);
  });
});

describe("template slots", () => {
  const spec = definePageSpec<{ detail: boolean }>({
    name: "shop-sim",
    isolation: "shadow-dom",
    rootClass: "x-page",
    behaviourPrefix: "x",
    iconTag: "x-icon",
    slotTag: "x-slot",
    slots: {
      list: { tag: "x-list", template: true, attrs: z.object({ limit: z.string().optional() }).strict() },
      field: { tag: "x-field", needsItem: (c) => !c.detail, attrs: z.object({ name: z.enum(["title", "price"]) }).strict() },
      nav: {},
    },
    links: { policy: "https-and-anchors", itemHref: (c) => c.detail },
    media: { images: { validateSrc: () => ({ ok: false }) } },
    css: { allowInlineStyles: true },
  });
  const list = `<x-list limit="2"><article data-x-tilt><a href="{url}"><x-field name="title"></x-field></a><x-icon name="lucide:tag"></x-icon></article></x-list>`;

  it("repeats the author's HTML per item, with the item's fields, icon and link", async () => {
    const r = await renderPage(spec, { html: `<main>${list}<p>after</p></main>`, css: "" }, {
      context: { detail: false },
      resolveSlots: async (uses) => new Map(uses.map((u) => [u, ["A&B", "C"].map((title) => renderTemplate(u.template!, {
        itemHref: `/p/${title}`, renderSlot: () => title, renderIcon: (i) => `<svg data-i="${i.name}"></svg>`,
      })).join("")])),
    });
    expect(r.html).toContain(`<main><article data-x-tilt><a href="/p/A&amp;B"`);
    expect(r.html).toContain(`href="/p/C"`);
    expect(r.html.match(/data-i="tag"/g)).toHaveLength(2);
    expect(r.html).toContain("</article><p>after</p></main>");
    expect(r.usedBundles).toEqual(["motion"]);
  });

  it("puts the slot's behaviours and the item's attributes where the host writes them, and loads shared and inline fonts", async () => {
    const use = (html: string) => sanitizeHtml(html, spec, { context: { detail: false } }).slots[0]!;
    const a = use(`<x-list data-x-carousel="loop" data-x-nope="1"><article title="a > b"><hr><x-field name="title"></x-field></article> </x-list>`);
    expect(a.behaviours).toBe(` data-x-carousel="loop"`);
    const one = (u: typeof a) => renderTemplate(u.template!, { renderSlot: () => "T", itemAttrs: { "data-x-tags": `a "b"` } });
    expect(one(a)).toMatch(/^<article data-x-tags="a &quot;b&quot;" title="a /);
    expect(one(use(`<x-list><b>1</b><i>2</i></x-list>`))).toBe(`<div data-x-tags="a &quot;b&quot;"><b>1</b><i>2</i></div>`);
    expect(one(use(`<x-list><b>1</b><x-field name="title"></x-field></x-list>`))).toMatch(/^<div /);
    const r = await renderPage(spec, { html: `<p style="font-family:Lora">x</p>`, css: "p{color:red}", sharedCss: "h1{font-family:Inter;position:fixed}" }, { context: { detail: false } });
    expect(r.usedFonts).toEqual(["Inter", "Lora"]);
    expect(r.html).toContain("<style data-ap-shared>h1{font-family:Inter}</style><style data-ap-custom>p{color:red}</style>");
    expect(r.errors).toEqual([]);
  });

  it("places an omitted fallback slot on its side of the page", async () => {
    const legal = definePageSpec({ ...{ name: "f", isolation: "shadow-dom" as const, rootClass: "f-page", links: { policy: "https-and-anchors" as const }, media: { images: { validateSrc: () => ({ ok: false as const }) } } }, slots: { terms: { tag: "f-terms", fallback: "below" }, bar: { tag: "f-bar", fallback: "above" } } });
    const page = async (html: string) => (await renderPage(legal, { html }, { renderFallback: (n) => `[${n}]`, resolveSlots: (u) => new Map(u.map((x) => [x, `(${x.name})`])) })).bodyHtml;
    expect(await page("<p>x</p>")).toBe("[bar]<p>x</p>[terms]");
    expect(await page("<f-terms></f-terms><p>x</p>")).toBe("[bar](terms)<p>x</p>");
  });

  it("keeps item parts inside a template, or on a page about one item", () => {
    const codes = (html: string, detail = false) => sanitizeHtml(html, spec, { context: { detail } }).errors.map((e) => e.code);
    expect(codes(list)).toEqual([]);
    expect(codes(`<x-field name="title"></x-field><a href="{url}">x</a>`)).toEqual(["slot-needs-item", "link-needs-item"]);
    expect(codes(`<x-field name="title"></x-field><a href="{url}">x</a>`, true)).toEqual([]);
    expect(codes(`<x-list><x-list></x-list><x-slot name="nav"></x-slot><a href="https://e.nl/{url}">x</a></x-list>`)).toEqual(["slot-in-template", "slot-in-template", "link-item-whole"]);
    // An unclosed template ends with its parent; a refused one takes its content with it.
    const open = sanitizeHtml(`<div><x-list><b>a</div><p>b</p>`, spec, { context: { detail: false } });
    expect(open.parts.map((p) => (p.kind === "html" ? p.html : p.kind === "slot" ? p.slot.template : p))).toEqual(["<div>", [{ kind: "html", html: "<b>a</b>" }], "</div><p>b</p>"]);
    expect(sanitizeHtml(`<x-list bad="1"><script>x</script><b>a</b></x-list><p>b</p>`, spec, { context: { detail: false } }).html).toBe("<p>b</p>");
    expect(sanitizeHtml(`<x-list> </x-list>`, spec, { context: { detail: false } }).slots[0]!.template).toBeUndefined();
  });

  it("explains the template in the guide", () => {
    const g = buildDesignGuide(spec);
    expect(g.slots.find((s) => s.name === "list")!.notes.join(" ")).toContain('<a href="{url}">');
  });
});
