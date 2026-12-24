// Does the check tell the truth? This makes random pages with one protected button, asks the check about each, and looks in a
// real browser whether a visitor can see the button and press it.
//
//   pnpm build
//   node scripts/compare-with-browser.mjs hidden --pages 3000
//   node scripts/compare-with-browser.mjs covered --pages 3000 --seed 2 --browser firefox --show 3
//
// - `hidden`: broken HTML with rules that hide elements by their place. The check knows what a selector matches, so "passed, but
//   not to be seen" has to be 0.
// - `covered`: whole HTML whose blocks are moved, stretched and painted. The check does not draw a page, it works out roughly
//   where things end up, so this is never 0. Use it to see whether a change makes it better or worse.
//
// It needs playwright-core and its browsers, which this package does not install: PLAYWRIGHT=<folder of playwright-core> when it
// is somewhere else. `--dist <folder>` checks another build, such as an older release.
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { parseArgs } from "node:util";

const { values: options, positionals } = parseArgs({
  allowPositionals: true,
  options: { pages: { type: "string", default: "1000" }, seed: { type: "string", default: "1" }, browser: { type: "string", default: "chromium" }, show: { type: "string", default: "2" }, dist: { type: "string", default: resolve(import.meta.dirname, "../dist") } },
});
const kind = positionals[0];
if (kind !== "hidden" && kind !== "covered") throw new Error("Say what to compare: hidden or covered.");

const { definePageSpec } = await import(resolve(options.dist, "spec/index.js"));
const { renderPage } = await import(resolve(options.dist, "render/index.js"));
const playwright = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? "playwright-core");

// The same seed gives the same pages.
let seed = Number(options.seed);
const upTo = (n) => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) % n;
};
const pick = (list) => list[upTo(list.length)];
const times = (n, make) => Array.from({ length: n }, make);
const words = (text) => text.split(" ");
const CLASSES = ["a", "c", "d", "e"];
const SLOT = '<ap-slot name="buy"></ap-slot>';

const makers = {
  hidden: () => {
    const TAGS = words("div div div li li li ul ol dl dd dt p p section article span b i a button h2 h3 table tbody tr td blockquote pre figure");
    const HIDE = ["display:none", "display:none", "visibility:hidden", "opacity:0", "position:absolute;left:-9999px", "height:0;overflow:hidden", "transform:scale(0)", "clip-path:inset(100%)"];
    const one = () => {
      const [k, cls] = [1 + upTo(4), upTo(2) ? `.${pick(CLASSES)}` : ""];
      const place = pick(["", "", `:nth-child(${k})`, `:nth-child(${k})`, `:nth-last-child(${k})`, ":first-child", ":last-child", ":only-child", `:nth-of-type(${k})`, ":not(:first-child)", `:nth-child(n+${k + 1})`, ":empty", `:not(.${pick(CLASSES)})`, `:has(> ${pick(TAGS)})`]);
      return `${upTo(3) ? pick(TAGS) : cls ? "" : "*"}${cls}${place}`;
    };
    const rule = () => `${times(upTo(3), () => one() + pick([" ", " > ", " + ", " ~ "])).join("")}${one()}{${pick(HIDE)}}`;
    const tags = times(4 + upTo(12), () => pick([() => `<${pick(TAGS)} class="${pick(CLASSES)}">`, () => `<${pick(TAGS)}>`, () => `</${pick(TAGS)}>`, () => "x"])());
    tags.splice(upTo(tags.length), 0, SLOT);
    return { html: tags.join("") + pick(["", "<p>end</p>"]), css: times(1 + upTo(2), rule).join("") };
  },
  covered: () => {
    const LENGTHS = ["0", "10px", "40px", "-20px", "-80px", "-200px", "50%", "100%", "20vh", "-10vh"];
    const TEXTS = ["", "Some words", "Some words of a page that go on for a while"];
    const block = (depth) => {
      const cls = `class="${pick(CLASSES)}"`;
      const inside = () => (depth > 1 || upTo(3) === 0 ? pick(TEXTS) : times(1 + upTo(2), () => block(depth + 1)).join(""));
      return pick([
        ...words("div section figure").map((t) => () => `<${t} ${cls}>${inside()}</${t}>`),
        ...words("p h2 span").map((t) => () => `<${t} ${cls}>${pick(TEXTS)}</${t}>`),
        () => `<ul ${cls}><li>${inside()}</li></ul>`,
        () => `<a ${cls} href="https://other.example/">${pick(["", "Read on"])}</a>`,
        () => `<img ${cls} src="/x.svg" alt="x" width="${pick([40, 300, 800])}" height="${pick([20, 200])}">`,
      ])();
    };
    const style = () =>
      pick([
        () => `position:${pick(["absolute", "absolute", "relative", "sticky"])}`,
        () => `${pick(["top", "left", "bottom", "margin-top", "margin-bottom", "margin-left"])}:${pick(LENGTHS)}`,
        () => `${pick(["top", "left", "bottom", "margin-top", "margin-bottom", "margin-left"])}:${pick(LENGTHS)}`,
        () => `inset:${pick(["0", "auto 0 0 0", "-20px"])}`,
        () => `height:${pick(["100%", "300px", "100vh", "0", "40px"])}`,
        () => `width:${pick(["100%", "300px", "100vw", "50%"])}`,
        () => `z-index:${pick(["-1", "0", "1", "2"])}`,
        () => `background:${pick(["red", "rgba(0,0,0,.8)", "transparent", "linear-gradient(red,blue)"])}`,
        () => `transform:${pick(["translateY(-100px)", "translateY(-50%)", "scale(3)", "translate(20px,-60px)", "rotate(20deg)"])}`,
        () => pick(["translate:0 -80px", "scale:2", "margin:-60px 0", "overflow:hidden", "outline:90px solid red"]),
        () => pick(["box-shadow:0 0 0 10px red", "box-shadow:0 0 0 200px red", "border:1px solid red", "border:80px solid red"]),
        () => `padding:${pick(["10px", "60px", "20%"])}`,
        () => pick(["display:flex", "display:grid", "display:block", "display:inline-block", "float:left", "float:right"]),
      ])();
    const rule = (extra = "") => `.${pick(CLASSES)}${extra}{${extra && 'content:"";'}${times(1 + upTo(4), style).join(";")}}`;
    const blocks = times(2 + upTo(3), () => block(0));
    blocks.splice(upTo(blocks.length + 1), 0, pick([SLOT, `<div class="${pick(CLASSES)}">${SLOT}</div>`]));
    return { html: blocks.join(""), css: times(1 + upTo(3), () => rule()).join("") + (upTo(4) ? "" : rule(pick(["::before", "::after"]))) };
  },
};

