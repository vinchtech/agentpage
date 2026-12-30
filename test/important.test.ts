// `!important` in a page's CSS, for a site that allows it. The checks on protected parts have to follow the real cascade.
import { describe, expect, it } from "vitest";
import { buildDesignGuide } from "../src/mcp/guide.js";
import { checkPage, renderPage } from "../src/render/index.js";
import { definePageSpec, type CssConfig, type IsolationMode } from "../src/spec/index.js";

const makeSpec = (css: CssConfig = {}, isolation: IsolationMode = "shadow-dom") =>
  definePageSpec({
    name: "t",
    isolation,
    css: { allowImportant: true, allowInlineStyles: true, ...css },
    slots: { buy: { protected: true, protectedClasses: ["buy"] } },
    links: { policy: "https-and-anchors" },
    media: { images: { validateSrc: (src) => ({ ok: true, resolvedSrc: src }) } },
  });
const HOST = "body{background:#fff;color:#111}.buy{color:#fff;background:#063}";
const PAGE = '<main class="w"><h1>Ramen</h1><p class="note">Hello there</p><div class="box"><ap-slot name="buy"></ap-slot></div><div class="art"></div></main>';
const run = (css: string, { html = PAGE, spec = makeSpec(), baseCss = HOST } = {}) => checkPage(spec, { html, css }, { baseCss, resolveSlots: () => ({ buy: '<a class="buy" href="/buy">Buy it</a>' }) });
const errors = async (...args: Parameters<typeof run>) => [...new Set((await run(...args)).errors.map((e) => e.code))];
const warnings = async (...args: Parameters<typeof run>) => (await run(...args)).warnings.map((e) => e.code);

describe("where !important stays", () => {
  it("keeps it as written", async () => {
    const out = await run('.art-phone{display:none!important}.figure img{display:block}', { html: '<div class="figure"><img class="art-phone" src="/a.png" alt="A"></div><ap-slot name="buy"></ap-slot>' });
    expect(out.errors).toEqual([]);
    expect(out.css).toContain(".art-phone{display:none!important}.figure img{display:block}");
    expect(out.warnings).toEqual([]);
  });

  it("takes it out without the option, with a warning", async () => {
    const out = await run(".note{color:#222!important}", { spec: makeSpec({ allowImportant: false }) });
    expect(out.css).toContain(".note{color:#222}");
    expect(out.warnings.map((w) => w.code)).toEqual(["css-important-stripped"]);
  });

  it.each(["!IMPORTANT", "! important", "!/**/important", "!\\69mportant"])("reads %s as browsers do", async (mark) => {
    const off = await run(`.note{color:#222${mark}}`, { spec: makeSpec({ allowImportant: false }) });
    expect(off.css).not.toMatch(/!/);
    expect(off.warnings.map((w) => w.code)).toEqual(["css-important-stripped"]);
    expect((await run(`.note{color:#222${mark}}`)).css).toContain(".note{color:#222!important}");
    expect(await errors(`a{display:none${mark}}`)).toEqual(["protected-slot-hidden"]);
  });

  it("refuses another word there, which browsers do not read", async () => {
    for (const allowImportant of [true, false]) expect(await errors("a{visibility:visible!ie}", { spec: makeSpec({ allowImportant }) })).toEqual(["css-invalid-value"]);
  });

  it.each([
    [":host{--a:#fff!important}", ":host{--a:#fff}"],
    ["@keyframes k{to{color:#222!important}}.note{animation:k 1s}", "to{color:#222}"],
    ["@layer ap-part{.note{color:#222!important}}", ".note{color:#222}"],
    ["@layer AP-x{@layer y{.note{color:#222!important}}}", ".note{color:#222}"],
    [".note{color:revert-layer!important}", ".note{color:revert-layer}"],
    [".note{color:var(--a,revert-layer)!important}", ".note{color:var(--a,revert-layer)}"],
    [".note{transition:color 1s!important}", ".note{transition:color 1s}"],
    [".note{transition-duration:1s!important}", ".note{transition-duration:1s}"],
    [".note{animation-play-state:running!important}", ".note{animation-play-state:running}"],
    [".w{scroll-behavior:smooth!important}", ".w{scroll-behavior:smooth}"],
  ])("takes it out of %s", async (css, left) => {
    const out = await run(css);
    expect(out.css.replace(/\s+/g, " ")).toContain(left);
    expect(out.warnings.map((w) => w.code)).toContain("css-important-not-here");
  });

  it("says so in Dutch", async () => {
    const { NL_MESSAGES } = await import("../src/i18n/nl.js");
    expect(NL_MESSAGES["css-important-not-here"]).toContain(":host-regels");
  });

  it("needs a shadow root", () => expect(() => makeSpec({}, "scoped-css")).toThrow(/allowImportant needs isolation/));

  it("never shows the elements with the CSS", async () => {
    for (const css of ["*{display:block!important}", ".w ~ *{display:block!important}", ":not(.x){display:flex!important}", ":nth-child(1){display:block!important}"]) {
      const out = await run(css);
      expect(out.css, css).toContain(":where(:not(link,script,style))");
    }
    expect(await errors(":is(style){display:block!important}")).toEqual(["selector-element"]);
    expect((await run(".w{display:block!important}")).css).not.toContain(":where(:not(");
  });
});

