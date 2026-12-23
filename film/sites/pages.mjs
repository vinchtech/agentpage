// The example pages in the film: for the four sites that have no pages of makers yet. They go through the real check and
// renderer (`pnpm build` first). Writes pages.js, which the film loads.
import { readFileSync, writeFileSync } from "node:fs";
import { definePageSpec, renderPage } from "../../dist/index.js";
import { BASE_CSS } from "../../dist/behaviours/index.js";

const TICK = `<svg viewBox="0 0 24 24"><path d="M12 1l3 2.4 3.8-.2 1 3.7 3.200 2.100-1.400 3.500 1.400 3.500-3.200 2.100-1 3.700-3.800-.200L12 24l-3-2.400-3.800.200-1-3.700L1 16l1.400-3.500L1 9l3.200-2.100 1-3.700 3.800.200z" fill="#e3b45c"/><path d="M7 12.300l3.400 3.400L17 9" fill="none" stroke="#2c0a14" stroke-width="2.800"/></svg>`;
/** What each site draws itself, whatever the page around it looks like. */
const SLOTS = {
  verified: `<span class="keep derivite">${TICK}LinkedIn verified</span>`,
  reply: `<span class="keep derivite go">Invite Noor</span>`,
  price: `<span class="keep popup"><b>€ 34</b>incl. VAT</span>`,
  buy: `<span class="keep popup go">Pay</span>`,
  play: `<span class="keep games">Play</span>`,
  dates: `<span class="keep peper">15 Jan to 28 Mar 2027</span>`,
  visit: `<span class="keep peper go">Plan your visit</span>`,
};
const spec = definePageSpec({
  name: "sites",
  isolation: "shadow-dom",
  enabledBundles: ["core"],
  slots: Object.fromEntries(Object.keys(SLOTS).map((name) => [name, { protected: true, cardinality: { max: 1 }, description: `The site draws this: ${name}.` }])),
  links: { policy: "https-and-anchors" },
  media: { images: { validateSrc: () => ({ ok: false, reason: "no images here" }) } },
  fonts: { allowedFamilies: new Set(["Anton", "Abril Fatface", "Big Shoulders Display", "Space Mono", "Pacifico", "Fraunces", "Bungee"]), maxFonts: 2 },
});

