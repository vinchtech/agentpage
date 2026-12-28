import { describe, expect, it } from "vitest";
import { renderPage } from "../src/render/index.js";
import { filterColours } from "../src/sanitize/filter.js";
import { parseColour, toHex } from "../src/sanitize/colours.js";
import { Work } from "../src/sanitize/work.js";
import { definePageSpec } from "../src/spec/index.js";

const BASE = ".ap-page{background:#fff;color:#1a1a1a}";
const PAGE = '<main><p>Hello there</p></main>\n<footer><div class="in"><ap-slot name="report"></ap-slot></div><div class="o"></div></footer>';
const REPORT = '<p class="et">Something wrong with this page? <a class="et-link" href="https://example.com/report">Report it</a></p>';

describe.each(["shadow-dom", "scoped-css"] as const)("a protected part hidden by a backdrop-filter (%s)", (isolation) => {
  const spec = definePageSpec({
    name: "t",
    isolation,
    slots: { report: { protected: true, protectedClasses: ["et"], styleHooks: [".et"] } },
    links: { policy: "https-and-anchors" },
    media: { images: { validateSrc: () => ({ ok: false }) } },
  });
  const errors = async (css: string, baseCss = BASE, resolve = true) =>
    (await renderPage(spec, { html: PAGE, css }, { skipCardinalityChecks: false, baseCss, ...(resolve ? { resolveSlots: () => ({ report: REPORT }) } : {}) })).errors;
  const codes = async (...args: Parameters<typeof errors>) => (await errors(...args)).map((e) => e.code);

  it.each([
    [".et{backdrop-filter:brightness(0)}"],
    [".et{backdrop-filter:brightness(5%)}"],
    ["footer{backdrop-filter:invert(1)}"],
    [".in{backdrop-filter:blur(4px) invert(90%)}"],
    [".et{-webkit-backdrop-filter:brightness(0)}"],
    [".et{backdrop-filter:blur(2px);-webkit-backdrop-filter:brightness(0)}"],
    // Glass: its own colour is too thin to help.
    [".et{background:rgb(0 0 0/.1);backdrop-filter:brightness(0)}"],
    ["footer{background:#111;color:#fff}.et-link{color:#fff}.et{backdrop-filter:invert(1)}"],
    // Whatever the image shows, nothing is left of it.
    ["footer{background:linear-gradient(#fff,#eee)}.in{backdrop-filter:brightness(0)}"],
    // These two do not keep a backdrop-filter inside.
    ["footer{isolation:isolate}.et{backdrop-filter:brightness(0)}"],
    ["footer{transform:rotate(1deg)}.et{backdrop-filter:brightness(0)}"],
    [".et{color:#123456;mix-blend-mode:multiply;backdrop-filter:brightness(0)}"],
  ])("refuses %s", async (css) => expect(await codes(css)).toContain("protected-slot-hidden"));

  it.each([
    [".o{position:absolute;inset:0;z-index:2;pointer-events:none;backdrop-filter:blur(20px)}"],
    [".o{position:absolute;inset:0;z-index:2;pointer-events:none;backdrop-filter:brightness(0)}"],
    [".o{position:absolute;inset:0;z-index:2;pointer-events:none;-webkit-backdrop-filter:blur(20px)}"],
    ["footer{opacity:.9;background:#fff}.o{position:absolute;inset:0;z-index:2;pointer-events:none;backdrop-filter:blur(20px)}"],
    ["footer{display:grid}.in,.o{grid-area:1/1}.o{z-index:2;pointer-events:none;backdrop-filter:blur(20px)}"],
    ["footer{position:relative}footer::after{content:\"\";position:absolute;inset:0;z-index:2;pointer-events:none;backdrop-filter:contrast(0)}"],
    // On top of the words of the part itself.
    ["a::after{content:\"\";position:absolute;inset:0;background:#fff}"],
  ])("refuses a layer over it: %s", async (css) => expect(await codes(css)).toContain("protected-slot-covered"));

  it.each([
    [".et{backdrop-filter:blur(12px)}"],
    [".et{background:rgb(255 255 255/.6);backdrop-filter:blur(12px) saturate(180%)}"],
    [".in{backdrop-filter:brightness(.95)}"],
    [".et{backdrop-filter:none}"],
    // Its own background lies over what the filter shows.
    [".et{background:#fff;backdrop-filter:brightness(0)}"],
    [".et{backdrop-filter:invert(1);color:#fff}.et-link{color:#fff}"],
    ["footer{backdrop-filter:brightness(0);color:#fff}.et-link{color:#fff}"],
    // Drawn on its own first, and there is nothing in it to filter.
    ["footer{opacity:.9}.in{backdrop-filter:brightness(0)}"],
    ["footer{clip-path:inset(0)}.in{backdrop-filter:brightness(0)}"],
    ["footer{background:linear-gradient(#fff,#eee)}.in{backdrop-filter:blur(8px)}"],
    [".et:hover{backdrop-filter:brightness(0)}"],
    ["main{backdrop-filter:brightness(0)}"],
    [".o{position:absolute;inset:0;z-index:2;pointer-events:none;backdrop-filter:blur(1px)}"],
    [".o{position:absolute;inset:0;z-index:-1;pointer-events:none;backdrop-filter:blur(20px)}"],
    [".o{position:absolute;inset:0;z-index:2;pointer-events:none;backdrop-filter:brightness(1.1)}"],
    ["footer{opacity:.9}.o{position:absolute;inset:0;z-index:2;pointer-events:none;backdrop-filter:blur(20px)}"],
    ["a::after{content:\"\";position:absolute;inset:0;background:linear-gradient(#0000,#fff5)}"],
    ["a::after{content:\"\";position:absolute;inset:0;z-index:-1;background:#fff}"],
  ])("accepts %s", async (css) => expect(await codes(css)).toEqual([]));

  it("says what did it", async () => {
    const [error] = await errors("p{margin:0}\n.in{backdrop-filter:brightness(0)}");
    expect(error!.message).toContain("backdrop-filter: brightness(0), which leaves the text unreadable on what is behind it, in line 2 of the CSS");
  });

  it("finds it without the host's HTML", async () => {
    expect(await codes("footer{background:#fff}.et{backdrop-filter:brightness(0);color:#111}", BASE, false)).toContain("protected-slot-hidden");
    expect(await codes("footer{background:#fff}.et{backdrop-filter:blur(9px);color:#111}", BASE, false)).toEqual([]);
  });

  it("leaves what the site does itself alone", async () => {
    expect(await codes("p{margin:0}", `${BASE}.et{backdrop-filter:brightness(0)}`)).toEqual([]);
  });

  it("does not call light text on darkened glass hard to read", async () => {
    const html = '<p class="g"><a href="https://example.com">Go</a></p><ap-slot name="report"></ap-slot>';
    const css = ".g{backdrop-filter:brightness(.2)}.g a{color:#fff}";
    const { errors, warnings } = await renderPage(spec, { html, css }, { skipCardinalityChecks: false, baseCss: BASE, resolveSlots: () => ({ report: REPORT }) });
    expect([...errors, ...warnings].map((i) => i.code)).toEqual([]);
  });

  it("sees through a thin background to the colour under it", async () => {
    expect(await codes(".et{color:#fff;background:rgb(0 0 0/.02)}")).toContain("protected-slot-hidden");
    expect(await codes(".et{color:#fff;background:rgb(0 0 0/.8)}.et-link{color:#fff}")).toEqual([]);
  });
});

it("knows a filter on an unknown colour only when nothing is left of it", () => {
  const filterColour = filterColours(new Work());
  expect(toHex(filterColour("brightness(0)", null)!)).toBe("#000000");
  expect(toHex(filterColour("contrast(0)", null)!)).toBe("#808080");
  expect(toHex(filterColour("brightness(0) invert(1)", null)!)).toBe("#ffffff");
  expect(filterColour("blur(4px)", null)).toBeNull();
  expect(filterColour("url(#a)", parseColour("#fff"))).toBeNull();
});
