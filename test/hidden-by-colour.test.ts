import { describe, expect, it } from "vitest";
import { renderPage } from "../src/render/index.js";
import { blend } from "../src/sanitize/blend.js";
import { parseColour, toHex } from "../src/sanitize/colours.js";
import { definePageSpec } from "../src/spec/index.js";

const BASE = ".ap-page{background:#fff;color:#1a1a1a;font-family:sans-serif}";
const PAGE = '<main><h1>De Kade</h1><p>Hello there</p></main>\n<footer><div class="in"><ap-slot name="report"></ap-slot></div></footer>';
const REPORT = '<p class="et-report">Something wrong with this page? <a class="et-link" href="https://example.com/report">Report it</a></p>';

describe.each(["shadow-dom", "scoped-css"] as const)("a protected part hidden by its colours (%s)", (isolation) => {
  const spec = definePageSpec({
    name: "t",
    isolation,
    slots: { report: { protected: true, protectedClasses: ["et-report"], styleHooks: [".et-report"] } },
    links: { policy: "https-and-anchors" },
    media: { images: { validateSrc: () => ({ ok: false }) } },
  });
  const errors = async (css: string, baseCss = BASE, resolve = true) =>
    (await renderPage(spec, { html: PAGE, css }, { skipCardinalityChecks: false, baseCss, ...(resolve ? { resolveSlots: () => ({ report: REPORT }) } : {}) })).errors;
  const codes = async (...args: Parameters<typeof errors>) => (await errors(...args)).map((e) => e.code);

  it.each([
    [".et-report{color:color-mix(in srgb,#fff 99%,#111)}"],
    [".et-report{color:color-mix(in oklch,#111 1%,white)}"],
    [".et-report{color:color-mix(in srgb,#000 5%,transparent)}"],
    [".et-report{color:color-mix(in srgb,currentcolor 1%,#fff)}"],
    [".et-report{color:color-mix(in srgb,var(--a),#fff 99%)}:host{--a:#111}"],
    [".et-report{color:lab(99% 0 0)}"],
    [".et-report{color:lch(99% 1 0)}"],
    [".et-report{color:hwb(0 99% 0%)}"],
    [".et-report{color:color(display-p3 1 1 1)}"],
    [".et-report{color:light-dark(#fff,#111)}"],
    [".et-report{color:#ddd;background:color-mix(in srgb,#ddd,#ddd)}"],
  ])("refuses %s", async (css) => expect(await codes(css)).toContain("protected-slot-hidden"));

  it.each([
    ["footer{mix-blend-mode:lighten}"],
    ["footer{mix-blend-mode:screen}"],
    ["footer{mix-blend-mode:color-dodge}"],
    ["footer{mix-blend-mode:plus-lighter}"],
    ["footer{mix-blend-mode:color}"],
    ["footer{mix-blend-mode:hue}"],
    // The blue of the link becomes yellow.
    ["footer{mix-blend-mode:difference}"],
    ["footer{mix-blend-mode:var(--m)}:host{--m:screen}"],
    [".in{mix-blend-mode:lighten}"],
    [".et-report{mix-blend-mode:lighten}"],
    // Its own white does not help: that is blended along with the text.
    ["footer{background:#fff;mix-blend-mode:lighten}"],
    ["footer{background:#000;color:#fff;mix-blend-mode:lighten}"],
    ["footer{background:#000}.in{color:#fff;mix-blend-mode:multiply}"],
    // The z-index does nothing here, so the blending goes past it.
    ["footer{z-index:1}.in{mix-blend-mode:lighten}"],
  ])("refuses %s", async (css) => expect(await codes(css)).toContain("protected-slot-hidden"));

  it("says what did it", async () => {
    const [error] = await errors("h1{color:#222}\nfooter{mix-blend-mode:lighten}");
    expect(error!.message).toContain("mix-blend-mode: lighten, which gives the text and what is behind it the same colour, in line 2 of the CSS");
  });

  it("finds it on the part itself without the host's HTML", async () => {
    expect(await codes("footer{background:#fff}.et-report{mix-blend-mode:multiply;color:#111}", BASE, false)).toEqual([]);
    expect(await codes("footer{background:#fff}.et-report{mix-blend-mode:lighten;color:#111}", BASE, false)).toContain("protected-slot-hidden");
  });

  it.each([
    [".et-report{color:color-mix(in srgb,#fff 20%,#111)}"],
    [".et-report{color:color-mix(in srgb,currentcolor 80%,#fff)}"],
    [".et-report{color:light-dark(#111,#fff)}"],
    [".et-report{color:color-mix(in srgb,#111 90%,transparent)}"],
    ["footer{mix-blend-mode:multiply}"],
    ["footer{mix-blend-mode:darken}"],
    ["footer{mix-blend-mode:luminosity}"],
    ["footer{mix-blend-mode:normal}"],
    ["h1{mix-blend-mode:lighten}"],
    ["footer{background:#000;color:#fff;mix-blend-mode:difference}.et-link{color:#fff}"],
    // Its own layer without a background: there is nothing in it to blend with.
    ["footer{isolation:isolate}.in{mix-blend-mode:lighten}"],
    ["footer{position:relative;z-index:1}.in{mix-blend-mode:lighten}"],
    ["footer{opacity:.9}.in{mix-blend-mode:lighten}"],
    ["footer{background:linear-gradient(#000,#111);color:#fff}.in{mix-blend-mode:screen}"],
    ["footer:hover{mix-blend-mode:lighten}"],
  ])("accepts %s", async (css) => expect(await codes(css)).toEqual([]));

  it("leaves what the site does itself alone", async () => {
    expect(await codes("h1{color:#222}", `${BASE}.et-report{mix-blend-mode:lighten}`)).toEqual([]);
  });

  it("knows which side of light-dark() visitors get", async () => {
    const css = ".et-report{color:light-dark(#111,#fff)}";
    expect(await codes(`.ap-page{color-scheme:light}${css}`)).toEqual([]);
    expect(await codes(`.ap-page{color-scheme:dark}${css}`)).toContain("protected-slot-hidden");
    expect(await codes(`.ap-page{color-scheme:light dark}${css}`)).toContain("protected-slot-hidden");
    expect(await codes(`.ap-page{color-scheme:light dark}footer{background:light-dark(#fff,#111)}${css}`)).toEqual([]);
  });
});

