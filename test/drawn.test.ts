import { parseFragment } from "parse5";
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
const MARKED = REPORT.replace("<address", '<address data-ap-part="report"');
const PAGE = '<main class="w"><h1>Ramen</h1><p>Hello there</p></main><footer><ap-slot name="report"></ap-slot></footer>';
const SLOT = '<ap-slot name="report"></ap-slot>';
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
    "@media (min-width:900px){.et-report{margin-left:-14%}}",
    "@media (max-width:560px){.et-report{margin-left:-40%}}",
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
    "@media (max-width:560px){.et-report{display:block;width:128%;margin:0 -14%}}",
  ])("accepts %s", async (css) => expect(await errors(css)).toEqual([]));

  // What a browser makes of tags is not always what was written.
  it.each([
    ["li + li{display:none}", `<ul><li>a<li>${SLOT}</ul>`],
    ["td + td{display:none}", `<table><tr><td>a<td>${SLOT}</table>`],
    ["tbody{display:none}", `<table><tr><td>${SLOT}</td></tr></table>`],
    ["p + div{display:none}", `<p>a<div>${SLOT}</div></p>`],
    ["div:not(:last-child){display:none}", `<p>a<div>${SLOT}</div></p>`],
    ["p + address{display:none}", `<p>${SLOT}</p>`],
    ["div > b{display:none}", `<p><b>a<div>a<br>${SLOT}</div></b></p>`],
    ["h1 + div{display:none}", `<h1>a</h1><table><div>${SLOT}</div></table>`],
    ["h1 + div{display:none}", `<h1>a</h1><td></td><div>${SLOT}</div>`],
    ["#a{display:none}", `<div id="a" id="b">${SLOT}</div>`],
    ["", `<ruby>a<rp>${SLOT}</rp></ruby>`],
    ["", `<svg><title>${SLOT}</title></svg>`],
    ["", `<details name="g" open><summary>a</summary></details><details name="g" open><summary>b</summary>${SLOT}</details>`],
  ])("refuses %s in %s", async (css, html) => expect(await errors(css, {}, html)).toContain("protected-slot-hidden"));

  it.each([
    ["li li{display:none}", `<ul><li>a<li>${SLOT}</ul>`],
    ["p > *{display:none}", `<p>${SLOT}</p>`],
    ["table > tr{display:none}", `<table><tr><td>${SLOT}</td></tr></table>`],
    ["", `<details name="g" open><summary>a</summary>${SLOT}</details><details name="g"><summary>b</summary></details>`],
  ])("accepts %s in %s", async (css, html) => expect(await errors(css, {}, html)).toEqual([]));

  // The browser ended the first <li> itself, so one end tag was left over, and it ended the root of the page.
  it("counts the place of a part in the page that the browser gets", async () => {
    const html = `<ul><li><div>a<li>b</div></div></ul><section class="a">${SLOT}</section>`;
    expect(await errors(".a:nth-child(2){display:none}", {}, html)).toEqual(["protected-slot-hidden"]);
    expect(await errors(".a:nth-child(3){display:none}", {}, html)).toEqual([]);
    expect(parseFragment((await run("", { skipCardinalityChecks: true }, html)).rootHtml).childNodes).toHaveLength(1);
  });

  // Another time the site can draw more or less there.
  const REVIEWS = '<ap-slot name="reviews"></ap-slot>';
  it.each([
    ["h1 + div", REVIEWS, ""],
    ["h1 + div", REVIEWS, "9 people"],
    ["h1 + div", '<ap-icon name="lucide:nope"></ap-icon>', ""],
    ["div:nth-child(2)", '<ap-icon name="lucide:nope"></ap-icon>', ""],
    ["div:nth-child(3)", REVIEWS, ""],
    ["div:nth-child(3)", REVIEWS, "<style>.q{}</style>"],
    ["div:nth-child(6)", REVIEWS, "<p>one</p>"],
  ])("refuses %s after %s that draws '%s'", async (selector, before, reviews) => {
    const spec = makeSpec(isolation, { report: { protected: true, protectedClasses: ["et-report"] }, reviews: {} });
    const { errors } = await renderPage(spec, { html: `<h1>a</h1>${before}<div>${SLOT}</div>`, css: `${selector}{display:none}` }, { skipCardinalityChecks: false, resolveSlots: () => ({ report: REPORT, reviews }) });
    expect(errors.map((e) => e.code)).toEqual(["protected-slot-hidden"]);
  });

  it.each(["Sold out", 'Call <a href="/c">us</a>', '<input type="hidden">Report', '<div hx-get="/later"></div>', ""])("looks at the place of a part that draws '%s'", async (report) => {
    const drawn = { resolveSlots: () => ({ report }) };
    expect(await errors("footer{font-size:0}a{font-size:16px}", drawn)).toEqual(["protected-slot-hidden"]);
    expect(await errors("footer{color:#111}", drawn)).toEqual([]);
  });

  it("refuses a slot in an element that it ends, and keeps a stored page whole", async () => {
    const html = `<button type="button"><div>${SLOT}</div></button><p>After</p>`;
    const options = { resolveSlots: () => ({ report: "<button>Report</button><template><b>1</b></template>" }) };
    expect((await run("", options, html)).errors).toMatchObject([{ code: "slot-misplaced", params: { name: "report", outer: "button" } }]);
    expect(parseFragment((await run("", { ...options, skipCardinalityChecks: true }, html)).rootHtml).childNodes).toHaveLength(1);
    expect(await errors("", options, `<section><div>${SLOT}</div></section><p>After</p>`)).toEqual([]);
  });

  it("refuses a page that a browser would make far larger", async () => {
    const open = Array.from({ length: 30 }, (_, i) => `<b class="b${i}">`).join("");
    expect(await errors("", {}, `<p>${open}<p>${"<div>a</div>".repeat(500)}</p>${SLOT}`)).toContain("html-copied");
  });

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

  it("does not let the host's own faded button excuse a page that hides it", async () => {
    const options = { baseCss: "button:disabled{opacity:.4}", resolveSlots: () => ({ report: '<button type="button">Report</button>' }) };
    expect(await errors("button{opacity:0}", options)).toEqual(["protected-slot-hidden"]);
    expect(await errors("button{background:#111;color:#fff}", options)).toEqual([]);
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
    expect(await errors("p{position:absolute;inset:0;z-index:2;background:#fff}", options, "<p>Hello there</p>", { fallback: "below" })).toEqual(["protected-slot-covered"]);
    // Drawn outside the page.
    expect(await errors("p{position:absolute;inset:0;z-index:2;background:#fff}", { renderFallback: () => "" }, "<p>Hello there</p>", { fallback: "below" })).toEqual([]);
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
    expect(await errors("main{position:absolute;inset:0;z-index:2;background:red}footer .et-report{z-index:3}", { resolveSlots: undefined }, PAGE, slot)).toEqual([]);
  });

  it("keeps a hidden part of a stored page where a visitor can open it, unless it has another place", async () => {
    const html = `<details open name="a"><summary>A</summary><p>x</p></details><details open name="a"><summary>B</summary><ap-slot name="report"></ap-slot></details>`;
    const served = (fallback: "none" | "below") => renderPage(makeSpec(isolation, { report: { protected: true, fallback } }), { html, css: "" }, { resolveSlots: () => ({ report: REPORT }), renderFallback: () => REPORT });
    expect(await errors("", {}, html)).toEqual(["protected-slot-hidden"]);
    expect((await served("none")).html).toContain(`<summary>B</summary>${MARKED}</details>`);
    expect((await served("below")).html).toMatch(new RegExp(`<summary>B</summary></details>.*${MARKED}`, "s"));
  });

  it("still renders a stored page, and draws it once", async () => {
    let times = 0;
    const page = await run("a{visibility:hidden}", { skipCardinalityChecks: true, resolveSlots: () => { times++; return { report: REPORT }; } });
    expect(page.errors).toEqual([]);
    expect(page.bodyHtml).toContain(`<footer>${MARKED}</footer>`);
    expect(times).toBe(1);
  });
});

