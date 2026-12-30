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

const ON_WHITE = ".w{background:#fff}";
/** What the site draws in other ways than with two plain colours. */
const GRADIENT = ".buy{color:#fff;background:linear-gradient(#063,#063);padding:10px 20px;display:inline-block;font-size:16px}";
const VARIABLES = ".buy{--ink:#fff;--bg:#063;color:var(--ink);background:var(--bg);padding:10px 20px;display:inline-block;font-size:16px}";
const PLAIN = ".buy{color:#063;font-size:16px}";

describe("the colours at every moment", () => {
  // With a condition, or through a variable that has its value from around the part.
  refuses([
    ".w{--c:#fff}@media (max-width:600px){.w{--c:#063!important}}a{color:var(--c)!important}",
    ".w{--c:#fff;container-type:inline-size}@container (max-width:600px){.box{--c:#063!important}}a{color:var(--c)!important}",
    ".w{--c:#fff}@media (max-width:600px){.w{--c:#063}}.w .box a{color:var(--c)}",
    ".w{--c:#063}.art{--c:#fff}a:not(:hover){color:var(--c)!important}",
    ".w{--c:#063}.art{--c:#fff}.w .box a{color:var(--c)}",
    ".w{--c:#063}.art{--c:#fff}@media (min-width:9999px){a{color:red!important}}a{color:var(--c)!important}",
    ".w{--a:var(--b);--b:#063}.art{--a:#fff}.w .buy{color:var(--a)}",
    ".w{--a:var(--b);--b:var(--a)}.w .buy{color:var(--a,#063)}",
    "a:not(:hover){color:#063!important;background-image:none!important}",
    "@media (max-width:600px){.w .buy{color:#063}}",
    "@media (min-width:600px){.w .buy{background:#fff}}",
    "@supports (display:grid){.w .buy{color:#063}}",
    "@media (max-width:600px){.w{-webkit-text-fill-color:#063}}",
    ".box{color:#063}.w .buy{color:inherit}",
    ".w .buy{color:rgb(calc(0) 102 51)}",
    ".w .buy{background:#fff;color:Canvas}",
    { css: ".w .buy{--ink:#063}", base: VARIABLES },
    { css: "@media (max-width:600px){.w .buy{--ink:var(--bg)}}", base: VARIABLES },
  ]);
  // The background taken away, with the page's own behind it.
  refuses([
    ...["unset", "initial", "revert", "none", "transparent"].flatMap((v) => [`${ON_WHITE}a:not(:hover){background:${v}!important}`, `${ON_WHITE}.w .buy{background:${v}}`]),
    `${ON_WHITE}@media (max-width:600px){.w .buy{background-color:transparent}}`,
    ".box{background:#fff}.w .buy{background:inherit}",
    ".w .buy{color:revert;background:#0000ee}",
  ]);
  refuses([
    "@media (max-width:600px){.w{color-scheme:dark}}a{color:light-dark(#fff,#063)!important}",
    ".w{color-scheme:dark}.art{color-scheme:light}a{color:light-dark(#fff,#063)!important}",
    ".w{color-scheme:dark}.w .buy{color:light-dark(#fff,#063)}",
    ".w{color-scheme:light dark}.w .buy{color:light-dark(#fff,#063)}",
    "@media (prefers-color-scheme:dark){.w .buy{color:#063}}",
  ]);
  refuses([
    "a{background-color:#fff}a{-webkit-text-fill-color:#063!important}",
    "a{background-color:#fff}.w .buy{-webkit-text-fill-color:#063}",
    "a{background-image:none}.w .buy{color:#063}",
    "@layer a{.w .buy{color:#063}}.w .buy{color:revert-layer}",
  ]);
  accepts([
    "@media (max-width:600px){.w{background:#111;color:#eee}.w .buy{background:#eee;color:#111}}",
    ".w{--bg:#fff;--ink:#111;background:var(--bg);color:var(--ink)}.w .buy{background:var(--ink);color:var(--bg)}",
    ".w{color-scheme:light dark;background:light-dark(#fff,#111);color:light-dark(#111,#eee)}.w .buy{background:light-dark(#111,#eee);color:light-dark(#eee,#111)}",
    "@media (prefers-color-scheme:dark){.w{background:#111;color:#eee}.w .buy{background:#eee;color:#111}}",
    ".w .buy{background:#fc0;color:#111}",
    ".w{--c:#063}.art{--c:#fff}.art a{color:var(--c)}",
    ".box{-webkit-text-fill-color:#063}.w .buy{-webkit-text-fill-color:currentcolor}",
    { css: ".box{--c:#063}.w .box a{color:var(--c)}", html: PAGE.replace('class="box"', 'class="box" style="--c:#fff"') },
    { css: ".w .buy{background-color:#fff}", base: GRADIENT },
    { css: ".w .buy{--bg:#052}", base: VARIABLES },
  ]);
});