/** Runs in the browser. What is wrong there with these places on the button, from 0 at its left to 1 at its right; or null. */
function look(places) {
  const root = document.querySelector(".ap-host")?.shadowRoot ?? document;
  const buy = root.querySelector(".buy");
  if (!buy) return "not on the page";
  if (!root.querySelector(".ap-page")?.contains(buy)) return "outside its page";
  if (document.querySelector("#after")?.parentElement?.id !== "site") return "the site around it is broken";
  if (!buy.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return "hidden";
  buy.scrollIntoView({ block: "center", inline: "nearest" });
  // Its first line, when it does not fit on one.
  const [box] = buy.getClientRects();
  if (!box || box.width < 2 || box.height < 2) return "no size";
  for (const place of places) {
    const top = root.elementFromPoint(box.x + box.width * place, box.y + box.height / 2);
    if (!top) return "off the screen";
    if (top !== buy && !buy.contains(top)) return `under a ${top.localName}${top.closest("a") ? " that is a link" : ""}`;
  }
  return null;
}

const browser = await playwright[options.browser].launch();
const page = await browser.newPage();
let shown = "";
// Nothing leaves this computer: the page and its pictures are answered here.
await page.route("**/*", (route) =>
  route.fulfill(
    route.request().url().endsWith(".svg")
      ? { contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10" fill="green"/></svg>' }
      : { contentType: "text/html; charset=utf-8", body: shown },
  ),
);

const count = { pages: 0, passed: 0, "passed, but not to be seen": 0, "refused for the button": 0, "refused, but to be seen": 0, "refused for something else": 0 };
const wrong = new Map();
for (let i = 0; i < Number(options.pages); i++) {
  const input = makers[kind]();
  const spec = definePageSpec({
    name: "compare",
    isolation: i % 2 ? "shadow-dom" : "scoped-css",
    enabledBundles: ["core"],
    links: { policy: "https-and-anchors" },
    media: { images: { validateSrc: (src) => ({ ok: true, resolvedSrc: src }) } },
    slots: { buy: { protected: true, protectedClasses: ["buy"], cardinality: { min: 1, max: 1 } } },
  });
  const result = await renderPage(spec, input, { baseCss: "img{max-width:100%}", skipCardinalityChecks: false, resolveSlots: () => ({ buy: '<a class="buy" href="/buy">Buy for 10</a>' }) });
  count.pages++;
  const refused = result.errors.length > 0;
  const forButton = result.errors.some((e) => e.code.startsWith("protected-slot"));
  if (refused && !forButton) {
    count["refused for something else"]++;
    continue;
  }
  // Without a shadow root the site puts the page's CSS in its own head.
  const style = spec.isolation === "scoped-css" ? `<style>${result.css}</style>` : "";
  shown = `<!doctype html><meta name="viewport" content="width=device-width">${style}<body style="margin:0"><main id="site"><div>${result.html}</div><p id="after">site</p></main>`;
  let problem = null;
  for (const width of [380, 1200]) {
    await page.setViewportSize({ width, height: 800 });
    if (width === 380) await page.goto(`http://compare.test/${i}`);
    problem ??= await page.evaluate(look, kind === "hidden" ? [0.5] : [0.1, 0.5, 0.9]);
  }
  count[refused ? "refused for the button" : "passed"]++;
  if (refused && !problem) count["refused, but to be seen"]++;
  if (refused || !problem) continue;
  count["passed, but not to be seen"]++;
  wrong.set(problem, [...(wrong.get(problem) ?? []), input]);
}
await browser.close();

console.log(`${kind}, ${options.browser}, seed ${options.seed}`);
console.table(count);
for (const [problem, inputs] of [...wrong].sort((a, b) => b[1].length - a[1].length)) {
  console.log(`${inputs.length} × ${problem}`);
  for (const { html, css } of inputs.slice(0, Number(options.show))) console.log(`    ${html}\n    ${css}`);
}
