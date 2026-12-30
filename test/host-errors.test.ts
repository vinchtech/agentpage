// A host callback that throws: its own error reaches the caller, and never a page that passed.
import { describe, expect, it } from "vitest";
import { checkPage, renderPage } from "../src/render/index.js";
import { definePageSpec, type PageSpecInput } from "../src/spec/index.js";

const boom = (): never => { throw new Error("host broke"); };
const spec = (own: Partial<PageSpecInput> = {}) =>
  definePageSpec({
    name: "t",
    isolation: "shadow-dom",
    slots: { buy: { protected: true, protectedClasses: ["buy"] } },
    links: { policy: "https-and-anchors" },
    media: { images: { validateSrc: (src) => ({ ok: true, resolvedSrc: src }) } },
    ...own,
  });
const page = { html: '<main><h1>A</h1><img src="/a.png" alt="A" width="10" height="10"><a href="/x">x</a><ap-slot name="buy"></ap-slot></main>', css: "" };
const good = { resolveSlots: () => ({ buy: '<a class="buy" href="/buy">Buy</a>' }) };

describe.each([["checkPage", checkPage], ["renderPage", renderPage]] as const)("%s", (_, run) => {
  it.each([
    ["resolveSlots", spec(), { resolveSlots: boom }],
    ["a resolveSlots that promises", spec(), { resolveSlots: async () => boom() }],
    ["validateSrc", spec({ media: { images: { validateSrc: boom } } }), good],
    ["links.resolve", spec({ links: { policy: "https-and-anchors", resolve: boom } }), good],
  ])("passes on the error of %s", async (_name, s, options) => {
    await expect(Promise.resolve().then(() => run(s, page, options))).rejects.toThrow("host broke");
  });

  it("refuses a file when the rule answers with a promise", async () => {
    const late = (async (src: string) => ({ ok: true, resolvedSrc: src })) as never;
    const { errors } = await run(spec({ media: { images: { validateSrc: late } } }), page, good);
    expect(errors.map((e) => e.code)).toContain("attr-media-invalid");
  });
});