describe("colours", () => {
  // As Chrome paints them.
  it.each([
    ["color-mix(in srgb,#fff 20%,#111)", "#414141"],
    ["color-mix(in oklab,red,blue)", "#8c53a2"],
    ["color-mix(in hsl longer hue,red,blue)", "#00ff00"],
    ["color-mix(in oklch,#fff,red)", "#ffa191"],
    ["lab(50% 20 -30)", "#856caa"],
    ["hwb(200 20% 30%)", "#3388b3"],
    ["color(display-p3 .5 .4 .6)", "#84659d"],
  ])("%s", (text, hex) => expect(toHex(parseColour(text)!)).toBe(hex));

  it("mixes how see-through they are", () => {
    expect(parseColour("color-mix(in srgb,red 20%,blue 30%)")!.a).toBeCloseTo(0.5);
    const half = parseColour("color-mix(in srgb,red,transparent)")!;
    expect([toHex(half), half.a]).toEqual(["#ff0000", 0.5]);
  });

  it.each([["color-mix(in srgb,currentcolor,red)"], ["color-mix(in nowhere,red,blue)"], ["color-mix(in srgb,red)"], ["rgb(from red r g b)"], ["rgb(calc(1) 2 3)"], ["color-mix(in srgb,red 0%,blue 0%)"]])("does not guess %s", (text) => expect(parseColour(text)).toBeNull());

  it("blends", () => {
    const [grey, red] = [parseColour("#808080")!, parseColour("#cc3300")!];
    const hex = (mode: string) => toHex(blend(mode, grey, red)!);
    expect([hex("multiply"), hex("screen"), hex("lighten"), hex("color-burn"), hex("color")]).toEqual(["#661a00", "#e69980", "#cc8080", "#600000", "#f15825"]);
    expect(blend("nonsense", grey, red)).toBeNull();
  });
});
