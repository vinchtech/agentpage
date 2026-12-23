import { describe, expect, it } from "vitest";
import { renderPage } from "../src/render/index.js";
import { contrast, parseColour } from "../src/sanitize/colours.js";
import { definePageSpec } from "../src/spec/index.js";

const spec = definePageSpec({
  name: "t",
  isolation: "shadow-dom",
  css: { allowInlineStyles: true },
  slots: { list: { template: true, tag: "x-list" }, buy: {} },
  links: { policy: "https-and-anchors" },
  media: { images: { validateSrc: (src) => ({ ok: true, resolvedSrc: src }) } },
});
const check = async (html: string, css = "", options = {}) => {
  const r = await renderPage(spec, { html, css }, { skipCardinalityChecks: false, ...options });
  expect(r.errors).toEqual([]);
  return r.warnings;
};
const codes = async (html: string, css = "", options = {}) => (await check(html, css, options)).map((w) => w.code);

describe("broken HTML", () => {
  it.each([
    ["an end tag too many", "<div><p>a</p></div></div>", ["html-end-unmatched"]],
    ["a missing end tag", "<section><div><p>a</p></section>", ["html-unclosed"]],
    ["one that stays open to the end", "<div><p>a</p>", ["html-unclosed"]],
    ["a block in a paragraph", "<p>a<div>b</div></p>", ["html-block-in-p"]],
    ["a block in a span in a paragraph", "<p><span>a<ul><li>b</li></ul></span></p>", ["html-block-in-p"]],
    ["a link in a link", '<a href="https://a.nl">a<a href="https://b.nl">b</a></a>', ["html-nested"]],
    ["a button in a link", '<a href="https://a.nl">a<button type="button">b</button></a>', ["html-nested"]],
    ["a cell without a table", "<div><td>a</td></div>", ["html-table-part"]],
    ["text in a table", "<table>a<tr><td>b</td></tr></table>", ["html-moved-from-table"]],
    ["a div in a table row", "<table><tr><div>b</div></tr></table>", ["html-moved-from-table"]],
    ["a comment without its end", "<p>a</p><!-- b <p>c</p>", ["html-broken-tag"]],
    ["an attribute twice", '<p class="a" class="b">c</p>', ["attr-twice"]],
    ["a path without its end in an svg", '<svg viewBox="0 0 1 1"><path d="M0 0"><path d="M1 1"/></svg>', ["html-unclosed"]],
  ])("reports %s", async (_, html, expected) => {
    expect(await codes(html)).toEqual(expected);
  });

  it.each([
    ["end tags that HTML lets you leave out", "<ul><li>a<li>b</ul><p>c<p>d<div>e</div><dl><dt>f<dd>g</dl>"],
    ["a table without them", "<table><thead><tr><th>a<th>b<tbody><tr><td>c<td>d</table>"],
    ["rows in a slot in a table", "<table><tbody><x-list><tr><td>a</td></tr></x-list></tbody></table>"],
    ["void elements, closed or not", "a<br>b<br/>c<hr></hr>"],
    ["nested lists", "<ul><li>a<ul><li>b</li></ul></li></ul>"],
    ["svg that closes itself", '<svg viewBox="0 0 1 1"><g><path d="M0 0"/></g></svg>'],
    ["a paragraph in a button's place", "<blockquote><p>a</p></blockquote>"],
  ])("accepts %s", async (_, html) => {
    expect(await codes(html)).toEqual([]);
  });

  it("reports a quote without its end, next to what it breaks", async () => {
    const r = await renderPage(spec, { html: '<p title="a>b</p><p title="c">d</p>', css: "" }, { skipCardinalityChecks: false });
    expect(r.warnings.map((w) => w.code)).toContain("html-broken-tag");
  });

  it("says where", async () => {
    const [w] = await check("<main>\n<section>\n<p>a</p>\n</main>");
    expect(w).toMatchObject({ line: 2, message: expect.stringContaining("</main> in line 4") });
  });

  it("stays quiet when the page is served", async () => {
    expect((await renderPage(spec, { html: '<div><a href="#">TODO</a>', css: "a{font-size:6px}" })).warnings).toEqual([]);
  });
});

