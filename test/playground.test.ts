import { describe, expect, it } from "vitest";
import { BEHAVIOUR_NAMES } from "../src/behaviours/manifest.js";
import type { PageHead } from "../src/edits/index.js";
import { renderPage } from "../src/render/index.js";
// @ts-expect-error plain JavaScript, not typed
import { createSpec } from "../playground/host.mjs";
// @ts-expect-error plain JavaScript, not typed
import { BEHAVIOUR_SAMPLES, BROKEN_DRAFT, STARTER_PAGES } from "../playground/samples.mjs";

type Draft = { html: string; css?: string; head?: PageHead };
const media = "http://localhost:4400/media";
const spec = createSpec({ media, hasIcon: () => true });
const check = (d: Draft) => renderPage(spec, { html: d.html.replaceAll("{media}", media), css: d.css ?? "", head: d.head }, { skipCardinalityChecks: false });

describe("playground content", () => {
  it("has a working sample for every behaviour", async () => {
    expect(Object.keys(BEHAVIOUR_SAMPLES).sort()).toEqual([...BEHAVIOUR_NAMES].sort());
    const refused: Record<string, string[]> = {};
    for (const [name, sample] of Object.entries(BEHAVIOUR_SAMPLES as Record<string, Draft>)) {
      const r = await check(sample);
      expect(r.usedBehaviours, name).toContain(name);
      if (r.errors.length) refused[name] = r.errors.map((e) => e.message);
    }
    expect(refused).toEqual({});
  });

  it("starts with pages that pass and a draft that does not", async () => {
    for (const page of Object.values(STARTER_PAGES as Record<string, Draft>)) {
      const r = await check(page);
      expect([...r.errors, ...r.warnings]).toEqual([]);
    }
    expect((await check(BROKEN_DRAFT)).errors.length).toBeGreaterThan(3);
  });
});