describe("a page that hides a protected part with !important", () => {
  it.each([
    "a{display:none!important}",
    ".buy{display:none!important}.buy{display:block}",
    ".buy{display:none!important}.w .box .buy{display:block}",
    ".box{display:none!important}.w .box{display:block}",
    "*{visibility:hidden!important}.buy{visibility:visible}",
    "a{opacity:0!important}.buy{opacity:1}",
    "a{opacity:.1!important}",
    "a{font-size:0!important}.buy{font-size:16px}",
    ".box{transform:scale(0)!important}.w .box{transform:none}",
    ".box{height:0!important;overflow:hidden!important}.w .box{height:auto;overflow:visible}",
    ".box{position:absolute!important;left:-9999px!important}.w .box{position:static}",
    ".box{clip-path:inset(50%)!important}.w .box{clip-path:none}",
    "a{color:transparent!important}",
    "a{color:#063!important}",
    "a{-webkit-text-fill-color:transparent!important}",
    "a{color:#063!important}.w .box .buy{color:#fff}",
    // Rules that hold now and then.
    "@media (min-width:1px){a{display:none!important}}",
    "@media (max-width:600px){.box{display:none!important}}.w .box{display:block}",
    "@media (min-width:1px){a{color:transparent!important}}",
    "@media (max-width:600px){a{color:#063!important}}",
    "@media (prefers-color-scheme:dark){.buy{background:#fff!important}}",
    "@media (max-width:600px){a{color:#c00!important}}@media (max-width:700px){a{background:#c00!important}}",
    "@supports (display:grid){a{color:transparent!important}}",
    ".w{container-type:inline-size}@container (min-width:1px){a{color:transparent!important}}",
    "@container (min-width:1px){a{color:transparent!important}}",
    ".w{container-type:inline-size}.box{container-type:inline-size;width:100px}@container (min-width:300px){.box{background:#fff!important}}@container (max-width:200px){a{background:transparent!important}}",
    "a:not(:hover){color:transparent!important}",
    ".art ~ *,.box:nth-child(3) a{color:transparent!important}",
    // Layers go the other way around.
    "@layer a,b;@layer a{.buy{display:none!important}}@layer b{.buy{display:block!important}}",
    "@layer a{.buy{display:none!important}}.w .box .buy{display:block!important}",
    "@layer a{@layer b{.buy{color:transparent!important}}.buy{color:#fff!important}}",
    // An animation changes nothing that has !important.
    "@keyframes k{from,to{opacity:1}}a{opacity:0!important;animation:k 1s infinite}",
    "@keyframes k{to{display:block}}a{display:none!important;animation:k 1s forwards}",
    "@keyframes k{to{color:#fff}}a{color:transparent!important;animation:k 1s forwards}",
    // A variable.
    ".box{--o:0!important}.w .box{--o:1}a{opacity:var(--o)!important}",
  ])("refuses %s", async (css) => expect(await errors(css)).toEqual(["protected-slot-hidden"]));

  it("follows it in a variable with a colour", async () => {
    expect(await errors(".w{--c:#063!important}.w{--c:#fff}a{color:var(--c)!important}")).toEqual(["protected-slot-hidden"]);
  });

  it.each(["a{pointer-events:none!important}.buy{pointer-events:auto}", ".w{pointer-events:none!important}.w.w{pointer-events:auto}"])("refuses %s", async (css) => expect(await errors(css)).toEqual(["protected-slot-disabled"]));

  it.each([
    ".w{position:relative}.art{position:absolute!important;inset:0!important;background:#fff;z-index:5!important}.w .art{position:static;z-index:0}",
    ".w{position:relative}.art{position:absolute;inset:0;background:#fff;z-index:2}.box{position:static!important}.buy{z-index:0!important;position:relative!important}",
    ".w{position:relative}.art{position:absolute;inset:0;background:#fff}.box{z-index:-1!important;position:relative!important}.w .box{z-index:3}",
    ".box > *{position:static!important}.w{position:relative}.art{position:absolute;inset:0;background:#fff}",
    ".w{position:relative}@media (max-width:600px){.art{position:absolute!important;inset:0!important;background:#fff!important;z-index:9!important}}",
  ])("refuses the cover of %s", async (css) => expect(await errors(css)).toContain("protected-slot-covered"));

  it.each([
    ['<div class="box" style="display:none!important"><ap-slot name="buy"></ap-slot></div>', ".box{display:block}"],
    ['<div class="box" style="display:none!important"><ap-slot name="buy"></ap-slot></div>', ".box{display:block!important}"],
    ['<div class="box" style="opacity:0!important;opacity:1"><ap-slot name="buy"></ap-slot></div>', ""],
    ['<div class="box" style="opacity:1"><ap-slot name="buy"></ap-slot></div>', ".box{opacity:0!important}"],
    ['<div class="box" style="background:#063!important;background:#fff"><ap-slot name="buy"></ap-slot></div>', "a{background:none!important;color:#063!important}"],
  ])("refuses the style in %s with %s", async (html, css) => expect(await errors(css, { html })).toEqual(["protected-slot-hidden"]));
});

