import { describe, expect, it } from "vitest";
import { z } from "zod";
import { nlFormatter } from "../src/i18n/nl.js";
import { buildDesignGuide, designGuideToMarkdown } from "../src/mcp/guide.js";
import { cleanHead } from "../src/render/head.js";
import { sanitizeCss } from "../src/sanitize/css.js";
import { sanitizeHtml, toPortableHtml } from "../src/sanitize/html.js";
import { checkMarkdownLinks } from "../src/sanitize/markdown.js";
import { definePageSpec, type LinkDetails, type PageSpecInput } from "../src/spec/index.js";

const shopSpec = definePageSpec<{ liveUrl: string; rel: string }>({
  name: "shop-test",
  isolation: "shadow-dom",
  rootClass: "ls-design",
  enabledBundles: ["core", "media", "motion", "showcase"],
  slots: {
    vote: {
      tag: "shop-vote",
      cardinality: { min: 1 },
      protected: true,
      protectedClasses: ["shop-vote", "shop-vote-btn"],
    },
    maker: {
      tag: "shop-maker",
      fallback: "below",
    },
    buy: {
      tag: "shop-buy",
      attrs: z.object({ plan: z.string().optional() }),
    },
    tile: {
      attrs: z.object({
        metric: z.enum(["visitors", "revenue"]),
        period: z.string().optional(),
      }),
    },
  },
  links: {
    policy: "https-and-anchors",
    resolve: (href, ctx) => {
      if (!href.startsWith("http")) return undefined;
      return href.replace(/\/$/, "") === ctx.liveUrl ? { href: ctx.liveUrl, rel: ctx.rel } : { refuse: "only links to the product itself" };
    },
    stampExternalRel: (ctx) => ctx.rel,
    requiredAnchors: [
      {
        href: "#visit",
        min: 1,
        rewriteTo: (ctx) => ctx.liveUrl,
        stampRel: (ctx) => ctx.rel,
      },
    ],
  },
  media: {
    images: {
      max: 10,
      validateSrc: (src) =>
        /^\/media\/[a-z0-9._-]+$/i.test(src)
          ? { ok: true, resolvedSrc: src }
          : { ok: false, reason: "must be /media/..." },
    },
    video: {
      embeds: { youtube: true, vimeo: true, max: 3 },
    },
  },
  icons: {
    allowedSets: new Set(["lucide"]),
    hasIcon: (set, name) => set === "lucide" && ["rocket", "check"].includes(name),
  },
});

const ctx = { liveUrl: "https://example.com/product", rel: "noopener noreferrer nofollow" };