// ---- Derivite: a page for one job, by a sound engineer
const channels = [["Voice", 78], ["Guitar", 46], ["Drums", 38], ["Ego", 6], ["Coffee", 92]];
const desk = {
  html: `<header>
  <small>For the sound job at The Low Hall</small>
  <h1>Your quiet singer.<br>In the back row.</h1>
  <p>I’m Noor. I turn the guitars down until you can hear why people came.</p>
  <div class="facts"><ap-slot name="verified"></ap-slot> <ap-slot name="reply"></ap-slot></div>
</header>
<div class="desk">${channels.map(([name], i) => `<div class="ch c${i}"><b class="lamp"></b><div class="slit"><i></i></div><span>${name}</span></div>`).join("")}</div>`,
  css: `.ap-page { background: #e9e4d8; color: #17181a; display: grid; grid-template-columns: 1.02fr 1fr; font-family: "Big Shoulders Display", sans-serif; }
header { padding: 6cqh 1cqw 0 4cqw; }
small { font: 700 1.35cqw/1.2 "Space Mono", monospace; background: #17181a; color: #e9e4d8; padding: .4em .7em; }
h1 { margin: 5cqh 0 0; font-size: 6.9cqw; font-weight: 900; line-height: .92; letter-spacing: -.01em; }
p { margin: 4cqh 0 0; font: 700 1.7cqw/1.4 "Space Mono", monospace; max-width: 25em; }
.facts { display: flex; gap: 2.2cqw; margin-top: 11cqh; }
.desk { display: flex; background: #26282c; padding: 5cqh 2cqw; gap: 1cqw; }
.ch { flex: 1; display: flex; flex-direction: column; align-items: center; background: #33363c; padding: 3cqh 0 2.5cqh; color: #fff; }
.lamp { width: 1.6cqw; height: 1.6cqw; border-radius: 50%; background: #ff5a1f; animation: lamp 1s steps(2) infinite; }
.slit { position: relative; flex: 1; width: .7cqw; margin: 4cqh 0; background: #0c0d0f; }
.slit i { position: absolute; left: -2.4cqw; width: 5.5cqw; height: 9cqh; margin-bottom: -4cqh; background: linear-gradient(#ff8a4d 0 44%, #fff 44% 56%, #ff5a1f 56%); animation: ride 2s ease-in-out infinite alternate; }
.ch span { font-size: 2.3cqw; font-weight: 800; }
${channels.map(([, level], i) => `.c${i} i { bottom: ${level}%; animation-delay: -${i * 0.37}s; } .c${i} .lamp { animation-delay: -${i * 0.25}s; }`).join("\n")}
.c3 .slit i { background: linear-gradient(#777 0 44%, #fff 44% 56%, #555 56%); animation: none; }
.c3 .lamp { background: #555; animation: none; }
@keyframes ride { from { transform: translateY(1.5cqh); } to { transform: translateY(-2.5cqh); } }
@keyframes lamp { from { opacity: 1; } to { opacity: .25; } }
@container (max-aspect-ratio: 1.1/1) {
  .ap-page { grid-template-columns: 1fr; grid-template-rows: 60cqh 1fr; }
  header { padding: 4cqh 6cqw 0; }
  small { font-size: 2.9cqw; } h1 { font-size: 12.5cqw; margin-top: 3cqh; } p { font-size: 3.2cqw; margin-top: 2.2cqh; } .facts { margin-top: 7cqh; gap: 4cqw; }
  .desk { padding: 2cqh 4cqw; gap: 2cqw; } .ch { padding: 1.5cqh 0; } .lamp { width: 3cqw; height: 3cqw; } .slit { width: 1.4cqw; margin: 3.2cqh 0; } .slit i { left: -5cqw; width: 11.4cqw; height: 5cqh; margin-bottom: -2cqh; } .ch span { font-size: 4.6cqw; }
}`,
};

