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
    ["a button's own black text", '<button type="button" class="a">a</button>', `${page}.a{background:#555}`],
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
    ["a colour it cannot work out", '<p class="a">a</p>', `${page}.a{color:color-mix(in srgb,currentcolor,#eee)}`],
  ])("accepts %s", async (_, html, css) => {
    expect((await codes(html, css)).filter((c) => c === "contrast-low")).toEqual([]);
  });

  describe("with a colour scheme", () => {
    it.each(["light", "dark", "light dark", "only light", "var(--s)"])("measures the page's own colours with %s", async (scheme) => {
      expect(await codes('<p class="a">a</p>', `body{color-scheme:${scheme}}${page}.a{color:#aaa}`)).toEqual(["contrast-low"]);
    });

    const link = '<p>Go <a href="https://a.nl">there</a></p>';
    const dark = ".ap-page{background:#111;color:#eee}";
    it("leaves the browser's own colours alone when it may pick others", async () => {
      expect(await codes(link, `body{color-scheme:dark}${dark}`)).toEqual([]);
      expect(await codes(`<div style="color-scheme:dark">${link}</div>`, dark)).toEqual([]);
      expect(await codes("<p>a</p>", "body{color-scheme:light dark;background:#111}")).toEqual([]);
      expect(await codes("<p><mark>a</mark></p>", "body{color-scheme:dark;color:#eee}")).toEqual([]);
      expect(await codes(link, dark, { baseCss: ".ap-page{color-scheme:dark}" })).toEqual([]);
    });

    it("knows them with a light one", async () => {
      expect(await codes(link, `body{color-scheme:light}${dark}`)).toEqual(["contrast-low"]);
    });
  });

  describe("a link or button", () => {
    const all = async (html: string, css: string, options = {}) => {
      const r = await renderPage(spec, { html, css }, { skipCardinalityChecks: false, ...options });
      return [r.errors, r.warnings].map((list) => list.map((i) => i.code));
    };
    const button = '<a class="btn" href="https://a.nl"><span>Visit</span></a>';

    it("is refused when its text cannot be read", async () => {
      expect(await all(button, `${page}.btn{background:#222;color:#333}`)).toEqual([["contrast-unreadable"], []]);
      expect(await all('<button type="button" class="btn">a</button>', `${page}.btn{background:#222;color:#333}`)).toEqual([["contrast-unreadable"], []]);
    });

    it("gets a warning when that is only hard", async () => {
      expect(await all(button, `${page}.btn{background:#222;color:#777}`)).toEqual([[], ["contrast-low"]]);
      expect(await all('<p class="btn">a</p>', `${page}.btn{background:#222;color:#333}`)).toEqual([[], ["contrast-low"]]);
      // The same colours elsewhere on the page do not hide the refusal.
      expect(await all(`<p class="btn">a</p>${button}`, `${page}.btn{background:#222;color:#333}`)).toEqual([["contrast-unreadable"], ["contrast-low"]]);
    });

    it("is not refused when a screen size changes its colours", async () => {
      expect(await all(button, `${page}.btn{color:#fff}@media (min-width:600px){.btn{background:#111}}@media (max-width:599px){.btn{background:#00c}}`)).toEqual([[], ["contrast-low"]]);
    });

    it("is refused whatever a rule for a screen says about other elements and states", async () => {
      const css = `${page}.btn{background:#222;color:#333}`;
      expect(await all(button, css, { baseCss: "@media (prefers-reduced-motion:reduce){[data-b-reveal]{opacity:1!important}}" })).toEqual([["contrast-unreadable"], []]);
      expect(await all(button, `${css}@media (min-width:600px){.btn:hover{color:#fff}.other{color:#fff}}`)).toEqual([["contrast-unreadable"], []]);
    });

    it("is not refused for text that is not shown, or on a page that is live", async () => {
      expect(await all('<a class="btn" href="https://a.nl"><span class="t">Visit</span><img src="/a.png" alt="b"></a>', `${page}.btn{background:#222;color:#222}.t{display:none}`)).toEqual([[], ["text-hidden"]]);
      expect(await all(button, `${page}.btn{background:#222;color:#333}`, { skipCardinalityChecks: true })).toEqual([[], []]);
    });
  });

  describe("which rule decided", () => {
    const button = '<div class="page"><a class="btn" href="https://a.nl">Visit</a></div>';
    const message = async (html: string, input: { css: string; sharedCss?: string }, options = {}) => {
      const r = await renderPage(spec, { html, ...input }, { skipCardinalityChecks: false, ...options });
      return [...r.errors, ...r.warnings].map((i) => i.message).join("\n");
    };

    it.each([
      ["a heavier rule", `${page}\n.btn{background:#222;color:#fff}\n.page a{color:inherit}`, "The text colour comes from line 3 of the CSS (.page a). It weighs more than line 2 of the CSS (.btn), which sets another one."],
      ["a later rule", `${page}\n.btn{background:#222;color:#fff}\n.btn{color:#333}`, "The text colour comes from line 3 of the CSS (.btn). It comes after line 2 of the CSS (.btn)"],
      ["a layer", `@layer low,high;\n${page}\n@layer high{a{color:#333}}\n@layer low{.btn.btn{color:#fff}}\n.btn{background:#222}`, "comes from line 3 of the CSS (a). Its layer goes before line 4 of the CSS (.btn.btn)"],
      ["a background", `${page}\n.page .btn{background:#222}\n.btn{background:#fff;color:#333}`, "The background comes from line 2 of the CSS (.page .btn). It weighs more than line 3 of the CSS (.btn)"],
      ["a colour that is passed on", `${page}\n.btn{background:#222}\n.page{color:#fff}\ndiv.page{color:#333}\na{color:inherit}`, "comes from line 4 of the CSS (div.page). It weighs more than line 3 of the CSS (.page)"],
      ["the selector as it was written", `${page}\n.btn{background:#222;color:#fff}\nbody  a.btn{color:#333}`, "comes from line 3 of the CSS (body a.btn)"],
    ])("names %s", async (_, css, expected) => {
      expect(await message(button, { css })).toContain(expected);
    });

    it("names the style attribute and the shared CSS", async () => {
      const styled = button.replace("<a ", '<a style="color:#333" ');
      expect(await message(styled, { css: ".btn{background:#222}", sharedCss: `${page}\n.btn{color:#fff}` })).toContain("comes from the style attribute. It weighs more than line 2 of the shared CSS (.btn)");
    });

    it("says nothing when no other rule wanted something else", async () => {
      expect(await message(button, { css: `${page}.btn{background:#222;color:#333}` })).not.toContain("comes from");
      expect(await message(button, { css: `${page}.btn{background:#222;color:#333}.page .btn{color:#333333}` })).not.toContain("comes from");
      expect(await message("<p>a</p>", { css: "body{color:#ccc;background:#fff}" }, { baseCss: ".ap-page{color:#111;background:#eee}" })).not.toContain("comes from");
    });
  });

  describe("themes on the root", () => {
    const themed = definePageSpec({
      name: "t",
      isolation: "shadow-dom",
      css: { attributeSelectorNames: /^data-theme$/ },
      slots: {},
      links: { policy: "https-and-anchors" },
      media: { images: { validateSrc: () => ({ ok: false }) } },
    });
    const warnings = async (css: string, input = {}, options = {}) => {
      const r = await renderPage(themed, { html: '<div class="w"><p class="a">a</p></div>', css, ...input }, { skipCardinalityChecks: false, ...options });
      expect(r.errors).toEqual([]);
      return r.warnings.map((w) => `${w.code}${w.params?.["where"]}`);
    };

    it.each([
      ["dark", `${page}[data-theme="dark"]{background:#111}`, ["contrast-low in the dark theme"]],
      ["dark, for a part of the page", `${page}[data-theme=dark] .a{color:#ddd}`, ["contrast-low in the dark theme"]],
      ["dark, as a variable", `:root{--bg:#fff}:root[data-theme="dark"]{--bg:#111}body{background:var(--bg);color:#222}`, ["contrast-low in the dark theme"]],
      ["dark, with body", `${page}body[data-theme="dark"] .a{color:#ddd}`, ["contrast-low in the dark theme"]],
      ["light", `body{background:#111;color:#eee}[data-theme="light"]{background:#fff}`, ["contrast-low in the light theme"]],
      ["light, on a dark system", `${page}@media (prefers-color-scheme:dark){.a{color:#ddd}}[data-theme="dark"]{background:#111;color:#eee}`, ["contrast-low when the visitor uses dark mode"]],
      ["not light", `${page}@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){background:#111}}`, ["contrast-low when the visitor uses dark mode"]],
    ])("measures %s", async (_, css, expected) => {
      expect(await warnings(css)).toEqual(expected);
    });

    it.each([
      ["both colours changed", `${page}[data-theme="dark"]{background:#111;color:#eee}`],
      ["the usual pair", `${page}@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){background:#111;color:#eee}}[data-theme="dark"]{background:#111;color:#eee}`],
      ["a theme that is never set", `${page}[data-theme="sepia"]{background:#222}`],
      ["an element that is not the root", `${page}.w[data-theme="dark"]{background:#222}`],
      ["a hover in one theme", `${page}[data-theme="dark"] .a:hover{color:#eee}`],
    ])("accepts %s", async (_, css) => {
      expect(await warnings(css)).toEqual([]);
    });

    it("starts from the theme it is drawn in", async () => {
      expect(await warnings(`[data-theme]{background:#111;color:#222}`, { theme: "dark" })).toEqual(["contrast-low in the dark theme"]);
      expect(await warnings(`${page}[data-theme="dark"]{background:#111}`, { theme: "light" })).toEqual(["contrast-low in the dark theme"]);
    });

    it("reads the site's own theme rules, also on its html element", async () => {
      const css = `${page}:root[data-theme="dark"]{background:#111}`;
      expect(await warnings(css, {}, { baseCss: ':host([data-theme="dark"]){--ink:#eee}[data-theme="dark"] .a{color:#eee}' })).toEqual([]);
      expect(await warnings(page, {}, { baseCss: ':host([data-theme="dark"]){color:#eee}:root{color:#eee}' })).toEqual([]);
      const scoped = definePageSpec({ name: "t", isolation: "scoped-css", css: { attributeSelectorNames: /^data-theme$/ }, links: { policy: "https-and-anchors" }, media: { images: { validateSrc: () => ({ ok: false }) } } });
      const run = async (baseCss: string) => (await renderPage(scoped, { html: '<p class="a">a</p>', css }, { skipCardinalityChecks: false, baseCss })).warnings.map((w) => w.code);
      expect(await run(':root[data-theme="dark"] .a{color:#eee}')).toEqual([]);
      expect(await run('html[data-theme="dark"]{color:#eee}')).toEqual(["contrast-low"]);
      expect(await run(".a{color:#222}")).toEqual(["contrast-low"]);
    });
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