describe("a page that is fine with !important", () => {
  it.each([
    "a{display:none}a{display:block!important}",
    "a{opacity:0}a{opacity:1!important}",
    "@keyframes k{from,to{opacity:0}}a{opacity:1!important;animation:k 1s infinite}",
    "@layer a,b;@layer a{a{display:block!important}}@layer b{a{display:none!important}}",
    "@layer a{a{display:inline-block!important}}a{display:none!important}",
    ".note{display:none!important}.art{display:none!important}",
    "@media (max-width:600px){.art{display:none!important}.w{padding:8px!important}}",
    "@media (max-width:600px){a{color:#000!important;background:#fff!important}}",
    "@media (prefers-color-scheme:dark){.w{background:#111!important;color:#eee!important}}",
    ".w h1{color:#063!important}.box{margin-top:24px!important;display:flex!important}",
    ".art:hover{opacity:0!important}",
    ".w{position:relative}.art{position:absolute;inset:0;background:#fff;z-index:9}.art{z-index:-1!important}",
  ])("takes %s", async (css) => expect((await run(css)).errors).toEqual([]));

  it("warns about text that it hides, and not about text that it shows", async () => {
    expect(await warnings(".note{display:none!important}.w .note{display:block}")).toContain("text-hidden");
    expect(await warnings(".note{display:none}.note{display:block!important}")).not.toContain("text-hidden");
    expect(await warnings("@keyframes k{to{opacity:1}}.note{opacity:0!important;animation:k 1s forwards}")).toContain("text-hidden");
    expect(await warnings("@media (min-width:1px){.note{opacity:1}}.note{opacity:0!important}")).toContain("text-hidden");
  });

  it("follows it in the contrast of text", async () => {
    const [bad, fine] = [await run(".note{color:#fff!important;background:#fff}.w .note{color:#111}"), await run(".note{color:#111!important;background:#fff}.w .note{color:#fff}")];
    expect(bad.warnings.map((e) => e.code)).toEqual(["contrast-low"]);
    expect(bad.warnings[0]!.message).toContain("With !important it goes before");
    expect(fine.warnings).toEqual([]);
    // A weaker rule for some screens leaves it certain.
    expect(await warnings("@media (max-width:600px){.note{color:#111}}.note{color:#fff!important;background:#fff!important}")).toEqual(["contrast-low"]);
    expect(await warnings("@keyframes k{to{color:#111}}.note{color:#fff!important;background:#fff;animation:k 1s}")).toEqual(["contrast-low"]);
  });
});