describe("what lies over or behind the text of a part", () => {
  refuses([
    `${ON_WHITE}.w .buy{background:linear-gradient(#fff,#fff)}`,
    ".w .buy{background:linear-gradient(90deg,#fff,#fefefe)}",
    ".w .buy{background:conic-gradient(#fff,#fff)}",
    { css: `${ON_WHITE}.w .buy{background-size:0 0}`, base: GRADIENT },
    { css: `${ON_WHITE}@media (max-width:600px){.w .buy{background-size:0px 5px}}`, base: GRADIENT },
    ".w .buy{box-shadow:inset 0 0 0 100px #fff}",
    ".w .buy{box-shadow:inset 0 100px #fff}",
    "@media (max-width:600px){.w .buy{box-shadow:0 1px 2px #000,inset 0 0 0 5em #fff}}",
    ".w .buy{-webkit-text-stroke:20px #063}",
    ".w{-webkit-text-stroke:4px #063}",
    ".w .buy{-webkit-text-stroke-width:5px}",
    ".w .buy{outline:60px solid #063;outline-offset:-60px}",
    "a{outline:60px solid #063!important;outline-offset:-60px!important}",
  ]);
  accepts([
    ".w .buy{background:linear-gradient(90deg,#063,#0a5)}",
    ".w{background:linear-gradient(#111,#333);color:#eee}",
    ".w .buy{box-shadow:0 4px 10px rgb(0 0 0/.3),inset 0 0 0 2px #fff}",
    ".w .buy{-webkit-text-stroke:.3px #063}",
    ".w .buy{outline:2px solid #fff;outline-offset:-4px}",
    ".w .buy{outline:2px solid #063;outline-offset:3px}",
    ".w .buy{outline:60px none #063;outline-offset:-60px}",
  ]);
});

describe("the first line and the first letter", () => {
  refuses([
    "a::first-line{color:#063}", "a::first-line{color:transparent}", ".w .buy::first-line{background:#fff}", "@media (max-width:600px){a::first-line{color:#063}}",
    ".w{--c:#063}a::first-line{color:var(--c)}", "a::first-letter{color:#063}", { css: "@media (max-width:600px){.box::first-line{color:#fff}}.w{background:#fff}", base: ".buy{color:inherit}" },
  ]);
  accepts([
    "p::first-line{color:#063}", "p::first-letter{color:#063;font-size:3em}", "a::first-letter{font-weight:bold}", "a::selection{color:#063;background:#fff}",
    { css: ".box::first-line{color:#fff}.w{background:#fff}", base: PLAIN },
  ]);
});

describe("colours at the end of an animation", () => {
  refuses([
    "@keyframes k{to{color:#063}}.w .buy{animation:k .1s forwards}",
    "@keyframes k{to{color:#063}}.w .buy{animation-name:k;animation-duration:.1s;animation-fill-mode:both}",
    "@keyframes k{to{background:#fff}}.w .buy{animation:k .1s forwards}",
    "@keyframes k{to{color:#063}}.w{--k:k}.w .buy{animation:var(--k) .1s forwards}",
    "@keyframes k{to{--c:#063}}.w{--c:#fff}.box{animation:k .1s forwards}.w .buy{color:var(--c)}",
    "@keyframes k{0%,100%{color:#063}}.w .buy{animation:k 9s infinite}",
    "@keyframes k{from{color:#063}}.w .buy{animation:k 1s paused}",
    "@keyframes k{from{color:#063}}.w .buy{animation:k 99s}",
    "@starting-style{.w .buy{color:#063}}.w .buy{transition:color 99s}",
    "@media (max-width:600px){.w .buy{animation:k .1s forwards}}@keyframes k{to{-webkit-text-stroke:20px #063}}",
  ]);
  accepts([
    "@keyframes in{from{opacity:0}to{opacity:1}}.w .buy{animation:in .3s both}",
    "@keyframes g{to{background:#052}}.w .buy{animation:g 2s infinite alternate}",
    "@keyframes k{to{color:#063}}h1{animation:k 1s forwards}",
    "@keyframes k{from{color:#063}}.w .buy{animation:k .3s}",
    "@starting-style{.w .buy{color:#063}}.w .buy{transition:color .2s}",
  ]);
});