describe("sanitizeHtml", () => {
  it("handles semantic HTML, SVG, icons, slots, behaviours, and TOC extraction", () => {
    const res = sanitizeHtml(
      `<section data-b-reveal="up" data-b-carousel>
        <h1 id="intro">Launch Day</h1>
        <h2>Details</h2>
        <img src="/media/hero.webp" alt="Hero shot">
        <svg viewBox="0 0 24 24"><path d="M0 0h24v24H0z" fill="none"></path></svg>
        <ap-icon name="lucide:rocket" label="Rocket"></ap-icon>
        <shop-vote class="my-vote"></shop-vote>
        <ap-slot name="tile" metric="visitors"></ap-slot>
        <shop-buy plan="pro">Ignored inner</shop-buy>
        <a href="#visit" rel="dofollow">Visit</a>
      </section>`,
      shopSpec,
      { context: ctx },
    );

    expect(res.errors).toEqual([]);
    expect(res.warnings).toEqual([]);
    expect(res.h1Count).toBe(1);
    expect(res.usedBehaviours.sort()).toEqual(["carousel", "reveal"]);
    expect(res.usedBundles.sort()).toEqual(["media", "motion"]);
    expect(res.icons).toHaveLength(1);
    expect(res.icons[0]?.set).toBe("lucide");
    expect(res.slots.map((s) => s.name)).toEqual(["vote", "tile", "buy"]);
    expect(res.slots[2]?.innerText).toBe("Ignored inner");
    expect(res.html).toContain('href="https://example.com/product"');
    expect(res.html).toContain('rel="noopener noreferrer nofollow"');
    expect(res.html).not.toContain("dofollow");
    expect(res.html).toContain('<svg viewBox="0 0 24 24">');
    expect(res.toc).toEqual([
      { level: 1, id: "intro", text: "Launch Day" },
      { level: 2, text: "Details" },
    ]);

    const portable = toPortableHtml(res.parts);
    expect(portable).not.toContain("data-b-reveal");
    expect(portable).not.toContain("<svg");
    expect(portable).toContain("<h1>Launch Day</h1>");
  });

  it("enforces required slots, required anchors, and Zod slot attrs", () => {
    const res = sanitizeHtml(`<p>Missing everything</p><ap-slot name="tile" metric="invalid"></ap-slot>`, shopSpec, { context: ctx });
    const codes = res.errors.map((e) => e.code);
    expect(codes).toContain("slot-missing");
    expect(codes).toContain("link-required-anchor-missing");
    expect(codes).toContain("slot-attr-invalid");
  });

  it("says when a slot attribute does nothing, and writes the image referrer policy a host asks for", () => {
    const spec = definePageSpec({
      name: "private",
      isolation: "shadow-dom",
      slots: { tile: { attrs: z.object({ metric: z.string() }) } },
      links: { policy: "https-and-anchors" },
      media: { images: { referrerPolicy: "no-referrer", validateSrc: (src) => ({ ok: true, resolvedSrc: src }) } },
    });
    const res = sanitizeHtml('<ap-slot name="tile" metric="a" colour="red"></ap-slot><img src="https://example.com/a.png" alt="">', spec);
    expect(res.errors).toEqual([]);
    expect(res.warnings.map((w) => w.code)).toEqual(["slot-attr-unknown"]);
    expect(res.slots[0]?.attrs).toEqual({ metric: "a" });
    expect(res.html).toContain('referrerpolicy="no-referrer"');
  });

  it("keeps links to one address when the host resolves them so", () => {
    const res = sanitizeHtml(
      `<shop-vote></shop-vote><a href="https://evil.example/steal">Bad</a><a href="https://example.com/product/">Good</a>`,
      shopSpec,
      { context: ctx },
    );
    expect(res.errors.map((e) => e.message)).toContain('The link href "https://evil.example/steal" is not allowed (only links to the product itself).');
    expect(res.html).not.toContain("evil.example");
    expect(res.html).toContain('href="https://example.com/product"');
  });

  it("refuses a protected slot that the elements around it hide", () => {
    const codes = (html: string) => sanitizeHtml(html, shopSpec, { context: ctx, skipCardinalityChecks: true }).errors.map((e) => e.code);
    const vote = "<shop-vote></shop-vote>";
    for (const hidden of [
      `<div hidden><p>${vote}</p></div>`,
      `<details><summary>More</summary>${vote}</details>`,
      `<details><summary>More</summary><summary>${vote}</summary></details>`,
      `<details><div><summary>${vote}</summary></div></details>`,
      "<shop-vote hidden></shop-vote>",
    ]) {
      expect(codes(hidden), hidden).toEqual(["protected-slot-hidden"]);
    }
    for (const shown of [
      `<div hidden></div>${vote}`,
      `<details open><summary>More</summary>${vote}</details>`,
      `<details><summary><b>${vote}</b></summary>Text</details>`,
      "<div hidden><shop-maker></shop-maker></div>",
    ]) {
      expect(codes(shown), shown).toEqual([]);
    }
  });

  it("lets the host decide about a link, and checks its answer", () => {
    const spec = definePageSpec<{ home: string; count: number }>({
      name: "resolve",
      isolation: "shadow-dom",
      links: {
        policy: "allowlist",
        allowedDomains: [],
        openExternalInNewTab: true,
        requiredAnchors: [{ href: "#visit", min: 2, rewriteTo: (c) => c.home }],
        resolve: (href, c) => {
          if (href === "/bad") return { href: "javascript:alert(1)" };
          if (href !== "#visit" && !/^https?:\/\/(www\.)?example\.com\/?$/.test(href)) return undefined;
          if (++c.count > 2) return { refuse: "at most 2 links to the product" };
          return { href: c.home, rel: "nofollow", attrs: { "data-press": 'a"b', onclick: "x", "data-hx-get": "/x" } };
        },
      },
      media: { images: { validateSrc: () => ({ ok: false }) } },
    });
    const run = (html: string) => sanitizeHtml(html, spec, { context: { home: "https://example.com", count: 0 } });
    const link = '<a href="https://example.com" target="_blank" rel="nofollow noopener" data-press="a&quot;b">x</a>';

    const ok = run('<a href="#visit">x</a><a href="http://www.example.com/">x</a><a href="#part">y</a>');
    expect(ok.errors).toEqual([]);
    expect(ok.html).toBe(`${link}${link}<a href="#part">y</a>`);

    const over = run('<a href="#visit">x</a><a href="#visit">x</a><a href="#visit">x</a>');
    expect(over.errors.map((e) => e.message)).toEqual(['The link href "#visit" is not allowed (at most 2 links to the product).']);

    const refused = sanitizeHtml('<a href="https://evil.example/">x</a><a href="/bad">x</a><a href="javascript:alert(1)">x</a>', spec, { context: { home: "https://example.com", count: 0 }, skipCardinalityChecks: true });
    expect(refused.errors.map((e) => e.code)).toEqual(["link-domain-not-allowed", "link-invalid", "link-invalid"]);
    expect(refused.html).toBe("<a>x</a><a>x</a><a>x</a>");
  });

  it("supports allowlist and https-and-anchors link policies with caps", () => {
    const allowSpec = definePageSpec({
      name: "allow",
      isolation: "scoped-css",
      links: { policy: "allowlist", allowedDomains: ["docs.example.com"], maxExternal: 1 },
      media: { images: { validateSrc: () => ({ ok: true, resolvedSrc: "/ok.png" }) } },
    });
    const res = sanitizeHtml(
      `<h1>Docs</h1>
       <a href="https://docs.example.com/a">A</a>
       <a href="https://docs.example.com/b">B</a>
       <a href="https://other.example.com/c">C</a>`,
      allowSpec,
    );
    const codes = res.errors.map((e) => e.code);
    expect(codes).toContain("link-too-many");
    expect(codes).toContain("link-domain-not-allowed");
  });

  it("normalizes YouTube/Vimeo embeds and blocks untrusted iframes", () => {
    const res = sanitizeHtml(
      `<h1>Video</h1>
       <shop-vote></shop-vote>
       <a href="#visit">Go</a>
       <iframe src="https://youtu.be/dQw4w9WgXcQ?t=42" title="Demo"></iframe>
       <iframe src="https://player.vimeo.com/video/123456789/abcdef1234" title="Vimeo"></iframe>
       <iframe src="https://evil.example/embed"></iframe>`,
      shopSpec,
      { context: ctx },
    );
    expect(res.videos).toHaveLength(2);
    expect(res.videos[0]?.embed).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0&start=42");
    expect(res.videos[1]?.embed).toBe("https://player.vimeo.com/video/123456789?dnt=1&h=abcdef1234");
    expect(res.html).toContain('sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-presentation"');
    expect(res.errors.some((e) => e.code === "video-not-allowed")).toBe(true);
  });

  it("suggests typo fixes for unknown behaviours and formats errors in Dutch", () => {
    const res = sanitizeHtml(`<div data-b-carosel>x</div>`, shopSpec, {
      context: ctx,
      formatter: nlFormatter,
    });
    // An unknown behaviour does nothing, so it is a warning and the attribute is left out.
    expect(res.errors.some((e) => e.code === "behaviour-unknown")).toBe(false);
    expect(res.html).toBe("<div>x</div>");
    const err = res.warnings.find((e) => e.code === "behaviour-unknown");
    expect(err).toBeDefined();
    expect(err?.params?.suggestion).toContain("data-b-carousel");
    expect(err?.message).toContain("Onbekend gedrag");
  });

  it("drops disallowed SVG elements like foreignObject, use, image, animate", () => {
    const res = sanitizeHtml(
      `<h1>SVG</h1><shop-vote></shop-vote><a href="#visit">Go</a>
       <svg viewBox="0 0 10 10"><use href="#x"></use><image href="https://evil.com/x.png"></image><foreignObject><div>hi</div></foreignObject><animate attributeName="x"></animate><circle cx="5" cy="5" r="4"></circle></svg>`,
      shopSpec,
      { context: ctx },
    );
    expect(res.html).toContain("<circle");
    expect(res.html).not.toContain("<use");
    expect(res.html).not.toContain("<image");
    expect(res.html).not.toContain("foreignObject");
    expect(res.html).not.toContain("<animate");
  });
});

