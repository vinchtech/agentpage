import { describe, expect, it } from "vitest";
import { nlFormatter } from "../src/i18n/nl.js";
import { renderPage, type RenderPageOptions } from "../src/render/index.js";
import { definePageSpec, type IsolationMode, type SlotDef } from "../src/spec/index.js";

const VOTE = '<button class="vote" type="submit"><span class="count">12</span></button>';
/** As a site would do it: the button takes the colours around it. */
const BASE = ".ap-page{background:#fff;color:#111}.vote{color:inherit;background:transparent}";
const PAGE = '<main class="w">\n<h1>Ramen</h1>\n<ap-slot name="vote"></ap-slot></main>';

describe.each(["shadow-dom", "scoped-css"] as const)("text that the host draws in a slot (%s)", (isolation) => {
  const spec = (slots: Record<string, SlotDef>, isolated: IsolationMode = isolation) =>
    definePageSpec({ name: "t", isolation: isolated, slots, links: { policy: "https-and-anchors" }, media: { images: { validateSrc: () => ({ ok: false }) } } });
  const run = (css: string, options: RenderPageOptions = {}, slot: SlotDef = {}, html = PAGE) =>
    renderPage(spec({ vote: slot }), { html, css }, { skipCardinalityChecks: false, baseCss: BASE, resolveSlots: () => ({ vote: VOTE }), ...options });
  const found = async (...args: Parameters<typeof run>) => {
    const { errors, warnings } = await run(...args);
    return [...errors, ...warnings].map((i) => i.code);
  };

  it("refuses a count that disappears in its button", async () => {
    const { errors, warnings } = await run(".vote{background:#222;color:#fff}.count{color:#444}");
    expect(warnings).toEqual([]);
    expect(errors[0]!.message).not.toContain("comes from");
    expect(errors).toMatchObject([{ code: "contrast-unreadable", line: 3, params: { element: '<span class="count"> in the slot "vote"', text: "#444444", background: "#222222" } }]);
  });

  it.each([
    ["the page's own colour for the count", ".vote{background:#222;color:#fff}.count{color:#888}", ["contrast-low"]],
    ["a dark block around it", ".w{background:#222}h1{color:#fff}", ["contrast-unreadable"]],
    ["dark mode only", "@media (prefers-color-scheme:dark){.vote{background:#222}}", ["contrast-unreadable"]],
  ])("reports %s", async (_, css, expected) => {
    expect(await found(css)).toEqual(expected);
  });

  it.each([
    ["colours that go together", ".vote{background:#222;color:#fff}"],
    ["a hover colour", ".vote:hover{background:#222}"],
    ["a gradient", ".vote{background:linear-gradient(#111,#222)}"],
    ["nothing at all", ""],
  ])("accepts %s", async (_, css) => {
    expect(await found(css)).toEqual([]);
  });

  it("names a rule of the page that wins from the site's own", async () => {
    const link = { baseCss: `${BASE}.go{background:#111;color:#fff}`, resolveSlots: () => ({ vote: '<a class="go" href="/x">Go</a>' }) };
    const { errors } = await run("main.w a{color:inherit}", link);
    expect(errors[0]!.message).toContain("comes from line 1 of the CSS (main.w a). It weighs more than the site's own CSS (.go), which sets another one.");
  });

  it("leaves what is the site's own doing alone", async () => {
    const weak = { baseCss: `${BASE}.count{color:#ccc}` };
    expect(await found("h1{color:#222}", weak)).toEqual([]);
    expect(await found(".vote{background:#ddd}", weak)).toEqual(["contrast-unreadable"]);
  });

  it("leaves text that nobody sees alone", async () => {
    const css = ".vote{background:#222}";
    expect(await found(css, { baseCss: `${BASE}.count{display:none}` })).toEqual([]);
    expect(await found(css, { resolveSlots: () => ({ vote: VOTE.replace("<span", "<span hidden") }) })).toEqual([]);
    expect(await found(css, { resolveSlots: () => ({ vote: '<button class="vote"><svg><text>a</text></svg></button>' }) })).toEqual([]);
  });

  it("reports a protected part in the colour of its background once", async () => {
    expect(await found(".vote{background:#222}.count{color:#222}", {}, { protected: true })).toEqual(["protected-slot-hidden"]);
    expect(await found(".vote{background:#222}.count{color:#444}", {}, { protected: true })).toEqual(["contrast-unreadable"]);
  });

  it("judges the colours of a protected part where it stands, and not where another one does", async () => {
    const two = spec({ vote: { protected: true, protectedClasses: ["vote", "count"] }, maker: { protected: true, protectedClasses: ["maker"] } });
    const css = ".hero{background:#123;color:#fff}.light{background:#fff}.vote{background:rgba(255,255,255,.16);color:#fff}";
    const page = async (inHero: string, below: string) => {
      const html = `<section class="hero"><ap-slot name="${inHero}"></ap-slot></section><section class="light"><ap-slot name="${below}"></ap-slot></section>`;
      return (await renderPage(two, { html, css }, { skipCardinalityChecks: false, baseCss: BASE, resolveSlots: () => ({ vote: VOTE, maker: '<p class="maker">a</p>' }) })).errors.map((i) => i.code);
    };
    expect(await page("vote", "maker")).toEqual([]);
    expect(await page("maker", "vote")).toContain("protected-slot-hidden");
  });

  it("reads what stands outside the page's HTML", async () => {
    const outside = { renderFallback: () => '<p class="note">a</p>' };
    expect(await found("body{background:#222}h1{color:#fff}", outside, { fallback: "below" }, "<h1>a</h1>")).toEqual(["contrast-low"]);
  });

  it("reports the author's own template once, where it was written", async () => {
    const html = '<ap-slot name="vote"><p class="t">a</p></ap-slot>';
    const { warnings } = await run(".t{color:#bbb}", { resolveSlots: () => ({ vote: '<p class="t">a</p><p class="t">b</p>' }) }, { template: true }, html);
    expect(warnings).toMatchObject([{ code: "contrast-low", column: 22, params: { element: '<p class="t">' } }]);
  });

  it("looks at the first items of a very long list", async () => {
    const vote = `<p class="t">a</p>`.repeat(5000);
    expect(await found(".t{color:#bbb}", { resolveSlots: () => ({ vote }) })).toEqual(["contrast-low"]);
  });

  it("stays quiet without a resolver and on a live page", async () => {
    const css = ".vote{background:#222}";
    expect(await found(css, { resolveSlots: undefined })).toEqual([]);
    expect(await found(css, { skipCardinalityChecks: true })).toEqual([]);
  });

  it("says it in Dutch", async () => {
    const { errors } = await run(".vote{background:#222}", { formatter: nlFormatter });
    expect(errors[0]!.message).toContain("is niet te lezen");
    expect(errors[0]!.message).not.toMatch(/\{\w+\}/);
  });
});
