import { describe, expect, it } from "vitest";
import { liftCss, markPart, renderPage } from "../src/render/index.js";
import { sanitizeHtml } from "../src/sanitize/index.js";
import { definePageSpec, type IsolationMode } from "../src/spec/index.js";

const spec = (isolation: IsolationMode) =>
  definePageSpec({
    name: "t",
    isolation,
    css: { allowInlineStyles: true },
    slots: { pay: { protected: true, protectedClasses: ["pay-button"] } },
    links: { policy: "https-and-anchors" },
    media: { images: { validateSrc: (src) => ({ ok: true, resolvedSrc: src }) } },
  });
const PAY = '<ap-slot name="pay"></ap-slot>';
const O = '<div class="o"></div>';

describe.each(["shadow-dom", "scoped-css"] as const)("a layer over a protected part (%s)", (isolation) => {
  const check = async (html: string, css = "", pay?: string, baseCss?: string) => {
    const r = await renderPage(spec(isolation), { html, css }, { skipCardinalityChecks: false, baseCss, ...(pay ? { resolveSlots: () => ({ pay }) } : {}) });
    expect(r.errors.filter((e) => e.code !== "protected-slot-covered")).toEqual([]);
    return r.errors.map((e) => e.message.split(" lies over")[0]);
  };

  // Every part has z-index 1.
  it.each([
    ["a full layer", PAY + O, ".o{position:absolute;inset:0;z-index:2;background:red}"],
    ["before it in the HTML", O + PAY, ".o{position:absolute;inset:0;z-index:2}"],
    ["as high as the part, but after it", PAY + O, ".o{position:absolute;inset:0;z-index:1}"],
    ["see-through, but it takes the clicks", PAY + O, ".o{position:absolute;inset:0;z-index:2;opacity:0}"],
    ["sizes instead of sides", PAY + O, ".o{position:absolute;top:0;left:0;width:100%;height:100%;z-index:2}"],
    ["opaque without clicks", PAY + O, ".o{position:absolute;inset:0;z-index:2;pointer-events:none;background:#fff}"],
    ["in a style attribute", PAY + '<div class="o" style="position:absolute;inset:0;z-index:2"></div>'],
    ["on some screens", PAY + O, "@media (min-width:1px){.o{position:absolute;inset:0;z-index:2}}"],
    ["behind a structural selector", PAY + O, ".o:last-child{position:absolute;inset:0;z-index:2}"],
    ["inside a layer that lets clicks through", `${PAY}<div class="w">${O}</div>`, ".w{position:absolute;inset:0;z-index:2;pointer-events:none}.o{position:absolute;inset:0;background:red}"],
    ["with a size from a variable", PAY + O, ".o{--all:100%;position:absolute;top:0;left:0;width:var(--all);height:var(--all);z-index:2}"],
    ["in the same grid cell", `<div class="g">${PAY}${O}</div>`, ".g{display:grid}.g>*{grid-area:1/1}.o{z-index:2;background:red}"],
    ["in the same row and column", `<div class="g">${PAY}${O}</div>`, ".g{display:grid}.g>*{grid-row:1;grid-column:1}.o{z-index:2;background:red}"],
    ["in the same grid cell, both in boxes that are not drawn", `<div class="g"><div class="n"><div class="n">${PAY}</div></div><div class="n"><div class="n">${O}</div></div></div>`, ".g{display:grid}.n{display:contents}.pay-button,.o{grid-area:1/1}.o{z-index:2;background:red}"],
    ["a slot lifted less than the layer", `<div class="s">${PAY}</div>${O}`, ".s{position:relative;z-index:2}.o{position:absolute;inset:0;z-index:3}"],
    ["a high slot in a low container", `<div class="c"><div class="s">${PAY}</div></div>${O}`, ".c{position:relative;z-index:1}.s{position:relative;z-index:99}.o{position:absolute;inset:0;z-index:2}"],
    ["a high slot in a section that moves", `<div class="c"><div class="s">${PAY}</div></div>${O}`, "@keyframes k{from{transform:scale(.9)}}.c{animation:k 1s}.s{position:relative;z-index:99}.o{position:absolute;inset:0;z-index:2}"],
    ["a slot in a section that is drawn as one piece", `<div class="s">${PAY}</div>${O}`, ".s{opacity:.99}.o{position:absolute;inset:0}"],
    ["a slot in a section that sticks", `<div class="s">${PAY}</div>${O}`, ".s{position:sticky;top:0}.o{position:absolute;inset:0}"],
    ["a slot in a section with depth", `<div class="s">${PAY}</div>${O}`, ".s{transform-style:preserve-3d}.o{position:absolute;inset:0}"],
    ["a layer that a grid puts last", `<div class="g">${O}${PAY}</div>`, ".g{display:grid}.g>*{grid-area:1/1;z-index:1}.o{order:9}"],
    ["a layer that an animation lifts", PAY + O, "@keyframes k{to{z-index:9}}.o{position:absolute;inset:0;animation:k 1s forwards}"],
    ["a layer that shows in a hidden box", `${PAY}<div class="w">${O}</div>`, ".w{visibility:hidden}.o{visibility:visible;position:absolute;inset:0;z-index:2}"],
    ["a part that a rule for everything puts back", PAY + O, "*{position:static}.o{position:absolute;inset:0}"],
    ["a part that its own class puts back", PAY + O, ".pay-button{z-index:0}.o{position:absolute;inset:0}"],
    ["a part put back in a layer of the CSS", PAY + O, "@layer a{.pay-button{z-index:auto}}.o{position:absolute;inset:0}"],
    ["a part put back in the layer that lifts it", PAY + O, "@layer ap-part{.pay-button{z-index:auto}}.o{position:absolute;inset:0}"],
  ])("refuses %s", async (_name: string, html: string, css?: string) => {
    expect(await check(html, css)).toEqual(['<div class="o">']);
  });

  it.each([
    ["hidden at a place that it may not have", PAY + O, ".o{position:absolute;inset:0;z-index:2}.o:nth-child(5){display:none}"],
    ["there at one place and hidden at the next", PAY + O, ".o:nth-child(2){position:absolute;inset:0;z-index:2}.o:nth-child(3){display:none}"],
    ["hidden after something of the site", PAY + O, ".o{position:absolute;inset:0;z-index:2}.o:is(nav ~ * *){display:none}"],
    ["hidden when the page comes first", PAY + O, ".o{position:absolute;inset:0;z-index:2}body:first-child .o{display:none}"],
    ["there in one language", PAY + O, "[lang=nl] .o,body[lang=nl] .o{position:absolute;inset:0;z-index:2}"],
  ])("refuses a layer that is %s", async (_name, html, css) => {
    expect(await check(html, css)).toEqual(['<div class="o">']);
  });

  it("refuses ::before and ::after", async () => {
    expect(await check(`<section class="s">${PAY}</section>`, '.s{position:relative}.s::before{content:"";position:absolute;inset:0;z-index:2;background:red}')).toEqual(['::before of <section class="s">']);
  });

  it.each([
    ["in another grid cell, both in boxes that are not drawn", `<div class="g"><div class="n"><div class="n">${PAY}</div></div><div class="n"><div class="n">${O}</div></div></div>`, ".g{display:grid}.n{display:contents}.pay-button{grid-area:1/1}.o{grid-area:2/1;z-index:2;background:red}"],
    ["that is not lifted", PAY + O, ".o{position:absolute;inset:0;background:red}"],
    ["behind the content", O + PAY, ".o{position:absolute;inset:0;z-index:-1;background:red}"],
    ["under a slot lifted by its own class", O + PAY, ".o{position:absolute;inset:0;z-index:2}.pay-button{z-index:3}"],
    ["lifted in a grid without position", `<div class="g">${O}<div class="s">${PAY}</div></div>`, ".g{display:grid}.o{position:absolute;inset:0;z-index:2}.s{z-index:3}"],
    ["a see-through decoration", PAY + O, ".o{position:absolute;inset:0;z-index:2;pointer-events:none;background:radial-gradient(transparent,rgba(0,0,0,.1))}"],
    ["in another section", `${PAY}<section class="s">${O}</section>`, ".s{position:relative}.o{position:absolute;inset:0;z-index:2;background:red}"],
    ["a small badge", PAY + O, ".o{position:absolute;top:0;right:0;width:80px;height:80px;z-index:2;background:red}"],
    ["slid to the side", PAY + O, ".o{position:absolute;top:0;left:100%;width:100%;height:100%;z-index:2}"],
    ["not displayed", PAY + O, ".o{position:absolute;inset:0;z-index:2;display:none}"],
    ["shown on hover", PAY + O, ".o:hover{position:absolute;inset:0;z-index:2}"],
    ["a badge in a shared grid cell", `<div class="g">${PAY}${O}</div>`, ".g{display:grid}.g>*{grid-area:1/1}.o{place-self:start end;z-index:2;background:red}"],
    ["that a grid puts before the part", `<div class="g">${PAY}${O}</div>`, ".g{display:grid}.g>*{grid-area:1/1;z-index:1}.o{order:-1}"],
    ["in the next cell of a grid that holds it", `<div class="g">${PAY}${O}</div>`, ".g{position:relative;display:grid}.pay-button{grid-area:1/1}.o{position:absolute;inset:0;grid-area:1/2;z-index:2}"],
    ["in another cell of the same row", `<div class="g">${PAY}${O}</div>`, ".g{display:grid}.g>*{grid-row:1}.o{z-index:2;background:red}"],
    ["the slot's own container", `<div class="s"><div class="o">${PAY}</div></div>`, ".s{position:relative;height:200px}.o{position:absolute;inset:0;background:red}"],
    ["that only a browser can place", `<div>${PAY}</div>${O}`, ".o{position:relative;z-index:2;margin-top:-300px;height:400px;background:red}"],
  ])("accepts a layer %s", async (_name, html, css) => {
    expect(await check(html, css)).toEqual([]);
  });

  it.each([
    ["the part", PAY, ".pay-button{z-index:-1}", '<div class="ap-page">'],
    ["the section around it", `<section class="s">${PAY}</section>`, ".s{position:relative;z-index:-1}", '<div class="ap-page">'],
    ["the part, in a section with a colour", `<section class="s">${PAY}</section>`, ".s{background:#fff}.pay-button{z-index:-1}", '<section class="s">'],
  ])("refuses a negative z-index on %s", async (_name, html, css, layer) => {
    expect(await check(html, css)).toEqual([layer]);
    // Only what is around it can lie over it then, and not when that is drawn as one piece with it.
    expect(await check(html, `${css}.s{isolation:isolate}`, undefined, ".ap-page{isolation:isolate}")).toEqual([]);
  });

  const FORM = '<form class="f"><label class="l">Quantity <input></label><button class="b">Buy</button></form>';
  const CARD = '<a class="card" href="/buy"><img class="i" src="/a.png" alt=""><span class="t">Buy</span></a>';
  const PICTURE = ".i{position:absolute;inset:0;width:100%;height:100%}";
  it.each([
    ["::after with a colour", FORM, '.f::after{content:"";position:absolute;inset:0;background:#fff}', '::after of <form class="f">'],
    ["::after that takes the clicks", FORM, '.f::after{content:"";position:absolute;inset:0}', '::after of <form class="f">'],
    ["its own label", FORM, ".l{position:absolute;inset:0;z-index:1}", '<label class="l">'],
    ["its own picture", CARD, PICTURE, '<img class="i">'],
    ["its own colour", CARD, ".card{background:#fff;z-index:auto}.t{position:relative;z-index:-1}", '<a class="card">'],
  ])("refuses a part under %s", async (_name, pay, css, layer) => {
    expect((await check(PAY, css, pay))[0]).toBe(layer);
  });

  it.each([
    ["a colour under its words", FORM, '.f::before{content:"";position:absolute;inset:0;z-index:-1;background:#fff}'],
    ["a shine on its link", CARD, '.card::after{content:"";position:absolute;inset:0;background:linear-gradient(#0000,#fff3)}'],
    ["a shine on the label of a field", FORM, '.l{position:relative}.l::after{content:"";position:absolute;inset:0}'],
    ["its picture behind the words", CARD, `${PICTURE}.t{position:relative}`],
    ["what the site itself stacks in it", CARD, ".card{color:#111}", PICTURE],
  ])("accepts a part with %s", async (_name, pay, css, baseCss?: string) => {
    expect(await check(PAY, css, pay, baseCss)).toEqual([]);
  });

  it("goes by the site's own CSS too", async () => {
    const layer = ".o{position:absolute;inset:0;z-index:2}";
    expect(await check(PAY + O, layer, undefined, ".pay-button{z-index:3}")).toEqual([]);
    expect(await check(PAY + O, ".o{position:absolute;inset:0}", undefined, "@layer site{.pay-button{z-index:0}}")).toEqual(['<div class="o">']);
  });
});