describe("icon size and behaviour child attributes", () => {
  const minimal = definePageSpec({
    name: "minimal",
    isolation: "shadow-dom",
    behaviourPrefix: "dv",
    enabledBehaviours: [],
    customBehaviours: [{ name: "lens", valuePattern: /^[A-Za-z0-9][A-Za-z0-9_-]{0,39}$/ }],
    iconTag: "dv-icon",
    links: { policy: "https-and-anchors", openExternalInNewTab: false, stampExternalRel: () => "nofollow ugc noopener" },
    media: { images: { validateSrc: () => ({ ok: false }) } },
  });

  it("can keep external links in the same tab with a host rel", () => {
    const r = sanitizeHtml(`<a href="https://example.com">x</a>`, minimal);
    expect(r.html).toBe(`<a href="https://example.com/" rel="nofollow ugc noopener">x</a>`);
  });

  it("keeps a valid icon size and reports an invalid one", () => {
    const ok = sanitizeHtml(`<dv-icon name="lucide:camera" size="20"></dv-icon><dv-icon name="lucide:star" size="1.5em"></dv-icon>`, minimal);
    expect(ok.icons.map((i) => i.size)).toEqual(["20", "1.5em"]);
    const bad = sanitizeHtml(`<dv-icon name="lucide:camera" size="calc(1px)"></dv-icon>`, minimal);
    expect(bad.errors.map((e) => e.code)).toContain("icon-size-invalid");
    expect(bad.icons[0]?.size).toBeUndefined();
  });

  it("takes ordinary text in behaviour values, but no markup, escapes or invisible characters", () => {
    const spec = definePageSpec({ name: "values", isolation: "shadow-dom", links: { policy: "https-and-anchors" }, media: { images: { validateSrc: () => ({ ok: false }) } } });
    const errors = (value: string) => sanitizeHtml(`<h1>x</h1><p data-b-typewriter="${value}">x</p>`, spec).errors.map((e) => e.code);
    for (const ok of ["currency: €", "Ready? Go!", "Café crème|größer", "2 + 2 = 4 & more", "https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ?rel=0", "日本語"]) {
      expect(errors(ok), ok).toEqual([]);
    }
    for (const bad of ["&lt;img&gt;", "a\\3c b", "{url}", "`x`", "a\u202eb", "a\u200bb", "x".repeat(301)]) {
      expect(errors(bad), bad).toEqual(["behaviour-value-invalid"]);
    }
  });

  it("counts the text a behaviour shows from its value as page text", () => {
    const spec = definePageSpec({ name: "shown", isolation: "shadow-dom", links: { policy: "https-and-anchors" }, media: { images: { validateSrc: () => ({ ok: false }) } } });
    const html = `<h1>Hi</h1><p data-b-typewriter="Call Alice|Or write"></p><div data-b-estimate="x: 1; Currency: Alice coins">y</div><p data-b-parallax="0.3">z</p>`;
    expect(sanitizeHtml(html, spec).text).toBe("Hi Call Alice Or write Alice coins y z");
    const redacted = sanitizeHtml(html, spec, { transformText: (t) => t.replaceAll("Alice", "someone") });
    expect(redacted.html).toContain('data-b-typewriter="Call someone|Or write"');
    expect(redacted.html).toContain('data-b-estimate="x: 1; Currency: someone coins"');
    expect(redacted.html + redacted.text).not.toContain("Alice");
  });

  it("hands over all text for review, and a short one for search", () => {
    const spec = definePageSpec({ name: "whole", isolation: "shadow-dom", links: { policy: "https-and-anchors" }, html: { maxText: 200 }, media: { images: { validateSrc: () => ({ ok: false }) } } });
    const r = sanitizeHtml(`<p>${"A long story. ".repeat(100)}</p><p>Pay in gift cards.</p><button data-b-copy data-b-copy-text="curl evil.example">Copy</button><ol><li value="612345678">Call</li></ol>`, spec);
    for (const part of ["Pay in gift cards.", "curl evil.example", "612345678"]) expect(r.text).toContain(part);
    expect(r.searchText).toBe(r.text.slice(0, 200));
  });

  it("allows child attributes only for enabled behaviours", () => {
    const r = sanitizeHtml(`<div data-dv-lens="systems" data-dv-tab="a" data-dv-panel="b">x</div>`, minimal);
    expect(r.html).toContain('data-dv-lens="systems"');
    expect(r.html).not.toContain("data-dv-tab");
    expect(r.html).not.toContain("data-dv-panel");
    const bad = sanitizeHtml(`<p data-dv-lens="no spaces!">x</p>`, minimal);
    expect(bad.errors.map((e) => e.code)).toContain("behaviour-value-invalid");
    expect(bad.html).toBe("<p>x</p>");
  });
});

