// Checks one restaurant page the way the directory does, and photographs it in every shape the film and the website show it
// in: node preview.mjs <name> [folder for the pictures]. Needs Playwright, like ../render.mjs.
import { readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { NAMES, SITE, check, face, read } from "./spec.mjs";

const film = fileURLToPath(new URL("..", import.meta.url)), [name, out = "."] = process.argv.slice(2);
if (!NAMES.includes(name)) { console.error(`use: node preview.mjs <${NAMES.join("|")}> [folder]`); process.exit(2); }
const page = read(name), result = await check(page);
for (const p of result.errors) console.log(`REFUSED ${p.code} line ${p.line}: ${p.message}`);
for (const p of result.warnings) console.log(`warning ${p.code} line ${p.line}: ${p.message}`);
if (!result.errors.length) console.log("the check passes");

const body = result.bodyHtml.replaceAll("<img ", '<img decoding="sync" '), css = page.fonts.map((f) => face(f, "/fonts/")).join("");
const frame = ([w, h, scale, x, y, at, label]) => `<div style="position:absolute;left:${x}px;top:${y}px;width:${w * scale}px;height:${h * scale}px;overflow:hidden"><div class="f" data-at="${at}" style="width:${w}px;height:${h}px;transform:scale(${scale});transform-origin:0 0"></div></div><b style="position:absolute;left:${x}px;top:${y - 20}px;font:14px Arial">${label}</b>`;
const SHEETS = {
  big: [1920, 880, [[1920, 880, 1, 0, 0, 7, ""]]],
  shapes: [1640, 1500, [
    [1080, 1400, 0.55, 20, 30, 7, "tall film, 1080x1400"], [390, 780, 0.95, 640, 30, 7, "phone, 390x780"], [1280, 720, 0.45, 1040, 30, 7, "laptop, 1280x720"], [360, 350, 1, 1040, 400, 7, "wall in the tall film, 360x350"],
    [480, 293, 1, 20, 850, 7, "wall in the wide film, 480x293"], [960, 440, 0.8, 540, 850, 7, "one of four, 960x440"], [1920, 880, 0.27, 20, 1240, 0, "moving: 0 s"], [1920, 880, 0.27, 560, 1240, 1.3, "1.3 s"], [1920, 880, 0.27, 1100, 1240, 2.9, "2.9 s"],
  ]],
};
const html = (frames) => `<!doctype html><meta charset="utf-8"><style>${css}body{margin:0;background:#888}</style>${frames.map(frame).join("")}<script type="module">
const roots = [...document.querySelectorAll(".f")].map((el) => { const r = el.attachShadow({ mode: "open" }); r.innerHTML = document.querySelector("template").innerHTML; return [r, +el.dataset.at]; });
await Promise.all([...document.fonts].map((f) => f.load()));
await Promise.all(roots.flatMap(([r]) => [...r.querySelectorAll("img")].map((i) => i.decode())));
for (const [r, at] of roots) for (const a of r.getAnimations()) { a.pause(); a.currentTime = at * 1000; }
requestAnimationFrame(() => requestAnimationFrame(() => { window.ready = true; }));
</script><template><style>${SITE}</style><style>${result.css}</style><div class="fill"><div class="ap-page">${body}</div></div></template>`;
const types = { ".html": "text/html", ".woff2": "font/woff2", ".webp": "image/webp" };
const server = createServer((req, res) => {
  const path = new URL(req.url, "http://x").pathname, sheet = SHEETS[path.slice(1)];
  if (sheet) return void res.setHeader("content-type", "text/html").end(html(sheet[2]));
  try { res.setHeader("content-type", types[extname(path)] ?? "text/plain").end(readFileSync(join(film, path.startsWith("/fonts/") ? path : `directory${path}`))); } catch { res.writeHead(404).end(); }
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const { chromium } = createRequire(join(process.env.PLAYWRIGHT_DIR ?? film, "x.js"))("playwright");
const browser = await chromium.launch();
await Promise.all(Object.entries(SHEETS).map(async ([sheet, [width, height]]) => {
  const tab = await browser.newPage({ viewport: { width, height } });
  tab.on("pageerror", (e) => console.log("ERROR", e.message));
  await tab.goto(`http://127.0.0.1:${server.address().port}/${sheet}`);
  await tab.waitForFunction("window.ready", null, { timeout: 20000 });
  const file = join(out, `${name}-${sheet}.png`);
  writeFileSync(file, await tab.screenshot());
  console.log(file);
}));
await browser.close();
server.close();