describe("the mark on a protected part", () => {
  const draw = async (pay: string, isolation: IsolationMode = "shadow-dom") => (await renderPage(spec(isolation), { html: `<p>${PAY}</p>`, css: "" }, { resolveSlots: () => ({ pay }) }));

  it("is on its outermost elements, and on words that have none", async () => {
    expect((await draw("<!-- a --><b class='x'>1</b><style>i{}</style><img src='/a.png'/>")).bodyHtml).toBe(`<p><!-- a --><b data-ap-part="pay" class='x'>1</b><style>i{}</style><img data-ap-part="pay" src='/a.png'/></p>`);
    expect((await draw("Call <a href='/c'>us</a>")).bodyHtml).toBe(`<p><span data-ap-part="pay">Call <a href='/c'>us</a></span></p>`);
  });

  it("leaves what opens in a place of its own", async () => {
    expect((await draw("<dialog>a</dialog><div popover>b</div>")).bodyHtml).toBe("<p><dialog>a</dialog><div popover>b</div></p>");
  });

  it("comes with a rule that every other one wins from", async () => {
    const page = await draw("<a href='/b'>Buy</a>");
    expect(page.html).toContain('<template shadowrootmode="open"><style data-ap-parts>@layer ap-part{:where([data-ap-part]){position:relative;z-index:1}}</style>');
    expect((await draw("<a href='/b'>Buy</a>", "scoped-css")).css).toBe("@layer ap-part{:where(.ap-page [data-ap-part]){position:relative;z-index:1}}");
    expect((await renderPage(spec("shadow-dom"), { html: "<p>a</p>", css: "" })).html).not.toContain("data-ap-parts");
  });

  it("is the same on a page that a site joins itself", async () => {
    const pay = "<a href='/b'>Buy</a>";
    const page = await draw(pay, "scoped-css");
    const { parts } = sanitizeHtml(`<p>${PAY}</p>`, spec("scoped-css"));
    expect(parts.map((p) => (p.kind === "slot" ? markPart(pay, p.slot.name) : p.kind === "html" ? p.html : "")).join("")).toBe(page.bodyHtml);
    expect(liftCss("ap-page")).toBe(page.css);
  });
});