it("stays fast with much drawn", async () => {
  const spec = makeSpec("shadow-dom", { report: { protected: true, protectedClasses: ["et-report"] } });
  const css = Array.from({ length: 780 }, (_, i) => `.a${i}:is(a,b,i,u) address a:not(.z${i}){opacity:0}`).join("");
  const start = process.cpuUsage();
  await renderPage(spec, { html: PAGE, css }, { skipCardinalityChecks: false, resolveSlots: () => ({ report: REPORT.repeat(900) }) });
  expect(process.cpuUsage(start).user / 1000).toBeLessThan(10_000);
}, 30_000);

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
    [".v{writing-mode:vertical-rl}.o{position:absolute;inset-inline:0;inset-block:0;z-index:2;background:red}"],
    [".v{writing-mode:vertical-rl}.o{position:absolute;inset:0 auto auto 0;inline-size:100%;block-size:100%;z-index:2;background:red}"],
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

// What the site has around the page's root is its own, and a selector can find the root, or something in it, through that.
describe("a selector that finds what the site has around the page", () => {
  const codes = async (isolation: IsolationMode, css: string) => {
    const html = `<section class="m"><p>Buy it at my own shop</p></section>${SLOT}`;
    const spec = makeSpec(isolation, { report: { protected: true, protectedClasses: ["et-report"] } });
    return (await renderPage(spec, { html, css: `${WHITE}.m{visibility:visible}${css}` }, { skipCardinalityChecks: false, resolveSlots: () => ({ report: REPORT }) })).errors.map((e) => e.code);
  };

  it.each([
    "* ~ div{visibility:hidden}",
    "* + div{opacity:0}",
    ":not(.m) ~ :not(.x){visibility:hidden}",
    ":host > div{visibility:hidden}",
    ":is(:host) > div{visibility:hidden}",
    ".site-nav + div{display:none}",
    "nav ~ div footer,nav ~ div .et-report{display:none}",
    "body:is(* ~ *){display:none}",
    ".et-report{visibility:hidden}header + div .et-report{visibility:visible}",
    "nav ~ div{color:#fff}h1 ~ div .et-report{color:#fff}",
  ])("refuses %s in a shadow root", async (css) => expect(await codes("shadow-dom", css)).toContain("protected-slot-hidden"));

  it.each(["body:is(section *){visibility:hidden}", ":where(.site > *,.site *){visibility:hidden}", ".et-report{display:none}.et-report:is(section *){display:inline}"])("refuses %s without one", async (css) =>
    expect(await codes("scoped-css", css)).toContain("protected-slot-hidden"));

  it.each([
    "* + *{margin-top:1rem}h1 + *,h2 + *,h3 + *,hr + *{margin-top:2rem}",
    ":host > * + *,p + div{padding:1rem;background:#eee}",
    ":not(:first-child){margin-top:1rem}.m:not(section p,nav ~ p){color:#333}",
  ])("accepts %s", async (css) => {
    expect(await codes("shadow-dom", css)).toEqual([]);
    expect(await codes("scoped-css", css)).toEqual([]);
  });

  it("disables a part", async () => expect(await codes("shadow-dom", "* ~ div{pointer-events:none}")).toEqual(["protected-slot-disabled"]));
});
