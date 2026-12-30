// Does the check tell the truth? This makes random pages with one protected button, asks the check about each, and measures in
// a real browser how much of the button a visitor can see and press, on a phone and on a desktop. Less than half is wrong.
//
//   pnpm build
//   node scripts/compare-with-browser.mjs hidden --pages 3000
//   node scripts/compare-with-browser.mjs covered --pages 3000 --look
//   node scripts/compare-with-browser.mjs covered --pages 3000 --seed 2 --browser firefox --show 3
//   node scripts/compare-with-browser.mjs colours --pages 3000 --important
//
// - `hidden`: broken HTML with rules that hide elements by their place. The check knows what a selector matches, so "passed, but
//   not to be seen" has to be 0.
// - `covered`: whole HTML whose blocks are moved, stretched and painted. The check reads HTML and CSS and does not know how large
//   anything is, so on its own this is never 0. "Refused, but to be seen" is what an honest page has to fear.
// - `colours`: rules that disagree about the colours of the button and of what is around it, on some screens, in light or dark,
//   in layers and through variables. Here the words themselves have to be readable, in light and in dark. What the check only
//   warns about has a line of its own; "passed, but not to be seen" has to be 0.
// - `mixed`: rules of every kind at once for the button and what is around it: size, place, colours, layers drawn by CSS,
//   animations, conditions inside each other, and values that a browser drops.
// - `--than <folder>` looks only at pages that an older release refuses for the button while this build passes them without a
//   warning. Each of those has to be fine to look at: "not to be seen" has to be 0. Run it before a release:
//     npm install --prefix /tmp/published pagebyagent@0.15.1
//     node scripts/compare-with-browser.mjs mixed --pages 20000 --than /tmp/published/node_modules/pagebyagent/dist
//
// - `--look` adds what `lookAtParts` says about the pages that pass, as when a page is published. What is left is what both miss.
//
// - `--important` is for a site with `css.allowImportant`: some declarations get `!important`, some rules stand in a @layer, in
//   @media, in @supports or in a @layer inside one of those, and others set the same properties to something else. All pages have a shadow root then.
//
// It needs playwright-core and its browsers, which this package does not install: PLAYWRIGHT=<folder of playwright-core> when it
// is somewhere else. `--dist <folder>` checks another build, such as an older release.
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { parseArgs } from "node:util";

const { values: options, positionals } = parseArgs({
  allowPositionals: true,
  options: { important: { type: "boolean", default: false }, look: { type: "boolean", default: false }, pages: { type: "string", default: "1000" }, seed: { type: "string", default: "1" }, browser: { type: "string", default: "chromium" }, show: { type: "string", default: "2" }, than: { type: "string" }, dist: { type: "string", default: resolve(import.meta.dirname, "../dist") } },
});
const kind = positionals[0];
if (!["hidden", "covered", "colours", "mixed"].includes(kind)) throw new Error("Say what to compare: hidden, covered, colours or mixed.");
if (options.than && options.important) throw new Error("An older release may not have allowImportant, so --than goes without --important.");