describe("colours that only a browser can work out", () => {
  const warned = async (on: boolean, c: Case) => { const { errors, warnings } = await run(on, c); return { errors, warned: warnings.some((w) => w.code === "protected-slot-unsure") }; };
  it.each(ways([
    ".w .buy{color:oklch(from #063 l c h)}", ".w .buy{background:none}", "a{background:unset!important}", "a{background:url(/x.png)!important;color:green!important}", ".w .buy{background:linear-gradient(red,#fff)}",
    { css: ".w .buy{background-size:0 0}", base: GRADIENT }, { css: ".w .buy{--bg:initial}", base: VARIABLES },
  ]))("warns, %s: %s", async (_, __, on, c) => expect(await warned(on, c)).toEqual({ errors: [], warned: true }));
  it.each(ways([
    "", ".w{background:url(/x.png)}", ".w .buy{background:#052}", ".w{background:url(/x.png);color:#fff}.w .buy{background:#fff;color:#063}", ".w{color:oklch(from #063 l c h)}", ".note{background:none}",
    { css: ".w{color:#222}", base: PLAIN },
  ]))("does not, %s: %s", async (_, __, on, c) => expect(await warned(on, c)).toEqual({ errors: [], warned: false }));
});

const MORE = `<footer>${"<p>Open every day from noon, and closed on Monday.</p>".repeat(4)}</footer>`;
const warnsOf = async (on: boolean, c: Case) => { const { errors, warnings } = await run(on, c); return { errors, unsure: warnings.some((w) => w.code === "protected-slot-unsure") }; };
const unsure = (list: readonly (string | Case)[]) => it.each(ways(list))("warns, %s: %s", async (_, __, on, c) => expect(await warnsOf(on, c)).toEqual({ errors: [], unsure: true }));
const fine = (list: readonly (string | Case)[]) => it.each(ways(list))("says nothing of, %s: %s", async (_, __, on, c) => expect(await warnsOf(on, c)).toEqual({ errors: [], unsure: false }));

describe("where a part stands on its line", () => {
  refuses([
    ".box{margin-left:-9999px}", ".box{margin:0 0 0 -9999px}", ".box{margin-left:-300px}", ".box{margin-inline-start:-900px}",
    ".box{margin-left:-9999px!important;margin-inline-start:0}", ".box{margin-inline-start:-9999px!important;margin-left:0}",
    ".box{display:flex;margin-left:-900px}", ".box{display:grid;margin-left:-900px}", ".box{display:flex;flex-direction:column;margin-left:-900px}", ".box{margin-left:-900px;text-align:center}",
    "@media (max-width:600px){.w{margin-left:-900px}}",
    { css: ".box{margin-left:-900px}", html: PAGE.replace("<ap-slot", "Order it now <ap-slot") },
    ".box{text-indent:-190px;overflow:hidden}", ".box{text-indent:-190px}a{text-indent:-190px!important}", ".w{text-indent:-190px}",
    ".box{height:40px;overflow:hidden}.w .buy{vertical-align:-2000px}", ".box{height:40px;overflow:hidden}a{vertical-align:-2000px!important}", ".box{height:60px;overflow:hidden}.w .buy{vertical-align:-500%}",
  ]);
  fine([
    ".box{margin-left:-20px}", ".box{margin:0 -20px;padding:0 20px}", ".box{margin:0 -900px;text-align:center}", ".box{margin-left:-900px;text-align:right}", ".box{display:flex;margin:0 -900px;justify-content:center}",
    ".box{display:flex;margin-left:-900px;justify-content:flex-end}", ".box{display:flex;flex-direction:column;align-items:flex-end;margin-left:-900px}",
    ".box{text-indent:20px}", ".note{text-indent:-9px;padding-left:9px}", ".box{height:40px;overflow:hidden}.w .buy{vertical-align:middle}", ".box{height:40px;overflow:hidden}.w .buy{vertical-align:-2px}",
    ".box{display:flex;height:40px;overflow:hidden}.w .buy{vertical-align:-2000px}",
  ]);
});

