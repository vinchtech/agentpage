import { describe, expect, it } from "vitest";
import { renderPage } from "../src/render/index.js";
import { sanitizeCss } from "../src/sanitize/css.js";
import { sanitizeHtml } from "../src/sanitize/html.js";
import { definePageSpec } from "../src/spec/index.js";

const securedSpec = definePageSpec({
  name: "security-test",
  isolation: "shadow-dom",
  rootClass: "ap-page",
  slots: {
    vote: {
      tag: "shop-vote",
      protected: true,
      protectedClasses: ["shop-vote", "shop-vote-btn", "shop-vote-count"],
      interactive: "htmx",
    },
  },
  links: { policy: "https-and-anchors" },
  media: {
    images: {
      validateSrc: (src) => (src.startsWith("/media/") ? { ok: true, resolvedSrc: src } : { ok: false }),
    },
  },
});

describe("security boundaries", () => {
  it("checks every address in the srcset of a <source> like the src of an <img>", () => {
    const run = (srcset: string) => sanitizeHtml(`<picture><source srcset="${srcset}"><img src="/media/a.png"></picture>`, securedSpec);
    for (const bad of [
      "https://evil.test/a.webp",
      "/media/a.webp 1x, https://evil.test/a.webp 2x",
      "/media/a.webp,https://evil.test/a.webp",
      "/media/a.webp https://evil.test/a.webp",
      "&#104;ttps://evil.test/a.webp",
      "//evil.test/a.webp",
      "",
    ]) {
      const res = run(bad);
      expect(res.errors.map((e) => e.code)).toEqual(["attr-media-invalid"]);
      expect(res.html).not.toContain("srcset");
    }
    const good = run("/media/a.webp 480w,\n /media/b.webp 960w");
    expect(good.errors).toEqual([]);
    expect(good.html).toContain('srcset="/media/a.webp 480w, /media/b.webp 960w"');
    expect(good.media).toEqual(["/media/a.webp", "/media/b.webp", "/media/a.png"]);
  });

  it("strips script, event handlers, javascript/vbscript/data links, and entity-encoded XSS", () => {
    const res = sanitizeHtml(
      `<script>alert(1)</script>
       <img src="/media/a.png" onerror="alert(2)">
       <a href="java&#x09;script:alert(3)">x</a>
       <a href="vbscript:msgbox(1)">y</a>
       <a href="data:text/html,<script>alert(4)</script>">z</a>
       <shop-vote></shop-vote>`,
      securedSpec,
    );
    expect(res.html).not.toContain("<script");
    expect(res.html).not.toContain("alert(1)");
    expect(res.html).not.toContain("onerror");
    expect(res.html).not.toContain("javascript");
    expect(res.html).not.toContain("vbscript");
    expect(res.html).not.toContain("data:text/html");
    expect(res.errors.some((e) => e.code === "attr-event-handler")).toBe(true);
    expect(res.errors.some((e) => e.code === "link-invalid")).toBe(true);
  });

  it("prevents </template> breakout in HTML and attributes", () => {
    const res = sanitizeHtml(
      `<template shadowrootmode="open"><script>alert(1)</script></template>
       <div title="</template><script>alert(2)</script>">Safe</div>
       <shop-vote></shop-vote>`,
      securedSpec,
    );
    expect(res.html).not.toContain("</template>");
    expect(res.html).not.toContain("<script>");
    expect(res.html).toContain("&lt;/template&gt;");
  });

  it("prevents </style> breakout via CSS \\3c escape decoding", () => {
    // Custom properties take strings; content can't draw text at all by default.
    const res = sanitizeCss(`.x { --label: "\\3c/style><script>alert(1)</script>"; }`, securedSpec);
    expect(res.css).not.toContain("</style>");
    expect(res.css).not.toContain("<script>");
    expect(res.css).toContain("\\3c /style>");
  });

  it("locks down :host to custom properties only and bans position: fixed", () => {
    const res = sanitizeCss(
      `:host { contain: none !important; position: fixed; z-index: 9999; --ok: #000; }
       .overlay { position: fixed; inset: 0; }`,
      securedSpec,
    );
    expect(res.errors.some((e) => e.code === "host-custom-prop-only")).toBe(true);
    expect(res.errors.some((e) => e.code === "position-not-allowed")).toBe(true);
    expect(res.css).toContain(":host{--ok:#000}");
    expect(res.css).not.toContain("contain:none");
    expect(res.css).not.toContain("position:fixed");
  });

  it("blocks every CSS hiding and var() smuggling bypass on protected slots", () => {
    const attacks = [
      `.shop-vote { display: none; }`,
      `.shop-vote-btn { visibility: hidden; }`,
      `shop-vote { visibility: collapse; }`,
      `.shop-vote { opacity: 0.1; }`,
      `.shop-vote { pointer-events: none; }`,
      `.shop-vote { transform: scale(0); }`,
      `.shop-vote { transform: scaleX(0.1); }`,
      `.shop-vote { scale: 0; }`,
      `.shop-vote { width: 0; }`,
      `.shop-vote { max-height: 0px; }`,
      `.shop-vote { font-size: 0; }`,
      `.shop-vote { font-size: 4px; }`,
      `.shop-vote { clip-path: inset(100%); }`,
      `[name="vote"] { display: none; }`,
      `.shop-vote { opacity: var(--hide); }`,
      `.shop-vote { transform: var(--shrink); }`,
      `.shop-vote { width: var(--zero); }`,
      `.shop-vote { font-size: var(--tiny); }`,
      `.shop-vote { overflow: var(--clip); }`,
    ];

    for (const css of attacks) {
      const res = sanitizeCss(css, securedSpec);
      expect(res.errors.length, `expected error for: ${css}`).toBeGreaterThan(0);
      expect(res.css, `expected rule dropped for: ${css}`).toBe("");
    }

    // Legitimate styling on protected slot passes cleanly.
    const ok = sanitizeCss(`.shop-vote { opacity: 0.9; font-size: 14px; color: #fff; background: #111; padding: 8px 12px; }`, securedSpec);
    expect(ok.errors).toEqual([]);
    expect(ok.css).toContain(".shop-vote{opacity:0.9");
  });

  it("strips hx-* from author HTML while preserving server-rendered hx-* inside [data-slot-live]", async () => {
    const rendered = await renderPage(
      securedSpec,
      {
        html: `<button hx-post="/steal" data-hx-get="/leak">Bad</button><shop-vote></shop-vote>`,
      },
      {
        resolveSlots: () => ({
          vote: `<form hx-post="/api/vote" hx-swap="outerHTML"><button>Upvote</button></form>`,
        }),
      },
    );
    expect(rendered.errors.some((e) => e.code === "attr-htmx")).toBe(true);
    expect(rendered.bodyHtml).not.toContain("/steal");
    expect(rendered.bodyHtml).not.toContain("/leak");
    expect(rendered.bodyHtml).toContain('data-slot-live="true"');
    expect(rendered.bodyHtml).toContain('hx-post="/api/vote"');
  });

  it("applies transformText blind redaction across text nodes, alt, title, aria-label, toc, and extracted text", async () => {
    const redact = (t: string) => t.replace(/\bAlice Smith\b/g, "Candidate 042").replace(/\bAdyen\b/g, "Confidential Fintech");
    const rendered = await renderPage(
      securedSpec,
      {
        html: `<h1 title="CV of Alice Smith">Alice Smith at Adyen</h1>
               <img src="/media/portrait.webp" alt="Photo of Alice Smith" aria-label="Alice Smith">
               <p>Worked at Adyen for 5 years.</p>
               <shop-vote></shop-vote>`,
      },
      {
        transformText: redact,
      },
    );

    expect(rendered.bodyHtml).not.toContain("Alice Smith");
    expect(rendered.bodyHtml).not.toContain("Adyen");
    expect(rendered.text).not.toContain("Alice Smith");
    expect(rendered.text).not.toContain("Adyen");
    expect(rendered.toc[0]?.text).toBe("Candidate 042 at Confidential Fintech");
    expect(rendered.bodyHtml).toContain("Candidate 042");
    expect(rendered.bodyHtml).toContain("Confidential Fintech");
  });
});
