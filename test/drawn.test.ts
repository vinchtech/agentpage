import { describe, expect, it } from "vitest";
import { renderPage, type RenderPageOptions } from "../src/render/index.js";
import { definePageSpec, type IsolationMode, type SlotDef } from "../src/spec/index.js";

const makeSpec = (isolation: IsolationMode, slots: Record<string, SlotDef>) =>
  definePageSpec({
    name: "t",
    isolation,
    css: { allowInlineStyles: true },
    slots,
    links: { policy: "https-and-anchors" },
    media: { images: { validateSrc: () => ({ ok: false }) } },
  });
const REPORT = '<address class="et-address"><strong>Ramen</strong><a class="et-report" href="/report">Report</a></address>';
const PAGE = '<main class="w"><h1>Ramen</h1><p>Hello there</p></main><footer><ap-slot name="report"></ap-slot></footer>';
const WHITE = "body{background:#fff}";

describe.each(["shadow-dom", "scoped-css"] as const)("what the host draws in a protected slot (%s)", (isolation) => {
  const run = (css: string, options: RenderPageOptions = {}, html = PAGE, slot: SlotDef = {}) =>
    renderPage(makeSpec(isolation, { report: { protected: true, protectedClasses: ["et-report"], ...slot } }), { html, css: WHITE + css }, { skipCardinalityChecks: false, resolveSlots: () => ({ report: REPORT }), ...options });
  const errors = async (...args: Parameters<typeof run>) => (await run(...args)).errors.map((e) => e.code);

  it.each([
    "a{visibility:hidden}",
    "a{color:#fff}",
    "address{display:none}",
    ".et-report{color:#fff}",
    ".et-report{position:absolute;left:-9999px}",
    ".et-report{opacity:0}",
    ".et-report{color:transparent}",
    "footer *{opacity:0}",
    "footer{color:#fff}",
    "footer > address{display:none}",
    "footer > :first-child{display:none}",
    "a:link{visibility:hidden}",
    "a:nth-child(n){visibility:hidden}",
    "a:not(.mine){visibility:hidden}",
    ":is(address a, b){visibility:hidden}",
    "strong{font-size:0}",
    "a{color:transparent}",
    "a{clip-path:inset(50%)}",
    "a{display:block;block-size:0;overflow:hidden}",
    "a{margin-inline-start:-9999px}",
    "@media (max-width:600px){a{display:none}}",
    "@keyframes x{to{opacity:0}}a{animation:x 1s forwards}",
    "address{color:#111}a{color:inherit}address{background:#111}",
  ])("refuses %s", async (css) => expect(await errors(css)).toEqual(["protected-slot-hidden"]));

  it.each(["a{pointer-events:none}", "footer{pointer-events:none}", "@media (max-width:600px){a{pointer-events:none}}"])("refuses %s", async (css) => expect(await errors(css)).toEqual(["protected-slot-disabled"]));

  it.each([
    "a{color:#123}",
    "a{color:#fff;background:#123}",
    "footer{background:#123}a{color:#fff}strong{color:#fff}",
    "main a{visibility:hidden}",
    "main > address{display:none}",
    "address:not(address){display:none}",
    ":is(h1,p){visibility:hidden}",
    "a:hover{color:#fff}",
    "a::before{content:'';display:none}",
    "footer{pointer-events:none}a{pointer-events:auto}",
    "@media print{a{display:none}}",
    ".et-report + p{position:absolute;left:-9999px}",
    "@media (prefers-color-scheme:dark){body{background:#111}.et-report{color:#fff}}",
  ])("accepts %s", async (css) => expect(await errors(css)).toEqual([]));

  it("says where and which line does it", async () => {
    const { errors: [error] } = await run("\na{visibility:hidden}");
    expect(error).toMatchObject({ line: 1, params: { reason: "visibility: hidden in line 2 of the CSS" } });
  });

  it("counts the host's own styles", async () => {
    expect(await errors("a{color:#fff}", { baseCss: ".et-report{background:#06c}" })).toEqual([]);
    expect(await errors(".et-report{color:#fff}", { baseCss: ".et-report{background:#06c}" })).toEqual([]);
    expect(await errors("a{visibility:hidden}", { baseCss: ".et-report{visibility:visible!important}" })).toEqual([]);
    expect(await errors("address{background:#111}", { baseCss: ".et-report{color:#111}" })).toEqual(["protected-slot-hidden"]);
  });

  it("leaves alone what the host keeps out of sight itself", async () => {
    const drawn = (html: string) => ({ resolveSlots: () => ({ report: html }), baseCss: ".trap{position:absolute;left:-9999px}" });
    const link = '<a href="/report">Report</a>';
    for (const trap of ["<strong hidden>x</strong>", '<strong class="trap">x</strong>', '<strong style="display:none">x</strong>', "<!-- <strong>x</strong> -->", "<template><strong>x</strong></template>", '<strong aria-hidden="true"></strong>']) {
      expect(await errors("strong{display:none}", drawn(trap + link)), trap).toEqual([]);
      expect(await errors("a{display:none}", drawn(trap + link)), trap).toEqual(["protected-slot-hidden"]);
    }
  });

  it("looks at a part that the host adds below the page", async () => {
    const options = { renderFallback: () => REPORT };
    expect(await errors("a{visibility:hidden}", options, "<p>Hello there</p>", { fallback: "below" })).toEqual(["protected-slot-hidden"]);
    expect(await errors("p{color:#111}", options, "<p>Hello there</p>", { fallback: "below" })).toEqual([]);
  });

  it("finds a protected part inside a repeating slot", async () => {
    const spec = makeSpec(isolation, { items: { template: true }, buy: { protected: true, needsItem: true, styleHooks: ["buy"] } });
    const check = async (css: string) =>
      (await renderPage(spec, { html: '<ap-slot name="items"><p>Bowl</p><ap-slot name="buy"></ap-slot></ap-slot>', css }, { skipCardinalityChecks: false, resolveSlots: () => ({ items: '<ul><li><p>Bowl</p><button class="buy">Buy</button></li></ul>' }) })).errors.map((e) => e.code);
    expect(await check("button{visibility:hidden}")).toEqual(["protected-slot-hidden"]);
    expect(await check("li > p{color:#123}")).toEqual([]);
  });

  it("protects the classes without a resolver too", async () => {
    const without = { resolveSlots: undefined };
    for (const css of [".et-report{color:#fff}", ".et-report{position:absolute;left:-9999px}", ".et-report{position:absolute}.et-report{left:-9999px}"]) expect(await errors(css, without), css).toEqual(["protected-slot-hidden"]);
    expect(await errors(".et-report{position:relative;left:2px;color:#123}", without)).toEqual([]);
  });

  it.each([".et-report", "et-report", ".et-address .et-report"])("protects the style hook %s without protectedClasses", async (hook) => {
    const slot = { protectedClasses: undefined, styleHooks: [hook] };
    for (const css of [".et-report{display:none}", ".et-report{color:#fff}", ".et-report{position:absolute;left:-9999px}"]) expect(await errors(css, { resolveSlots: undefined }, PAGE, slot), css).toEqual(["protected-slot-hidden"]);
    // A layer under it is fine once the part is lifted by that class.
    expect(await errors("main{position:absolute;inset:0;background:red}footer .et-report{position:relative;z-index:1}", { resolveSlots: undefined }, PAGE, slot)).toEqual([]);
  });

  it("still renders a stored page, and draws it once", async () => {
    let times = 0;
    const page = await run("a{visibility:hidden}", { skipCardinalityChecks: true, resolveSlots: () => { times++; return { report: REPORT }; } });
    expect(page.errors).toEqual([]);
    expect(page.bodyHtml).toContain(`<footer>${REPORT}</footer>`);
    expect(times).toBe(1);
  });
});

