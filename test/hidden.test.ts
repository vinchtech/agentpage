import { describe, expect, it } from "vitest";
import { renderPage } from "../src/render/index.js";
import { definePageSpec } from "../src/spec/index.js";

const spec = (isolation: "shadow-dom" | "scoped-css", inline = false) =>
  definePageSpec({
    name: "t",
    isolation,
    css: { allowInlineStyles: inline },
    slots: { contact: { protected: true, cardinality: { max: 2 } } },
    links: { policy: "https-and-anchors" },
    media: { images: { validateSrc: () => ({ ok: false }) } },
  });
const CONTACT = '<ap-slot name="contact"></ap-slot>';

async function check(html: string, css = "", inline = false) {
  const results = await Promise.all((["shadow-dom", "scoped-css"] as const).map((mode) => renderPage(spec(mode, inline), { html, css }, { skipCardinalityChecks: false })));
  const codes = results.map((r) => ({ errors: r.errors.map((e) => e.code), hidden: r.warnings.filter((w) => w.code === "text-hidden").length }));
  expect(codes[1]).toEqual(codes[0]);
  return { ...codes[0]!, issues: [...results[0]!.errors, ...results[0]!.warnings] };
}

const T = '<div class="box"><p class="a">Words</p></div>';

describe("text visitors cannot see", () => {
  it.each([
    ["not displayed", T, ".a{display:none}"],
    ["around it", T, ".box{display:none}"],
    ["by descendant", T, ".box > p{visibility:hidden}"],
    ["by sibling", '<h2>Hi</h2><p class="a">Words</p>', "h2 + .a{opacity:0}"],
    ["no size", T, ".a{font-size:0}"],
    ["no size, inherited", T, ".box{font-size:0}"],
    ["no size, shorthand", T, ".a{font:0/0 serif}"],
    ["off the screen", T, ".a{position:absolute;left:-9999px}"],
    ["moved away", T, ".a{transform:translateX(-9999px)}"],
    ["scaled away", T, ".a{transform:translateY(0) scale(0)}"],
    ["folded to nothing", T, ".box{height:0;overflow:hidden}"],
    ["the whole page", T, "body{font-size:0}"],
    ["a later rule wins", T, ".a{font-size:1rem}.a{font-size:0}"],
    ["inside @supports", T, "@supports (display:grid){.a{display:none}}"],
    ["hidden attribute", "<p hidden>Words</p>", ""],
  ])("warns: %s", async (_n, html, css) => {
    const r = await check(html, css);
    expect(r).toMatchObject({ errors: [], hidden: 1 });
  });

  it("sees a style attribute", async () => {
    expect((await check('<p style="display:none">Words</p>', "", true)).hidden).toBe(1);
  });

  it("says where and why", async () => {
    const { issues } = await check(`<h1>Hi</h1>\n  ${T}`, "h1{color:red}\n.a{font-size:0}");
    expect(issues).toMatchObject([{ code: "text-hidden", line: 2, params: { reason: "font-size: 0px in line 2 of the CSS" } }]);
  });

  it.each([
    ["shown on hover", T, ".a{opacity:0}.box:hover .a{opacity:1}"],
    ["shown on focus (skip link)", T, ".a{position:absolute;left:-9999px}.a:focus{left:0}"],
    ["shown on larger screens", T, ".a{display:none}@media (min-width:600px){.a{display:block}}"],
    ["hidden on small screens", T, "@media (max-width:600px){.a{display:none}}"],
    ["hidden when printing", T, "@media print{.a{display:none}}"],
    ["fades in", T, "@keyframes in{to{opacity:1}}.a{opacity:0;animation:in 1s forwards}"],
    ["shown by a behaviour", '<p class="a" data-b-reveal>Words</p>', ".a{opacity:0}.a[data-revealed]{opacity:1}"],
    ["tab panel", '<div data-b-tabs><p data-b-tab-panel="x" hidden>Words</p></div>', ""],
    ["closed fold", "<details><summary>More</summary><p>Words</p></details>", ""],
    ["overruled", T, ".a{display:none}.box .a{display:block}"],
    ["size set back inside", T, ".box{font-size:0}.a{font-size:1rem}"],
    ["scale after a zero", T, ".a{transform:translateY(0) scale(1)}"],
    ["mirrored", T, ".a{transform:scaleX(-1)}"],
    ["only for screen readers", T, ".a{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}"],
    ["decoration drawn by CSS", T, '.a::before{content:"";display:none}'],
    ["another element", T, ".b{display:none}.a.b{display:none}h2{display:none}"],
    ["an element without text", '<div class="b"></div><p>Words</p>', ".b{display:none}"],
    ["wide offset inside clipping", T, ".a{position:relative;left:-40px;margin-left:-1rem}"],
  ])("stays quiet: %s", async (_n, html, css) => {
    expect(await check(html, css)).toMatchObject({ errors: [], hidden: 0 });
  });
});

describe("protected parts hidden from outside", () => {
  const wrapped = `<div class="w"><section>${CONTACT}</section></div>`;
  it.each([
    ["wrapper not displayed", wrapped, ".w{display:none}"],
    ["wrapper nearly see-through", wrapped, ".w section{opacity:0.2}"],
    ["wrapper folded", wrapped, ".w{max-height:1px;overflow:hidden}"],
    ["wrapper far away", wrapped, ".w{position:absolute;top:-5000px}"],
    ["its own class", '<ap-slot name="contact" class="mine"></ap-slot>', ".mine{display:none}"],
    ["on phones", wrapped, "@media (max-width:600px){.w{display:none}}"],
  ])("refuses: %s", async (_n, html, css) => {
    expect((await check(html, css)).errors).toEqual(["protected-slot-hidden"]);
  });

  it.each([
    ["reveal on scroll", `<div class="w" data-b-reveal>${CONTACT}</div>`, ".w{opacity:0}.w[data-revealed]{opacity:1}"],
    ["one place per screen size", `<div class="s">${CONTACT}</div><div class="l">${CONTACT}</div>`, "@media (max-width:600px){.l{display:none}}@media (min-width:601px){.s{display:none}}"],
    ["not when printing", wrapped, "@media print{.w{display:none}}"],
    ["ordinary styling", wrapped, ".w{overflow:hidden;max-height:40rem;transform:rotate(0deg) scale(1.1);opacity:.9}"],
  ])("accepts: %s", async (_n, html, css) => {
    expect((await check(html, css)).errors).toEqual([]);
  });

  it("still renders a stored page", async () => {
    const r = await renderPage(spec("shadow-dom"), { html: wrapped, css: ".w{display:none}" });
    expect(r.errors).toEqual([]);
  });
});

it("stays fast on a page made to be slow", async () => {
  const html = '<i class="a">x'.repeat(39) + "</i>".repeat(39) + '<i class="a">x</i>'.repeat(2900);
  const css = Array.from({ length: 780 }, (_, i) => `.a .a .a .a .z${i},*~*~*~*~.y${i}{opacity:0}`).join("");
  // Time of the processor, so a busy computer makes no difference.
  const start = process.cpuUsage();
  await renderPage(spec("shadow-dom"), { html, css }, { skipCardinalityChecks: false });
  expect(process.cpuUsage(start).user / 1000).toBeLessThan(3000);
});
