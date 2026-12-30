// Protected parts that a page's CSS takes away in a way that only shows once the whole cascade is followed: for every
// visitor, at every moment, with and without `!important`. Each case was compared with what Chromium and Firefox draw.
import { describe, expect, it } from "vitest";
import { checkPage } from "../src/render/index.js";
import { definePageSpec, type CssConfig } from "../src/spec/index.js";

const makeSpec = (important: boolean, css: CssConfig = {}) =>
  definePageSpec({
    name: "t",
    isolation: "shadow-dom",
    css: { allowImportant: important, allowInlineStyles: true, allowHas: true, ...css },
    slots: { buy: { protected: true, protectedClasses: ["buy"], cardinality: { min: 1, max: 1 } } },
    links: { policy: "https-and-anchors" },
    media: { images: { validateSrc: (src) => ({ ok: true, resolvedSrc: src }) } },
  });
const HOST = "body{background:#fff;color:#111}.buy{color:#fff;background:#063;padding:10px 20px;display:inline-block;font-size:16px}";
const PAGE = '<main class="w"><h1>Ramen</h1><p class="note">Hello there</p><div class="box"><ap-slot name="buy"></ap-slot></div><div class="art"></div></main>';
interface Case { css: string; html?: string; base?: string; part?: string }
const run = (on: boolean, { css, html = PAGE, base = HOST, part = '<a class="buy" href="/buy">Buy it now</a>' }: Case) =>
  checkPage(makeSpec(on), { html, css }, { baseCss: base, resolveSlots: () => ({ buy: part }) });
/** With `!important` in it a page only means the same where the site allows that. */
const ways = (list: readonly (string | Case)[]) =>
  list.map((c) => (typeof c === "string" ? { css: c } : c)).flatMap((c) => (/!important/.test(c.css + (c.html ?? "")) ? [true] : [true, false]).map((on) => [on ? "with the option" : "without it", `${c.html ?? ""}${c.base ? ` {${c.base}}` : ""} ${c.css.length > 200 ? `${c.css.slice(0, 200)}…` : c.css}`, on, c] as const));
const codes = async (on: boolean, c: Case) => [...new Set((await run(on, c)).errors.map((e) => e.code))];
const refuses = (list: readonly (string | Case)[], code = "protected-slot-hidden") => it.each(ways(list))("refuses, %s: %s", async (_, __, on, c) => expect(await codes(on, c)).toContain(code));
const accepts = (list: readonly (string | Case)[]) => it.each(ways(list))("accepts, %s: %s", async (_, __, on, c) => expect((await run(on, c)).errors).toEqual([]));

describe("a rule that never holds says nothing", () => {
  refuses([
    "a{color:#063!important}@supports not (display:grid){a{color:#fff!important}}",
    ".w a{background:#fff!important}@supports not (display:grid){a{color:#063!important}}",
    ".w .buy{color:#063}@supports not (display:grid){.w .buy{background:#fff}}",
    ".w .buy{background:#fff}@supports not (display:grid){.w .buy{color:#063}}",
    "a{color:transparent!important}@supports not (display:grid){a{color:#fff!important}}",
    ".w .buy{color:#063}@supports (display:grid) and (not (display:grid)){.w .buy{color:#fff}}",
    ".w .buy{color:#063}@media print{.w .buy{color:#fff}}",
  ]);
  accepts([
    ".w .buy{color:#fff}@supports not (display:grid){.w .buy{color:#063}}",
    ".box{padding:4px}@supports not (display:grid){.box{display:none}}",
    "@supports (display:grid){.w{display:grid;gap:8px}.w .buy{background:#052}}",
  ]);

  it("keeps the warnings about text that such a rule seems to help", async () => {
    const warned = async (css: string) => { const { errors, warnings } = await run(false, { css }); return [...errors, ...warnings].map((e) => e.code); };
    expect(await warned(".note{color:#fff;background:#fff}@supports not (display:grid){.note{color:#111}}")).toContain("contrast-low");
    expect(await warned(".note{display:none}@supports not (display:grid){.note{display:block}}")).toContain("text-hidden");
    expect(await warned("@media print{@layer a;}@layer b{.note{display:block}}@layer a{.note{display:none}}")).toContain("text-hidden");
  });
});