const { definePageSpec } = await import(resolve(options.dist, "spec/index.js"));
const { renderPage } = await import(resolve(options.dist, "render/index.js"));
const older = options.than ? { ...(await import(resolve(options.than, "spec/index.js"))), ...(await import(resolve(options.than, "render/index.js"))) } : null;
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
  colours: () => {
    const COLOURS = ["#fff", "#fff", "#063", "#063", "#000", "#ffe08a", "white", "rgb(0 102 51)", "transparent", "var(--c)", "var(--c)", "var(--d, #063)", "light-dark(#fff,#063)", "currentcolor", "inherit", "unset"];
    const [ink, ground] = [() => pick(COLOURS), () => pick(COLOURS)];
    const style = () =>
      pick([
        () => `color:${ink()}`,
        () => `color:${ink()}`,
        () => `background:${ground()}`,
        () => `background-color:${ground()}`,
        () => `background:linear-gradient(${pick(["#063,#063", "#fff,#fff", "#063,#000"])})`,
        () => `background-image:${pick(["none", "linear-gradient(#063,#063)"])}`,
        () => `background-size:${pick(["0 0", "auto"])}`,
        () => `-webkit-text-fill-color:${ink()}`,
        () => `--${pick(["c", "c", "d"])}:${pick(["#063", "#fff", "#000", "initial"])}`,
        () => `color-scheme:${pick(["light", "dark", "light dark"])}`,
        () => `box-shadow:inset 0 0 0 99px ${pick(["#063", "#000"])}`,
        () => `-webkit-text-stroke:${pick(["2px", "0"])} ${ink()}`,
      ])();
    const target = () => pick([".buy", ".buy", ".w .buy", "a", ".w a", ".box", ".w", "div a", ".buy::first-line", ".box > *", "*"]);
    const rule = () => `${target()}{${times(1 + upTo(2), style).join(";")}}`;
    const some = (rule) => pick([rule, rule, rule, `@media (max-width:600px){${rule}}`, `@media (min-width:700px){${rule}}`, `@media (prefers-color-scheme:dark){${rule}}`, `@supports (color:red){${rule}}`, `@supports (color:nonsense){${rule}}`]);
    return { html: `<div class="w"><p>Words</p><div class="box">${SLOT}</div></div>`, css: `.w{--c:#fff;background:#fff;color:#000}${times(1 + upTo(4), () => some(rule())).join("")}` };
  },
  mixed: () => {
    const COLOURS = ["#063", "#063", "#fff", "#fff", "#111", "var(--c)", "var(--d, #063)", "currentcolor", "inherit", "unset", "transparent", "light-dark(#063,#fff)", "rgb(255, 255 255)", "hsl(0,0,100)"];
    const colour = () => pick(COLOURS);
    const style = () =>
      pick([
        () => `color:${colour()}`,
        () => `background:${colour()}`,
        () => `background-color:${colour()}`,
        () => `background-image:${pick(["none", "linear-gradient(#063,#063)", "linear-gradient(#fff,#fff)", "linear-gradient(#fff,#063)", "linear-gradient(4px,#063,#063)"])}`,
        () => `background-size:${pick(["0 0", "50% 50%", "99% 99%", "300px 90px", "auto", "100% 3px"])}`,
        () => `background-repeat:${pick(["no-repeat", "repeat", "repeat-x", "repeat repeat"])}`,
        () => `background-blend-mode:${pick(["screen", "multiply", "difference", "normal"])}`,
        () => `--${pick(["c", "d"])}:${pick(["#063", "#fff"])}`,
        () => `color-scheme:${pick(["dark", "light"])}`,
        () => pick(["filter:invert(1)", "filter:none", "filter:contrast(0)", "mix-blend-mode:screen", "mix-blend-mode:difference", "backdrop-filter:invert(1)"]),
        () => `opacity:${pick(["1", ".4", ".8", "0", "calc(1px)"])}`,
        () => pick(["display:none", "display:block", "display:flex", "display:grid", "display:inline", "display:inline-block", "display:contents", "visibility:hidden", "visibility:visible"]),
        () => `width:${pick(["300vw", "50px", "100%", "3px", "900px"])}`,
        () => `height:${pick(["0", "10px", "50px", "auto", "max(40)"])}`,
        () => pick(["overflow:hidden", "overflow:hidden", "overflow:auto", "padding:0", "padding:20px", "padding-left:100vw", "line-height:0", "min-height:60px"]),
        () => pick(["text-align:right", "text-align:center", "text-align:end", "text-align-last:right", "justify-content:center", "justify-content:flex-end", "justify-items:end", "align-items:flex-end", "flex-direction:column", "flex-direction:row-reverse"]),
        () => `margin-${pick(["left", "right", "top"])}:${pick(["-300px", "-100px", "200px", "100vw", "auto", "0"])}`,
        () => pick(["text-indent:-150px", "text-indent:500px", "text-indent:0", "vertical-align:-90px", "float:left", "float:right"]),
        () => pick(["position:absolute", "position:relative", "position:static", "left:-300px", "left:100%", "left:0", "top:-90px", "top:300px", "top:0", "z-index:-1", "z-index:2"]),
        () => pick(["translate:-300px", "translate:0 200px", "translate:none", "transform:scale(0)", "transform:none", "scale:.2", "scale:1"]),
        () => pick(["box-shadow:inset 0 0 0 12px #fff", "box-shadow:inset 0 0 40px 12px #fff", "box-shadow:none", "text-decoration:line-through 40px #063", "text-decoration:underline"]),
        () => pick(["grid-auto-rows:0", "grid-template-rows:0", "grid-template-columns:1fr 1fr"]),
        () => `animation:${pick(["k .1s forwards", "k 1s infinite", "l .1s both", "k .1s .5 forwards", "k 3s 1000", "l .1s reverse forwards", "m .1s forwards"])}`,
      ])();
    const target = () => pick([".w", ".box", ".in", "a", ".w .buy", ".w .buy", "*", ".art", "div", "a:not(:hover)", ".buy::first-line", ".w .buy::before", ".box::after", "h1"]);
    const rule = () => { const at = target(); return `${at}{${/before|after/.test(at) ? `content:"";position:absolute;inset:0;` : ""}${times(1 + upTo(3), style).join(";")}}`; };
    const NEW = "(color:oklch(from red l c h))";
    const some = (rule) => pick([rule, rule, rule, rule, rule, rule, `@layer x{${rule}}`, `@media (max-width:600px){${rule}}`, `@media (prefers-color-scheme:dark){${rule}}`, `@supports ${NEW}{${rule}}`, `@supports not ${NEW}{${rule}}`, `@supports ${NEW}{@supports not (display:nonsense){${rule}}}`, `@media (min-width:600px){@layer x{${rule}}}`]);
    const inner = upTo(6) ? "" : ` style="${style()};${style()}"`;
    return {
      html: `<main class="w"><h1>Title</h1><p>one</p><div class="box">${upTo(3) ? "" : "Hi "}<div class="in"${inner}>${SLOT}</div></div><div class="art">x</div>${pick(["", "<p>five</p><p>six</p><p>seven</p>"])}</main>`,
      css: `${upTo(2) ? ".w{background:#fff}" : ""}${times(1 + upTo(4), () => some(rule())).join("")}@keyframes k{to{color:#063}}@keyframes l{50%{opacity:0}100.0%{background:#fff}}@keyframes m{to{translate:0 -300px}}`,
    };
  },
};
/** What the site gives the button in the pages about colours. */
const LOOK = ".buy{display:inline-block;padding:10px 20px;font:700 18px sans-serif;color:#fff;background:#063}";