// ---- Mijn Pop-up: a shop with one frog on the shelf, in four wallpapers
const frog = (body, belly) => `<svg viewBox="0 0 300 240" aria-hidden="true">
  <g fill="${body}"><ellipse cx="150" cy="160" rx="112" ry="78"/><ellipse cx="150" cy="112" rx="92" ry="62"/><circle cx="92" cy="62" r="34"/><circle cx="208" cy="62" r="34"/><ellipse cx="54" cy="206" rx="50" ry="30"/><ellipse cx="246" cy="206" rx="50" ry="30"/></g>
  <ellipse cx="150" cy="184" rx="64" ry="48" fill="${belly}"/>
  <g class="eyes"><circle cx="92" cy="60" r="22" fill="#fff"/><circle cx="208" cy="60" r="22" fill="#fff"/><circle cx="97" cy="62" r="12" fill="#14241c"/><circle cx="203" cy="62" r="12" fill="#14241c"/></g>
  <path d="M84 118q66 44 132 0" fill="none" stroke="#14241c" stroke-width="7" stroke-linecap="round"/>
</svg>`;
const shopHtml = `<div class="sign"><h1>Frog &amp; Daughter</h1><p>One frog at a time. By hand.</p></div>
<div class="shelf">
  <div class="frog a">${frog("#4c9a3f", "#d8e8a0")}</div>
  <div class="frog b">${frog("#e0662f", "#ffd9a8")}</div>
  <div class="frog c">${frog("#3f7fc4", "#cfe6ff")}</div>
</div>
<div class="counter"><p>Gerald, glazed clay. There is only one Gerald.</p> <div class="pay"><ap-slot name="price"></ap-slot> <ap-slot name="buy"></ap-slot></div></div>`;
const shopCss = (paper, sign) => `.ap-page { ${paper} color: #2b1608; font-family: Fraunces, serif; }
.sign { position: absolute; left: 50%; top: 6cqh; transform: translateX(-50%); background: ${sign}; border: .5cqw solid #2b1608; padding: 2.4cqh 3.4cqw 3cqh; text-align: center; white-space: nowrap; }
h1 { margin: 0; font: 400 6.2cqw/1 "Abril Fatface", serif; }
p { margin: 0; font-size: 1.9cqw; font-weight: 600; line-height: 1.25; }
.sign p { margin-top: 2.6cqh; }
.shelf { position: absolute; left: 0; right: 0; bottom: 20cqh; display: flex; justify-content: center; align-items: flex-end; gap: 5cqw; border-bottom: 3.2cqh solid #7a4420; }
.frog { width: 17cqw; animation: hop 1s infinite; } .frog svg { display: block; width: 100%; }
.b { width: 23cqw; animation-delay: -.5s; } .c { animation-delay: -.25s; }
.counter { position: absolute; left: 0; right: 0; bottom: 0; height: 20cqh; box-sizing: border-box; background: #2b1608; color: #ffeccd; display: flex; align-items: center; justify-content: space-between; padding: 0 4cqw; }
.pay { display: flex; gap: 1.6cqw; }
@keyframes hop { 0%, 30%, 100% { transform: none; } 12% { transform: translateY(-4cqh) scaleY(1.05); } 24% { transform: scaleY(.95); } }
.frog { transform-origin: 50% 100%; }
@container (max-aspect-ratio: 1.1/1) {
  .sign { top: 7cqh; padding: 2cqh 4cqw 2.4cqh; border-width: 1cqw; } h1 { font-size: 10.4cqw; } p { font-size: 3.7cqw; } .sign p { margin-top: 1.6cqh; }
  .shelf { bottom: 27cqh; gap: 2cqw; border-bottom-width: 2.4cqh; } .frog { width: 27cqw; } .b { width: 38cqw; }
  .counter { height: 27cqh; flex-direction: column; justify-content: center; align-items: flex-start; gap: 6cqh; padding: 0 6cqw; } .pay { gap: 4cqw; }
}`;
const papers = [
  ["background: repeating-linear-gradient(90deg, #f4a6b8 0 4cqw, #ffe3e0 4cqw 8cqw);", "#fff6df"],
  ["background: radial-gradient(circle at 50% 100%, #0f7a5a 0 28%, #ffd76b 29% 42%, #0f7a5a 43% 56%, #ffd76b 57% 68%, transparent 69%) 0 0 / 10cqw 5cqw, #0f7a5a;", "#ffd76b"],
  ["background: conic-gradient(#ff7a3d 25%, #fff0d2 0 50%, #ff7a3d 0 75%, #fff0d2 0) 0 0 / 11cqw 11cqw;", "#bfe3ff"],
  ["background: radial-gradient(circle, #fff 0 19%, transparent 20%) 0 0 / 7cqw 7cqw, radial-gradient(circle, #ffb3d1 0 19%, transparent 20%) 3.5cqw 3.5cqw / 7cqw 7cqw, #6a4bd6;", "#fff"],
];