describe("the order of layers", () => {
  const important = "@layer a{.box{display:none!important}}@layer b{.box{display:block!important}}";
  refuses([
    `@supports not (display:block){@layer b;}${important}`,
    `@media print{@layer b;}${important}`,
    "@media print{@layer a;}@layer b{.box{display:block}}@layer a{.box{display:none}}",
  ]);
  refuses([
    "@media (min-width:600px){@layer q;}@layer x{a{color:#063!important}}@layer q{a{color:#fff!important}}",
    "@media (min-width:600px){@layer a;}@layer b{.box{display:block}}@layer a{.box{display:none}}",
    `@media (min-width:600px){@layer b{.note{color:red}}}${important}`,
    `@media (min-width:600px){@layer b;@layer a;}${important}`,
    "@media (min-width:600px){@layer o.b;}@layer o.a{.box{display:none!important}}@layer o.b{.box{display:block!important}}",
    "@media (min-width:600px){@layer b;}@layer{.box{display:none!important}}@layer b{.box{display:block!important}}",
    "@supports (color:oklch(from red l c h)){@layer b;}@layer a{.box{padding:1px}}@layer b{.box{padding:2px}}",
  ], "css-layer-order");
  // Browsers name a layer in these whether they hold or not.
  accepts([
    `.w{container-type:inline-size}@container (min-width:9999px){@layer b;}${important}`,
    `@starting-style{@layer b;}${important}`,
  ]);
  accepts([
    "@layer a,b;@media (min-width:600px){@layer b{.note{color:red}}}@layer a{.box{padding:4px}}@layer b{.box{padding:8px}}",
    "@media (min-width:600px){@layer wide{.box{padding:20px}}}@layer base{.box{padding:4px}}",
    "@media (min-width:600px){@layer wide{.box{padding:20px}}}@layer base{.box{padding:4px}}@media (min-width:900px){@layer wide{.box{padding:30px}}}",
    "@supports (display:grid){@layer g{.w{display:grid}}}@layer base{.box{padding:4px}}@layer g{.box{padding:5px}}",
  ]);

  it("does not ask for it on a page without protected parts", async () => {
    const spec = definePageSpec({ name: "t", isolation: "shadow-dom", links: { policy: "https-and-anchors" }, media: { images: { validateSrc: () => ({ ok: false }) } } });
    const { errors } = await checkPage(spec, { html: '<p class="note">Hello</p>', css: "@media (min-width:600px){@layer q;}@layer x{.note{padding:1px}}@layer q{.note{padding:2px}}" }, {});
    expect(errors).toEqual([]);
  });
});

describe("the weight of a selector", () => {
  const many = (what: string, n: number) => Array(n).fill(what).join(" ");
  refuses([
    `.box{display:none!important}div:not(${many("q", 150)}){display:block!important}`,
    `.box{display:none}div:not(${many("q", 150)}){display:block}`,
    `.box{display:none}div:not(${many("q", 99)}){display:block}`,
    { html: '<main class="w"><div class="box" id="x"><ap-slot name="buy"></ap-slot></div></main>', css: `#x{display:none}div:not(${many(".q", 120)}){display:block}` },
    ".box{display:none}div:has(a){display:block}",
    ".box{display:none!important}div:has(a){display:block!important}",
    ".box{display:none}div:where(:has(a)){display:block}",
  ]);
  refuses([`.note:not(${many("q", 100)}){color:#222}`, `.note:is(p,:not(:is(${many("q", 60)}):not(${many("q", 60)}))){color:#222}`], "selector-too-complex");
  accepts([
    ".box{display:none}div:nth-child(n){display:block}",
    ".box{display:none}div:is(.box,.w .q .r){display:block}",
    `h1:not(${many("q", 30)}){color:#222}`,
    ":is(h1,h2,h3,h4,h5,h6,p,ul,ol,li,b,i,em,strong,small,span,div,main,section) .note{color:#222}",
  ]);
});