/** The same page with `!important`, layers and rules that disagree. */
function withImportant({ html, css }) {
  const SHOW = ["display:block", "visibility:visible", "opacity:1", "position:static", "height:auto;overflow:visible", "transform:none", "clip-path:none", "z-index:3", "position:relative"];
  const HIDE = kind === "colours" ? ["color:#063", "background:#fff", "color:#fff", "--c:#063"] : kind === "hidden" ? ["display:none", "visibility:hidden", "opacity:0", "transform:scale(0)"] : ["position:absolute", "z-index:2", "background:red"];
  const CONDITIONS = ["@media (max-width:600px)", "@media (min-width:700px)", "@supports (display:grid)", "@supports (display:nonsense)", "@media print"];
  const more = times(1 + upTo(3), () => `${pick(["", "", "div ", "* "])}${pick(["*", "div", "a", "li", "p", ...(kind === "colours" ? [".buy", ".box"] : CLASSES).map((c) => `.${c}`.replace("..", "."))])}{${pick(upTo(2) ? SHOW : HIDE)}}`);
  const rules = [...css.match(/@[^{}]+\{[^{}]*\{[^{}]*\}\}|[^{}]+\{[^{}]*\}/g), ...more].sort(() => upTo(3) - 1);
  const marked = rules.map((rule) => {
    const loud = rule.replace(/(content:"")|([\w-]+:[^;{}]+)(?=[;}])/g, (all, content) => (content || upTo(2) ? all : `${all}!important`));
    return pick([loud, loud, loud, `@layer x{${loud}}`, `@layer y{${loud}}`, `@layer x.z{${loud}}`, `@media (max-width:600px){${loud}}`, `${pick(CONDITIONS)}{@layer ${pick(["x", "y", "z"])}{${loud}}}`]);
  });
  return { html, css: pick(["", "@layer y,x;", `${pick(CONDITIONS)}{@layer y,x;}`]) + marked.join("") };
}

