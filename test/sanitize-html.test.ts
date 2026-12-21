import { describe, expect, it } from "vitest";
import { z } from "zod";
import { nlFormatter } from "../src/i18n/nl.js";
import { sanitizeHtml, toPortableHtml } from "../src/sanitize/html.js";
import { checkMarkdownLinks } from "../src/sanitize/markdown.js";
import { definePageSpec } from "../src/spec/index.js";

const shipSpec = definePageSpec<{ liveUrl: string; rel: string }>({
  name: "shippibility-test",
  isolation: "shadow-dom",
  rootClass: "ls-design",
  enabledBundles: ["core", "media", "motion", "showcase"],
  legacyAliases: { behaviourPrefixes: ["s", "g"], iconTags: ["s-icon"] },
  slots: {
    vote: {
      tag: "ship-vote",
      cardinality: { min: 1 },
      protected: true,
      protectedClasses: ["ship-vote", "ship-vote-btn"],
    },
    maker: {
      tag: "ship-maker",
      fallback: "below",
    },
    buy: {
      legacyAttr: "data-g-buy",
      attrs: z.object({ value: z.string().optional() }),
    },
    tile: {
      attrs: z.object({
        metric: z.enum(["visitors", "revenue"]),
        period: z.string().optional(),
      }),
    },
  },
  links: {
    policy: "single-destination",
    getCanonicalUrl: (ctx) => ctx.liveUrl,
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
      `<section data-b-reveal="up" data-g-strip>
        <h1 id="intro">Launch Day</h1>
        <h2>Details</h2>
        <img src="/media/hero.webp" alt="Hero shot">
        <svg viewBox="0 0 24 24"><path d="M0 0h24v24H0z" fill="none"></path></svg>
        <s-icon name="lucide:rocket" label="Rocket"></s-icon>
        <ship-vote class="my-vote"></ship-vote>
        <ap-slot name="tile" metric="visitors"></ap-slot>
        <div data-g-buy="pro">Ignored inner</div>
        <a href="#visit" rel="dofollow">Visit</a>
      </section>`,
      shipSpec,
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
    const res = sanitizeHtml(`<p>Missing everything</p><ap-slot name="tile" metric="invalid"></ap-slot>`, shipSpec, { context: ctx });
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

  it("enforces single-destination link policy and rejects third-party links", () => {
    const res = sanitizeHtml(
      `<ship-vote></ship-vote><a href="https://evil.example/steal">Bad</a><a href="https://example.com/product/">Good</a>`,
      shipSpec,
      { context: ctx },
    );
    expect(res.errors.some((e) => e.code === "link-not-single-destination")).toBe(true);
    expect(res.html).not.toContain("evil.example");
    expect(res.html).toContain('href="https://example.com/product"');
  });

  it("refuses a protected slot that the elements around it hide", () => {
    const codes = (html: string) => sanitizeHtml(html, shipSpec, { context: ctx, skipCardinalityChecks: true }).errors.map((e) => e.code);
    const vote = "<ship-vote></ship-vote>";
    for (const hidden of [
      `<div hidden><p>${vote}</p></div>`,
      `<details><summary>More</summary>${vote}</details>`,
      `<details><summary>More</summary><summary>${vote}</summary></details>`,
      `<details><div><summary>${vote}</summary></div></details>`,
      "<ship-vote hidden></ship-vote>",
    ]) {
      expect(codes(hidden), hidden).toEqual(["protected-slot-hidden"]);
    }
    for (const shown of [
      `<div hidden></div>${vote}`,
      `<details open><summary>More</summary>${vote}</details>`,
      `<details><summary><b>${vote}</b></summary>Text</details>`,
      "<div hidden><ship-maker></ship-maker></div>",
    ]) {
      expect(codes(shown), shown).toEqual([]);
    }
  });

  it("lets the host decide about a link, and checks its answer", () => {
    const spec = definePageSpec<{ home: string; count: number }>({
      name: "resolve",
      isolation: "shadow-dom",
      links: {
        policy: "single-destination",
        getCanonicalUrl: (c) => c.home,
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
    const link = '<a href="https://example.com" target="_blank" rel="nofollow" data-press="a&quot;b">x</a>';

    const ok = run('<a href="#visit">x</a><a href="http://www.example.com/">x</a><a href="#part">y</a>');
    expect(ok.errors).toEqual([]);
    expect(ok.html).toBe(`${link}${link}<a href="#part">y</a>`);

    const over = run('<a href="#visit">x</a><a href="#visit">x</a><a href="#visit">x</a>');
    expect(over.errors.map((e) => e.message)).toEqual(['The link href "#visit" is not allowed (at most 2 links to the product).']);

    const refused = sanitizeHtml('<a href="https://evil.example/">x</a><a href="/bad">x</a><a href="javascript:alert(1)">x</a>', spec, { context: { home: "https://example.com", count: 0 }, skipCardinalityChecks: true });
    expect(refused.errors.map((e) => e.code)).toEqual(["link-not-single-destination", "link-invalid", "link-invalid"]);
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
       <ship-vote></ship-vote>
       <a href="#visit">Go</a>
       <iframe src="https://youtu.be/dQw4w9WgXcQ?t=42" title="Demo"></iframe>
       <iframe src="https://player.vimeo.com/video/123456789/abcdef1234" title="Vimeo"></iframe>
       <iframe src="https://evil.example/embed"></iframe>`,
      shipSpec,
      { context: ctx },
    );
    expect(res.videos).toHaveLength(2);
    expect(res.videos[0]?.embed).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0&start=42");
    expect(res.videos[1]?.embed).toBe("https://player.vimeo.com/video/123456789?dnt=1&h=abcdef1234");
    expect(res.html).toContain('sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-presentation"');
    expect(res.errors.some((e) => e.code === "video-not-allowed")).toBe(true);
  });

  it("suggests typo fixes for unknown behaviours and formats errors in Dutch", () => {
    const res = sanitizeHtml(`<div data-b-carosel>x</div>`, shipSpec, {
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
      `<h1>SVG</h1><ship-vote></ship-vote><a href="#visit">Go</a>
       <svg viewBox="0 0 10 10"><use href="#x"></use><image href="https://evil.com/x.png"></image><foreignObject><div>hi</div></foreignObject><animate attributeName="x"></animate><circle cx="5" cy="5" r="4"></circle></svg>`,
      shipSpec,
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

describe("manolea-style link, contact and video options", () => {
  type Ctx = { preview?: boolean; videoLinks?: boolean };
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
      requiredAnchors: [
        {
          href: "#contact",
          min: 0,
          messageAttr: "data-m-message",
          rewrite: (ctx, use) =>
            ctx.preview ? { href: "#" } : { href: use.message ? `?form=contact&bericht=${use.index + 1}#contact` : "?form=contact#contact", attrs: { "data-dialog-open": "contact", onclick: "x" } },
        },
      ],
    },
    media: {
      images: { validateSrc: () => ({ ok: false }) },
      video: { embeds: { youtube: true, vimeo: true, asLinks: (ctx) => !!ctx.videoLinks, linkClass: "m-video-link", warnMissingTitle: true } },
    },
  });

  it("reports contact anchors with their messages and rewrites them", () => {
    const html = `<a href="#contact" data-m-message="  Hi,   I'd like a quote ">Ask</a><a href="#contact">Plain</a>`;
    const r = sanitizeHtml(html, spec, { context: {} });
    expect(r.errors).toEqual([]);
    expect(r.anchors.map((a) => a.message)).toEqual(["Hi, I'd like a quote", ""]);
    expect(r.html).toBe(`<a href="?form=contact&amp;bericht=1#contact" data-dialog-open="contact">Ask</a><a href="?form=contact#contact" data-dialog-open="contact">Plain</a>`);
    expect(sanitizeHtml(html, spec, { context: { preview: true } }).html).toBe(`<a href="#">Ask</a><a href="#">Plain</a>`);
  });

  it("refuses mailto, tel and http, and rewrites external links but reports the real address", () => {
    const r = sanitizeHtml(`<a href="mailto:a@b.nl">m</a><a href="tel:+31">t</a><a href="http://x.nl">h</a><a href="https://x.nl/p">ok</a>`, spec, { context: {} });
    expect(r.errors.map((e) => e.code)).toEqual(["link-contact", "link-contact", "link-invalid"]);
    expect(r.errors[0]!.message).toContain('Contact goes through <a href="#contact">.');
    expect(r.links).toEqual(["https://x.nl/p"]);
    expect(r.html).toContain(`href="/out?to=https%3A%2F%2Fx.nl%2Fp" rel="nofollow ugc noopener"`);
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
