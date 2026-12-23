// The agent pages in the film. They go through the real check and renderer (`pnpm build` first), and the refused draft
// shows the real answer. Writes pages.js, which the film loads.
import { writeFileSync } from "node:fs";
import { definePageSpec, renderPage } from "../dist/index.js";
import { BASE_CSS } from "../dist/behaviours/index.js";

const spec = definePageSpec({
  name: "film",
  isolation: "shadow-dom",
  enabledBundles: ["core"],
  slots: { order: { protected: true, cardinality: { max: 1 }, description: "The order button. The site draws it." } },
  links: { policy: "https-and-anchors" },
  media: { images: { validateSrc: () => ({ ok: false, reason: "no images here" }) } },
  fonts: { allowedFamilies: new Set(["Anton", "Unbounded", "Abril Fatface", "Big Shoulders Display", "Space Mono"]), maxFonts: 2 },
});

const rosaHtml = (link) => `<header>
  <p>Wood fire since 1984</p>
  <h1>Da Rosa</h1>
  ${link}
</header>
<svg class="pizza" viewBox="-100 -100 200 200" aria-hidden="true">
  <circle r="98" fill="#f2b45c"/>
  <circle r="84" fill="#ffe08a"/>
  <g fill="#e2231a">
    <circle cx="38" cy="-40" r="15"/>
    <circle cx="-46" cy="-30" r="15"/>
    <circle cx="6" cy="10" r="15"/>
    <circle cx="-34" cy="40" r="15"/>
    <circle cx="52" cy="26" r="15"/>
    <circle cx="-4" cy="-66" r="13"/>
    <circle cx="16" cy="62" r="13"/>
  </g>
  <g fill="#0b7a4b">
    <path d="M-20-30q14-20 28-4q-12 16-28 4z"/>
    <path d="M26 34q18-8 22 12q-20 8-22-12z"/>
    <path d="M-66 8q6-20 24-12q-2 20-24 12z"/>
  </g>
</svg>
<ul>
  <li>Margherita <b>9</b></li>
  <li>Diavola <b>12</b></li>
  <li>Bufala <b>14</b></li>
</ul>`;

const rosaCss = `.ap-page {
  background: #d9200f;
  color: #fff3d6;
  overflow: hidden;
  position: relative;
}
h1 {
  font: 400 min(29cqw, 46cqh)/.95 Anton;
  white-space: nowrap;
  text-transform: uppercase;
  margin: 0;
}
header {
  text-align: center;
  padding-top: 5cqh;
}
header p {
  font: 700 2.4cqw/1 "Space Mono";
  margin: 0 0 2cqh;
}
.pizza {
  position: absolute;
  width: 74cqw;
  left: 13cqw;
  top: 50cqh;
  animation: turn 40s linear infinite;
}
ul {
  position: absolute;
  inset: auto 3cqw 4cqh;
  display: flex;
  justify-content: space-between;
  list-style: none;
  margin: 0;
  padding: 0;
}
li {
  background: #fff3d6;
  color: #7d0f05;
  font: 700 2.2cqw/1 "Space Mono";
  padding: 1.6cqw 2cqw;
}
a {
  position: absolute;
  top: 4cqh;
  right: 3cqw;
  color: #fff3d6;
  font: 700 2cqw/1 "Space Mono";
}
@keyframes turn {
  to { transform: rotate(1turn); }
}`;

// Knob rows for the synth page.
const knob = (x, y, a, c) => `<g transform="translate(${x} ${y})"><circle r="34" fill="${c}"/><path d="M0 0V-30" stroke="#f3ead8" stroke-width="7" transform="rotate(${a})"/></g>`;
const angles = [-120, 40, 95, -30, 10, 130, -75, 60, -140, 20, 75, -10, 110, -55, 35, -100, 140, 0, -65, 85, 25];
const knobs = angles.map((a, i) => knob(60 + (i % 7) * 100, 60 + Math.floor(i / 7) * 100, a, ["#23211f", "#ff5a1f", "#23211f", "#5b6cff"][(i * 3) % 4])).join("");

const hex = (cx, cy, r) => Array.from({ length: 6 }, (_, i) => `${(cx + r * Math.sin((i * Math.PI) / 3)).toFixed(1)},${(cy - r * Math.cos((i * Math.PI) / 3)).toFixed(1)}`).join(" ");
const cells = [];
for (let row = 0; row < 7; row++) for (let col = 0; col < 11; col++) {
  const n = (row * 7 + col * 5 + row * col) % 9;
  if (n < 6) cells.push(`<polygon points="${hex(col * 104 + (row % 2) * 52, row * 90, 56)}" fill="${["#1d1300", "#ffb400", "#ff8a00", "#ffd65c", "#1d1300", "#fff0bf"][n]}"/>`);
}

const board = [];
const men = { 1: "♜", 6: "♚", 10: "♟", 13: "♟", 14: "♟", 20: "♞", 27: "♙", 35: "♗", 44: "♕", 49: "♙", 54: "♙", 55: "♙", 62: "♔" };
for (let i = 0; i < 64; i++) board.push(`<i class="${(Math.floor(i / 8) + i) % 2 ? "d" : "l"}">${men[i] ?? ""}</i>`);

const waves = Array.from({ length: 13 }, (_, i) => `<path d="M-200 ${i * 46}q50-34 100 0t100 0t100 0t100 0t100 0t100 0t100 0t100 0t100 0t100 0t100 0t100 0t100 0t100 0" stroke-width="${4 + i * 2.2}"/>`).join("");

