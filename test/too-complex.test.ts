// A page that is too much work to check is refused.
import { describe, expect, it, vi } from "vitest";
import { nlFormatter } from "../src/i18n/nl.js";
import { createDesignMcpTools } from "../src/mcp/index.js";
import { checkPage, renderPage } from "../src/render/index.js";
import { answered, Conditions, countAnswered, eachSituation, idOf, maybe, type Situation } from "../src/sanitize/conditions.js";
import { TooMuchWork, Work } from "../src/sanitize/work.js";
import { definePageSpec } from "../src/spec/index.js";

const spec = (isolation: "shadow-dom" | "scoped-css" = "shadow-dom") =>
  definePageSpec({ name: "t", isolation, slots: { buy: { protected: true } }, links: { policy: "https-and-anchors" }, media: { images: { validateSrc: () => ({ ok: false }) } } });
const SLOT = '<ap-slot name="buy"></ap-slot>';
const page = (elements: number, rules: string[]) => ({ html: `<h1>Hi</h1>${SLOT}${'<p class="a">Words</p>'.repeat(elements)}`, css: rules.join("") });
const times = (n: number, rule: (i: number) => string) => Array.from({ length: n }, (_, i) => rule(i));
const options = { resolveSlots: () => ({ buy: "<button>Buy</button>" }) };
const codes = (issues: readonly { code: string }[]) => issues.map((e) => e.code);

/** Colours mixed in each other, deeper than anybody writes. */
const mixed = (deep: number) => `${"color-mix(in lab,#fff,".repeat(deep)}#fff${")".repeat(deep)}`;
const MIXED = page(1, [`.a{background:#fff;color:${mixed(40)}}`]);
/** Rules for a state count for every element that they may be for. */
const STATES = page(1_000, times(350, (i) => `.a:not(:hover) ~ p:nth-child(${i + 2}n):hover{opacity:.9}`));

describe("a page that is too complex to check", () => {
  it.each([["colours in colours", MIXED], ["rules for a state", STATES]])("is refused: %s", async (_name, input) => {
    for (const isolation of ["shadow-dom", "scoped-css"] as const) {
      const { ok, errors, warnings } = await checkPage(spec(isolation), input, options);
      expect({ ok, errors: codes(errors), warnings }).toEqual({ ok: false, errors: ["page-too-complex"], warnings: [] });
    }
    expect((await checkPage(spec(), input, { ...options, formatter: nlFormatter })).errors[0]!.message).toMatch(/^Deze pagina is te ingewikkeld/);
  });

  it("still renders when it is live, and leaves room for the site's own CSS", async () => {
    expect((await renderPage(spec(), MIXED, options)).errors).toEqual([]);
    expect((await checkPage(spec(), { ...STATES, css: "" }, { ...options, baseCss: STATES.css })).errors).toEqual([]);
  });

  it("is something else than a large page", async () => {
    const large = page(2_500, [...times(12, (i) => `.a{margin:${i}px;color:#111}`), ...times(300, (i) => `.c${i} p{color:#222;margin:0}`), ".a:hover{color:#000}", "@media (min-width:700px){.a{margin:0}}"]);
    expect(await checkPage(spec(), large, options)).toMatchObject({ ok: true, errors: [] });
  });

  it("is something else than a long text whose rules share a list", async () => {
    const tags = ["p", "a", "strong", "ol", "ul", "li", "ol > li", "ul > li", "hr", "blockquote", "blockquote p", "h1", "h2", "h2 strong", "h3", "h3 strong", "h4", "img", "figure > *", "figcaption", "code", "a code", "h2 code", "pre", "pre code", "table", "thead", "thead th", "tbody tr", "tbody td", "ul > li > p", "hr + *", "h2 + *", "h3 + *", "h4 + *", "ul ul, ol ol", "dl", "dt", "dd", "video"];
    const rules = (size: number) => tags.map((tag, i) => `.prose :where(${tag}):not(:where(.not-prose, .not-prose *)){margin-top:${i}px;font-size:${size}px;line-height:1.6}`).join("");
    const text = {
      html: `<h1>Guide</h1>${SLOT}<div class="prose">${"<h2>Part</h2><p>Words, <strong>more</strong> and <a href=\"https://a.example\">others</a>.</p><p>Words</p><ul><li>One</li><li>Two</li><li>Three</li></ul><h3>Next</h3><p>Words</p>".repeat(200)}</div>`,
      css: `.prose{color:#222;background:#fff}${rules(16)}@media (min-width:640px){${rules(18)}}@media (min-width:1024px){${rules(20)}}`,
    };
    for (const isolation of ["shadow-dom", "scoped-css"] as const) expect(await checkPage(spec(isolation), text, options)).toMatchObject({ ok: true, errors: [] });
  });

  it("is not stored by the design tools", async () => {
    let saved = 0;
    const tools = createDesignMcpTools(spec(), {
      resolveContext: () => ({ ok: true, context: {} }),
      renderOptions: () => options,
      getLive: () => null,
      saveLive: () => { saved++; return { url: "https://a.example/x" }; },
      getPreview: () => null,
      savePreview: () => { saved++; return { id: "p", url: "https://a.example/v" }; },
    });
    for (const key of ["preview", "publish"]) {
      const answer = await tools.find((t) => t.key === key)!.run({ target: "x", ...MIXED }, {});
      expect(JSON.stringify(answer)).toContain("page-too-complex");
    }
    expect(saved).toBe(0);
  });
});

/** How many steps the checks count for this page. There is no clock in these tests. */
async function stepsOf(input: { html: string; css: string }, drawn = options) {
  const spend = vi.spyOn(Work.prototype, "spend");
  const { ok, errors, warnings } = await checkPage(spec(), input, drawn);
  const steps = spend.mock.calls.reduce((sum, [n]) => sum + n, 0);
  spend.mockRestore();
  return { ok, errors: codes(errors), warnings, steps };
}

/** How many words of memory the checks count at the same time for this page, at most. There is no measuring of memory in these tests. */
async function keptOf(input: { html: string; css: string }) {
  const { keep, keepForAll, drop, apart } = Work.prototype;
  let [now, lasting, most] = [0, 0, 0];
  const add = (words: number) => { most = Math.max(most, (now += words)); };
  const spies = [
    vi.spyOn(Work.prototype, "keep").mockImplementation(function (this: Work, words) { add(words); keep.call(this, words); }),
    vi.spyOn(Work.prototype, "keepForAll").mockImplementation(function (this: Work, words) { lasting += words; keepForAll.call(this, words); }),
    vi.spyOn(Work.prototype, "drop").mockImplementation(function (this: Work, words) { now -= words; drop.call(this, words); }),
    vi.spyOn(Work.prototype, "apart").mockImplementation(function <T>(this: Work, look: () => T): T {
      const before = [now, lasting] as const;
      const out = apart.call(this, look) as T;
      now = before[0] + lasting - before[1];
      return out;
    }),
  ];
  const { errors } = await checkPage(spec(), input, options);
  for (const spy of spies) spy.mockRestore();
  return { errors: codes(errors), most };
}