describe("unfinished pages", () => {
  it.each([
    ['<a href="#">Read more</a>', ["link-dead"]],
    ['<a href="#prices">Prices</a> <a href="#prices">See prices</a>', ["link-anchor-missing"]],
    ['<p id="a">a</p><p id="a">b</p>', ["id-twice"]],
    ["<p>Lorem ipsum dolor sit amet</p>", ["text-placeholder"]],
    ["<p>Hello {{ name }}</p>", ["text-placeholder"]],
    ["<p>[Your name]</p>", ["text-placeholder"]],
    ["<p>TODO: write this</p>", ["text-placeholder"]],
    ['<a href="#prices">Prices</a><h2 id="prices">a</h2>', []],
    ['<a href="#top">Up</a>', []],
    ["<pre>Hello {{ name }}, TODO</pre>", []],
    ["<p>My todo list [1]</p>", []],
  ])("%s", async (html, expected) => {
    expect(await codes(html)).toEqual(expected);
  });

  it("knows the places that a slot draws", async () => {
    const html = '<a href="#order">Order</a><ap-slot name="buy"></ap-slot>';
    expect(await codes(html, "", { resolveSlots: () => ({ buy: '<div id="order">b</div>' }) })).toEqual([]);
    expect(await codes(html, "", { resolveSlots: () => ({ buy: "<div>b</div>" }) })).toEqual(["link-anchor-missing"]);
    // Without a resolver nobody knows.
    expect(await codes(html)).toEqual([]);
  });
});

describe("names and headings", () => {
  it.each([
    ['<a href="https://a.nl"><img src="/a.png" alt=""></a>', ["name-missing"]],
    ['<button type="button"><svg viewBox="0 0 1 1"><path d="M0 0"/></svg></button>', ["name-missing"]],
    ['<a href="https://a.nl"><ap-icon name="lucide:x"></ap-icon></a>', ["name-missing"]],
    ['<a href="https://a.nl"><ap-icon name="lucide:x" label="Close"></ap-icon></a>', []],
    ['<a href="https://a.nl"><img src="/a.png" alt="Our shop"></a>', []],
    ['<a href="https://a.nl" aria-label="Shop"><svg viewBox="0 0 1 1"></svg></a>', []],
    ['<button type="button" data-b-theme-toggle></button>', []],
    ["<h1>a</h1><h2>b</h2><h3>c</h3><h2>d</h2>", []],
    ["<h1>a</h1><h3>b</h3>", ["heading-skipped"]],
    // The slot may draw a heading of its own.
    ['<h1>a</h1><ap-slot name="buy"></ap-slot><h3>b</h3>', []],
  ])("%s", async (html, expected) => {
    expect((await codes(html)).filter((c) => c !== "behaviour-disabled")).toEqual(expected);
  });
});

