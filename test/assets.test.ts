import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  CURATED_FONTS,
  CURATED_ICON_SETS,
  buildFontFaceCss,
  copyAssets,
  createIconCheck,
  createIconLoader,
  hashIconName,
  iconChunkOf,
  isSafeIconBody,
  lookupCuratedFont,
  renderSvgIcon,
} from "../src/assets/index.js";

describe("assets module", () => {
  it("exposes curated font manifest, lookup, and @font-face generation", () => {
    expect(CURATED_FONTS.length).toBe(53);
    const fraunces = lookupCuratedFont("fraunces");
    expect(fraunces?.family).toBe("Fraunces");
    const css = buildFontFaceCss(["Fraunces", "nonexistent"], { basePath: "/static/fonts" });
    expect(css).toContain('font-family:"Fraunces"');
    expect(css).toContain('url("/static/fonts/fraunces-latin-wght-normal.woff2")');
    expect(css).not.toContain("nonexistent");
  });

  it("loads the icons of a page, keeps good chunks and retries failed ones", async () => {
    const set = CURATED_ICON_SETS.find((x) => x.prefix === "lucide")!;
    const path = `/icons/lucide/${iconChunkOf("star", set.chunks)}.json`;
    let calls = 0;
    const load = createIconLoader(async (p) => {
      calls++;
      if (calls === 1) throw new Error("offline");
      return { ok: p === path, json: async () => ({ w: 24, h: 24, icons: { star: ["<path/>"] } }) };
    });
    const refs = [{ set: "lucide", name: "star" }, { set: "lucide", name: "star" }, { set: "nope", name: "x" }];
    expect((await load(refs)).size).toBe(0);
    expect([...(await load(refs))]).toEqual([["lucide:star", ["<path/>", 24, 24]]]);
    await load(refs);
    expect(calls).toBe(2);
  });

  it("knows which icons exist from the names copyAssets writes", () => {
    const has = createIconCheck({ lucide: "camera star" });
    expect([has("lucide", "star"), has("lucide", "sta"), has("lucide", ""), has("tabler", "star"), has("constructor", "name")]).toEqual([true, false, false, false, false]);
  });

  it("hashes icon names deterministically, rejects unsafe icon bodies, and renders safe SVGs", () => {
    expect(CURATED_ICON_SETS.length).toBe(8);
    expect(hashIconName("rocket")).toBe(hashIconName("rocket"));
    const chunk = iconChunkOf("rocket", 8);
    expect(chunk).toBeGreaterThanOrEqual(0);
    expect(chunk).toBeLessThan(8);

    expect(isSafeIconBody('<path d="M0 0h24v24H0z"/>')).toBe(true);
    expect(isSafeIconBody('<script>alert(1)</script>')).toBe(false);
    expect(isSafeIconBody('<path onclick="x" d="M0 0"/>')).toBe(false);
    expect(isSafeIconBody('<use href="#x"/>')).toBe(false);
    expect(isSafeIconBody('<path fill="url(https://evil.com/x)"/>')).toBe(false);

    const svg = renderSvgIcon(
      { set: "lucide", name: "rocket", label: "Launch", classes: "big" },
      ['<path d="M1 1l2 2"/>'],
    );
    expect(svg).toContain('class="ap-icon big"');
    expect(svg).toContain('aria-label="Launch"');
    expect(svg).toContain('<path d="M1 1l2 2"/>');
    expect(renderSvgIcon({ set: "lucide", name: "bad" }, ['<script>x</script>'])).toBe("");
  });

  it("copies pre-built browser behaviour bundles to an output directory", () => {
    const tmp = mkdtempSync(join(tmpdir(), "agentpage-assets-"));
    try {
      const res = copyAssets({ out: tmp, behaviours: ["core", "motion"] });
      expect(res.missing).toEqual([]);
      expect(res.copiedBundles).toEqual(["agentpage-core.js", "agentpage-motion.js"]);
      expect(existsSync(join(tmp, "js", "agentpage-core.js"))).toBe(true);
      expect(existsSync(join(tmp, "js", "agentpage-motion.js"))).toBe(true);
      const motionSrc = readFileSync(join(tmp, "js", "agentpage-motion.js"), "utf8");
      expect(motionSrc).toContain("__agentpage");
      expect(motionSrc).not.toContain("css-tree");
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});
