import { expect, it } from "vitest";
import { checkPage } from "../src/render/index.js";
import { definePageSpec } from "../src/spec/index.js";

const spec = definePageSpec({ name: "t", isolation: "shadow-dom", slots: { buy: { protected: true } }, css: { attributeSelectorNames: /^data-/ }, links: { policy: "https-and-anchors" }, media: { images: { validateSrc: () => ({ ok: false }) } } });
const codes = async (css: string) =>
  (await checkPage(spec, { html: `<ap-slot name="buy"></ap-slot>${"<b>a</b>".repeat(2_000)}`, css }, { resolveSlots: () => ({ buy: "<button>Buy</button>" }) })).errors.map((e) => e.code);
const list = (n: number, item: (i: number) => string) => Array.from({ length: n }, (_, i) => item(i)).join();

it.each([["attributes", (i: number) => `[data-a${i}]`], ["elements next to each other", () => "i~b"], ["places", () => "b:nth-child(1)"]])("counts what a list of %s in :not() asks", async (_name, item) => {
  expect(await codes(`b:not(${list(1_500, item)}){top:0}`)).toEqual(["page-too-complex"]);
  expect(await codes(`b:not(${list(3, item)}){top:0}`)).toEqual([]);
});