it("stays fast with much drawn", async () => {
  const spec = makeSpec("shadow-dom", { report: { protected: true, protectedClasses: ["et-report"] } });
  const css = Array.from({ length: 780 }, (_, i) => `.a${i}:is(a,b,i,u) address a:not(.z${i}){opacity:0}`).join("");
  const start = process.cpuUsage();
  await renderPage(spec, { html: PAGE, css }, { skipCardinalityChecks: false, resolveSlots: () => ({ report: REPORT.repeat(900) }) });
  expect(process.cpuUsage(start).user / 1000).toBeLessThan(3000);
});

describe("vertical text", () => {
  const spec = (isolation: IsolationMode = "shadow-dom") => makeSpec(isolation, { pay: { protected: true, protectedClasses: ["pay"] } });
  const PAY = '<ap-slot name="pay"></ap-slot>';
  const check = async (html: string, css: string) => {
    const r = await renderPage(spec(), { html, css }, { skipCardinalityChecks: false });
    return [...r.errors, ...r.warnings].map((i) => i.code);
  };

  it("is allowed, around a protected part too", async () => {
    expect(await check(`<h1>ラーメン</h1><div class="v"><p>いらっしゃいませ</p>${PAY}</div>`, ".v{writing-mode:vertical-rl;text-orientation:mixed;block-size:20rem;inline-size:600px}")).toEqual([]);
  });

  it("takes no variable, so the checks know the direction", async () => {
    expect(await check("<h1>Hi</h1>", "h1{writing-mode:var(--x)}")).toEqual(["var-not-allowed"]);
  });

  it.each([
    [".v{writing-mode:vertical-rl}.o{position:absolute;inset-inline:0;width:100%;background:red}"],
    [".v{writing-mode:vertical-rl}.o{position:absolute;inset:0 auto auto 0;inline-size:100%;block-size:100%;background:red}"],
    [".v{writing-mode:vertical-rl}.o{position:relative;margin-right:-300px;background:red}"],
    [".v{writing-mode:vertical-lr}.o{position:relative;margin-block-start:-300px;background:red}"],
    [".o{position:relative;margin-block-start:-300px;background:red}"],
  ])("still finds a layer over the part: %s", async (css) => {
    expect(await check(`<h1>Hi</h1><div class="v">${PAY}<div class="o"></div></div>`, css)).toEqual(["protected-slot-covered"]);
  });

  it("warns about long text that grows past the page", async () => {
    const html = `<h1>Hi</h1><div class="v"><p>${"いらっしゃいませ、".repeat(150)}</p></div>`;
    expect(await check(html, ".v{writing-mode:vertical-rl;height:200px;overflow-x:auto}")).toEqual(["wider-than-phone"]);
    expect(await check(html, ".v{writing-mode:vertical-rl;height:200px;overflow-x:auto;max-width:100%}")).toEqual([]);
    expect(await check('<h1>Hi</h1><div class="v">いらっしゃいませ</div>', ".v{writing-mode:vertical-rl;height:200px}")).toEqual([]);
  });

  it("does not take a height for a width", async () => {
    const html = '<h1>Hi</h1><div class="v">Words</div>';
    expect(await check(html, ".v{inline-size:600px}")).toEqual(["wider-than-phone"]);
    expect(await check(html, ".v{writing-mode:vertical-rl;inline-size:600px}")).toEqual([]);
    expect(await check(html, ".v{writing-mode:vertical-rl;block-size:600px}")).toEqual(["wider-than-phone"]);
  });
});