describe("a page that is not as high as what is in it", () => {
  refuses([
    "main{position:absolute}", "body{position:absolute}", "main{position:absolute!important}", "body{position:absolute!important}", ".w{position:absolute;top:0;left:0}", ".w{position:absolute;inset:0}", ".w{position:absolute;bottom:0}",
    "@media (max-width:600px){.w{position:absolute}}",
    ...["footer{position:absolute}", "footer p{position:absolute}", "footer{display:none}", "@media (max-width:600px){footer{display:none}}"].map((css) => ({ css: `.w{position:absolute}${css}`, html: `${PAGE}${MORE}` })),
    { css: ".w{position:relative}.box{position:absolute}", html: '<main class="w"><div class="box"><ap-slot name="buy"></ap-slot></div></main>' },
    { css: ".w .buy{position:absolute}", html: '<main class="w"><ap-slot name="buy"></ap-slot></main>' },
    ".w{height:0}", ".w{height:5px}", ".w{max-height:0}", ".w{margin-bottom:-5000px}", ".w{container-type:size}",
  ]);
  unsure([
    ".box{position:absolute;top:900px}", ".w{height:100px}", ".w{margin-bottom:-50px}",
    { css: ".w{position:absolute}", html: `${PAGE}<footer><p>Bye</p></footer>` },
    { css: ".w{position:absolute;top:0}", html: `<header><p>Hi</p></header>${PAGE}` },
  ]);
  fine([
    ".w{position:relative}", ".w{position:sticky;top:0}", ".w{float:left}", ".w{display:contents}", ".w{min-height:100vh}", ".w{aspect-ratio:9999}", ".w{margin-bottom:-10px}", ".w{height:auto;max-height:none}",
    { css: ".w{position:absolute}", html: `${PAGE}${MORE}` },
    { css: ".w{position:absolute;top:0}", html: `<header>${MORE}</header>${PAGE}` },
    { css: ".w{height:0}", html: `${PAGE}${MORE}` },
    ".w{position:relative;min-height:300px}.box{position:absolute;top:40px}", ".w{position:relative;height:50vh}.box{position:absolute;bottom:10px}", ".w{position:relative;aspect-ratio:2}.box{position:absolute;top:10px}",
    ".w{position:relative;padding:60px 0}.box{position:absolute;top:10px}",
  ]);
});

describe("the size of a first line or letter", () => {
  refuses(["a::first-line{font-size:0}", "a::first-line{font-size:1px}", "a::first-line{font:0/0 a}", "a::first-letter{font-size:0}", "a::first-line{letter-spacing:-20px}", "@media (max-width:600px){a::first-line{font-size:0}}"]);
  fine(["a::first-line{font-size:2em}", "a::first-letter{font-size:3em}", "p::first-line{font-size:0}", ".w .buy{font-size:40px}a::first-line{font-size:.5em}"]);
});

describe("while a visitor points at a part, presses it or goes to it with the keyboard", () => {
  refuses([
    "a:hover{display:none}", "a:hover{display:none!important}", ".box:hover{opacity:0}", ".w .box:hover a{visibility:hidden}", ".w .buy:active{transform:translateX(-9999px)}", "a:focus{display:none}", "a:focus-visible{display:none}",
    ".box:focus-within{height:0;overflow:hidden}", "@media (hover:hover){.box:hover{display:none}}",
  ]);
  refuses([".box:hover{pointer-events:none}", "a:active{pointer-events:none!important}"], "protected-slot-disabled");
  refuses([".w{position:relative}.w:hover .art{position:absolute;inset:0;z-index:5;background:#fff}", ".box{position:relative}.box:hover::after{content:'';position:absolute;inset:0;z-index:5}"], "protected-slot-covered");
  fine([
    ".w .buy:hover{transform:translateY(-2px);background:#052}", ".box:hover{opacity:.6}", ".box:hover{opacity:.4}", "a:hover{text-decoration:underline}", ".art:hover{display:none}", "h1:hover{color:#063}", ".note:hover + .box{display:none}", "a:active{transform:scale(.97)}",
    ".art{opacity:0}.w:hover .art{opacity:1}", "a:focus-visible{outline:3px solid #fc0;outline-offset:3px}", ".note:focus{display:none}",
  ]);
  const warned = async (on: boolean, c: Case) => { const { errors, warnings } = await run(on, c); return { errors, codes: warnings.map((w) => w.code).filter((code) => code.startsWith("protected")) }; };
  it.each(ways(["a:hover{color:#063}", "a:hover{color:#063!important}", ".w .buy:focus{background:#fff}", ".w .buy:active{-webkit-text-fill-color:#063}", ".w{--c:#fff}.box:hover{--c:#063}.w .buy{color:var(--c)}"]))(
    "warns about colours, %s: %s", async (_, __, on, c) => expect(await warned(on, c)).toEqual({ errors: [], codes: ["protected-slot-hover"] }));
  it.each(ways([".w .buy:hover{color:#ff0}", "a:hover{color:#063;background:#fff}", ".note:hover{color:#063}"]))("does not, %s: %s", async (_, __, on, c) => expect(await warned(on, c)).toEqual({ errors: [], codes: [] }));
});

