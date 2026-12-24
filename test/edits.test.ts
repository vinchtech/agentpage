import { describe, expect, it } from "vitest";
import { applyDesignEdits } from "../src/edits/index.js";

describe("applyDesignEdits", () => {
  const base = {
    html: `<h1>Hello</h1>\n<p class="lead">Alpha beta</p>\n<p class="note">Alpha gamma</p>`,
    css: `.lead { color: red; }\n.note { color: red; }`,
    fonts: ["Inter"],
    fields: { title: "Old", summary: "Keep me", temp: "Remove me" },
  };

  it("applies multi-field atomic edits including replaceAll, fonts, and field deletion", () => {
    const res = applyDesignEdits(base, {
      html: [{ target: "Alpha beta", replacement: "Updated beta" }],
      css: [{ target: "color: red;", replacement: "color: blue;", replaceAll: true }],
      fonts: ["DM Sans", "JetBrains Mono"],
      fields: { title: "New", temp: null },
    });

    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.draft.html).toContain("Updated beta");
    expect(res.draft.html).toContain("Alpha gamma");
    expect(res.draft.css).toBe(`.lead { color: blue; }\n.note { color: blue; }`);
    expect(res.draft.fonts).toEqual(["DM Sans", "JetBrains Mono"]);
    expect(res.draft.fields).toEqual({ title: "New", summary: "Keep me" });
  });

  it("reports missing, ambiguous, and overlapping edits together without mutating base", () => {
    const res = applyDesignEdits(base, {
      html: [
        { target: "Missing", replacement: "x" },
        { target: "Alpha", replacement: "Beta" },
        { target: "Hello", replacement: "Hi" },
        { target: "ello", replacement: "ola" },
      ],
    });

    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.errors["edits.html.0"]).toMatch(/not found/i);
    expect(res.errors["edits.html.1"]).toMatch(/matched 2 times/i);
    expect(res.errors["edits.html.3"]).toMatch(/Overlaps with edit 2/i);
    expect(base.html).toContain("Hello");
  });

  it("says where the text to replace stops being the same", () => {
    const miss = (target: string) => {
      const res = applyDesignEdits(base, { css: [{ target, replacement: "" }] });
      return res.ok ? "" : res.errors["edits.css.0"];
    };
    expect(miss(".lead { color: red; }\n.note { color: blue; }")).toMatch(/first 37 characters are there, up to line 2\. After that the source has "red; }" and your target has "blue; }"/);
    expect(miss(".nothing { top: 0 }")).toMatch(/starts with ".nothing \{ top: 0 \}", which is not there/);
  });

  it("stops an edit that would make the page far larger than any page may be", () => {
    const page = { ...base, html: "a ".repeat(40_000) };
    const res = applyDesignEdits(page, { html: [{ target: "a ", replacement: "b".repeat(12_000), replaceAll: true }] });
    expect(res.ok).toBe(false);
    expect(applyDesignEdits(page, { html: [{ target: "a ", replacement: "bcd ", replaceAll: true }] }).ok).toBe(true);
  });

  it("rejects empty edits and prototype-polluting field names", () => {
    const empty = applyDesignEdits(base, {});
    expect(empty.ok).toBe(false);

    const proto = applyDesignEdits(base, { fields: { constructor: "bad" } });
    expect(proto.ok).toBe(false);
    if (!proto.ok) expect(proto.errors["edits.fields.constructor"]).toMatch(/not allowed/i);
  });
});
