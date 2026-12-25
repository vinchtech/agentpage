import { describe, expect, it } from "vitest";
import { renderPage } from "../src/render/index.js";
import { sanitizeCss } from "../src/sanitize/index.js";
import { definePageSpec } from "../src/spec/index.js";

const spec = (isolation: "shadow-dom" | "scoped-css" = "shadow-dom") =>
  definePageSpec({
    name: "t",
    isolation,
    slots: { pay: { protected: true, protectedClasses: ["pay"] } },
    links: { policy: "https-and-anchors" },
    media: { images: { validateSrc: () => ({ ok: false }) } },
  });
const PAGE = '<div class="w"><ap-slot name="pay"></ap-slot></div><p class="a">hello</p>';
const codes = async (css: string, html = PAGE) => {
  const r = await renderPage(spec(), { html, css }, { skipCardinalityChecks: false, resolveSlots: () => ({ pay: '<b class="pay">Pay</b>' }) });
  return [...r.errors, ...r.warnings].map((e) => e.code);
};

describe("newer CSS", () => {
  it.each([
    "@layer base, theme.dark;@layer base{.a{color:red}}@layer{.a{margin:0}}",
    "@media (min-width:1px){@layer base{.a{color:red}}}",
    "@starting-style{.a{opacity:0}}.a{transition:opacity .3s}",
    "@keyframes up{from{opacity:0}to{opacity:1}}.a{animation:up linear both;animation-timeline:view();animation-range:entry 0% cover 40%}",
    ".w{view-timeline:--v block}.a{animation-timeline:--v}",
    ".a{text-box:trim-both cap alphabetic;corner-shape:squircle;interpolate-size:allow-keywords;scrollbar-color:red blue}",
  ])("allows %s", async (css) => {
    expect(await codes(css)).toEqual([]);
    expect(sanitizeCss(css, spec()).css.replace(/\s/g, "")).toContain(css.slice(0, 10).replace(/\s/g, ""));
  });

  it.each([
    ["@property --x{syntax:'*';inherits:false}", "at-rule-property"],
    ["@layer a{@import 'x.css';}", "at-rule-not-allowed"],
    ["@layer a\\62{.a{color:red}}", "layer-name"],
    ["@layer initial{.a{color:red}}", "layer-name"],
    ["@layer a{.a{position:fixed}}", "position-not-allowed"],
    ["@starting-style{.a{background:url(https://evil.example/x)}}", "css-url-not-allowed"],
  ])("still refuses %s", (css, code) => {
    const { errors } = sanitizeCss(css, spec());
    expect(errors.length).toBeGreaterThan(0);
    if (!code.startsWith("css-") && code !== "position-not-allowed") expect(errors.map((e) => e.code)).toContain(code);
  });

  it("keeps the page's layers apart from the site's own without a shadow root", () => {
    const { css } = sanitizeCss("@layer utilities;@layer utilities{.a{color:red}}", spec("scoped-css"));
    expect(css).toContain("@layer ap-page-utilities");
    expect(css).not.toMatch(/@layer utilities/);
  });
});

describe("a protected part", () => {
  const FADE = "@keyframes x{from{opacity:0}to{opacity:1}}";
  it.each([
    ["an animation that ends hidden", "@keyframes x{to{opacity:0}}.w{animation:x 1s forwards}"],
    ["one that hides again and again", `${FADE}.w{animation:x 1s infinite alternate}`],
    ["a fade in that takes hours", `${FADE}.w{animation:x 9999s}`],
    ["a fade in that waits for hours", `${FADE}.w{animation:x 1s 9999s both}`],
    ["a fade in that is paused", `${FADE}.w{animation:x 1s both paused}`],
    ["a duration it cannot know", `${FADE}:host{--d:9999s}.w{animation:x var(--d) both}`],
    ["a name in a variable", "@keyframes x{to{opacity:0}}:host{--n:x 1s forwards}.w{animation:var(--n)}"],
    ["a fade that follows the scroll", `${FADE}.w{animation:x linear both;animation-timeline:view()}`],
    ["an animation on some screens", "@keyframes x{to{opacity:0}}@media (max-width:600px){.w{animation:x 1s forwards}}"],
    ["a move off the page", "@keyframes x{to{left:-9999px}}.w{position:relative;animation:x 1s forwards}"],
    ["a slow start", "@starting-style{.w{opacity:0}}.w{transition:opacity 9999s}"],
    ["a rule in no layer that wins", ".w{opacity:0}@layer z{.w.w.w{opacity:1}}"],
    ["a later layer that wins", "@layer a,b;@layer b{.w{opacity:0}}@layer a{.w.w.w{opacity:1}}"],
    ["a layer that wins over the one inside it", "@layer a{.w{opacity:0}@layer b{.w.w.w{opacity:1}}}"],
    ["a fade in after which it is gone again", `${FADE}.w{opacity:0;animation:x 1s}`],
    ["a hover that brings it back", ".w{opacity:0}.w:hover{opacity:1}"],
  ])("may not be hidden by %s", async (_, css) => {
    expect(await codes(css)).toContain("protected-slot-hidden");
  });

  it.each([
    ["a short fade in", `${FADE}.w{animation:x .6s ease-out both}`],
    ["a fade in that stays", `${FADE}.w{opacity:0;animation:x 1s forwards}`],
    ["a short start", "@starting-style{.w{opacity:0}}.w{transition:opacity .4s}"],
    ["an animation that hides nothing", "@keyframes x{to{transform:rotate(1turn)}}.w{animation:x 9s infinite}"],
    ["an animation on something else", "@keyframes x{to{opacity:0}}.a{animation:x 1s forwards}"],
    ["a rule in a layer that loses", ".w{opacity:1}@layer z{.w.w.w{opacity:0}}"],
  ])("may have %s", async (_, css) => {
    expect((await codes(css)).filter((c) => c.startsWith("protected"))).toEqual([]);
  });

  it("is still found under a layer whose rule wins by its @layer", async () => {
    const css = ".w{position:relative}.a{position:absolute;inset:0;background:#000;z-index:2}@layer z{.a.a.a{position:static}}";
    expect(await codes(css, '<div class="w"><ap-slot name="pay"></ap-slot><div class="a"></div></div>')).toContain("protected-slot-covered");
  });
});

it("stays fast with many protected parts and many animations", async () => {
  const deep = '<div class="w">'.repeat(30) + '<ap-slot name="pay"></ap-slot>'.repeat(200) + "</div>".repeat(30);
  const css = Array.from({ length: 180 }, (_, i) => `@keyframes k${i}{from{opacity:0}to{opacity:1}}@media (min-width:${i}px){.w .w .w{animation:k${i} 1s both}}`).join("");
  const start = process.cpuUsage();
  await renderPage(spec(), { html: deep, css }, { skipCardinalityChecks: false });
  expect(process.cpuUsage(start).user / 1000).toBeLessThan(10_000);
}, 30_000);