/** Runs in the browser. Paints the button in one colour. What is wrong with it, or where it is and how much of it is on the screen. */
function paint() {
  const root = document.querySelector(".ap-host")?.shadowRoot ?? document;
  const buy = root.querySelector(".buy");
  if (!buy) return { problem: "not on the page" };
  if (!root.querySelector(".ap-page")?.contains(buy)) return { problem: "outside its page" };
  if (document.querySelector("#after")?.parentElement?.id !== "site") return { problem: "the site around it is broken" };
  buy.style.cssText = "background:#f0f!important;color:#f0f!important;box-shadow:none!important";
  if (!buy.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return { problem: "hidden" };
  // Its first line, when it does not fit on one. Only the page itself scrolls: nobody can scroll a box with overflow: hidden.
  // Of a button that is much wider than its words, only where those are.
  const place = () => {
    const box = buy.getClientRects()[0] ?? new DOMRect();
    if (box.width < 300 || !buy.firstChild) return box;
    const words = document.createRange();
    words.selectNodeContents(buy);
    const { x, width } = words.getBoundingClientRect();
    return new DOMRect(x, box.y, width, box.height);
  };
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

/** Whether nobody can read the words of the button, as they look now: they are taken away, and that has to make a difference. */
async function unreadable(page) {
  const box = await page.evaluate(() => {
    // Only where the words are: the button can be much wider.
    const words = document.createRange();
    words.selectNodeContents((document.querySelector(".ap-host")?.shadowRoot ?? document).querySelector(".buy"));
    const { x, y, width, height } = words.getBoundingClientRect();
    return { x, y, width, height };
  });
  const picture = async () => (await page.screenshot({ clip: box })).toString("base64");
  const withThem = await picture();
  if (box.width < 1 || box.height < 1) return "no words";
  const words = await page.evaluate(() => {
    const text = (document.querySelector(".ap-host")?.shadowRoot ?? document).querySelector(".buy").firstChild;
    const was = text.data;
    // As wide as before, with nothing in it to see.
    text.data = was.replace(/\S/g, "\u2007");
    return was;
  });
  const without = await picture();
  await page.evaluate((was) => { (document.querySelector(".ap-host")?.shadowRoot ?? document).querySelector(".buy").firstChild.data = was; }, words);
  return (await page.evaluate(difference, [withThem, without])) < 0.02 ? "words nobody can read" : null;
}

const count = { pages: 0, passed: 0, "passed, but not to be seen": 0, "not to be seen, with a warning": 0, "refused for the button": 0, "refused, but to be seen": 0, "refused for something else": 0 };
const wrong = new Map();
const strict = [];
if (older) count["refused by the other one, and passed here without a warning"] = 0;
/** Where this build says less than the older one. */
const looser = [];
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
    const config = {
      name: "compare",
      isolation: options.important || i % 2 ? "shadow-dom" : "scoped-css",
      css: { allowImportant: options.important },
      enabledBundles: ["core"],
      links: { policy: "https-and-anchors" },
      media: { images: { validateSrc: (src) => ({ ok: true, resolvedSrc: src }) } },
      slots: { buy: { protected: true, protectedClasses: ["buy"], cardinality: { min: 1, max: 1 } } },
    };
    const spec = definePageSpec(config);
    const settings = { baseCss: kind === "colours" || kind === "mixed" ? LOOK : "img{max-width:100%}", skipCardinalityChecks: false, resolveSlots: () => ({ buy: '<a class="buy" href="/buy">Buy for 10</a>' }) };
    const result = await renderPage(spec, input, settings);
    count.pages++;
    let refused = result.errors.length > 0;
    if (refused && !result.errors.some((e) => e.code.startsWith("protected-slot"))) {
      count["refused for something else"]++;
      continue;
    }
    if (older) {
      if (refused || result.warnings.some((w) => /^protected-slot-(?:unsure|hover)$/.test(w.code))) continue;
      const before = await older.renderPage(older.definePageSpec(config), input, settings);
      if (!before.errors.some((e) => e.code.startsWith("protected-slot"))) continue;
      count["refused by the other one, and passed here without a warning"]++;
      looser.push([before.errors[0].message, input]);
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
      // The end of short animations is what stays.
      if (kind === "mixed") await page.waitForTimeout(width === 380 ? 250 : 0);
      if (kind !== "colours") problem ??= await judge(page);
      if (kind === "mixed") await page.evaluate(() => { const buy = (document.querySelector(".ap-host")?.shadowRoot ?? document).querySelector(".buy"); if (buy) buy.style.cssText = ""; });
      if (kind === "colours" || (kind === "mixed" && !problem)) for (const colorScheme of ["light", "dark"]) {
        await page.emulateMedia({ colorScheme });
        problem ??= await unreadable(page).catch(() => "off the screen");
      }
    }
    await page.emulateMedia({ colorScheme: "light" });
    count[refused ? "refused for the button" : "passed"]++;
    if (refused && !problem) count["refused, but to be seen"]++;
    if (refused || !problem) {
      if (refused && !problem) strict.push(input);
      continue;
    }
    if (result.warnings.some((w) => w.code === "protected-slot-unsure")) {
      count["not to be seen, with a warning"]++;
      continue;
    }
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
if (looser.length) console.log(`${looser.length} × refused by the other one, and passed here`);
for (const [reason, { html, css }] of looser.slice(0, Number(options.show))) console.log(`    ${reason}\n    ${html}\n    ${css}`);
if (strict.length) console.log(`${strict.length} × refused, but to be seen`);
for (const { html, css } of strict.slice(0, Number(options.show))) console.log(`    ${html}\n    ${css}`);
