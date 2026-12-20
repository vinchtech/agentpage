import { describe, expect, it } from "vitest";
import { sanitizeCss, sanitizeInlineStyle } from "../src/sanitize/css.js";
import { definePageSpec } from "../src/spec/index.js";

const shadowSpec = definePageSpec({
  name: "shadow-test",
  isolation: "shadow-dom",
  rootClass: "ls-design",
  slots: {
    vote: {
      tag: "ship-vote",
      protected: true,
      protectedClasses: ["ship-vote", "ship-vote-btn"],
    },
  },
  links: { policy: "https-and-anchors" },
  media: {
    images: {
      validateSrc: (src) =>
        /^\/media\/[a-z0-9._-]+$/i.test(src)
          ? { ok: true, resolvedSrc: src }
          : { ok: false, reason: "only /media/" },
    },
  },
  fonts: {
    allowedFamilies: new Set(["Inter", "Space Grotesk"]),
  },
  css: {
    allowContainerQueries: true,
    allowInlineStyles: true,
  },
});

const scopedSpec = definePageSpec({
  name: "cmsfor-test",
  isolation: "scoped-css",
  rootClass: "c-post",
  spareLinkSelectorClass: "button",
  links: { policy: "https-and-anchors" },
  media: {
    images: {
      validateSrc: (src) =>
        src.startsWith("/media/") ? { ok: true, resolvedSrc: src } : { ok: false },
    },
  },
});

describe("sanitizeCss", () => {
  it("supports Shadow DOM :host custom props and rewrites html/body/:root", () => {
    const res = sanitizeCss(
      `:host { --brand: #123456; }
       body, :root { background: var(--brand); color: #111; }
       .hero { background-image: url(/media/bg.webp); font-family: "Inter", sans-serif; }
       @container (min-width: 500px) { .card { display: grid; } }
       @supports (display: grid) { .grid { display: grid; } }
       @keyframes fade { from { opacity: 0; } to { opacity: 1; } }`,
      shadowSpec,
    );
    expect(res.errors).toEqual([]);
    expect(res.css).toContain(":host{--brand:#123456}");
    expect(res.css).toContain(".ls-design");
    expect(res.css).not.toContain("body");
    expect(res.css).not.toContain(":root");
    expect(res.css).toContain("@container");
    expect(res.css).toContain("@supports");
    expect(res.css).toContain("@keyframes fade");
    expect(res.media).toEqual(["/media/bg.webp"]);
    expect(res.usedFonts).toEqual(["Inter"]);
  });

  it("prefixes every selector in scoped-css mode and spares .button on bare links", () => {
    const res = sanitizeCss(
      `:scope { padding: 1rem; }
       h2 { color: #222; }
       a { color: #06c; }
       a.special { color: #f00; }`,
      scopedSpec,
    );
    expect(res.errors).toEqual([]);
    expect(res.css).toContain(".c-post{padding:1rem}");
    expect(res.css).toContain(".c-post h2{color:#222}");
    expect(res.css).toContain(".c-post a:where(:not(.button)){color:#06c}");
    expect(res.css).toContain(".c-post a.special{color:#f00}");
  });

  it("rejects @import, @font-face, @layer, disallowed fonts, and external urls", () => {
    const res = sanitizeCss(
      `@import url("https://evil.com/a.css");
       @font-face { font-family: Evil; src: url("/media/a.woff2"); }
       @layer base { .x { color: red; } }
       .x { font-family: "Evil Font"; background: url("https://evil.com/track.png"); }`,
      shadowSpec,
    );
    const codes = res.errors.map((e) => e.code);
    expect(codes).toContain("at-rule-not-allowed");
    expect(codes).toContain("font-not-allowed");
    expect(codes).toContain("url-not-allowed");
    expect(res.css).not.toContain("evil.com");
    expect(res.css).not.toContain("@import");
  });

  it("sanitizes inline style attributes when allowed", () => {
    const ok = sanitizeInlineStyle("color: #333; background: url(https://evil.com/x.png); position: fixed;", shadowSpec);
    expect(ok.css).toBe("color:#333");
    expect(ok.errors.some((e) => e.code === "url-not-allowed")).toBe(true);
    expect(ok.errors.some((e) => e.code === "position-not-allowed")).toBe(true);
  });

  it("strips !important with a warning and blocks large negative text-indent", () => {
    const res = sanitizeCss(`.x { color: red !important; text-indent: -9999px; }`, shadowSpec);
    expect(res.warnings.some((w) => w.code === "css-important-stripped")).toBe(true);
    expect(res.errors.some((e) => e.code === "hidden-text")).toBe(true);
    expect(res.css).toBe(".x{color:red}");
  });
});
