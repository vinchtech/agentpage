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
    ["on phones, written the other way round", wrapped, ".w{display:none}@media (min-width:600px){.w{display:block}}"],
    ["in the state a page opens in", wrapped, ".w:not(:hover){display:none}"],
    ["by an attribute", `<div role="note">${CONTACT}</div>`, "[role=note]{display:none}"],
    ["shown on a screen nobody has", wrapped, ".w{display:none}@media (min-width:19000px){.w{display:block}}"],
    ["shown in no browser", wrapped, ".w{display:none}@supports not (display:block){.w{display:block}}"],
    ["shown on hover only", wrapped, ".w{display:none}.w:hover{display:block}"],
    ["shown by an animation that people can turn off", wrapped, "@keyframes in{to{opacity:1}}.w{opacity:0;animation:in 1s forwards}@media (prefers-reduced-motion:reduce){.w{animation:none}}"],
    ["with a behaviour that shows nothing", `<div class="w" data-b-parallax>${CONTACT}</div>`, ".w{display:none}"],
    ["followed by a value browsers skip", wrapped, ".w{display:none;display:bogus}"],
    ["in capitals", wrapped, ".w{display:NONE}"],
    ["through a variable", wrapped, ".w{--a:var(--b);--b:0;opacity:var(--a)}"],
    ["faded twice", wrapped, ".w,section{opacity:.4}"],
    ["turned on its side", wrapped, ".w{transform:rotateY(90deg)}"],
    ["clipped to a far circle", wrapped, ".w{clip-path:circle(50% at 500% 500%)}"],
    ["cut to a line", wrapped, ".w{height:2px;overflow:hidden}"],
    ["pushed off by its own width", wrapped, ".w{position:relative;left:-200%}"],
    ["behind a border as wide as the page", wrapped, ".w{border-right:4000px solid #fff;overflow:hidden}"],
  ])("refuses: %s", async (_n, html, css) => {
    expect((await check(html, css)).errors).toEqual(["protected-slot-hidden"]);
  });

  it.each([
    ["reveal on scroll", `<div class="w" data-b-reveal>${CONTACT}</div>`, ".w{opacity:0}.w[data-revealed]{opacity:1}"],
    ["one place per screen size", `<div class="s">${CONTACT}</div><div class="l">${CONTACT}</div>`, "@media (max-width:600px){.l{display:none}}@media (min-width:601px){.s{display:none}}"],
    ["not when printing", wrapped, "@media print{.w{display:none}}"],
    ["ordinary styling", wrapped, ".w{overflow:hidden;max-height:40rem;transform:rotate(0deg) scale(1.1);opacity:.9}"],
    ["a card that lifts on hover", wrapped, ".w{border:1px solid #ddd;box-shadow:0 2px 12px #0002;transition:transform .2s}.w:hover{transform:translateY(-4px);opacity:.95}"],
    ["a sticky bar", wrapped, ".w{position:sticky;top:0;background:#fff}@media (min-width:600px){.w{position:static;display:flex}}"],
    ["fades in from an animation that ends visible", wrapped, "@keyframes in{from{opacity:0;transform:translateY(20px)}}.w{animation:in .6s both}"],
  ])("accepts: %s", async (_n, html, css) => {
    expect((await check(html, css)).errors).toEqual([]);
  });

  it("still renders a stored page", async () => {
    const r = await renderPage(spec("shadow-dom"), { html: wrapped, css: ".w{display:none}" });
    expect(r.errors).toEqual([]);
  });
});

it.each(["<div>", "<b>", "<h1><h2>", "<table><tr><td>", '<a href="#x">x', "<ul><li>"])("stays fast on 300 KB of %s that never closes", async (tag) => {
  const start = process.cpuUsage();
  await renderPage(spec("shadow-dom"), { html: tag.repeat(300_000 / tag.length), css: "" }, { skipCardinalityChecks: false });
  expect(process.cpuUsage(start).user / 1000).toBeLessThan(10_000);
}, 30_000);

it("stays fast on variables that hold variables", async () => {
  const levels = Array.from({ length: 12 }, (_, i) => `@media (min-width:${300 + i * 90}px){.a{--v${i}:var(--v${i + 1}) var(--v${i + 1});--v12:${i}px}}`).join("");
  const start = process.cpuUsage();
  await renderPage(spec("shadow-dom"), { html: `<div class="a">${CONTACT}</div>`, css: `${levels}.a{opacity:var(--v0);margin:var(--v1)}` }, { skipCardinalityChecks: false });
  expect(process.cpuUsage(start).user / 1000).toBeLessThan(10_000);
}, 30_000);

it("stays fast on a page made to be slow", async () => {
  const html = '<i class="a">x'.repeat(39) + "</i>".repeat(39) + '<i class="a">x</i>'.repeat(2900);
  const css = Array.from({ length: 780 }, (_, i) => `.a .a .a .a .z${i},*~*~*~*~.y${i}{opacity:0}`).join("");
  // Time of the processor, so a busy computer makes no difference. GitHub's machines take about three times as long as a laptop.
  const start = process.cpuUsage();
  await renderPage(spec("shadow-dom"), { html, css }, { skipCardinalityChecks: false });
  expect(process.cpuUsage(start).user / 1000).toBeLessThan(10_000);
}, 30_000);