// ---- Games AI Made: the page of a game about a moth
const wing = `<svg viewBox="0 0 120 90" aria-hidden="true"><g class="w l"><path d="M58 40C40 2 6 4 4 30s26 30 54 16z" fill="#e8dcc0"/><path d="M58 46C38 48 20 66 30 80s26-6 29-28z" fill="#c9b78f"/><circle cx="26" cy="28" r="7" fill="#6b5633"/></g><g class="w r"><path d="M62 40C80 2 114 4 116 30s-26 30-54 16z" fill="#e8dcc0"/><path d="M62 46C82 48 100 66 90 80s-26-6-29-28z" fill="#c9b78f"/><circle cx="94" cy="28" r="7" fill="#6b5633"/></g><ellipse cx="60" cy="46" rx="6" ry="22" fill="#4a3a20"/></svg>`;
const moth = {
  html: `<div class="glow"></div>
<div class="cord"></div>
<div class="bulb"></div>
<div class="orbit o1"><div class="moth">${wing}</div></div>
<div class="orbit o2"><div class="moth">${wing}</div></div>
<div class="orbit o3"><div class="moth">${wing}</div></div>
<div class="words"><h1>Moth</h1><p>There is a lamp. You are a moth. You know what to do.</p><ap-slot name="play"></ap-slot></div>`,
  css: `.ap-page { background: #0b0a12; color: #ffe9b0; font-family: Bungee, sans-serif; }
.glow { position: absolute; left: 70cqw; top: 46cqh; width: 90cqw; height: 90cqw; margin: -45cqw; border-radius: 50%; background: radial-gradient(circle, #ffd257 0, #c9822299 14%, #6b3c1455 34%, transparent 66%); animation: glow 2s ease-in-out infinite alternate; }
.cord { position: absolute; left: 69.8cqw; top: 0; width: .4cqw; height: 32cqh; background: #ffe9b0; }
.bulb { position: absolute; left: 65.5cqw; top: 31cqh; width: 9cqw; height: 11cqw; border-radius: 50% 50% 46% 46%; background: #fff6d0; box-shadow: 0 0 5cqw 2cqw #ffd257; }
.orbit { position: absolute; left: 70cqw; top: 48cqh; width: 0; height: 0; animation: orbit 4s linear infinite; }
.moth { position: absolute; left: 12cqw; top: -3cqw; width: 8cqw; } .moth svg { display: block; width: 100%; }
.o2 { animation-duration: 5s; animation-direction: reverse; } .o2 .moth { left: 17cqw; width: 6cqw; }
.o3 { animation-duration: 8s; animation-delay: -3s; } .o3 .moth { left: 9.5cqw; width: 5cqw; }
.w { animation: flap .25s ease-in-out infinite alternate; transform-origin: 60px 45px; }
.words { position: absolute; left: 4.5cqw; top: 13cqh; width: 46cqw; }
h1 { margin: 0; font-size: 14.5cqw; font-weight: 400; line-height: .9; }
p { margin: 4cqh 0 6.5cqh; font: 700 2cqw/1.4 "Space Mono", monospace; }
@keyframes orbit { to { transform: rotate(360deg); } }
@keyframes flap { from { transform: scaleX(1); } to { transform: scaleX(.45); } }
@keyframes glow { from { opacity: .8; } to { opacity: 1; } }
@container (max-aspect-ratio: 1.1/1) {
  .glow { left: 50cqw; top: 31cqh; width: 150cqw; height: 150cqw; margin: -75cqw; } .cord { left: 49.6cqw; width: .8cqw; height: 20cqh; } .bulb { left: 42cqw; top: 19.5cqh; width: 16cqw; height: 20cqw; }
  .orbit { left: 50cqw; top: 28cqh; } .moth { left: 20cqw; width: 14cqw; } .o2 .moth { left: 30cqw; width: 11cqw; } .o3 .moth { left: 16cqw; width: 9cqw; }
  .words { left: 6cqw; top: 48cqh; width: 88cqw; } h1 { font-size: 25cqw; } p { font-size: 4.2cqw; margin: 2cqh 0 5cqh; }
}`,
};