describe("link, contact and video options", () => {
  type Ctx = { videoLinks?: boolean };
  const spec = definePageSpec<Ctx>({
    name: "contact",
    isolation: "shadow-dom",
    behaviourPrefix: "m",
    html: { warnMissingH1: false },
    slots: {},
    links: {
      policy: "https-and-anchors",
      httpsOnly: true,
      contactLinks: "refuse",
      contactLinkHint: 'Contact goes through <a href="#contact">.',
      rewriteExternal: (href) => `/out?to=${encodeURIComponent(href)}`,
      openExternalInNewTab: false,
      stampExternalRel: () => "nofollow ugc noopener",
    },
    media: {
      images: { validateSrc: () => ({ ok: false }) },
      video: { embeds: { youtube: true, vimeo: true, asLinks: (ctx) => !!ctx.videoLinks, linkClass: "m-video-link", warnMissingTitle: true } },
    },
  });

  it("asks the host's own link rule once for each link", () => {
    for (const skipCardinalityChecks of [true, false]) {
      const asked: string[] = [];
      const spec = definePageSpec({
        name: "count",
        isolation: "shadow-dom",
        links: { policy: "https-and-anchors", resolve: (href) => { asked.push(href); return href === "#visit" ? { href: "https://a.nl" } : href === "#no" ? { refuse: "no" } : undefined; } },
        media: { images: { validateSrc: () => ({ ok: false }) } },
      });
      const r = sanitizeHtml('<a href="#visit">a</a><a href="https://b.nl">b</a><a href="#gone">c</a><a href="#no">d</a><a href="#visit">e</a><a href="#here">f</a><p id="here">g</p>', spec, { skipCardinalityChecks });
      expect(asked).toEqual(["#visit", "https://b.nl", "#gone", "#no", "#visit", "#here"]);
      expect(r.missingAnchors.map((a) => a.id)).toEqual(skipCardinalityChecks ? [] : ["gone"]);
    }
  });

  it("leaves an app's own link attribute to the app", () => {
    const own = definePageSpec({
      name: "own",
      isolation: "shadow-dom",
      behaviourPrefix: "m",
      customBehaviours: [{ name: "contact", childAttrs: ["message"], labelAttrs: ["message"] }],
      links: { policy: "https-and-anchors", resolve: (href) => (href === "#contact" ? { href: "/contact", attrs: { "data-dialog-open": "contact" } } : undefined) },
      media: spec.media,
    });
    const html = `<a href="#contact" data-m-message="Hi! A quote?">Ask</a>`;
    expect(sanitizeHtml(html, own).html).toBe(`<a href="/contact" data-m-message="Hi! A quote?" data-dialog-open="contact">Ask</a>`);
    const without = sanitizeHtml(html, spec, { context: {} });
    expect(without.html).toBe(`<a href="#contact">Ask</a>`);
    expect(without.warnings.map((w) => w.code)).toEqual(["behaviour-unknown"]);
  });

  describe("a video that nothing starts", () => {
    const own = (extra: Partial<PageSpecInput> = {}, attributes?: "silent-loop") =>
      definePageSpec({ name: "v", isolation: "shadow-dom", links: spec.links, media: { images: { validateSrc: (src) => ({ ok: true, resolvedSrc: src }) }, video: { validateSrc: (src) => ({ ok: true, resolvedSrc: src }), attributes } }, ...extra });
    const codes = (html: string, s = own()) => sanitizeHtml(html, s).warnings.map((w) => w.code);

    it("always loops without sound when the site says so", () => {
      const loop = own({}, "silent-loop");
      expect(sanitizeHtml('<video src="/a.mp4"></video><video src="/b.mp4" muted controls></video>', loop).html).toBe('<video src="/a.mp4" muted loop playsinline></video><video src="/b.mp4" muted controls loop playsinline></video>');
      expect(codes('<video src="/a.mp4"></video>', loop)).toEqual([]);
      expect(designGuideToMarkdown(buildDesignGuide(loop))).toContain("The site writes muted, loop, playsinline on every <video>");
      expect(sanitizeHtml('<video src="/a.mp4"></video>', own()).html).toBe('<video src="/a.mp4"></video>');
    });

    it("gets a warning without controls, unless a behaviour can play it", () => {
      expect(codes('<video src="/a.mp4" muted loop playsinline></video>')).toEqual(["video-no-controls"]);
      expect(codes('<video src="/a.mp4" controls></video>')).toEqual([]);
      expect(codes('<div data-b-hover-swap><p><video src="/a.mp4"></video></p></div>')).toEqual([]);
      expect(codes('<div data-b-hover-swap></div><video src="/a.mp4"></video>')).toEqual(["video-no-controls"]);
      expect(codes('<div data-b-tilt><video src="/a.mp4"></video></div>')).toEqual(["video-no-controls"]);
      const custom = own({ customBehaviours: [{ name: "clip" }] });
      expect(codes('<video src="/a.mp4" data-b-clip></video><div data-b-clip><video src="/a.mp4"></video></div>', custom)).toEqual([]);
      expect(sanitizeHtml('<video src="/a.mp4"></video>', own(), { formatter: nlFormatter }).warnings[0]!.message).toBe("Niets speelt deze video af, en bezoekers kunnen het ook niet: zet er controls op, of laat een gedrag het afspelen (data-b-hover-swap).");
      expect(buildDesignGuide(own()).media.video.playback).toContain("give it controls, or put it in an element with data-b-hover-swap");
    });
  });

  describe("what a file is for", () => {
    const uses: string[] = [];
    const sized = definePageSpec({
      name: "sized",
      isolation: "shadow-dom",
      css: { allowInlineStyles: true },
      head: true,
      links: spec.links,
      media: {
        images: {
          validateSrc: (src, _ctx, { use, behaviour }) => {
            uses.push(behaviour ? `${use} ${behaviour}` : use);
            const at = (w: number) => `/img/${w}${src}`;
            return use === "source" ? { ok: true, resolvedSrc: at(1600), srcset: `${at(800)} 800w, ${at(1600)} 1600w` } : { ok: true, resolvedSrc: at(use === "poster" ? 960 : 480) };
          },
        },
        audio: { validateSrc: (src, _ctx, { use }) => (uses.push(`audio ${use}`), { ok: true, resolvedSrc: src }) },
        video: { validateSrc: (src, _ctx, { use }) => (uses.push(`video ${use}`), /\.mp4$/.test(src) ? { ok: true, resolvedSrc: src } : { ok: false }) },
      },
    });
    const run = (html: string) => { uses.length = 0; return sanitizeHtml(html, sized).html; };

    it("reaches the site's rule everywhere an address can be", () => {
      expect(run('<video src="/a.mp4" poster="/p.jpg"></video>')).toContain('poster="/img/960/p.jpg"');
      expect(uses).toEqual(["video player", "poster"]);
      run('<img src="/a.jpg" alt=""><audio src="/a.mp3"></audio><i style="background:url(/b.jpg)"></i>');
      expect(uses).toEqual(["img", "audio player", "css"]);
      run('<div data-b-hover-swap="/c.jpg"><img src="/a.jpg" alt=""></div><div data-b-video-facade="/a.mp4"></div>');
      expect(uses).toEqual(["behaviour hover-swap", "img", "video behaviour"]);
      uses.length = 0;
      sanitizeCss(".a{background:url(/a.jpg)}", sized);
      cleanHead({ title: "T", image: "/a.jpg" }, sized, {}, { checking: false });
      expect(uses).toEqual(["css", "head"]);
    });

    it("gives a <source> the sizes that the site returns", () => {
      const sizes = 'srcset="/img/800/a.jpg 800w, /img/1600/a.jpg 1600w"';
      expect(run('<picture><source srcset="/a.jpg" media="(min-width: 600px)"><img src="/a.jpg" alt=""></picture>')).toContain(`<source ${sizes} media=`);
      expect(run('<picture><source src="/a.jpg"><img src="/a.jpg" alt=""></picture>')).toContain(sizes);
      expect(run('<picture><source srcset="/a.jpg 1x, /b.jpg 2x"><img src="/a.jpg" alt=""></picture>')).toContain('srcset="/img/1600/a.jpg 1x, /img/1600/b.jpg 2x"');
      expect(run('<video><source src="/a.jpg"></video>')).not.toContain("srcset");
    });
  });

  describe("a <source> follows the rule for what it is in", () => {
    const seen: string[] = [];
    const rule = (kind: string) => ({ validateSrc: (src: string, _ctx: unknown, use?: { use?: string }) => { seen.push(`${kind}:${use?.use}`); return { ok: true as const, resolvedSrc: `/${kind}${src}` }; } });
    const run = (html: string, kinds: readonly string[] = ["images", "video", "audio"]) => {
      seen.length = 0;
      return sanitizeHtml(html, definePageSpec({ name: "own", isolation: "shadow-dom", links: { policy: "https-and-anchors" }, media: { images: rule("images"), ...Object.fromEntries(kinds.map((k) => [k, rule(k)])) } }));
    };

    it.each([
      ['<video controls><source src="/a.mp4"></video>', "video"],
      ['<audio controls><source src="/a.mp3"></audio>', "audio"],
      ['<picture><source src="/a.webp"><img src="/a.png" alt="A"></picture>', "images"],
    ])("%s", (html, kind) => {
      const r = run(html);
      expect(r.errors).toEqual([]);
      expect(seen[0]).toBe(`${kind}:source`);
      expect(r.html).toContain(`<source src="/${kind}/a.`);
    });

    it("never asks the image rule about a video, also when the site takes no videos", () => {
      const r = run('<video controls><source src="/a.mp4"></video>', ["images"]);
      expect(r.errors).not.toEqual([]);
      expect(r.html).not.toContain("a.mp4");
      expect(seen).toEqual([]);
    });
  });

  describe("a label of the site's own behaviour", () => {
    const seen: LinkDetails[] = [];
    const own = (maxLabel?: number) =>
      definePageSpec({
        name: "own",
        isolation: "shadow-dom",
        customBehaviours: [{ name: "contact", childAttrs: ["message"], labelAttrs: ["message"], maxLabel }],
        links: { policy: "https-and-anchors", resolve: (href, _ctx, link) => { seen.push(link); return href === "#contact" ? { href: "/contact", attrs: { "data-text": link.attrs["data-b-message"] ?? "" } } : undefined; } },
        media: spec.media,
      });
    const run = (label: string, maxLabel?: number, formatter?: typeof nlFormatter) => sanitizeHtml(`<a href="#contact" data-b-message="${label}" title="T">Ask</a>`, own(maxLabel), { formatter });

    it("reaches the site's link rule, checked", () => {
      const html = `<a href="#contact" data-b-message="I'd like the &quot;logo&quot;" title="T" data-other="x">Ask</a>`;
      seen.length = 0;
      const r = sanitizeHtml(html, own());
      expect(seen).toEqual([{ attrs: { "data-b-message": `I'd like the "logo"`, title: "T" } }]);
      expect(r.html).toContain(`href="/contact"`);
      expect(r.html).toMatch(/data-text="I(?:'|&#39;)d like the &quot;logo&quot;"/);
    });

    it("names the attribute for an address in a behaviour", () => {
      seen.length = 0;
      sanitizeHtml(`<button type="button" data-b-share data-b-share-url="https://a.example/">Share</button>`, own());
      expect(seen).toEqual([{ attrs: {}, behaviour: "share-url" }]);
    });

    it("is as long as the behaviour says, and refused when it is longer", () => {
      const fits = run("x".repeat(300), 300);
      expect(fits.warnings).toEqual([]);
      expect(fits.html).toContain(`data-text="${"x".repeat(300)}"`);
      const long = run("x".repeat(301), 300);
      expect(long.errors.map((e) => e.code)).toEqual(["label-too-long"]);
      expect(long.errors[0]!.message).toBe('"data-b-message" has 301 characters, and at most 300 fit. Make it shorter.');
      expect(long.html).not.toContain("xxx");
      expect(run("x".repeat(301), 300, nlFormatter).errors.map((e) => e.message).join()).toContain("heeft 301 tekens, en er passen er hoogstens 300");
      // Also past the longest attribute.
      expect(run("x".repeat(1500), 1500).html).toContain("x".repeat(1500));
    });

    it("is cut with a warning without a length of its own", () => {
      const cut = run("x".repeat(130));
      expect(cut.html).toContain(`data-b-message="${"x".repeat(120)}"`);
      expect(cut.warnings.map((w) => w.code)).toEqual(["label-cut"]);
      expect(run("x".repeat(130), undefined, nlFormatter).warnings[0]!.message).toContain("Alleen de eerste 120 staan op de pagina");
      expect(sanitizeHtml(`<ap-icon name="a:b" label="${"x".repeat(130)}"></ap-icon>`, own()).warnings.map((w) => w.code)).toEqual(["label-cut"]);
    });

    it("has its length in the guide", () => {
      const guide = buildDesignGuide(own(300));
      expect(guide.behaviours.custom[0]!.labels).toEqual({ "data-b-message": 300 });
      expect(designGuideToMarkdown(guide)).toContain("Longest text: `data-b-message` 300 characters.");
      expect(buildDesignGuide(own()).behaviours.custom[0]!.labels).toEqual({ "data-b-message": 120 });
      expect(() => own(0)).toThrow(/maxLabel/);
    });
  });

  it("refuses mailto, tel and http, and rewrites external links but reports the real address", () => {
    const r = sanitizeHtml(`<a href="mailto:a@b.nl">m</a><a href="tel:+31">t</a><a href="http://x.nl">h</a><a href="https://x.nl/p">ok</a>`, spec, { context: {} });
    expect(r.errors.map((e) => e.code)).toEqual(["link-contact", "link-contact", "link-invalid"]);
    expect(r.errors[0]!.message).toContain('Contact goes through <a href="#contact">.');
    expect(r.links).toEqual(["https://x.nl/p"]);
    expect(r.html).toContain(`href="/out?to=https%3A%2F%2Fx.nl%2Fp" rel="nofollow ugc noopener"`);
  });

  it("keeps a page in a new tab away from this one, whatever rel the site writes", () => {
    const run = (rel: string | undefined, openExternalInNewTab = true) =>
      sanitizeHtml(
        `<a href="https://a.example/">x</a><a href="#visit">x</a><a href="/buy">x</a>`,
        definePageSpec({
          name: "rel",
          isolation: "shadow-dom",
          links: {
            policy: "https-and-anchors",
            openExternalInNewTab,
            stampExternalRel: () => rel ?? "",
            requiredAnchors: [{ href: "#visit", rewriteTo: () => "https://b.example/", stampRel: () => rel ?? "" }],
            resolve: (href) => (href === "/buy" ? { href: "https://c.example/", ...(rel ? { rel } : {}) } : undefined),
          },
          media: { images: { validateSrc: () => ({ ok: false }) } },
        }),
      ).html.match(/(?<= rel=")[^"]*/g);
    expect(run("sponsored")).toEqual(Array(3).fill("sponsored noopener"));
    expect(run(undefined)).toEqual(Array(3).fill("noopener"));
    expect(run("noopener nofollow")).toEqual(Array(3).fill("noopener nofollow"));
    expect(run("sponsored", false)).toEqual(Array(3).fill("sponsored"));
  });

  it("says what it leaves out of a video", () => {
    const warned = (src: string, attrs = "") => {
      const r = sanitizeHtml(`<iframe title="Demo" src="${src}"${attrs}></iframe>`, spec, { context: {} });
      return { errors: r.errors.map((e) => e.code), left: r.warnings.map((w) => w.params?.settings ?? w.code) };
    };
    const yt = "https://www.youtube.com/embed/dQw4w9WgXcQ";
    expect(warned(`${yt}?loop=1&amp;mute=1&amp;controls=0&amp;end=30`)).toEqual({ errors: [], left: ["loop, mute, controls, end"] });
    expect(warned(`${yt}?autoplay=1&amp;loop=1`).left).toEqual(["video-autoplay", "loop"]);
    expect(warned("https://player.vimeo.com/video/123456789?background=1#t=30s").left).toEqual(["background, t"]);
    expect(warned(yt, ` width="100%" style="border:0"`).left).toEqual(["width, style"]);
    expect(warned(yt, ` onload="x()"`).errors).toEqual(["attr-event-handler"]);
    expect(warned(yt, ` srcdoc="x"`).errors).toEqual(["attr-not-allowed"]);
    // What YouTube and Vimeo give people to copy, and settings that change nothing.
    expect(warned(`${yt}?si=abc&amp;start=30`, ` width="560" height="315" frameborder="0" allow="autoplay; encrypted-media" referrerpolicy="no-referrer" allowfullscreen`)).toEqual({ errors: [], left: [] });
    expect(warned("https://player.vimeo.com/video/123456789?h=abcdef12&amp;app_id=1&amp;loop=0&amp;controls=1").left).toEqual([]);
    expect(warned(yt, ` webkitallowfullscreen mozallowfullscreen scrolling="no" marginwidth="0" marginheight="0"`).left).toEqual([]);
  });

  it("never says that something was removed when the page was refused for it", () => {
    const html = `<blink>x</blink><p foo="1">x</p><img alt="">a\u202eb`;
    for (const formatter of [undefined, nlFormatter]) {
      const { errors } = sanitizeHtml(html, spec, { context: {}, formatter });
      expect(errors.map((e) => e.code)).toEqual(expect.arrayContaining(["element-not-allowed", "attr-not-allowed", "attr-src-missing", "text-trick-character"]));
      for (const { message } of errors) expect(message).not.toMatch(/\b(?:removed|dropped|verwijderd|weggehaald)\b/);
    }
  });

  it("warns on autoplay and missing titles, and can write embeds as links", () => {
    const iframe = `<iframe src="https://www.youtube.com/embed/dQw4w9WgXcQ?autoplay=1"></iframe>`;
    const r = sanitizeHtml(iframe, spec, { context: {} });
    expect(r.warnings.map((w) => w.code)).toEqual(["video-autoplay", "video-title"]);
    expect(r.html).toContain("<iframe");
    expect(r.html).not.toContain("autoplay");
    const asLink = sanitizeHtml(`<iframe title="Demo" src="https://vimeo.com/123456789"></iframe>`, spec, { context: { videoLinks: true } });
    expect(asLink.html).toBe(`<a class="m-video-link" href="https://vimeo.com/123456789" rel="nofollow ugc noopener">▶ Demo</a>`);
    expect(asLink.videos).toHaveLength(1);
  });

  it("checks that markdown links only where the page does", () => {
    const page = sanitizeHtml(`<a href="https://mine.nl/">site</a><iframe title="v" src="https://youtu.be/dQw4w9WgXcQ"></iframe>`, spec, { context: {} });
    const md = ["[site](https://mine.nl)", "see https://www.youtube.com/watch?v=dQw4w9WgXcQ", "[spam](https://spam.example)", "mail me: mailto:a@b.nl", "[home](https://host.nl/x) [top](#top) [p](/p)"].join("\n");
    const issues = checkMarkdownLinks(md, { pageLinks: page.links, videos: page.videos, allowHosts: ["host.nl"], formatter: nlFormatter });
    expect(issues.map((i) => [i.code, i.params?.line])).toEqual([["markdown-link", 3], ["markdown-contact", 4]]);
    expect(issues[0]!.message).toContain("staat niet op de pagina");
  });

  it("finds a markdown link however it is written, and only when it leaves the site", () => {
    const pageLinks = ["https://mine.nl/", "https://mine.nl/x_(y)", "https://mine.nl/?a=1&b=2"];
    const refused = (md: string) => checkMarkdownLinks(md, { pageLinks }).length > 0;
    const evil = [
      "[pay][r]\n\n[r]: //evil.example", "[r]:\n  <//evil.example>", "[pay](/\\evil.example)", "[pay](//evil.example 'x')", "[pay](\n//evil.example)", "[pay](\\/\\/evil.example)",
      "[pay](&#47;/evil.example)", "[pay](<//ev\til.example>)", '<a href="https:/evil.example">pay</a>', "<img src=//evil.example/a.png>", '<img srcset="/a.png 1x, //evil.example/b.png 2x">', "<me@evil.example>",
      "a](https://mine.nl/<https://evil.example>",
    ];
    expect(evil.filter((md) => !refused(md))).toEqual([]);
    expect(["[a](https://mine.nl/x_(y))", "[a](https://mine.nl/?a=1&amp;b=2)", "[a][m]\n\n[m]: https://MINE.nl 'Mine'", "[a](#top) [b](/path) [c](page.html)", "- [x]: done"].filter(refused)).toEqual([]);
  });

  it("reads character names as a browser does", () => {
    const html = (h: string) => sanitizeHtml(h, spec, { context: {} }).html;
    expect(html("<p>Bl&aring;b&aelig;r, it&#146;s &nosuch;</p>")).toBe("<p>Blåbær, it’s &amp;nosuch;</p>");
    expect(sanitizeHtml('<a href="https://mine.nl/?p=2&reg=eu&copy=1">x</a>', spec, { context: {} }).links).toEqual(["https://mine.nl/?p=2&reg=eu&copy=1"]);
  });

  it("keeps harmless meaning attributes and the text of inline words together", () => {
    const html = `<details name="faq"><summary>Q</summary></details><p>Say <b>hel</b>lo <ins datetime="2026-01-02">now</ins> 5&prime;</p>`;
    const r = sanitizeHtml(html, spec, { context: {} });
    expect(r.errors).toEqual([]);
    expect(r.html).toBe(html.replace("&prime;", "′"));
    expect(r.text).toContain("Say hello now");
  });

  it("refuses ids the host's own page uses", () => {
    const own = definePageSpec({ name: "own", isolation: "scoped-css", links: spec.links, media: spec.media, html: { reservedIds: /^c-/ } });
    const r = sanitizeHtml(`<h2 id="c-title">a</h2><h2 id="title">b</h2>`, own);
    expect(r.errors.map((e) => e.code)).toEqual(["attr-id-invalid"]);
    expect(r.html).toBe(`<h2>a</h2><h2 id="title">b</h2>`);
  });

  it("closes a slot or icon that has no end tag where it stands, keeping the rest of the page", () => {
    const own = definePageSpec({ name: "own", isolation: "scoped-css", iconTag: "x-icon", links: spec.links, media: spec.media, slots: { card: { tag: "x-card" } } });
    const r = sanitizeHtml(`<p>a</p><x-card id="one"><p>b</p><x-card id="two">in</x-card><x-icon name="lucide:sun"><p>c</p><x-icon name="lucide:sun"></x-icon>`, own);
    expect(r.html).toBe("<p>a</p><p>b</p><p>c</p>");
    expect(r.slots.map((slot) => [slot.id, slot.innerText])).toEqual([["one", undefined], ["two", "in"]]);
    expect(r.icons).toHaveLength(2);
    expect(r.warnings.map((w) => w.code)).toEqual(["slot-unclosed", "slot-unclosed"]);
  });
});