describe("contrast", () => {
  const page = ".ap-page{background:#fff;color:#222}";
  it.each([
    ["grey on white", '<p class="a">a</p>', `${page}.a{color:#aaa}`],
    ["a variable", '<p class="a">a</p>', `:host{--soft:#bbb}${page}.a{color:var(--soft)}`],
    ["a variable that a section changes", '<section class="d"><p class="a">a</p></section>', `:host{--bg:#fff}${page}.d{--bg:#111;background:var(--bg)}.a{color:#333}`],
    ["see-through text", '<p class="a">a</p>', `${page}.a{color:rgb(0 0 0 / 30%)}`],
    ["opacity", '<p class="a">a</p>', `${page}.a{opacity:.4}`],
    ["a see-through panel", '<div class="p"><p class="a">a</p></div>', `.ap-page{background:#000}.p{background:rgba(255,255,255,.1)}.a{color:#444}`],
    ["a browser's own link blue", '<p>Go <a href="https://a.nl">there</a></p>', ".ap-page{background:#111;color:#eee}"],
    ["a button's own black text", '<button type="button" class="a">a</button>', `${page}.a{background:#112}`],
    ["oklch", '<p class="a">a</p>', `${page}.a{color:oklch(80% 0.05 200)}`],
    ["a style attribute", '<p style="color:#ccc">a</p>', page],
    ["dark mode that forgets the text", "<p>a</p>", `${page}@media (prefers-color-scheme:dark){.ap-page{background:#111}}`],
    ["the text's own colour", '<p class="a">a</p>', `${page}.a{background:#222}`],
  ])("warns about %s", async (_, html, css) => {
    expect(await codes(html, css)).toEqual(["contrast-low"]);
  });

  it.each([
    ["good contrast", "<p>a</p>", page],
    ["large text", "<h1>a</h1>", `${page}h1{font-size:2rem;color:#888}`],
    ["text over a picture", '<div class="h"><p class="a">a</p></div>', `${page}.h{background:url(/a.png)}.a{color:#fff}`],
    ["text over a gradient", '<div class="h"><p class="a">a</p></div>', `${page}.h{background:linear-gradient(#000,#222)}.a{color:#fff}`],
    ["text over an image that lies under it", '<div class="h"><img src="/a.png" alt="b" class="i"><p class="a">a</p></div>', `${page}.h{position:relative}.i{position:absolute;inset:0;width:100%}.a{color:#fff}`],
    ["a layer made with ::before", '<div class="h"><p class="a">a</p></div>', `${page}.h{position:relative}.h::before{content:"";position:absolute;inset:0;background:#000;z-index:-1}.a{color:#fff}`],
    ["text that hangs over its box", '<div class="h"><p class="a">a</p></div>', `${page}.a{color:#fff;position:absolute;top:0}`],
    ["no background at all", '<p class="a">a</p>', ".a{color:#eee}"],
    ["gradient text", '<h1 class="a">a</h1>', `${page}.a{background:linear-gradient(#000,#222);color:transparent}`],
    ["colours that depend on the row", '<div class="r"><p class="a">a</p></div>', `${page}.r:nth-child(odd){background:#000}.a{color:#fff}`],
    ["a hover colour", '<a class="a" href="https://a.nl">a</a>', `${page}.a{color:#333}.a:hover{color:#eee}`],
    ["dark mode that changes both", "<p>a</p>", `${page}@media (prefers-color-scheme:dark){.ap-page{background:#111;color:#eee}}`],
    ["a variable of the host", '<p class="a">a</p>', `${page}.a{color:var(--brand,#eee)}`],
    ["a colour it cannot work out", '<p class="a">a</p>', `${page}.a{color:color-mix(in srgb,#fff,#eee)}`],
  ])("accepts %s", async (_, html, css) => {
    expect((await codes(html, css)).filter((c) => c === "contrast-low")).toEqual([]);
  });

  it("says once what to use instead", async () => {
    const found = await check('<p class="a">a</p><p class="a">b</p>', `${page}.a{color:#aaa}`);
    expect(found).toHaveLength(1);
    const use = /(#\w{6}) would be enough/.exec(found[0]!.message)![1]!;
    expect(contrast(parseColour(use)!, parseColour("#fff")!)).toBeGreaterThanOrEqual(4.5);
  });

  it("reads colours as browsers do", () => {
    const hex = (c: string) => { const { r, g, b } = parseColour(c)!; return [r, g, b].map((n) => Math.round(n * 255)); };
    expect(hex("hsl(200 50% 40%)")).toEqual([51, 119, 153]);
    expect(hex("oklch(0.6 0.15 30)")).toEqual([202, 87, 71]);
    expect(hex("rebeccapurple")).toEqual([102, 51, 153]);
    expect(contrast(parseColour("#777")!, parseColour("white")!)).toBeCloseTo(4.48, 2);
    expect(parseColour("url(x)")).toBeNull();
  });
});

describe("size, focus and phones", () => {
  it.each([
    ["tiny text", '<p class="a">a</p>', ".a{font-size:6px}", ["text-tiny"]],
    ["tiny text in rem", '<p class="a">a</p>', ".a{font-size:.5rem}", ["text-tiny"]],
    ["tiny text in em of a small parent", '<div class="b"><p class="a">a</p></div>', ".b{font-size:14px}.a{font-size:.7em}", ["text-tiny"]],
    ["small print", '<p class="a">a</p>', ".a{font-size:12px}", []],
    ["a size that follows the screen", '<p class="a">a</p>', ".a{font-size:clamp(8px,2vw,20px)}", []],
    ["an outline that is gone", '<a href="https://a.nl">a</a>', "a{outline:none}", ["focus-invisible"]],
    ["an outline that is gone on focus", '<button type="button">a</button>', "*:focus{outline:0}", ["focus-invisible"]],
    ["another focus style", '<a href="https://a.nl">a</a>', "a{outline:none}a:focus-visible{box-shadow:0 0 0 3px #00f}", []],
    ["an outline that comes back", '<a href="https://a.nl">a</a>', "a{outline:none}a:focus-visible{outline:2px solid #00f}", []],
    ["an outline that is too weak to come back", '<a class="b" href="https://a.nl">a</a>', "a:focus-visible{outline:2px solid #00f}a.b.b{outline:none}", ["focus-invisible"]],
    ["the usual pair", '<a href="https://a.nl">a</a>', ":focus:not(:focus-visible){outline:none}", []],
    ["a fixed width", '<div class="a">a</div>', ".a{width:900px}", ["wider-than-phone"]],
    ["a wide picture", '<img src="/a.png" alt="b" width="1200" height="600">', "", ["wider-than-phone"]],
    ["columns that do not fit", '<div class="a"><p>a</p></div>', ".a{display:grid;grid-template-columns:repeat(3,200px)}", ["wider-than-phone"]],
    ["one column that does not fit", '<div class="a"><p>a</p></div>', ".a{display:grid;grid-template-columns:repeat(auto-fit,minmax(450px,1fr))}", ["wider-than-phone"]],
    ["long code", `<pre><code>${"x".repeat(90)}</code></pre>`, "", ["wider-than-phone"]],
    ["a limited width", '<div class="a">a</div>', ".a{width:900px;max-width:100%}", []],
    ["a width with min()", '<div class="a">a</div>', ".a{width:min(900px,100%)}", []],
    ["a picture that shrinks", '<img src="/a.png" alt="b" width="1200" height="600">', "img{max-width:100%;height:auto}", []],
    ["a width for large screens", '<div class="a">a</div>', "@media (min-width:60rem){.a{width:900px}}", []],
    ["a width that phones undo", '<div class="a">a</div>', ".a{width:900px}@media (max-width:60rem){.a{width:auto}}", []],
    ["columns that fit", '<div class="a"><p>a</p></div>', ".a{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,20rem),1fr))}", []],
    ["a box that scrolls", '<div class="s"><div class="a">a</div></div>', ".s{overflow-x:auto}.a{width:900px}", []],
    ["code that scrolls", `<pre><code>${"x".repeat(90)}</code></pre>`, "pre{overflow-x:auto}", []],
    ["a drawing's own sizes", '<svg viewBox="0 0 900 9"><rect width="900" height="9"/><text font-size="6">a</text></svg>', "", []],
  ])("%s", async (_, html, css, expected) => {
    expect(await codes(html, css)).toEqual(expected);
  });

  it("counts the host's own base styles", async () => {
    expect(await codes('<img src="/a.png" alt="b" width="1200" height="600">', "", { baseCss: "img{max-width:100%}" })).toEqual([]);
  });
});