// ---- Peperbus: a poster whose rain falls on into the page
const rain = {
  html: `<div class="poster"><div class="lines"></div><h1>Rain,<br>indoors</h1></div>
<div class="fall"></div>
<div class="puddles"><i></i><i></i><i></i><i></i></div>
<div class="below">
  <p class="big">Eleven ceilings that leak on purpose.</p>
  <ul><li><b>Room 1</b> Drizzle</li><li><b>Room 4</b> Thunder, twice an hour</li><li><b>Room 9</b> The nice kind, on a tent</li></ul>
  <div class="facts"><ap-slot name="dates"></ap-slot> <ap-slot name="visit"></ap-slot></div>
</div>`,
  css: `.ap-page { background: #0a2bff; color: #fff; font-family: Anton, sans-serif; }
.poster { position: relative; height: 40.8cqw; background: #fff; color: #0a2bff; overflow: hidden; }
.lines, .fall { position: absolute; left: 0; right: 0; top: 0; }
.lines { height: 100%; background: repeating-linear-gradient(90deg, #0a2bff 0 .5cqw, transparent .5cqw 2.5cqw); }
h1 { position: absolute; left: 3cqw; top: 4cqw; margin: 0; font-size: 18cqw; line-height: .96; font-weight: 400; text-transform: uppercase; color: #ff3d6e; }
.fall { top: 40.8cqw; bottom: 0; background: linear-gradient(transparent 0 50%, #0a2bff 50%) 0 0 / 100% 9cqw, repeating-linear-gradient(90deg, #fff 0 .5cqw, transparent .5cqw 2.5cqw); animation: fall .5s linear infinite; opacity: .5; }
.below { position: relative; padding: 7cqw 4cqw 0; }
.big { margin: 0; font-size: 8.6cqw; line-height: 1.04; text-transform: uppercase; max-width: 9em; background: #0a2bff; }
ul { list-style: none; margin: 4cqw 0; padding: 0; background: #0a2bff; width: 58cqw; }
li { font-size: 3.6cqw; line-height: 1.2; padding: 1.1cqw 0; border-top: .4cqw solid #fff; } b { font-weight: 400; color: #ff8fab; margin-right: 1.5cqw; }
.facts { display: flex; gap: 2.4cqw; padding-top: 2.6cqw; }
.puddles i { position: absolute; border: .5cqw solid #fff; border-radius: 50%; width: 16cqw; height: 5cqw; right: 6cqw; bottom: 8cqw; animation: ring 1s ease-out infinite; }
.puddles i:nth-child(2) { right: 18cqw; bottom: 3cqw; animation-delay: -.5s; } .puddles i:nth-child(3) { right: 3cqw; bottom: 17cqw; animation-delay: -.25s; } .puddles i:nth-child(4) { right: 21cqw; bottom: 13cqw; animation-delay: -.75s; }
@keyframes fall { to { background-position: 0 9cqw, 0 0; } }
@keyframes fall-tall { to { background-position: 0 16cqw, 0 0; } }
@keyframes ring { from { transform: scale(.1); opacity: 1; } to { transform: scale(1.2); opacity: 0; } }
@container (max-aspect-ratio: .8/1) {
  .poster { height: 118cqw; } .fall { top: 118cqw; } h1 { font-size: 28cqw; left: 5cqw; top: 8cqw; }
  .lines { background: repeating-linear-gradient(90deg, #0a2bff 0 1cqw, transparent 1cqw 5cqw); }
  .fall { background: linear-gradient(transparent 0 50%, #0a2bff 50%) 0 0 / 100% 16cqw, repeating-linear-gradient(90deg, #fff 0 1cqw, transparent 1cqw 5cqw); animation-name: fall-tall; }
  .below { padding: 12cqw 6cqw 0; } .big { font-size: 14cqw; } ul { width: 88cqw; margin: 7cqw 0; } li { font-size: 6.6cqw; } .facts { gap: 4cqw; padding-top: 4cqw; }
  .puddles i { width: 30cqw; height: 9cqw; border-width: 1cqw; }
}`,
};

const pages = { desk, ...Object.fromEntries(papers.map(([paper, sign], i) => [`shop${i}`, { html: shopHtml, css: shopCss(paper, sign) }])), moth, rain };
const out = {};
for (const [name, page] of Object.entries(pages)) {
  const result = await renderPage(spec, page, { skipCardinalityChecks: false, baseCss: BASE_CSS, resolveSlots: (uses) => new Map(uses.map((u) => [u, SLOTS[u.name]])) });
  if (result.errors.length) throw new Error(`${name}: ${JSON.stringify(result.errors.slice(0, 5), null, 1)}`);
  if (result.warnings.length) console.log(name, result.warnings.map((w) => `${w.code}: ${w.message}`));
  out[name] = { css: result.css, body: result.bodyHtml };
}
writeFileSync(new URL("pages.js", import.meta.url), `// Made by pages.mjs. Do not edit.\nexport const SITE = ${JSON.stringify(BASE_CSS + readFileSync(new URL("site.css", import.meta.url), "utf8"))};\nexport const PAGES = ${JSON.stringify(out, null, 1)};\n`);
