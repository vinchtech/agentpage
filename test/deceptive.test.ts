import { describe, expect, it } from "vitest";
import { renderPage } from "../src/render/index.js";
import { definePageSpec } from "../src/spec/index.js";

const spec = definePageSpec({
  name: "t",
  isolation: "shadow-dom",
  slots: { pay: { protected: true }, need: { cardinality: { min: 0 } }, must: { cardinality: (c: { min?: number }) => ({ min: c.min ?? 0 }) } },
  links: { policy: "https-and-anchors", rewriteExternal: (href) => `https://out.example/?u=${encodeURIComponent(href)}` },
  media: { images: { validateSrc: () => ({ ok: false }) } },
});
const check = async (html: string, options = {}) => {
  const r = await renderPage(spec, { html, css: "" }, { skipCardinalityChecks: false, ...options });
  return { r, errors: r.errors.map((e) => e.code), warnings: r.warnings.map((e) => e.code) };
};

describe("misleading links", () => {
  const link = (text: string, href: string) => check(`<p><a href="${href}">${text}</a></p>`);

  it("refuses an address with a name before the @", async () => {
    const { r, errors } = await link("x", "https://paypal.com@evil.example/");
    expect(errors).toEqual(["link-invalid"]);
    expect(r.errors[0]!.message).toContain("evil.example");
    expect(r.bodyHtml).not.toContain("href");
  });

  it.each([
    ["https://www.paypal.com/login", "https://evil.example/"],
    ["www.paypal.com", "https://paypal.com.evil.example/"],
    ["<b>https://pay</b>pal.com", "https://evil.example/"],
    ["pay\u200Bpal.com/login", "https://evil.example/"],
  ])("refuses the text %s on another site", async (text, href) => {
    expect((await link(text, href)).errors).toEqual(["link-text-mismatch"]);
  });

  it.each([["paypal.com"], ["Log in at paypal.com"], ["Booking.com"]])("warns about %s, which can be a name", async (text) => {
    const { errors, warnings } = await link(text, "https://evil.example/");
    expect([errors, warnings]).toEqual([[], ["link-text-mismatch"]]);
  });

  it.each([
    ["https://example.com/shop", "https://www.example.com/shop"],
    ["example.com", "https://shop.example.com/"],
    ["docs.example.com", "https://example.com/docs"],
    ["Built with Node.js", "https://nodejs.org/"],
    ["menu.pdf", "https://files.example/1"],
    ["me@example.com", "https://contact.example/"],
    ["Version 1.2.3, from 9.30 p.m.", "https://a.example/"],
    ["Read more", "https://a.example/"],
  ])("accepts the text %s for %s", async (text, href) => {
    const { errors, warnings } = await link(text, href);
    expect([errors, warnings]).toEqual([[], []]);
  });
});

describe("trick characters", () => {
  it("refuses and removes them, in text and in attributes", async () => {
    const { r, errors } = await check(`<p title="a\u202Eb">photo_\u202Egpj.exe</p><p>Hi&#x202E;!</p><p>a\u{E0049}\u{E0067}b</p>`);
    expect(errors).toEqual(Array(4).fill("text-trick-character"));
    expect(r.bodyHtml).not.toMatch(/[\u202E\u{E0000}-\u{E007F}]/u);
  });

  it("leaves flags, joined emoji and right-to-left text alone", async () => {
    const text = "🏴\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F} 👩‍💻 \u2067שלום\u2069 می‌خواهم";
    const { r, errors } = await check(`<p>${text}</p>`);
    expect(errors).toEqual([]);
    expect(r.bodyHtml).toContain(text);
  });
});

describe("a slot the site does not draw", () => {
  const PAGE = '<ap-slot name="pay"></ap-slot><ap-slot name="need"></ap-slot>';

  it("refuses the page for a protected slot, and warns for others", async () => {
    const { r, errors, warnings } = await check(PAGE, { resolveSlots: () => new Map() });
    expect([errors, warnings]).toEqual([["slot-not-drawn"], ["slot-not-drawn"]]);
    expect(r.errors[0]!.params).toEqual({ name: "pay" });
  });

  it("refuses the page for a slot that has to be there", async () => {
    const { errors } = await check('<ap-slot name="must"></ap-slot>', { context: { min: 1 }, resolveSlots: () => ({}) });
    expect(errors).toEqual(["slot-not-drawn"]);
  });

  it("takes an empty string as an answer, and only warns on a page that is already live", async () => {
    expect((await check(PAGE, { resolveSlots: () => ({ pay: "", need: "x" }) })).errors).toEqual([]);
    const live = await check(PAGE, { skipCardinalityChecks: true, resolveSlots: () => new Map() });
    expect([live.errors, live.warnings]).toEqual([[], ["slot-not-drawn", "slot-not-drawn"]]);
  });
});
