// Checks one website's example pages and photographs its scene, wide and tall:
// node preview.mjs <site> <folder for the pictures> [--at=5,8.5,12 (seconds of the film)]. Needs Playwright, like ../render.mjs.
//   <site>-wide.png, <site>-tall.png    the film at those moments, small, next to each other
//   <site>-<shape>-<seconds>.png        each of those moments, full size
//   <site>-<page>-<shape>.png           each example page on its own, whole, with everything the site draws lit up or not (-keep)
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SITES } from "./spec.mjs";
import { FLY, OUT } from "./timeline.js";

const here = fileURLToPath(new URL(".", import.meta.url)), film = join(here, ".."), [site, out = "."] = process.argv.slice(2);
if (!SITES.includes(site)) { console.error(`use: node preview.mjs <${SITES.join("|")}> <folder> [--at=1,2]`); process.exit(2); }
if (spawnSync(process.execPath, [join(here, "pages.mjs"), site], { stdio: "inherit" }).status) process.exit(1);
mkdirSync(out, { recursive: true });
const { default: built } = await import(`./pages/${site}/built.js`);

const i = SITES.indexOf(site), from = FLY[i] + 1, to = (FLY[i + 1] ?? OUT) - 0.1;
const times = process.argv.find((a) => a.startsWith("--at="))?.slice(5).split(",").map(Number) ?? Array.from({ length: 15 }, (_, n) => +(from + ((to - from) * n) / 14).toFixed(2));
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".webp": "image/webp" };
const alone = (name, shape, keep) => {
  const [w, h] = shape === "tall" ? [1080, 1276] : [1920, 784], { css, body, screens } = built.pages[name];
  return `<!doctype html><meta charset="utf-8"><base href="/sites/"><link rel="stylesheet" href="fonts.css"><style>${built.faces}body{margin:0}</style><div id="f" style="width:${w}px;height:${h * screens[shape]}px;--keep:${keep}"></div><template><style>${built.style}</style><style>${css}</style><div class="fill"><div class="ap-page">${body}</div></div></template><script type="module">
const r = document.querySelector("#f").attachShadow({ mode: "open" }); r.innerHTML = document.querySelector("template").innerHTML;
await Promise.all([...document.fonts].map((f) => f.load())); await Promise.all(${JSON.stringify(built.pictures)}.map((s) => { const i = new Image(); i.src = s; return i.decode(); })); await Promise.all([...r.querySelectorAll("img")].map((i) => i.decode()));
for (const a of r.getAnimations()) { a.pause(); a.currentTime = ${to * 1000}; } requestAnimationFrame(() => requestAnimationFrame(() => { window.ready = true; }));</script>`;
};
const server = createServer((req, res) => {
  const { pathname, searchParams: q } = new URL(req.url, "http://x");
  if (pathname === "/alone") return void res.setHeader("content-type", "text/html").end(alone(q.get("page"), q.get("shape"), q.get("keep")));
  const path = pathname.replace(/\/$/, "/index.html");
  try { res.setHeader("content-type", types[extname(path)] ?? "text/plain").end(readFileSync(join(film, path))); } catch { res.writeHead(404).end(); }
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const base = `http://127.0.0.1:${server.address().port}`;
const { chromium } = createRequire(join(process.env.PLAYWRIGHT_DIR ?? film, "x.js"))("playwright");
const browser = await chromium.launch();
const open = async (path, width, height) => {
  const tab = await browser.newPage({ viewport: { width, height: Math.round(height) } });
  tab.on("pageerror", (e) => { console.log("ERROR", e.message); process.exitCode = 1; });
  tab.on("requestfailed", (r) => console.log("MISSING", r.url()));
  await tab.goto(base + path);
  await tab.waitForFunction("window.ready", null, { timeout: 25000 });
  return tab;
};
await Promise.all(["wide", "tall"].map(async (shape) => {
  const tab = await open(`/sites/?render&only=${site}${shape === "tall" ? "&tall" : ""}`, ...(shape === "tall" ? [1080, 1920] : [1920, 1080])), files = [];
  for (const t of [...times, 118.5]) {
    await tab.evaluate(async (t) => { window.show(t); await window.settled(); return new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))); }, t);
    files.push(join(out, `${site}-${shape}-${t}.png`));
    writeFileSync(files.at(-1), await tab.screenshot());
  }
  const sheet = join(out, `${site}-${shape}.png`), cols = shape === "tall" ? 8 : 4;
  spawnSync("ffmpeg", ["-y", "-loglevel", "error", ...files.flatMap((f) => ["-i", f]), "-filter_complex", `${files.map((_, n) => `[${n}]scale=${shape === "tall" ? 240 : 480}:-2[s${n}]`).join(";")};${files.map((_, n) => `[s${n}]`).join("")}concat=n=${files.length}:v=1:a=0,tile=${cols}x${Math.ceil(files.length / cols)}:padding=6:color=white`, "-frames:v", "1", sheet], { stdio: "inherit" });
  console.log(`${sheet}  (${[...times, "118.5 from far"].join(", ")})`);
  for (const [name, { screens }] of Object.entries(built.pages)) for (const keep of [0, 1]) {
    const [w, h] = shape === "tall" ? [1080, 1276] : [1920, 784], one = await open(`/alone?page=${name}&shape=${shape}&keep=${keep}`, w, h * screens[shape]), file = join(out, `${site}-${name}-${shape}${keep ? "-keep" : ""}.png`);
    writeFileSync(file, await one.screenshot());
    await one.close();
    if (!keep) console.log(file);
  }
}));
await browser.close();
server.close();