describe("what a check keeps", () => {
  it("has a limit for all of it together, and what is not kept any more does not count", () => {
    const work = new Work(10, 100);
    const site = work.forSite();
    site.spend(1e9);
    for (let i = 0; i < 9; i++) work.apart(() => { work.keep(50); site.keep(40); });
    work.apart(() => { work.keep(50); work.keepForAll(20); });
    work.keep(60);
    work.drop(30);
    work.keep(50);
    expect(() => site.keep(1)).toThrow(TooMuchWork);
    expect(() => new Work(10).keep(1e12)).not.toThrow();
  });

  it("ends the check of a page like too many steps do", async () => {
    const keep = vi.spyOn(Work.prototype, "keep").mockImplementation(() => { throw new TooMuchWork(); });
    const { errors } = await checkPage(spec(), page(1, []), options);
    keep.mockRestore();
    expect(codes(errors)).toEqual(["page-too-complex"]);
  });

  it("is one list of rules for elements that have the same ones", async () => {
    const shared = (rules: number, parts: number) => keptOf({
      html: `<h1>Hi</h1>${"<i></i>".repeat(200)}<b>${SLOT.repeat(parts)}</b>`,
      css: times(rules, (i) => `${times(20, (k) => `b:not(.a${i}-${k})`).join()}{opacity:1}`).join(""),
    });
    const [few, rules, parts, both] = [await shared(5, 5), await shared(40, 5), await shared(5, 60), await shared(40, 60)];
    expect(both.errors).toEqual([]);
    // More of the one and more of the other add up. They do not multiply.
    expect(both.most).toBeLessThan(1.1 * (rules.most + parts.most - few.most));
  });

  it("leaves out weaker selectors of the same rule only", async () => {
    const hidden = async (css: string) => codes((await checkPage(spec(), { html: `<h1>Hi</h1><div class="a b">${SLOT}</div>`, css }, options)).errors);
    for (const css of [".a{transform:scale(0)}.x .b,.a{margin:0}", ".a.b{margin:0}.x .a.b,.a{height:0;overflow:hidden}", ".a{transform:scale(0)}.a,.a.b,.b{margin:0}", ".x .a,.a.b,.a{transform:scale(0)}.a{transform:none}"]) expect(await hidden(css)).toEqual(["protected-slot-hidden"]);
    expect(await hidden(".x .a,.a.b{transform:none}.b,.a{transform:scale(0)}")).toEqual([]);
  });

  it("does not take one height of the screen for another in a container", async () => {
    const { errors } = await checkPage(spec(), {
      html: `<div class="b"><div class="b">${SLOT}</div></div>`,
      css: "@media (orientation:portrait){*{container-type:inline-size}}*{left:-191vw}@container (min-height:500px){div{max-width:-100cqw}}@media (max-height:450px){@container b (min-width:200px){div{margin-top:calc(9vw - 84cqw)}}}* .b{padding:63dvh}",
    }, options);
    expect(codes(errors)).toEqual(["protected-slot-hidden"]);
    // In every one of them, so not "in some states".
    expect(errors[0]!.message).not.toContain("some");
  });

  it("is a small part of the limit for a long page with many rules", async () => {
    const { errors, most } = await keptOf(page(1_500, [...times(300, (i) => `.c${i} p,.a:nth-child(${i + 2}){color:#222;margin:0}`), "@media (min-width:700px){.a{margin:0}}"]));
    expect(errors).toEqual([]);
    expect(most).toBeLessThan(4_500_000 / 5);
  });
});

