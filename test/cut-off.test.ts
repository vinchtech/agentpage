import { describe, expect, it } from "vitest";
import { renderPage, type RenderPageOptions } from "../src/render/index.js";
import { definePageSpec, type IsolationMode } from "../src/spec/index.js";

// A page in a shadow root is cut off at its end, so nobody sees a protected part that hangs out of it there.
const spec = (isolation: IsolationMode) =>
  definePageSpec({
    name: "t",
    isolation,
    css: { allowInlineStyles: true },
    slots: { pay: { protected: true } },
    links: { policy: "https-and-anchors" },
    media: { images: { validateSrc: (src) => ({ ok: true, resolvedSrc: src }) } },
  });
const P = "<p>Baked every morning in our own oven.</p>";
const PAY = '<div class="s"><ap-slot name="pay"></ap-slot></div>';
const check = async (html: string, css: string, options: RenderPageOptions = {}, isolation: IsolationMode = "shadow-dom") =>
  (await renderPage(spec(isolation), { html, css }, { skipCardinalityChecks: false, ...options })).errors.map((e) => e.code);

describe("a protected part past the end of the page", () => {
  it.each([
    ["that takes no room at the end", P + PAY, ".s{position:absolute}"],
    ["in a style attribute", `${P}<div style="position:absolute"><ap-slot name="pay"></ap-slot></div>`, ""],
    ["moved down", P + PAY, ".s{position:relative;top:100px}"],
    ["moved down by a transform", P + PAY, ".s{transform:translateY(80px)}"],
    ["that pulls the end up", P + PAY, ".s{margin-bottom:-80px}"],
    ["in a box without a height", P + PAY, ".s{height:0}"],
    ["under the box that it is placed in", `<section>${P}${PAY}</section>`, "section{position:relative}.s{position:absolute;top:100%;margin-top:60px}"],
    ["with another one in its place", PAY + P + PAY, ".s:last-child{position:absolute}"],
    ["in a page that is out of the flow", P + PAY, "body{position:absolute}"],
    ["on some screens", P + PAY, "@media (max-width:600px){.s{position:absolute}}"],
  ])("refuses one %s", async (_name, html, css) => expect(await check(html, css)).toEqual(["protected-slot-cut-off"]));

  it.each([
    ["with room under it", P + PAY, "body{padding-bottom:90px}.s{position:relative;top:60px}"],
    ["over the next block", PAY + P + P, ".s{position:relative;top:40px}"],
    ["next to words outside any element", `${P}Do you want some? <span class="s"><ap-slot name="pay"></ap-slot></span>`, ".s{position:absolute}"],
    ["in a box with a height", `<section>${PAY}</section>`, "section{position:relative;height:300px}.s{position:absolute;top:200px}"],
    ["in a box with a shape", `<section>${PAY}</section>`, "section{position:relative;aspect-ratio:16/9}.s{position:absolute;top:50%}"],
    ["at the bottom of its box", `<section>${P}${PAY}</section>`, "section{position:relative}.s{position:absolute;bottom:0}"],
    ["over a picture", `<section><img src="/a.png" alt="">${PAY}</section>`, "section{position:relative}.s{position:absolute;top:240px}"],
    ["beside a text with its own lines", `<section><p>${"One\n".repeat(30)}</p>${PAY}</section>`, "section{position:relative}p{white-space:pre-line}.s{position:absolute;top:500px}"],
    ["that comes in from below", P + PAY, "@keyframes up{from{transform:translateY(80px)}}.s{animation:up .5s both}"],
    ["lifted over what is before it", `<div class="h"></div>${PAY}`, ".h{height:300px}.s{margin-top:-80px}"],
    ["on a page for a box with a height", P + PAY, ".s{position:absolute;top:60cqh}"],
    ["on a page that fills the height it gets", P + PAY, "body{height:100%}.s{position:absolute;top:60%}"],
  ])("accepts one %s", async (_name, html, css) => expect(await check(html, css)).toEqual([]));

  it("counts the height that the site gives the page", async () => {
    const css = ".s{position:absolute}";
    expect(await check(P + PAY, css, { baseCss: ".ap-page{min-height:600px}" })).toEqual([]);
    expect(await check(P + PAY, css, { baseCss: ".ap-page{min-height:20px}" })).toEqual(["protected-slot-cut-off"]);
    // Only a shadow root cuts it off.
    expect(await check(P + PAY, css, {}, "scoped-css")).toEqual([]);
  });
});