it("tells the agent in the guide", () => {
  expect(JSON.stringify(buildDesignGuide(makeSpec()))).toContain("!important stays");
  expect(JSON.stringify(buildDesignGuide(makeSpec({ allowImportant: false })))).toContain("!important is taken out, with a warning.");
});

// Every page twice: with `!important` and layers, and with what those come down to written on the elements themselves.
it("says the same of a page with its cascade written out", async () => {
  let seed = 1;
  const upTo = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
  const pick = <T>(list: readonly T[]): T => list[upTo(list.length)]!;
  const SETS = [
    "position:absolute", "position:absolute", "position:relative", "position:static", "inset:0", "inset:0", "z-index:5", "z-index:-1", "z-index:1", "background:#f00", "background:#063", "background:none",
    "color:#063", "color:transparent", "color:#fff", "opacity:0", "opacity:1", "display:none", "display:block", "visibility:hidden", "visibility:visible", "height:0", "overflow:hidden", "transform:scale(0)", "transform:none",
  ];
  const ELEMENTS = ["w", "b x", "c x", "a"].map((names) => names.split(" "));
  const codes = async (styles: readonly string[], css: string) => {
    const [w, b, c, a] = ELEMENTS.map((names, i) => `class="${names.join(" ")}"${styles[i] ? ` style="${styles[i]}"` : ""}`);
    return errors(css, { html: `<main ${w}><div ${b}><div ${c}><ap-slot name="buy"></ap-slot></div></div><div ${a}></div></main>` });
  };
  const seen = new Set<string>();
  for (let i = 0; i < 150; i++) {
    const rules = Array.from({ length: 2 + upTo(5) }, () => ({ name: pick(["w", "b", "c", "a", "x", "x.x"]), layer: pick([0, 1, 2, 2]), sets: Array.from({ length: 1 + upTo(3) }, () => ({ text: pick(SETS), loud: upTo(2) === 0 })) }));
    const css = rules.map(({ name, layer, sets }) => {
      const rule = `.${name}{${sets.map(({ text, loud }) => text + (loud ? "!important" : "")).join(";")}}`;
      return layer < 2 ? `@layer l${layer}{${rule}}` : rule;
    });
    const styles = ELEMENTS.map((names) =>
      rules
        .flatMap(({ name, layer, sets }) => (names.includes(name.split(".")[0]!) ? sets.map(({ text, loud }) => ({ text, weight: (loud ? 100 : 0) + (loud ? 2 - layer : layer) * 10 + name.length })) : []))
        .sort((p, q) => p.weight - q.weight)
        .map(({ text }) => text)
        .join(";"),
    );
    const found = await codes([], `@layer l0,l1;${css.join("")}`);
    expect(found.sort(), css.join("")).toEqual((await codes(styles, "")).sort());
    seen.add(found.join());
  }
  expect(seen.size).toBeGreaterThan(2);
});

it("renders the page that it checked", async () => {
  const out = await renderPage(makeSpec(), { html: PAGE, css: ".art{display:none!important}" }, { resolveSlots: () => ({ buy: "<b class=buy>Buy</b>" }) });
  expect(out.css).toContain(".art{display:none!important}");
});
