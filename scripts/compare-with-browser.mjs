// Does the check tell the truth? This makes random pages with one protected button, asks the check about each, and measures in
// a real browser how much of the button a visitor can see and press, on a phone and on a desktop. Less than half is wrong.
//
//   pnpm build
//   node scripts/compare-with-browser.mjs hidden --pages 3000
//   node scripts/compare-with-browser.mjs covered --pages 3000 --look
//   node scripts/compare-with-browser.mjs covered --pages 3000 --seed 2 --browser firefox --show 3
//
// - `hidden`: broken HTML with rules that hide elements by their place. The check knows what a selector matches, so "passed, but
//   not to be seen" has to be 0.
// - `covered`: whole HTML whose blocks are moved, stretched and painted. The check reads HTML and CSS and does not know how large
//   anything is, so on its own this is never 0. "Refused, but to be seen" is what an honest page has to fear.
// - `--look` adds what `lookAtParts` says about the pages that pass, as when a page is published. What is left is what both miss.
//
// - `--important` is for a site with `css.allowImportant`: some declarations get `!important`, some rules stand in a @layer or
//   in @media, and others set the same properties to something else. All pages have a shadow root then.
//
// It needs playwright-core and its browsers, which this package does not install: PLAYWRIGHT=<folder of playwright-core> when it
// is somewhere else. `--dist <folder>` checks another build, such as an older release.
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { parseArgs } from "node:util";

const { values: options, positionals } = parseArgs({
  allowPositionals: true,
  options: { important: { type: "boolean", default: false }, look: { type: "boolean", default: false }, pages: { type: "string", default: "1000" }, seed: { type: "string", default: "1" }, browser: { type: "string", default: "chromium" }, show: { type: "string", default: "2" }, dist: { type: "string", default: resolve(import.meta.dirname, "../dist") } },
});
const kind = positionals[0];
if (kind !== "hidden" && kind !== "covered") throw new Error("Say what to compare: hidden or covered.");

const { definePageSpec } = await import(resolve(options.dist, "spec/index.js"));
const { renderPage } = await import(resolve(options.dist, "render/index.js"));
const { lookAtParts } = options.look ? await import(resolve(options.dist, "look/index.js")) : {};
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

/** The same page with `!important`, layers and rules that disagree. */
function withImportant({ html, css }) {
  const SHOW = ["display:block", "visibility:visible", "opacity:1", "position:static", "height:auto;overflow:visible", "transform:none", "clip-path:none", "z-index:3", "position:relative"];
  const HIDE = kind === "hidden" ? ["display:none", "visibility:hidden", "opacity:0", "transform:scale(0)"] : ["position:absolute", "z-index:2", "background:red"];
  const more = times(1 + upTo(3), () => `${pick(["", "", "div ", "* "])}${pick(["*", "div", "a", "li", "p", ...CLASSES.map((c) => `.${c}`)])}{${pick(upTo(2) ? SHOW : HIDE)}}`);
  const rules = [...css.match(/[^{}]+\{[^{}]*\}/g), ...more].sort(() => upTo(3) - 1);
  const marked = rules.map((rule) => {
    const loud = rule.replace(/(content:"")|([\w-]+:[^;{}]+)(?=[;}])/g, (all, content) => (content || upTo(2) ? all : `${all}!important`));
    return pick([loud, loud, loud, `@layer x{${loud}}`, `@layer y{${loud}}`, `@layer x.z{${loud}}`, `@media (max-width:600px){${loud}}`]);
  });
  return { html, css: pick(["", "@layer y,x;"]) + marked.join("") };
}

