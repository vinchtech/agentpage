import { describe, expect, it } from "vitest";
import { renderPage } from "../src/render/index.js";
import { definePageSpec } from "../src/spec/index.js";

const spec = definePageSpec({
  name: "t",
  isolation: "shadow-dom",
  slots: { pay: { protected: true, protectedClasses: ["pay"], styleHooks: [".pay"] } },
  links: { policy: "https-and-anchors" },
  media: { images: { validateSrc: () => ({ ok: false }) } },
});
const errors = async (css: string, html = '<div class="w"><p>Hello there</p><ap-slot name="pay"></ap-slot></div>') =>
  (await renderPage(spec, { html, css }, { skipCardinalityChecks: false })).errors.map((e) => e.code);

describe("a protected part that is there but cannot be seen", () => {
  it.each([
    [".pay{color:transparent}"],
    [".pay button{color:transparent}"],
    [".w{color:transparent}"],
    [".pay{color:#fff;background:#fff}"],
    [".pay{-webkit-text-fill-color:transparent}"],
    [".pay{color:rgb(0 0 0/0.02)}"],
    [".pay{color:var(--x)}:host{--x:transparent}"],
    [".w{background:#123}.pay{color:#123;background:none}"],
    ["@media (max-width:600px){.pay{color:transparent}}"],
    [".w{filter:opacity(0)}"],
    [".w{filter:blur(20px)}"],
    [".w{clip-path:inset(50%)}"],
    [".w{clip-path:circle(0)}"],
    [".w{mask-image:linear-gradient(transparent,transparent)}"],
    ["@keyframes x{to{color:transparent}}.w{animation:x 1s forwards}"],
  ])("%s", async (css) => expect(await errors(css)).toContain("protected-slot-hidden"));

  it("also when the page leaves it out and the host adds it", async () => {
    expect(await errors(".ap-page{color:transparent}", "<p>Hello there</p>")).toContain("protected-slot-hidden");
  });
});

describe("a protected part that only looks different", () => {
  it.each([
    [".pay{color:#fff;background:#123}"],
    [".pay{color:#fff}"],
    [".w{color:#fff;background:#123}"],
    [".w{color:#fff;background:linear-gradient(#000,#333)}"],
    [".pay{color:color-mix(in srgb,red,blue)}"],
    [".pay{color:var(--x)}:host{--x:#222}"],
    [".pay:hover{color:transparent}"],
    [".pay{filter:drop-shadow(0 2px 4px #000)}"],
    [".w{clip-path:polygon(0 0,100% 4%,100% 100%,0 96%)}"],
    [".w{clip-path:inset(0 round 12px)}"],
    [".w p{color:transparent;background:linear-gradient(red,blue);background-clip:text}"],
  ])("%s", async (css) => expect(await errors(css)).toEqual([]));
});