describe("a link that a visitor followed before", () => {
  refuses(["a:visited{color:#063}", "a:visited{color:#063!important}", ".w .buy:visited{background:#fff}", ".w .buy:visited{-webkit-text-fill-color:#063}", ".w .buy:visited{color:#063}.w .buy:link{color:#fff}", "@media (max-width:600px){a:visited{color:#063}}"]);
  // Browsers change nothing but the colours of such a link, and those stay as see-through as they were.
  accepts([".w .buy:visited{color:#ff0}", "a:visited{color:#ccc}", ".note a:visited{color:#063}", "a:visited{display:none}", "a:visited{color:transparent}", ".w .buy:visited{background:#fff;color:#063}"]);
});

describe("what one browser paints in another way", () => {
  // Chromium leaves out how a first line is filled and drawn round. Firefox leaves out the colour under an image in no size.
  refuses([
    ".buy::first-line{color:transparent;-webkit-text-fill-color:#fff}", ".w .buy{-webkit-text-stroke:3px #063}.w .buy::first-line{-webkit-text-stroke:0}",
    ".w{background:#fff}.w .buy{background-image:linear-gradient(#063,#063);background-size:0 0}", ".w{background:#fff}.w .buy{background:#063 linear-gradient(#063,#063) 0 0/0 0}", ".w{background:#fff}.w .buy{background-image:linear-gradient(#063,#063);background-size:.01px 1px}",
  ]);
  accepts([
    ".buy::first-line{color:#ff0;-webkit-text-fill-color:#fff}", ".w{background:#000}.w .buy{background-image:linear-gradient(#063,#063);background-size:0 0}", ".w{background:#fff}.w .buy{background-image:linear-gradient(#063,#063);background-size:0 0;background-repeat:no-repeat}",
    ".w{background:#fff}.w .buy{background-image:linear-gradient(#fc0,#fc0);background-size:0 2px;background-repeat:no-repeat;transition:background-size .3s}.w .buy:hover{background-size:100% 2px}",
  ]);
});

describe("a part that is moved up, near the top of the page", () => {
  const FIRST = '<div class="w"><div class="box"><ap-slot name="buy"></ap-slot></div><p>One</p></div>';
  const TOP = '<div class="w"><p>One</p><div class="box"><ap-slot name="buy"></ap-slot></div></div>';
  const LONG = `<h1>Title</h1><p>One</p><img src="/x.png" alt="x" width="600" height="400"><p>Two</p>${TOP}`;
  refuses([".box{transform:translateY(-100px)}", ".w{margin-top:-120px}"].map((css) => ({ css, html: FIRST })));
  unsure([".box{transform:translateY(-100px)}", ".w{margin-top:-120px}", ".box{position:relative;top:-150px}", ".box{translate:0 -80px}"].map((css) => ({ css, html: TOP })));
  fine([
    ...[".box{transform:translateY(-100px)}", ".w{margin-top:-120px}", ".box{position:relative;top:-60px}"].map((css) => ({ css, html: LONG })),
    ...[".box{margin-top:-20px}", ".w{padding-top:200px}.box{transform:translateY(-100px)}", ".w{position:relative;height:300px}.box{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%)}", ".box a:hover{transform:translateY(-4px)}"].map((css) => ({ css, html: TOP })),
  ]);
});
