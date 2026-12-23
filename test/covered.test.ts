import { describe, expect, it } from "vitest";
import { renderPage } from "../src/render/index.js";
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
  const check = async (html: string, css = "") => {
    const r = await renderPage(spec(isolation), { html, css }, { skipCardinalityChecks: false });
    expect(r.errors.filter((e) => e.code !== "protected-slot-covered")).toEqual([]);
    return r.errors.map((e) => e.message.split(" lies over")[0]);
  };

  it.each([
    ["a full layer", PAY + O, ".o{position:absolute;inset:0;background:red}"],
    ["before it in the HTML", O + PAY, ".o{position:absolute;inset:0}"],
    ["see-through, but it takes the clicks", PAY + O, ".o{position:absolute;inset:0;opacity:0}"],
    ["sizes instead of sides", PAY + O, ".o{position:absolute;top:0;left:0;width:100%;height:100vh}"],
    ["opaque without clicks", PAY + O, ".o{position:absolute;inset:0;pointer-events:none;background:#fff}"],
    ["in a style attribute", PAY + '<div class="o" style="position:absolute;inset:0"></div>'],
    ["on some screens", PAY + O, "@media (min-width:1px){.o{position:absolute;inset:0}}"],
    ["behind a structural selector", PAY + O, ".o:last-child{position:absolute;inset:0}"],
    ["inside a layer that lets clicks through", `${PAY}<div class="w">${O}</div>`, ".w{position:absolute;inset:0;pointer-events:none}.o{position:absolute;inset:0;background:red}"],
    ["a slot lifted less than the layer", `<div class="s">${PAY}</div>${O}`, ".s{position:relative;z-index:2}.o{position:absolute;inset:0;z-index:3}"],
    ["a high slot in a low container", `<div class="c"><div class="s">${PAY}</div></div>${O}`, ".c{position:relative;z-index:1}.s{position:relative;z-index:99}.o{position:absolute;inset:0;z-index:2}"],
    ["pulled up", `<div>${PAY}</div>${O}`, ".o{position:relative;margin-top:-300px;height:400px;background:red}"],
    ["in the same grid cell", `<div class="g">${PAY}${O}</div>`, ".g{display:grid}.g>*{grid-area:1/1}.o{background:red}"],
  ])("refuses %s", async (_name: string, html: string, css?: string) => {
    expect(await check(html, css)).toEqual(['<div class="o">']);
  });

  it("refuses ::before and ::after", async () => {
    expect(await check(`<section class="s">${PAY}</section>`, '.s{position:relative}.s::before{content:"";position:absolute;inset:0;background:red}')).toEqual(['::before of <section class="s">']);
  });

  it.each([
    ["behind the content", O + PAY, ".o{position:absolute;inset:0;z-index:-1;background:red}"],
    ["under a lifted slot", `${O}<div class="s">${PAY}</div>`, ".o{position:absolute;inset:0}.s{position:relative;z-index:1}"],
    ["under a slot lifted by its own class", O + PAY, ".o{position:absolute;inset:0}.pay-button{position:relative;z-index:1}"],
    ["lifted in a grid without position", `<div class="g">${O}<div class="s">${PAY}</div></div>`, ".g{display:grid}.o{position:absolute;inset:0}.s{z-index:1}"],
    ["a see-through decoration", PAY + O, ".o{position:absolute;inset:0;pointer-events:none;background:radial-gradient(transparent,rgba(0,0,0,.1))}"],
    ["in another section", `${PAY}<section class="s">${O}</section>`, ".s{position:relative}.o{position:absolute;inset:0;background:red}"],
    ["a small badge", PAY + O, ".o{position:absolute;top:0;right:0;width:80px;height:80px;background:red}"],
    ["slid to the side", PAY + O, ".o{position:absolute;top:0;left:100%;width:100%;height:100%}"],
    ["not displayed", PAY + O, ".o{position:absolute;inset:0;display:none}"],
    ["shown on hover", PAY + O, ".o:hover{position:absolute;inset:0}"],
    ["a section that overlaps a little", `<div>${PAY}</div>${O}`, ".o{position:relative;margin-top:-40px;background:#fff}"],
    ["the first block in a shared grid cell", `<div class="g">${O}${PAY}</div>`, ".g{display:grid}.g>*{grid-area:1/1}.o{background:red}"],
    ["the slot's own container", `<div class="o">${PAY}</div>`, ".o{position:absolute;inset:0;background:red}"],
  ])("accepts a layer %s", async (_name, html, css) => {
    expect(await check(html, css)).toEqual([]);
  });
});
