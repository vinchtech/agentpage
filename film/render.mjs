// Renders the film to MP4: node render.mjs [--film=directory] [--tall] [--fps=60] [--workers=6] [--at=1,2.5 (stills only)] [--out=folder] [--only=site (sites film)]
// Needs ffmpeg, and Playwright's Chromium (`npm i --no-save playwright && npx playwright install chromium-headless-shell`).
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const here = fileURLToPath(new URL(".", import.meta.url));
const arg = (name) => process.argv.find((a) => a.startsWith(`--${name}`))?.split("=")[1];
const tall = process.argv.includes("--tall");
const fps = Number(arg("fps") ?? 60);
const film = arg("film") ? `${arg("film")}/` : "";
const { LENGTH } = await import(`./${film}timeline.js`);
const out = arg("out") ?? join(here, "out");
const { chromium } = createRequire(join(process.env.PLAYWRIGHT_DIR ?? here, "x.js"))("playwright");
mkdirSync(out, { recursive: true });

const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".m4a": "audio/mp4", ".webp": "image/webp" };
const server = createServer((req, res) => {
  const path = normalize(new URL(req.url, "http://x").pathname).replace(/\/$/, "/index.html");
  try { res.setHeader("content-type", types[extname(path)] ?? "application/octet-stream").end(readFileSync(join(here, path))); } catch { res.writeHead(404).end(); }
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));

const browser = await chromium.launch();
const [width, height] = tall ? [1080, 1920] : [1920, 1080];
async function open() {
  const page = await browser.newPage({ viewport: { width, height } });
  page.on("pageerror", (e) => { console.error(e); process.exit(1); });
  await page.goto(`http://127.0.0.1:${server.address().port}/${film}?render${tall ? "&tall" : ""}${arg("only") ? `&only=${arg("only")}` : ""}`);
  await page.waitForFunction("window.ready", null, { timeout: 60000 });
  return page;
}
// Two frames later the browser has drawn it, moving parts of the agent pages included. Without that they jitter.
const draw = async (t) => { window.show(t); await window.settled(); return new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))); };
const shot = async (page, t, options) => { await page.evaluate(draw, t); return page.screenshot(options); };
const name = `${film ? arg("film") : "agent-pages"}-${tall ? "tall" : "wide"}`;

if (arg("at")) {
  const page = await open();
  for (const t of arg("at").split(",")) writeFileSync(join(out, `${tall ? "tall" : "wide"}-${t.padStart(5, "0")}.png`), await shot(page, Number(t), { type: "png" }));
} else {
  const total = Math.round(LENGTH * fps);
  const ffmpeg = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(fps), "-c:v", "mjpeg", "-i", "-", "-i", join(here, film, "sound.m4a"),
    "-vf", "scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv",
    "-c:a", "copy", "-t", String(LENGTH), "-movflags", "+faststart", join(out, `${name}.mp4`)], { stdio: ["pipe", "inherit", "inherit"] });
  const pages = await Promise.all(Array.from({ length: Number(arg("workers") ?? 6) }, open));
  const frames = new Map();
  let next = 0, wanted = 0;
  const work = async (page) => {
    while (next < total) {
      const n = next++;
      while (n - wanted > 90) await new Promise((ok) => setTimeout(ok, 5));
      frames.set(n, await shot(page, n / fps, { type: "jpeg", quality: 96 }));
    }
  };
  const write = async () => {
    for (; wanted < total; wanted++) {
      while (!frames.has(wanted)) await new Promise((ok) => setTimeout(ok, 5));
      if (!ffmpeg.stdin.write(frames.get(wanted))) await new Promise((ok) => ffmpeg.stdin.once("drain", ok));
      frames.delete(wanted);
      if (wanted % 300 === 0) console.log(`${wanted}/${total}`);
    }
    ffmpeg.stdin.end();
  };
  const done = new Promise((ok, no) => ffmpeg.once("close", (code) => (code ? no(new Error(`ffmpeg ${code}`)) : ok())));
  await Promise.all([...pages.map(work), write()]);
  await done;
  console.log(join(out, `${name}.mp4`));
}
await browser.close();
server.close();