const pages = {
  rosa: { fonts: ["Anton", "Space Mono"], html: rosaHtml(`<a href="https://rosa.example/book">Book a table</a>`), css: rosaCss },
  synth: {
    fonts: ["Unbounded"],
    html: `<h1>Your old synth still works. It just forgot.</h1><svg viewBox="0 0 720 320" role="img" aria-label="Three rows of knobs">${knobs}</svg><p>Repairs by Ines</p><p>Juno, SH, Prophet, Polysix</p>`,
    css: `.ap-page{background:#d8cdb6;color:#23211f;padding:4cqw;font-family:Unbounded;display:grid;grid-template:auto 1fr auto/1fr 1fr;gap:2cqw}h1{grid-column:1/-1;font-size:5.6cqw;line-height:1.05;font-weight:800;margin:0;letter-spacing:-.04em}svg{grid-column:1/-1;width:100%;height:100%;min-height:0;background:#c2b495;border-radius:2cqw}p{margin:0;font-weight:600;font-size:1.9cqw}p:last-child{text-align:right}@container (max-aspect-ratio:1/1){h1{font-size:10cqw}p{font-size:3cqw}}`,
  },
  swim: {
    fonts: ["Big Shoulders Display"],
    html: `<svg viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="none" stroke="#7af0e0">${waves}</g></svg><h1>Six degrees. No wetsuit.</h1><p>Cold Water Club, every dawn at the east pier</p>`,
    css: `.ap-page{background:#063b4c;color:#fff;font-family:"Big Shoulders Display";position:relative;overflow:hidden}svg{position:absolute;inset:0;width:100%;height:100%}g{animation:swell 4s linear infinite}h1{position:relative;font-size:min(18cqw,40cqh);line-height:.8;font-weight:900;text-transform:uppercase;margin:0;padding:5cqh 3cqw 0}p{position:absolute;left:3cqw;bottom:4cqh;margin:0;font-size:3.6cqw;font-weight:700;background:#063b4c;padding:1cqw 1.6cqw}@container (max-aspect-ratio:1/1){h1{font-size:27cqw}p{font-size:6cqw}}@keyframes swell{to{transform:translateX(-200px)}}`,
  },
  chess: {
    fonts: ["Abril Fatface"],
    html: `<div class="board" aria-hidden="true">${board.join("")}</div><div class="say"><h1>Lose better.</h1><p>Chess lessons for adults who started late, with Magda</p></div>`,
    css: `.ap-page{background:#f1ead9;color:#14342a;font-family:"Abril Fatface";display:flex;flex-wrap:wrap;overflow:hidden}.board{flex:none;height:100cqh;aspect-ratio:1;display:grid;grid-template:repeat(8,1fr)/repeat(8,1fr)}i{font:normal 10cqh/12cqh "Abril Fatface",serif;text-align:center;color:#14342a}.d{background:#2f8f63}.l{background:#f7dfa5}.say{flex:1 0 40cqw;padding:4cqw;align-self:end}h1{font-size:10cqw;line-height:.9;font-weight:400;margin:0 0 3cqw}p{font-size:2.4cqw;line-height:1.25;margin:0}@container (max-aspect-ratio:1/1){.board{height:100cqw}i{font-size:10cqw;line-height:12.5cqw}.say{padding:3cqw 4cqw}.say h1{font-size:14cqw;margin:0 0 2cqw}.say p{font-size:4cqw}}`,
  },
  honey: {
    fonts: ["Anton"],
    html: `<svg viewBox="0 0 1040 560" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${cells.join("")}</svg><h1>Honey from roof 14</h1><p>40,000 bees. 60 jars. Then it is gone.</p>`,
    css: `.ap-page{background:#ffb400;color:#1d1300;font-family:Anton;position:relative;overflow:hidden}svg{position:absolute;inset:0;width:100%;height:100%}h1{position:absolute;left:4cqw;top:6cqh;width:52cqw;margin:0;background:#fff0bf;padding:3cqw;font-size:11cqw;line-height:.98;font-weight:400;text-transform:uppercase}p{position:absolute;right:4cqw;bottom:6cqh;margin:0;background:#1d1300;color:#ffd65c;padding:1.6cqw 2.2cqw;font-size:3cqw}@container (max-aspect-ratio:1/1){h1{width:80cqw;font-size:20cqw}p{font-size:5cqw}}`,
  },
};

const check = (page) => renderPage(spec, page, { skipCardinalityChecks: false, baseCss: BASE_CSS });
const out = {};
for (const [name, page] of Object.entries(pages)) {
  const result = await check(page);
  if (result.errors.length) throw new Error(`${name}: ${JSON.stringify(result.errors.slice(0, 5), null, 1)}`);
  if (result.warnings.length) console.log(name, result.warnings.map((w) => `${w.code}: ${w.message}`));
  out[name] = { css: result.css, body: result.bodyHtml };
}

const refusedLink = `<a onclick="book()">Book a table</a>`;
const refused = await check({ ...pages.rosa, html: rosaHtml(refusedLink) });
if (!refused.errors.length) throw new Error("the refused draft passes");
const { code, line, column, message } = refused.errors[0];

writeFileSync(
  new URL("pages.js", import.meta.url),
  `// Made by pages.mjs. Do not edit.\nexport const BASE = ${JSON.stringify(BASE_CSS)};\nexport const PAGES = ${JSON.stringify(out, null, 1)};\nexport const SOURCE = ${JSON.stringify(
    { html: rosaHtml(refusedLink), fixed: pages.rosa.html, css: rosaCss, problem: { code, line, column, message }, count: refused.errors.length },
    null,
    1,
  )};\n`,
);
console.log(refused.errors);
