// Runs the Agent Page Standard's own test cases (standard/tests/cases.json) against agentpage.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { renderPage } from "../src/render/index.js";
import { definePageSpec, type IsolationMode } from "../src/spec/index.js";

interface StandardCase {
  id: string;
  requirement: string;
  expect: "accept" | "refuse" | "report";
  html: string;
  css?: string;
  absent?: string[];
}

const { cases } = JSON.parse(readFileSync(new URL("../standard/tests/cases.json", import.meta.url), "utf8")) as { cases: StandardCase[] };

/** Where agentpage does not follow the standard yet; see standard/agentpage.md. A case that starts to pass fails here, so take it out. */
const KNOWN_GAPS = new Set(["image-without-alt", "disclosure-on-part", "hidden-text", "hidden-text-display"]);

const specFor = (isolation: IsolationMode) =>
  definePageSpec({
    name: "standard",
    isolation,
    slots: { contact: { protected: true, cardinality: { min: 1, max: 1 } } },
    links: { policy: "https-and-anchors" },
    media: {
      images: { validateSrc: (src) => (src.startsWith("/media/") ? { ok: true, resolvedSrc: src } : { ok: false, reason: "use /media/" }) },
      video: { embeds: { youtube: true } },
    },
  });

const fill = (text: string) =>
  text.replaceAll("{{contact-selector}}", 'ap-slot[name="contact"]').replaceAll("{{contact}}", '<ap-slot name="contact"></ap-slot>');

describe.each<IsolationMode>(["shadow-dom", "scoped-css"])("Agent Page Standard, %s", (isolation) => {
  const spec = specFor(isolation);
  for (const c of cases) {
    (KNOWN_GAPS.has(c.id) ? it.fails : it)(`${c.requirement} ${c.id}`, async () => {
      const page = { html: fill(c.html), css: fill(c.css ?? "") };
      const checked = await renderPage(spec, page, { skipCardinalityChecks: false });
      const errors = checked.errors.map((e) => e.code);
      if (c.expect === "accept") expect(errors).toEqual([]);
      if (c.expect === "refuse") expect(errors).not.toEqual([]);
      if (c.expect === "report") expect([...errors, ...checked.warnings.map((w) => w.code)]).not.toEqual([]);
      const served = `${checked.html}\n${checked.css}`.toLowerCase();
      for (const text of c.absent ?? []) expect(served).not.toContain(text.toLowerCase());
    });
  }
});