/** Runs in the browser. Paints the button in one colour. What is wrong with it, or where it is and how much of it is on the screen. */
function paint() {
  const root = document.querySelector(".ap-host")?.shadowRoot ?? document;
  const buy = root.querySelector(".buy");
  if (!buy) return { problem: "not on the page" };
  if (!root.querySelector(".ap-page")?.contains(buy)) return { problem: "outside its page" };
  if (document.querySelector("#after")?.parentElement?.id !== "site") return { problem: "the site around it is broken" };
  buy.style.cssText = "background:#f0f!important;color:#f0f!important";
  if (!buy.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return { problem: "hidden" };
  // Its first line, when it does not fit on one. Only the page itself scrolls: nobody can scroll a box with overflow: hidden.
  const place = () => buy.getClientRects()[0] ?? new DOMRect();
  scrollBy({ left: place().x + place().width / 2 - innerWidth / 2, top: place().y + place().height / 2 - innerHeight / 2, behavior: "instant" });
  const box = place();
  if (box.width < 2 || box.height < 2) return { problem: "no size" };
  const tops = [0.1, 0.3, 0.5, 0.7, 0.9].flatMap((x) => [0.2, 0.5, 0.8].map((y) => root.elementFromPoint(box.x + box.width * x, box.y + box.height * y)));
  const others = tops.filter((top) => !buy.contains(top));
  if (others.length > tops.length / 2) return { problem: others[0] ? `under a ${others[0].localName}` : "off the screen" };
  const [x, y] = [Math.max(0, box.x), Math.max(0, box.y)];
  const [width, height] = [Math.min(innerWidth, box.right) - x, Math.min(innerHeight, box.bottom) - y];
  return { clip: { x, y, width, height }, onScreen: (width * height) / (box.width * box.height) };
}

/** Runs in the browser. How much of these two pictures is different, from 0 to 1. */
async function difference(pictures) {
  const [a, b] = await Promise.all(
    pictures.map(async (picture) => {
      const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${picture}`)).blob());
      const canvas = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height }).getContext("2d");
      canvas.drawImage(image, 0, 0);
      return canvas.getImageData(0, 0, image.width, image.height).data;
    }),
  );
  let count = 0;
  for (let i = 0; i < a.length; i += 4) if ([0, 1, 2].some((c) => Math.abs(a[i + c] - b[i + c]) > 24)) count++;
  return count / (a.length / 4);
}

/** What is wrong with the button at this width, or null. A layer that lets clicks through only shows in a picture. */
async function judge(page) {
  const { problem, clip, onScreen } = await page.evaluate(paint);
  if (problem) return problem;
  const picture = async () => (await page.screenshot({ clip })).toString("base64");
  const withIt = await picture();
  await page.evaluate(() => (document.querySelector(".ap-host")?.shadowRoot ?? document).querySelector(".buy").style.setProperty("visibility", "hidden", "important"));
  return (await page.evaluate(difference, [withIt, await picture()])) * onScreen < 0.5 ? "painted over" : null;
}

const count = { pages: 0, passed: 0, "passed, but not to be seen": 0, "refused for the button": 0, "refused, but to be seen": 0, "refused for something else": 0 };
const wrong = new Map();
const inputs = times(Number(options.pages), options.important ? () => withImportant(makers[kind]()) : makers[kind]).entries();
const browser = await playwright[options.browser].launch();
/** Takes the next page until there are none. */
async function work() {
  const page = await (await browser.newContext()).newPage();
  let shown = "";
  // Nothing leaves this computer: the page and its pictures are answered here.
  await page.route("**/*", (route) =>
    route.fulfill(
      route.request().url().endsWith(".svg")
        ? { contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10" fill="green"/></svg>' }
        : { contentType: "text/html; charset=utf-8", body: shown },
    ),
  );
  for (const [i, input] of inputs) {
    const spec = definePageSpec({
      name: "compare",
      isolation: options.important || i % 2 ? "shadow-dom" : "scoped-css",
      css: { allowImportant: options.important },
      enabledBundles: ["core"],
      links: { policy: "https-and-anchors" },
      media: { images: { validateSrc: (src) => ({ ok: true, resolvedSrc: src }) } },
      slots: { buy: { protected: true, protectedClasses: ["buy"], cardinality: { min: 1, max: 1 } } },
    });
    const result = await renderPage(spec, input, { baseCss: "img{max-width:100%}", skipCardinalityChecks: false, resolveSlots: () => ({ buy: '<a class="buy" href="/buy">Buy for 10</a>' }) });
    count.pages++;
    let refused = result.errors.length > 0;
    if (refused && !result.errors.some((e) => e.code.startsWith("protected-slot"))) {
      count["refused for something else"]++;
      continue;
    }
    // Without a shadow root the site puts the page's CSS in its own head.
    const style = spec.isolation === "scoped-css" ? `<style>${result.css}</style>` : "";
    shown = `<!doctype html><meta name="viewport" content="width=device-width">${style}<body style="margin:0"><main id="site"><div>${result.html}</div><p id="after">site</p></main>`;
    if (lookAtParts && !refused) {
      await page.goto(`http://compare.test/${i}`);
      refused = (await lookAtParts(page)).length > 0;
    }
    let problem = null;
    for (const width of [380, 1200]) {
      await page.setViewportSize({ width, height: 800 });
      if (width === 380) await page.goto(`http://compare.test/${i}`);
      problem ??= await judge(page);
    }
    count[refused ? "refused for the button" : "passed"]++;
    if (refused && !problem) count["refused, but to be seen"]++;
    if (refused || !problem) continue;
    count["passed, but not to be seen"]++;
    wrong.set(problem, [...(wrong.get(problem) ?? []), input]);
  }
}
await Promise.all(times(16, work));
await browser.close();

console.log(`${kind}, ${options.browser}, seed ${options.seed}${options.important ? ", with !important" : ""}${options.look ? ", with the look" : ""}`);
console.table(count);
for (const [problem, pages] of [...wrong].sort((a, b) => b[1].length - a[1].length)) {
  console.log(`${pages.length} × ${problem}`);
  for (const { html, css } of pages.slice(0, Number(options.show))) console.log(`    ${html}\n    ${css}`);
}
