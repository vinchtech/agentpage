import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BEHAVIOUR_CATALOG, BEHAVIOUR_NAMES, type BehaviourDefinition } from "../src/behaviours/manifest.js";
import { nlFormatter } from "../src/i18n/nl.js";
import { buildDesignGuide, designGuideToMarkdown } from "../src/mcp/guide.js";
import { sanitizeHtml } from "../src/sanitize/html.js";
import { definePageSpec, type CustomBehaviourDef } from "../src/spec/index.js";

const own = (customBehaviours: CustomBehaviourDef[] = []) =>
  definePageSpec({
    name: "options",
    isolation: "shadow-dom",
    enabledBundles: ["core", "media", "motion", "showcase"],
    customBehaviours,
    links: { policy: "https-and-anchors" },
    media: { images: { validateSrc: (src) => ({ ok: true, resolvedSrc: src }) }, audio: { validateSrc: (src) => ({ ok: true, resolvedSrc: src }) } },
  });
const run = (name: string, value: string, custom?: CustomBehaviourDef[], formatter?: typeof nlFormatter) => {
  const r = sanitizeHtml(`<div data-b-${name}="${value}">x</div>`, own(custom), { formatter });
  return { ...r, said: r.warnings.map((w) => [w.code, w.params?.option, w.params?.nearest].filter(Boolean).join(" ")) };
};

describe("the options of a behaviour", () => {
  it.each([
    ["reveal", "slide-up; delay: 80ms; duration: 400ms", ["behaviour-option-nearest slide-up up", "behaviour-option-unknown delay:", "behaviour-option-unknown duration:"]],
    ["reveal", "Up", ["behaviour-option-nearest Up up"]],
    ["reveal", "up; left", ["behaviour-option-nearest up; left up"]],
    ["carousel", "autoplay: 5s", ["behaviour-option-unknown autoplay:"]],
    ["carousel", "loop: true", ["behaviour-option-nearest loop: loop"]],
    ["marquee", "speed: 30s; reverse", ["behaviour-option-unknown speed:", "behaviour-option-unknown reverse"]],
    ["expand", "line: 3", ["behaviour-option-nearest line: lines:"]],
    ["parallax", "speed: 0.3", ["behaviour-no-options speed:"]],
    ["parallax", "slow", ["behaviour-no-options slow"]],
    ["countdown", "to: tomorrow", ["behaviour-no-options to:"]],
    ["tabs", "vertical", ["behaviour-no-options vertical"]],
    ["typewriter", "speed: 40ms", ["behaviour-option-typed speed:"]],
    ["typewriter", "Hello|Again; loop: true", ["behaviour-option-typed loop:"]],
  ])("reports what %s cannot do with %j", (name, value, said) => {
    const r = run(name, value);
    expect(r.said).toEqual(said);
    // Only a warning: the page itself stays as it was.
    expect(r.errors).toEqual([]);
    expect(r.html).toBe(`<div data-b-${name}="${value}">x</div>`);
  });

  it.each([
    ["reveal", "up"], ["reveal", ""], ["carousel", "loop"], ["carousel", " LOOP ; "], ["marquee", "ms: 5000"], ["expand", "lines: 3; items : 2"], ["switch", "default: monthly"],
    ["theme", "key: site"], ["estimate", "currency: €"], ["parallax", "-0.3"], ["parallax", ".3"], ["gaze", "10px"], ["sprite", "24"], ["sprite", "frames: 24"], ["scroll-progress", "page"],
    ["countdown", "2035-01-01T00:00:00Z"], ["weather", "Rain"], ["tabs", "true"], ["tour", "audio: /a.mp3"],
    ["typewriter", "Open: 9 to 5|Note: we moved; call first|Total: 40"], ["copy", "margin: 40px"],
  ])("leaves %s with %j alone", (name, value) => {
    expect(run(name, value).said).toEqual([]);
  });

  it("says it once per page, in the site's language", () => {
    const html = '<p data-b-reveal="slide-up">a</p><p data-b-reveal="slide-up">b</p>';
    expect(sanitizeHtml(html, own()).warnings.map((w) => w.message)).toEqual(['data-b-reveal has no option "slide-up", so that does nothing. Did you mean "up"? It has: up, down, left, right, fade, scale.']);
    expect(sanitizeHtml(html, own(), { formatter: nlFormatter }).warnings[0]!.message).toBe('data-b-reveal heeft geen optie "slide-up", dus die doet niets. Bedoelde je "up"? Mogelijk zijn: up, down, left, right, fade, scale.');
    expect(run("typewriter", "speed: 40ms").warnings[0]!.message).toBe('data-b-typewriter has no options: "speed:" is shown on the page as text. Write only the words to show.');
  });

  it("checks a site's own behaviour once it names its options", () => {
    expect(run("glow", "fast; size: 3", [{ name: "glow" }]).said).toEqual([]);
    const glow: CustomBehaviourDef = { name: "glow", options: { "Speed:": "seconds for one round", soft: "a softer edge" }, holds: { "label:": "text" } };
    expect(run("glow", "speed: 3; soft; label: Hi", [glow]).said).toEqual([]);
    expect(run("glow", "sped: 3", [glow]).said).toEqual(["behaviour-option-nearest sped: Speed:"]);
    // One in the place of a built-in behaviour has options of its own.
    expect(run("marquee", "speed: 30s", [{ name: "marquee" }]).said).toEqual([]);
    expect(run("marquee", "ms: 5000", [{ name: "marquee", options: { "speed:": "seconds" } }]).said).toEqual(["behaviour-option-unknown ms:"]);
  });

  it("lists them in the guide", () => {
    const text = designGuideToMarkdown(buildDesignGuide(own([{ name: "glow", options: { "speed:": "seconds for one round" } }, { name: "marquee", description: "Our own strip." }])));
    expect(text).toContain("Options: `loop` (after the last slide comes the first).");
    expect(text).toContain("Options: `speed: …` (seconds for one round).");
    expect(text).toContain("Value: the phrases to type, with | between them.");
    expect(text).toMatch(/`data-b-tabs`: .* No options\./);
    expect(text).not.toContain("milliseconds for one round");
  });

  it("are the ones that the browser code reads", () => {
    const code = ["core", "media", "motion", "showcase"].map((b) => readFileSync(new URL(`../src/behaviours/bundles/${b}.ts`, import.meta.url), "utf8")).join("\n");
    for (const name of BEHAVIOUR_NAMES) {
      const { options } = BEHAVIOUR_CATALOG[name] as BehaviourDefinition;
      const camel = name === "switch" ? "switchBehaviour" : name.replace(/-(\w)/g, (_, c: string) => c.toUpperCase());
      const body = code.split(`export const ${camel}: BehaviourFn`)[1]!.split(/\nexport const /)[0]!;
      const read = new Set([...body.matchAll(/opts\.(get|has)\("([a-z-]+)"\)/g)].map((m) => (m[1] === "get" ? `${m[2]}:` : m[2]!)));
      expect(options, name).toBeDefined();
      if (read.size) expect(Object.keys(options!).sort(), name).toEqual([...read].sort());
      // Without options the code does not look at the value.
      if (!Object.keys(options!).length) expect(body, name).toMatch(/^ = \(el, _raw, ctx\)/);
    }
  });
});
