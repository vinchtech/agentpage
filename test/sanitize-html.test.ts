import { describe, expect, it } from "vitest";
import { z } from "zod";
import { nlFormatter } from "../src/i18n/nl.js";
import { sanitizeHtml, toPortableHtml } from "../src/sanitize/html.js";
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
    expect(res.html).toContain('sandbox="allow-scripts allow-same-origin allow-presentation"');
    expect(res.errors.some((e) => e.code === "video-not-allowed")).toBe(true);
  });

  it("suggests typo fixes for unknown behaviours and formats errors in Dutch", () => {
    const res = sanitizeHtml(`<div data-b-carosel>x</div>`, shipSpec, {
      context: ctx,
      formatter: nlFormatter,
    });
    const err = res.errors.find((e) => e.code === "behaviour-unknown");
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