describe("the work of a check", () => {
  it("ends with an error when there is too much of it, and not before", () => {
    const work = new Work(10);
    work.spend(10);
    expect(() => work.spend(1)).toThrow(TooMuchWork);
    expect(() => new Work().spend(1e12)).not.toThrow();
  });

  it("does not write out grid columns that repeat", async () => {
    const columns = (times: number) => stepsOf({ html: `${SLOT}<div class="g">Words</div>`, css: `.g{display:grid;grid-template-columns:repeat(${times},${"9px ".repeat(50)})}` });
    const [few, many] = [await columns(1), await columns(1_000)];
    expect(many.steps).toBeLessThan(few.steps + 10);
    expect([few, many].map((r) => r.warnings.map((w) => w.message.match(/at least (\d+)px/)?.[1]))).toEqual([["450"], ["450000"]]);
  });

  it("counts em in grid columns by the size of the text", async () => {
    const { warnings } = await stepsOf({ html: `${SLOT}<div class="g">Words</div>`, css: ".g{display:grid;font-size:20px;grid-template-columns:repeat(3,minmax(10em,1fr)) 2rem}" });
    expect(warnings[0]!.message).toContain("at least 632px");
  });

  it("grows with the page and not faster, with elements that lie near text", async () => {
    const near = (n: number) => stepsOf({ html: SLOT + "<div>".repeat(30) + "<i></i>".repeat(n) + "<b>a</b>".repeat(n) + "</div>".repeat(30), css: "i{position:absolute;background:#fff}" });
    const [small, large] = [await near(200), await near(800)];
    expect(large).toMatchObject({ ok: true, errors: [] });
    expect(large.steps).toBeLessThan(5 * small.steps);
  });

  it("fills in a variable once for all elements that share it", async () => {
    const filled = (n: number) => stepsOf({ html: `<div class="d">${SLOT}${"<b>a</b>".repeat(n)}</div>`, css: `.d{--a:var(--b)var(--b);--b:var(--c)var(--c);--c:${"x ".repeat(100)}}b{color:var(--a);width:var(--a)}` });
    const [one, all] = [await filled(1), await filled(400)];
    expect(all).toMatchObject({ ok: true, errors: [] });
    expect(all.steps - one.steps).toBeLessThan(400 * 15);
  });

  it("reads the colours that variables can make once for all protected parts", async () => {
    const parts = (n: number) => stepsOf({ html: `<div class="d">${SLOT.repeat(n)}</div>`, css: `${times(60, (i) => `.n${i}{--a:#${100 + i};--b:#${300 + i}}`).join("")}.d{color:light-dark(var(--a),var(--b));background:#fff}` });
    const [one, all] = [await parts(1), await parts(300)];
    expect(all.errors).toEqual([]);
    expect(all.steps).toBeLessThan(3 * one.steps);
  });

  it("counts every class that a selector asks for, once for all that it is compared with", async () => {
    const names = [..."abcdefghijklmno"];
    const asked = (many: number, of: string) => stepsOf({
      html: `${SLOT}${`<b class="${names.join(" ")}">Words</b>`.repeat(150)}`,
      css: `b{display:none;opacity:0;visibility:hidden;font-size:0}@media (min-width:9px){${times(100, (i) => `.${[...names.slice(i % 9), ...names].slice(0, many).join(".")}${of}{display:block;opacity:1;visibility:visible;font-size:16px;order:${i}}`).join("")}}`,
    });
    // Without a class that nothing on the page has, every one of these is compared with every element.
    for (const [of, least, most] of [[".z", 100, 1_000], ["", 100 * 150 * 0.3, 100 * 150 * 9]] as const) {
      const [few, many] = [await asked(1, of), await asked(9, of)];
      expect(many.errors).toEqual(few.errors);
      expect(many.steps, of).toBeGreaterThan(few.steps + least);
      expect(many.steps, of).toBeLessThan(few.steps + most);
    }
  });

  it("makes a condition once, however many elements it is for", () => {
    const work = new Work(1_000);
    const conditions = new Conditions(work);
    const [a, b, c] = [maybe("a"), maybe("b"), maybe("c")];
    const both = conditions.all(a, conditions.any(b, c), true);
    const spend = vi.spyOn(work, "spend");
    expect(conditions.all(a, conditions.any(false, b, c))).toBe(both);
    expect(conditions.askedOf("box", both)).toBe(conditions.askedOf("box", both));
    expect(conditions.not(conditions.not(both))).toBe(conditions.not(conditions.not(both)));
    expect(conditions.askedOf("box", both)).not.toBe(both);
    expect([conditions.all(), conditions.any(), conditions.all(a, false), conditions.any(b, true), conditions.all(true, a)]).toEqual([true, false, false, true, a]);
    expect(idOf(conditions.any(a, conditions.any(b, a)))).toBe(idOf(conditions.any(a, b)));
    expect(spend.mock.calls.reduce((sum, [n]) => sum + n, 0)).toBeLessThan(40);
  });

  it("counts the selectors inside :is() and :not()", async () => {
    const list = (i: number) => times(19, (j) => `b:not(.a${i}-${j}) b`).join();
    expect(await stepsOf({ html: SLOT + "<b>a</b>".repeat(2_500), css: times(30, (i) => `:is(${list(i)}) b{color:red}`).join("") })).toMatchObject({ ok: false, errors: ["page-too-complex"] });
  });

  it.each([["twice", (i: number) => `var(--v${i + 1})var(--v${i + 1})`], ["twice with a fallback", (i: number) => `var(--v${i + 1},)var(--v${i + 1},)`]])("works out a variable once that others use %s", async (_name, uses) => {
    const line = (n: number) => stepsOf({ html: `<div class="d">${SLOT}</div>`, css: `.d{${times(n, (i) => `--v${i}:${uses(i)};`).join("")}--v${n}: ;width:var(--v0)}` });
    const [short, longer] = [await line(4), await line(8)];
    expect(longer).toMatchObject({ ok: true, errors: [] });
    expect(longer.steps).toBeLessThan(2 * short.steps);
  });

  it("gives variables in a circle no value", async () => {
    const shown = async (css: string) => codes((await checkPage(spec(), { html: `<div class="d">${SLOT}</div>`, css }, options)).errors);
    const circle = (n: number) => `.d{${times(n, (i) => `--v${i}:${times(n, (j) => (i === j ? "" : `var(--v${j},0)`)).join("")};`).join("")}opacity:var(--v0)}`;
    expect(await shown(circle(3))).toEqual([]);
    const steps = async (n: number) => (await stepsOf({ html: `<div class="d">${SLOT}</div>`, css: circle(n) })).steps;
    expect(await steps(5)).toBeLessThan(2 * (await steps(3)));
    expect(await shown(".d{--a:var(--b,0);--b:var(--a,0);opacity:var(--a)}")).toEqual([]);
    // Outside the circle a fallback counts.
    expect(await shown(".d{--a:var(--b);--b:var(--a);--c:var(--a,0);opacity:var(--c)}")).toEqual(["protected-slot-hidden"]);
  });

  /** An ordinary product page of 59 elements, its root included, that reacts to eleven kinds of screen and in twelve ways to its visitor. */
  const product = () => {
    const screens = ["min-width:480px", "min-width:768px", "min-width:1024px", "prefers-color-scheme:dark", "prefers-contrast:more", "hover:none", "orientation:landscape", "prefers-reduced-motion:reduce", "min-width:1280px", "max-width:380px", "min-height:700px"];
    const card = (i: number) => `<article class="card"><i class="ov"></i><i class="rib"></i><img src="a.png" alt="A" width="40" height="30"><div class="t"><h3>Card</h3><p>Words</p>${i < 4 ? SLOT : ""}</div></article>`;
    return {
      html: `<div class="w"><header class="hero"><details><summary>Menu</summary><p>Words</p></details><i class="bl"></i><i class="bl b2"></i><div class="in"><h1>Title</h1><p>Words</p>${SLOT}</div></header><section class="grid">${times(6, card).join("")}</section></div>`,
      css:
        ".w{color:#111827;background:#ffffff}.hero{position:relative;padding:60px;overflow:hidden}.bl{position:absolute;width:200px;height:200px;left:0;top:0;border-radius:50%;background:#c7d2fe;opacity:.4}.b2{left:60%}.in{position:relative;z-index:1}" +
        ".card{position:relative;padding:24px;overflow:hidden}.ov{position:absolute;inset:0;background:#eef2ff;opacity:.5}.rib{position:absolute;top:0;left:0;width:60px;height:20px;background:#fef3c7}.t{position:relative;z-index:2}" +
        ".card:hover .ov{opacity:.7}.card:focus-within .rib{top:4px}.hero:hover .bl{transform:scale(1.1)}details[open]~.bl{opacity:.2}.hero+.grid .rib{left:4px}.card:first-child .ov{opacity:.4}.card:nth-child(even) .rib{background:#fde68a}.card:has(img) .ov{opacity:.3}" +
        ".grid:hover .ov{opacity:.5}.in:hover{z-index:2}.hero:focus-within .in{z-index:3}.w:hover .bl{opacity:.3}" +
        screens.map((s, i) => `@media (${s}){.hero{padding:${62 + i}px}.bl{width:${200 + i * 9}px}.card{padding:${25 + i}px}.rib{width:${60 + i}px}}`).join(""),
    };
  };

  it("keeps an ordinary page with many screens and states far below the limit", async () => {
    const roomy = definePageSpec({ name: "t", isolation: "shadow-dom", css: { allowHas: true }, slots: { buy: { protected: true } }, links: { policy: "https-and-anchors" }, media: { images: { validateSrc: (src) => ({ ok: true, resolvedSrc: `/${src}` }) } } });
    const page = product();
    expect(page.html.match(/<[a-z]/g)).toHaveLength(58);
    const spend = vi.spyOn(Work.prototype, "spend");
    const { ok, errors } = await checkPage(roomy, page, options);
    const steps = spend.mock.calls.reduce((sum, [n]) => sum + n, 0);
    spend.mockRestore();
    expect({ ok, errors }).toEqual({ ok: true, errors: [] });
    expect(steps).toBeLessThan(800_000 / 2);
  });

  it("leaves out only what later rules set again completely", async () => {
    const hidden = async (css: string) => codes((await checkPage(spec(), { html: `<div class="d"><div class="e">${SLOT}</div></div>`, css }, options)).errors);
    const FAR = "@media (min-width:600px){.d{margin-left:-2000px}}";
    expect(await hidden(FAR)).toEqual(["protected-slot-hidden"]);
    expect(await hidden(`${FAR}@media (min-width:500px){.d{margin:0}}`)).toEqual([]);
    expect(await hidden(`${FAR}@media (min-width:700px){.d{margin:0}}`)).toEqual(["protected-slot-hidden"]);
    expect(await hidden(`${FAR}@media (min-width:500px){.d{margin-top:0;margin-right:0}}`)).toEqual(["protected-slot-hidden"]);
    expect(await hidden(`${FAR}@media (min-width:500px){.d{margin:revert-layer}}`)).toEqual(["protected-slot-hidden"]);
    const over = (rest: string) => hidden(`.d{position:relative}.d::after{content:"";position:absolute}@media (min-width:600px){.d::after{inset:0;z-index:9;background:#fff}}${rest}`);
    expect(await over("")).toEqual(["protected-slot-covered"]);
    expect(await over("@media (min-width:500px){.d::after{inset:0;z-index:-1;background:#fff}}")).toEqual([]);
    expect(await over("@media (min-width:500px){.d::after{inset:0;background:#fff}}")).toEqual(["protected-slot-covered"]);
  });

  it("asks a container once which one is around it", async () => {
    const css = "@container (min-width:1px){@container (min-width:2px){div{container-type:inline-size}}}";
    const inside = (deep: number) => stepsOf({ html: `${"<div>".repeat(deep)}${SLOT}${"</div>".repeat(deep)}`, css });
    const [few, more] = [await inside(5), await inside(10)];
    expect(more).toMatchObject({ ok: true, errors: [] });
    expect(more.steps).toBeLessThan(4 * few.steps);
  });

  const judged = async (html: string, css: string) => { const { ok, errors } = await checkPage(spec(), { html, css }, options); return { ok, errors: codes(errors) }; };
  const TOO_COMPLEX = { ok: false, errors: ["page-too-complex"] };
  const row = (n: number, last: string) => `${times(n, (i) => `--v${i}:var(--v${i + 1});`).join("")}--v${n}:${last};`;

  /** For nine kinds of screen another property, so that every combination of them is something else. */
  const apart = (sum: number) =>
    ["min-width:480px", "min-width:900px", "prefers-contrast:more", "hover:none", "orientation:landscape", "prefers-reduced-motion:reduce", "min-height:700px", "any-pointer:coarse", "prefers-color-scheme:dark"]
      .map((screen, i) => `@media (${screen}){.d{${["padding", "margin"][i % 2]}-${["top", "right", "bottom", "left"][(i >> 1) % 4]}${i === 8 ? ":1px;text-indent" : ""}:calc(${"0px + ".repeat(sum)}${i}px)}}`).join("");

  it("counts a page with few rules by how often they are worked out", async () => {
    const nested = (deep: number) => stepsOf({ html: `${'<div class="d">'.repeat(deep)}${SLOT}${"</div>".repeat(deep)}`, css: apart(10) });
    const [one, four] = [await nested(1), await nested(4)];
    expect([one.errors, four.errors]).toEqual([[], []]);
    expect(four.steps).toBeGreaterThan(2.5 * one.steps);
  });

  /** For a part whose colours can be different things: with the theme, with what the site has around the page, and in older browsers. */
  const colourful = (rest: string) => `.x{-webkit-backdrop-filter:blur(1px)}b~div{color:#111}b~*{opacity:.99}b+div{z-index:1}.d{color-scheme:light dark;color:light-dark(#111,#eee);background:light-dark(#fff,#111)}${rest}`;

  it("reads the rules for a protected part once, whatever else is on the page", async () => {
    const roomy = definePageSpec({ name: "t", isolation: "shadow-dom", slots: { buy: { protected: true, protectedClasses: ["buy"], styleHooks: [".buy"] } }, links: { policy: "https-and-anchors" }, media: { images: { validateSrc: () => ({ ok: false }) } } });
    const part = async (variables: number, rules: number) => {
      const [spend, set] = [vi.spyOn(Work.prototype, "spend"), vi.spyOn(Map.prototype, "set")];
      const { errors } = await checkPage(roomy, { html: `<b></b><div class="d">${SLOT}</div>`, css: colourful(`.buy{${times(variables, (i) => `--v${i}:1;`).join("")}}${times(rules, (i) => `${times(20, () => ".buy").join()}{color:#${100 + i}}`).join("")}`) }, { resolveSlots: () => ({ buy: '<button class="buy">Buy</button>' }), baseCss: ".buy{background:#fff}" });
      const steps = spend.mock.calls.reduce((sum, [n]) => sum + n, 0);
      const written = set.mock.calls.length;
      spend.mockRestore();
      set.mockRestore();
      return { errors, steps, written };
    };
    const [plain, variables, rules, both] = [await part(1, 1), await part(60, 1), await part(1, 10), await part(60, 10)];
    expect([plain, variables, rules, both].map((r) => r.errors)).toEqual([[], [], [], []]);
    // What the two cost is added up, not multiplied.
    for (const of of ["steps", "written"] as const) expect(both[of] - plain[of]).toBeLessThan(1.5 * (variables[of] - plain[of] + rules[of] - plain[of]));
    expect(both.steps).toBeGreaterThan(plain.steps + 50);
  });

  it("reads a filter once, for all elements and colours that it is for", async () => {
    const filters = (deep: number, long: number) => stepsOf({ html: `<b></b><div class="d">${'<div class="f">'.repeat(deep)}${SLOT}${"</div>".repeat(deep)}</div>`, css: colourful(`.f{backdrop-filter:${"invert(1) invert(1) ".repeat(long)}}`) });
    const [plain, deep, long, both] = [await filters(1, 1), await filters(12, 1), await filters(1, 20), await filters(12, 20)];
    expect([plain, deep, long, both].map((r) => r.errors)).toEqual([[], [], [], []]);
    expect(both.steps - plain.steps).toBeLessThan(1.5 * (deep.steps - plain.steps + long.steps - plain.steps));
    // A longer one does count for more.
    expect(long.steps).toBeGreaterThan(plain.steps + 100);
  });

  it.each([
    ["opacity:1;transform:none"], ["opacity:1;transform:none;max-height:none"], ["transform:translateY(-2px);z-index:2;position:relative"],
  ])("keeps a landing page with a switch and [data-open]{%s} far below the limit", async (style) => {
    const plan = (i: number) => `<div class="plan">${i === 1 ? '<b class="rib">Best</b>' : ""}<h3>Plan</h3><p>Words</p><ul>${"<li>One</li>".repeat(5)}</ul>${SLOT}</div>`;
    const { ok, errors, steps } = await stepsOf({
      html: `<div class="w"><h1>Hi</h1><button data-b-switch="#prices">Per year</button><section class="plans" id="prices">${times(3, plan).join("")}</section></div>`,
      css: `.w{color:#111;background:#fff}.plans{display:grid;gap:16px}.plan{position:relative;padding:20px;border:1px solid #ddd}[data-open]{${style}}${times(8, (i) => `@media (min-width:${360 + i * 150}px){.plan{padding:${21 + i}px}.plans{gap:${17 + i}px}}`).join("")}@media (prefers-contrast:more){.plan{border-width:2px}}`,
    }, { resolveSlots: () => ({ buy: '<div class="v"><form class="f"><button class="b"><span>Buy</span><span>9</span></button></form></div>' }) });
    expect({ ok, errors }).toEqual({ ok: true, errors: [] });
    expect(steps).toBeLessThan(800_000 / 5);
  });

  it("works out a grid of cards that are the same once", async () => {
    const cards = (n: number, columns: string) => stepsOf({ html: `<div class="g">${`<div class="c"><h3>Card</h3>${SLOT}</div>`.repeat(n)}</div>`, css: `.g{display:grid;grid-template-columns:${columns}}.c{padding:12px}.c:hover{transform:translateY(-3px)}${times(8, (i) => `@media (min-width:${360 + i * 150}px){.c{padding:${13 + i}px}}`).join("")}` });
    const [few, many] = [await cards(5, "repeat(3,1fr)"), await cards(80, "repeat(3,1fr)")];
    expect(many.errors).toEqual([]);
    expect(many.steps - few.steps).toBeLessThan(75 * 400);
    // In which column a card stands does make a difference when one of them has no room.
    expect((await cards(6, "1fr 0px 1fr")).errors).toEqual([]);
    const shut = (columns: string) => stepsOf({ html: `<div class="g">${`<div class="c">${SLOT}</div>`.repeat(3)}</div>`, css: `.g{display:grid;grid-template-columns:${columns}}.c{overflow:hidden}` });
    expect((await shut("1fr 1fr 1fr")).errors).toEqual([]);
    expect((await shut("1fr 0px 1fr")).errors).toEqual(["protected-slot-hidden"]);
  });

  it("sees what a state hides, also when others come to the same", async () => {
    const seen = async (css: string) => (await stepsOf({ html: `<button data-b-switch="#m">Menu</button><div class="a" id="m"><div class="b">${SLOT}</div></div>`, css })).errors;
    const same = "[data-open]{opacity:1;transform:none;position:relative}[data-state]{display:block;visibility:visible}";
    expect(await seen(same)).toEqual([]);
    for (const css of ["[data-open]{opacity:.1}", "[data-open]{transform:translateX(-3000px)}", ".a{margin-top:-600px;top:-600px}[data-open]{transform:none;position:relative}", ".a{visibility:hidden}[data-open]{visibility:visible}", "[data-state] .b{position:absolute;left:-3000px}", ".a{overflow:hidden;max-height:0}[data-open]{max-height:none}"]) {
      expect(await seen(`${same}${css}`), css).toEqual(["protected-slot-hidden"]);
      expect(await seen(`${css}`), css).toEqual(["protected-slot-hidden"]);
    }
  });

  it("lets a page through on which every element has a class and a colour of its own", async () => {
    const { ok, errors, steps } = await stepsOf({ html: `${SLOT}${times(800, (i) => `<b class="w${i}">a</b>`).join("")}`, css: times(40, (i) => `${times(20, (j) => `.w${i * 20 + j}`).join()}{color:#1${10 + (i % 80)}}`).join("") });
    expect({ ok, errors }).toEqual({ ok: true, errors: [] });
    expect(steps).toBeLessThan(800_000 / 11);
  });

  it.each([
    ["snow", 315, (i: number) => `left:${(i * 37) % 100}%;top:${(i * 53) % 100}%;width:${2 + (i % 4)}px;height:${2 + (i % 4)}px;opacity:.${3 + (i % 6)}`],
    ["a drawing", 480, (i: number) => `background:#${100 + i}`],
  ])("keeps %s of parts that each have their own place below half of the limit", async (_name, parts, style) => {
    const { ok, errors, steps } = await stepsOf({ html: `<div class="sky">${"<i></i>".repeat(parts)}</div><h1>Hi</h1>${SLOT}`, css: `.sky{position:relative;height:300px;overflow:hidden}.sky i{position:absolute}${times(parts, (i) => `.sky i:nth-child(${i + 1}){${style(i)}}`).join("")}` });
    expect({ ok, errors }).toEqual({ ok: true, errors: [] });
    expect(steps).toBeLessThan(800_000 / 2);
  });

  it("keeps a drawing of pixels far below the limit", async () => {
    const side = 32;
    const cells = (rule: number) => times(20, (i) => `.px i:nth-child(${1 + ((rule * 20 + i) * 37) % (side * side)})`).join();
    const { ok, errors, steps } = await stepsOf({
      html: `<h1>Hi</h1>${SLOT}<div class="px">${"<i></i>".repeat(side * side)}</div>`,
      css: `.px{display:grid;grid-template-columns:repeat(${side},8px)}.px i{height:8px}${times(35, (i) => `${cells(i)}{background:#${100 + i}}`).join("")}`,
    });
    expect({ ok, errors }).toEqual({ ok: true, errors: [] });
    expect(steps).toBeLessThan(800_000 / 5);
  });

  /** Rules for the width and height of the screen and of a container around the page. */
  const sizes = (counts: readonly number[], extra = "") => ({
    html: `<div class="c">${SLOT}</div>`,
    css: ["@media (min-width:", "@media (min-height:", "@container (min-width:", "@container (min-height:"].map((ask, k) => times(counts[k] ?? 0, (i) => `${ask}${300 + 40 * i}px){.c{margin:${i}px}}`).join("")).join("") + extra,
  });

  it("lets a small page pass that answers to many sizes of the screen and of a container", async () => {
    for (const counts of [[8, 3, 6], [10, 10, 3, 3]]) {
      const { ok, errors, steps } = await stepsOf(sizes(counts));
      expect({ ok, errors }).toEqual({ ok: true, errors: [] });
      expect(steps).toBeLessThan(800_000 / 2);
    }
    // Lengths that are counted from those sizes make every one of them something else.
    expect(await stepsOf(sizes([10, 10, 3, 3], ".c{padding:1vh 1cqh}"))).toMatchObject({ ok: false, errors: ["protected-slot-conditions"] });
  });

  it("sees what a height or a container hides", async () => {
    const hidden = async (css: string) => (await stepsOf(sizes([3, 3, 3], css))).errors;
    for (const ask of ["@media (max-height:350px)", "@media (min-height:2000px)", "@container (max-width:310px)", "@container (min-width:900px)", "@media (min-width:900px){@container (max-width:310px)"]) {
      expect(await hidden(`${ask}{.c{display:none}}${ask.includes("{") ? "}" : ""}`)).toEqual(["protected-slot-hidden"]);
    }
    expect(await hidden("@media (max-width:500px){@container (min-width:900px){.c{display:none}}}")).toEqual([]);
    expect(await hidden(".c{overflow:hidden;height:calc(100vh - 700px)}@media (min-height:900px){.c{padding:0}}")).toEqual(["protected-slot-hidden"]);
  });

  it("knows how many situations there are before it makes them", () => {
    const asked = [["height", { answers: [300, 500, 700] }], ["a width", { answers: [100, 400, 900] }], ["a hover", { answers: ["yes", "no"] }]] as unknown as Parameters<typeof eachSituation>[0];
    for (const width of [200, 600, 1_000]) {
      const start: Situation = new Map([["width", width]]);
      const made = asked.reduce<Situation[]>((list, [about, { answers }]) => list.flatMap((s) => answered(s, about, answers)), [start]);
      expect(countAnswered(start, asked)).toBe(made.length);
    }
    const seen: string[] = [];
    let now = "";
    eachSituation([["width", { answers: [200, 1_000] }], ...asked] as unknown as typeof asked, (s) => { now = [...s.values()].join(); }, () => seen.push(now));
    expect(new Set(seen).size).toBe(seen.length);
    expect(seen).toHaveLength(3 * 2 + 3 * 3 * 2);
  });

  it("counts what the site draws, for every time that it draws it", async () => {
    const slots = (n: number) => stepsOf({ html: SLOT.repeat(n), css: "" });
    const [some, many] = [await slots(100), await slots(400)];
    expect(many.steps).toBeGreaterThan(3 * some.steps);
    expect(many.steps).toBeGreaterThan(400 * 5);
  });

  /** A landing page with eight widths, a dark theme in variables, and what visitors ask of their computer. */
  const landing = (extra: string) => ({
    html: `<div class="page"><section class="hero"><i class="glow"></i><h1>Hi</h1><p class="lead">Words</p>${SLOT}</section>${times(3, (i) => `<div class="plan">${i ? "" : '<b class="rib">Best</b>'}<p>Words</p></div>`).join("")}</div>`,
    css: `.page{--bg:#fff;--ink:#111;--line:#ddd;background:var(--bg);color:var(--ink)}.hero{position:relative;padding:50px;border:1px solid var(--line)}.glow{position:absolute;top:0;width:9px;height:9px;animation:in 1s}.plan{position:relative;border:1px solid var(--line)}@keyframes in{from{opacity:0}}${times(8, (i) => `@media (min-width:${360 + i * 150}px){.hero{padding:${60 + i}px}.plan{padding:${9 + i}px}}`).join("")}${extra}`,
  });

  it("does not count conditions that make no difference to a protected part", async () => {
    const [plain, all] = [await stepsOf(landing("")), await stepsOf(landing("@media (prefers-color-scheme:dark){.page{--bg:#111;--ink:#fff;--line:#333}}@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none;transition:none}}.plan:nth-child(odd):hover{z-index:1}"))];
    expect(all.errors).toEqual([]);
    expect(all.steps).toBeLessThan(1.5 * plain.steps);
    // One that does make a difference is still seen.
    expect((await stepsOf(landing("@media (prefers-reduced-motion:reduce){.hero{opacity:0}}"))).errors).toEqual(["protected-slot-hidden"]);
    expect((await stepsOf(landing("@media (prefers-color-scheme:dark){.page{--line:none}.hero{height:var(--line,0);max-height:0;overflow:hidden;padding:0}}"))).errors).toEqual(["protected-slot-hidden"]);
  });

  /** Themes on a bare attribute, which can stand on every element around a part, with colours in variables that a border uses too. */
  const themed = async (lines: readonly string[]) => {
    const spend = vi.spyOn(Work.prototype, "spend");
    const css = lines.map((line, i) => `[data-theme="t${i}"]{--bg:#${i}00;--line:${line}}`).join("");
    const attributes = definePageSpec({ name: "t", isolation: "shadow-dom", css: { attributeSelectorNames: /^data-/ }, slots: { buy: { protected: true } }, links: { policy: "https-and-anchors" }, media: { images: { validateSrc: () => ({ ok: false }) } } });
    const { errors } = await checkPage(attributes, landing(css), options);
    const steps = spend.mock.calls.reduce((sum, [n]) => sum + n, 0);
    spend.mockRestore();
    return { errors: codes(errors), steps };
  };

  it("does not count which colour a theme gives a variable, however it is written", async () => {
    const plain = await themed([]);
    for (const colours of [["#eee", "#333", "#987"], ["hsl(10 20% 80%)", "rgb(9 9 9 / .5)", "oklch(.7 .1 200)"], ["red", "currentColor", "color-mix(in srgb,#123 40%,#fff)"]]) {
      const { errors, steps } = await themed(colours);
      expect(errors).toEqual([]);
      expect(steps).toBeLessThan(2 * plain.steps);
    }
  });

  it("still sees a variable that hides a protected part on one size of the screen", async () => {
    const hides = async (last: string, rest: string) =>
      (await judged(`<div class="page"><section class="hero">${SLOT}</section></div>`, `.page{--line:hsl(10 20% 80%)}@media (min-width:900px){.page{--line:${last}}}${rest}`)).errors;
    expect(await hides("0", ".hero{opacity:var(--line)}")).toEqual(["protected-slot-hidden"]);
    expect(await hides("1", ".hero{opacity:var(--line)}")).toEqual([]);
    // The name of a colour can be that of an animation too.
    const fades = "@keyframes red{to{opacity:0}}.hero{animation:var(--line) 1s forwards}";
    expect(await hides("red", fades)).toEqual(["protected-slot-hidden"]);
    expect(await hides("navy", fades)).toEqual([]);
  });

  it("tells selectors apart that start with the same part", async () => {
    const seen = async (css: string) => (await checkPage(spec(), { html: `<h1>Hi</h1>${SLOT}<div class="a"><p class="b">In</p></div><p class="b">Next</p>`, css }, options)).warnings.filter((w) => w.code === "text-hidden").length;
    expect(await seen(".a .b{display:none}")).toBe(1);
    expect(await seen(".a~.b{display:none}")).toBe(1);
    expect(await seen(".a .b{display:none}.a~.b{display:none}.a>.b{display:none}")).toBe(2);
    // The same element is before one part and around the other.
    const parts = (css: string) => judged(`<div class="a"></div><div class="c"><div class="y">${SLOT}</div></div><div class="x">${SLOT}</div>`, css);
    expect((await parts(".a:not(:hover) .y{opacity:.9}.a:not(:hover)~.x{display:none}")).errors).toEqual(["protected-slot-hidden"]);
    expect(await parts(".a:not(:hover)~.x{opacity:.9}.a:not(:hover) .y{display:none}")).toEqual({ ok: true, errors: [] });
  });

  it("counts values by their length", async () => {
    const wide = (sum: number) => stepsOf({ html: `<div class="d">${SLOT}</div>`, css: apart(sum) });
    const [short, long] = [await wide(1), await wide(150)];
    expect(short).toMatchObject({ ok: true, errors: [] });
    expect(long.steps).toBeGreaterThan(1.25 * short.steps);
  });

  it("counts little for rules that nothing on the page uses", async () => {
    const roomy = definePageSpec({ name: "t", isolation: "shadow-dom", css: { maxRules: 3_000 }, slots: { buy: { protected: true } }, links: { policy: "https-and-anchors" }, media: { images: { validateSrc: () => ({ ok: false }) } } });
    const input = { html: SLOT + '<p class="a">Words</p>'.repeat(2_900), css: times(2_500, (i) => `.c${i}{margin:0}`).join("") };
    expect(await checkPage(roomy, input, options)).toMatchObject({ ok: true, errors: [] });
  });

  it("works out a long value", async () => {
    const hidden = (value: string) => judged(`<div class="d">${SLOT}</div>`, `.d{--a:${value};opacity:var(--a)}`);
    expect((await hidden("0")).errors).toEqual(["protected-slot-hidden"]);
    expect((await hidden(`calc(${"0 + ".repeat(1_000)}0)`)).ok).toBe(false);
  });

  it("works out mixed colours and variables", async () => {
    const link = (css: string) => judged(`${SLOT}<p class="p"><a href="https://a.example">Go</a></p>`, `.p{background:#fff}${css}`);
    expect(await link(".p a{color:#111}")).toEqual({ ok: true, errors: [] });
    for (const css of [".p a{color:#fff}", `.p a{color:${mixed(20)}}`, `.p{${row(40, "#fff")}}.p a{color:var(--v0)}`]) expect((await link(css)).errors).toEqual(["contrast-unreadable"]);
    for (const css of [`.p a{color:${mixed(40)}}`, `.p{${row(700, "#fff")}}.p a{color:var(--v0)}`]) expect(await link(css)).toEqual(TOO_COMPLEX);
  });

  it("reads a scale of colours in which each step is mixed from the one before", async () => {
    const scale = (deep: number, to: string) => `.p{--s0:#fff;${times(deep, (i) => `--s${i + 1}:color-mix(in srgb,var(--s${i}) 50%,${to});`).join("")}`;
    for (const deep of [2, 9, 20]) {
      const link = async (to: string) => (await judged(`${SLOT}<p class="p"><a href="https://a.example">Go</a></p>`, `${scale(deep, to)}}.p a{color:#fff;background:var(--s${deep})}`)).errors;
      expect(await link("#fff")).toEqual(["contrast-unreadable"]);
      if (deep > 2) expect(await link("#0b1f4d")).toEqual([]);
      const part = async (to: string) => (await judged(`<div class="p">${SLOT}</div>`, `${scale(deep, to)}color:#fff;background:var(--s${deep})}`)).ok;
      expect(await part("#fff")).toBe(false);
      if (deep > 2) expect(await part("#0b1f4d")).toBe(true);
    }
  });

  it("judges what lies under a background that is far away and cannot be worked out", async () => {
    const link = async (links: number, end: string, under: string) => (await judged(`${SLOT}<p class="p"><a href="https://a.example">Go</a></p>`, `.p{background:${under};${row(links, end)}}.p a{color:#fff;background:var(--v0)}`)).errors;
    for (const end of ["rgb(calc(200 + 55) 255 255)", "linear-gradient(#fff,#fff)"]) {
      expect(await link(20, end, "#fff")).toEqual(["contrast-unreadable"]);
      expect(await link(20, end, "#123")).toEqual([]);
    }
    expect(await link(20, "#123", "#fff")).toEqual([]);
  });

  it("lets a colour that is made of itself pass, as browsers do not use it", async () => {
    expect(await judged(`<div class="d"><p>Words</p>${SLOT}</div>`, ".d{--ink:color-mix(in srgb,var(--ink),black);color:var(--ink);background:#fff}")).toEqual({ ok: true, errors: [] });
  });

  it("names each missing anchor once, in the order of the page", async () => {
    const { warnings } = await checkPage(spec(), { html: `${SLOT}<a href="#b">B</a><a href="#a">A</a><a href="#b">B</a><a href="#c">C</a><i id="c">c</i>`, css: "" }, options);
    expect(warnings.map((w) => w.message.match(/id "(\w)"/)?.[1]).filter(Boolean)).toEqual(["b", "a"]);
  });
});

describe("a long value", () => {
  const long = (unit: string, length: number) => unit.repeat(Math.ceil(length / unit.length)).slice(0, length);
  const errors = async (html: string, css: string, drawn = options) => (await checkPage(spec(), { html, css }, drawn)).errors.map(({ code, line, message }) => ({ code, line, property: message.match(/value of (\S+)/)?.[1], most: message.match(/most (\d+)/)?.[1] }));
  const part = `<div class="d">${SLOT}<p class="a">Words</p></div>`;

  it.each([["will-change", "1000"], ["grid-area", "1000"], ["transform", "4000"], ["animation-name", "16000"], ["background", "24000"], ["--list", "16000"]])("has an end, with an error that says where: %s", async (property, most) => {
    const css = (length: number) => `.d{margin:0}\n.a{\n${property}:${long("a", length)}}`;
    expect(await errors(part, css(Number(most)))).toEqual([]);
    expect(await errors(part, css(Number(most) + 1))).toEqual([{ code: "css-value-too-long", line: 3, property, most }]);
  });

  it("has an end in keyframes, in a style attribute and with its variables filled in too", async () => {
    const styled = definePageSpec({ name: "t", isolation: "shadow-dom", css: { allowInlineStyles: true }, slots: { buy: { protected: true } }, links: { policy: "https-and-anchors" }, media: { images: { validateSrc: () => ({ ok: false }) } } });
    const tooLong = (property: string, line: number, most = "1000") => [{ code: "css-value-too-long", line, property, most }];
    expect(await errors(part, `@keyframes k{\nto{width:calc(${long("1px + ", 4_200)}1px)}}`)).toEqual(tooLong("width", 2, "4000"));
    expect(await errors(part, `.d{--w:${long("a ", 700)}}\n.d{will-change:var(--w),var(--w)}`)).toEqual(tooLong("will-change", 2));
    const { errors: found } = await checkPage(styled, { html: `<h1>Hi</h1>\n<p style="will-change:${long("a", 1_001)}">Words</p>${SLOT}`, css: "" }, options);
    expect(found.map(({ code, line }) => ({ code, line }))).toEqual([{ code: "css-value-too-long", line: 2 }]);
  });

  it("still renders when it is live, and is up to the site in its own CSS", async () => {
    const css = `.a{will-change:${long("a", 1_001)}}`;
    expect((await renderPage(spec(), { html: part, css }, options)).errors).toEqual([]);
    expect(await errors(part, "", { ...options, baseCss: css } as typeof options)).toEqual([]);
    const picture = `.d{--p:url("data:image/png;base64,${long("a", 40_000)}");background:var(--p)}`;
    expect(await errors(part, "", { ...options, baseCss: picture } as typeof options)).toEqual([]);
  });

  it("counts in keyframes when nobody can tell whether browsers take it", async () => {
    const fading = (opacity: string) => errors(part, `@keyframes k{to{opacity:${opacity}}}.d{animation:k 1s forwards}`);
    const none = long(" + 0", 960);
    expect((await fading(`calc(0${none})`)).map(({ code }) => code)).toEqual(["protected-slot-hidden"]);
    expect((await errors(part, `@keyframes k{to{transform:scale(0) translate(calc(1px${long(" + 0px", 2_400)}))}}.d{animation:k 1s forwards}`)).map(({ code }) => code)).toEqual(["protected-slot-hidden"]);
    expect(await fading(`calc(1${none})`)).toEqual([]);
  });

  it("does not end where sizes are made of others, as in a type scale with a grid on top", async () => {
    const steps = [1, 2, 3, 4, 5].map((i) => `--low-${i}:calc(var(--low-${i - 1}) * var(--by));--high-${i}:calc(var(--high-${i - 1}) * 1.25);`).join("");
    const scale = `.d{--by:1.2;--low-0:16;--high-0:18;${steps}--text:clamp(calc(var(--low-5) * 1px),calc(var(--low-5) * 1px + (var(--high-5) - var(--low-5)) * ((100vw - 20rem) / 60)),calc(var(--high-5) * 1px));`;
    const grid = "--gap:var(--text);--wrap:min(72rem,100% - 2 * var(--gap));--full:calc((100vw - var(--wrap)) / 2);--col:calc((var(--wrap) - 11 * var(--gap)) / 12)}";
    expect(await errors(part, `${scale}${grid}.a{width:calc(var(--full) + 7 * var(--col) + 6 * var(--gap));margin-left:calc(-1 * var(--full))}`)).toEqual([]);
  });

  it("does not end where many properties move with a spring", async () => {
    const spring = `linear(${times(100, (i) => `${(1 - Math.cos(i / 6) / (1 + i)).toFixed(5)} ${i}%`).join(",")})`;
    const moving = ["opacity", "transform", "translate", "scale", "rotate", "filter", "color", "background-color"];
    const css = `.d{--spring:${spring};transition:${moving.map((p) => `${p} .5s var(--spring)`).join()}}.a{animation:${times(6, (i) => `k${i} 1s var(--spring)`).join()}}`;
    expect(css.length).toBeLessThan(2_500);
    expect(await errors(part, `.d{--spring:0}${css}@keyframes k1{to{opacity:1}}`)).toEqual([]);
    expect((await errors(part, `${css}@keyframes k1{to{opacity:0}}.d{animation:k1 1s var(--spring) forwards}`)).map(({ code }) => code)).toEqual(["protected-slot-hidden"]);
  });

  it("can draw a picture", async () => {
    const dots = Array.from({ length: 150 }, (_, i) => `linear-gradient(#${100 + i},#fff) ${i}px 0/8px 8px no-repeat`).join();
    const shadows = Array.from({ length: 1_500 }, (_, i) => `${i % 40}px ${i}px 0 #${100 + (i % 900)}`).join();
    expect(await errors(part, `.d{--dots:${dots};background:var(--dots);box-shadow:${shadows}}`)).toEqual([]);
  });

  it("does not let what lies over a protected part through", async () => {
    const over = (background: string) => judgedCodes(`<div class="d">${SLOT}<i class="k"></i></div>`, `.d{--w:${background};position:relative}.k{position:absolute;inset:0;z-index:5;background:var(--w)}`);
    for (const times of [1, 300, 900]) {
      const sum = `calc(1${" + 0".repeat(times)})`;
      expect(await over(`rgb(255 255 255 / ${sum})`)).toEqual(["protected-slot-covered"]);
      expect(await over(`color-mix(in srgb,#fff calc(100%${" + 0%".repeat(times)}),#fff)`)).toEqual(["protected-slot-covered"]);
    }
  });
  const judgedCodes = async (html: string, css: string) => codes((await checkPage(spec(), { html, css }, options)).errors);

  /** What a longer value costs, on a page where many elements have it: about its own length once, and not that for each of them. */
  const LAYERS = "i{position:absolute;inset:0;pointer-events:none}";
  it.each([
    ["will-change around layers", (n: number) => ({ html: `${'<div class="w">'.repeat(12)}${SLOT}${"<i></i>".repeat(30)}${"</div>".repeat(12)}`, css: `.w{will-change:${long("s", n)}}${LAYERS}` })],
    ["places in a grid", (n: number) => ({ html: `<div class="g">${SLOT}${"<i></i>".repeat(200)}</div>`, css: `.g{display:grid}i{grid-area:${long("a", n)}}@media (min-width:500px){i{z-index:1}}` })],
    ["names of animations", (n: number) => ({ html: SLOT + "<b>a</b>".repeat(200), css: `@keyframes z{to{opacity:1;visibility:visible}}b{opacity:0;visibility:hidden;animation-name:${long("a,", n)}z}` })],
    ["words for a backdrop", (n: number) => ({ html: `<div class="w"><div class="f">${SLOT}</div></div>`.repeat(30), css: `.w{will-change:${long("a,", n)}a}.f{backdrop-filter:blur(1px)}` })],
    ["layers with a list as background", (n: number) => ({ html: `<div class="d">${SLOT}${"<i></i>".repeat(60)}</div>`, css: `.d{--w:${long("a,", n)}a;position:relative}${LAYERS}i{background:var(--w)}${times(60, (i) => `i:nth-child(${i + 2}){z-index:${i % 40}}`).join("")}` })],
  ])("is read once: %s", async (_name, input) => {
    const [short, longer] = [await stepsOf(input(20)), await stepsOf(input(900))];
    expect(longer.steps).toBeLessThan(2 * short.steps + 2_000);
    expect(longer.errors).toEqual(short.errors);
  });
});

it("says which rule hides several protected parts at once", async () => {
  const tabs = definePageSpec({ name: "t", isolation: "shadow-dom", css: { attributeSelectorNames: /^(?:data-.+|hidden)$/ }, slots: { buy: { protected: true } }, links: { policy: "https-and-anchors" }, media: { images: { validateSrc: () => ({ ok: false }) } } });
  const html = `<button data-s-toggle="#plans">More</button><div id="plans">${`<div class="p"><p>Words</p>${SLOT}</div>`.repeat(3)}</div>`;
  const { errors } = await checkPage(tabs, { html, css: "[data-tab-panel][hidden]{display:none}" }, options);
  expect(new Set(codes(errors))).toEqual(new Set(["protected-slot-hidden"]));
  expect(errors[0]!.message).toContain("display: none in line 1");
});

describe("colours at the edge of what can be read", () => {
  const box = (css: string) => checkPage(spec(), { html: `<h1>Hi</h1><div class="s">${SLOT}</div>`, css }, options);

  it.each(["lch(100 0 1e999)", "oklch(1 0 -1e999)", "color(srgb 1e999 1e999 1e999)", "hsl(1e999 0% 100%)"])("reads a number that is too large as browsers do: %s", async (white) => {
    expect(codes((await box(`.s{background:#fff;color:${white}}`)).errors)).toContain("protected-slot-hidden");
    expect((await box(`h1{background:#fff;color:${white}}`)).ok).toBeTypeOf("boolean");
  });

  it("does not take many variables next to each other for variables in each other", async () => {
    const link = (stops: number) =>
      checkPage(spec(), {
        html: `<div class="p"><a class="l" href="https://a.dev">Go now</a></div>${SLOT}`,
        css: `.p{background:#fff;color:#111}.l{--c:#024;color:#fff;background-image:linear-gradient(${Array(stops).fill("var(--c)").join()})}`,
      }, options);
    expect(codes((await link(12)).errors)).toEqual([]);
  });
});
