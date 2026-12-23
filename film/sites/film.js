import * as stageTools from "../lib/stage.js";
import * as timeline from "./timeline.js";

const { back, between, clamp, go, io, lerp, mix, out3, out5, pageFrame, play, setClock, show_ } = stageTools;
const { CAPTIONS, FLY, LAND, LENGTH, OUT, T, typedAt, typing } = timeline;

const asked = new URLSearchParams(location.search), tall = asked.has("tall");
const [W, H] = tall ? [1080, 1920] : [1920, 1080];
const BAR = tall ? 520 : 200; // the tall bar leaves room for the buttons apps draw over a video
const VIEW = H - BAR, STRIP = tall ? 124 : 96, SCREEN = VIEW - STRIP, GAP = tall ? 54 : 64;

const pick = (wide, high) => (tall ? high : wide);
const $ = (s) => document.querySelector(s);
const stage = $("#stage"), world = $("#world"), bar = $("#bar"), cursor = $("#cursor"), end = $("#end");
for (const [name, value] of Object.entries({ label: pick(38, 31), middle: pick(190, 158), w: W, h: H, view: VIEW, strip: STRIP })) stage.style.setProperty(`--${name}`, `${value}px`);
const make = (parent, className, html = "") => { const el = document.createElement("div"); el.className = className; el.innerHTML = html; parent.append(el); return el; };
/** Follows [at, seconds, value, easing] steps, starting from the first value. */
const follow = (steps, t) => steps.reduce((now, [at, d, to, ease = io]) => (t < at ? now : lerp(now, to, ease(go(t, at, d)))), steps[0][2]);

// ---------------------------------------------------------------- the wall: eight websites around a middle
const PLACES = [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [1, 2], [0, 2], [0, 1], [1, 1]];
const centre = ([x, y]) => ({ x: x * (W + GAP) + W / 2, y: y * (VIEW + GAP) + VIEW / 2 });
const FAR = Math.min(W / (3 * W + 4 * GAP), VIEW / (3 * VIEW + 4 * GAP));
const images = [];
const loose = document.createDocumentFragment();
const picture = (src) => { const img = new Image(); img.decoding = "sync"; img.src = src; images.push(img); return img; };

// What a website's scene.js gets to work with.
const kit = {
  ...stageTools, ...timeline, tall, pick, follow, make, W, SCREEN, STRIP,
  /** An empty layer, to draw in. */
  sheet: (className, html) => make(loose, className, html),
  /** A screenshot of a real page: img/<name>-wide.webp and img/<name>-tall.webp. */
  shot: (name) => { const el = make(loose, "shot"); el.append(picture(`img/${name}-${tall ? "tall" : "wide"}.webp`)); return el; },
  /** A recording of a real page: img/<name>-wide-00.webp and on, `fps` pictures a second from `at`, over and over. */
  clip: (name, count, fps, at) => {
    const el = make(loose, "shot clip"), all = Array.from({ length: count }, (_, i) => picture(`img/${name}-${tall ? "tall" : "wide"}-${String(i).padStart(2, "0")}.webp`));
    el.append(...all);
    el.play = (t) => { const now = Math.floor(Math.max(0, t - at) * fps) % count; all.forEach((img, i) => show_(img, i === now)); };
    return el;
  },
};
const LIST = [
  ["elatage", "Elatage"], ["shippibility", "Shippibility"], ["manolea", "Manolea"], ["derivite", "Derivite"],
  ["mijnpopup", "Mijn Pop-up"], ["games", "Games AI Made"], ["peperbus", "Peperb.us"], ["wall", "I Didn’t Ask For This"],
];
/** Every site has its own scene in pages/<site>/. ?only=<site> loads just that one. */
const SITES = await Promise.all(LIST.map(async ([id, name]) => {
  if (asked.has("only") && asked.get("only") !== id) return { name, paper: "#ccc", ink: "#111", last: 0, layers: [{ at: 0, el: kit.sheet("blank"), words: "" }] };
  const [{ default: built }, { default: scene }] = await Promise.all([import(`./pages/${id}/built.js`), import(`./pages/${id}/scene.js`)]);
  document.head.append(Object.assign(document.createElement("style"), { textContent: built.faces }));
  built.pictures.forEach(picture);
  /** An example page, in a shadow root. */
  const page = (key) => { const { el, root } = pageFrame(built.style, built.pages[key]); el.screens = built.pages[key].screens[tall ? "tall" : "wide"]; el.style.height = `${SCREEN * el.screens}px`; el.shadow = root; el.setAttribute("aria-label", built.pages[key].alt); return el; };
  return { name, ...scene({ ...kit, page }) };
}));
const cells = SITES.map((site, i) => {
  const el = make(world, "cell"), screen = make(el, "screen");
  const strip = make(el, "strip", `<b></b><span></span>`);
  strip.firstChild.textContent = site.name;
  Object.assign(strip.style, { background: site.paper, color: site.ink });
  const layers = site.layers.map((l) => { screen.append(l.el); return { come: "up", ...l }; });
  return { el, strip, name: strip.firstChild, label: strip.lastChild, layers, last: site.last, ...centre(PLACES[i]) };
});
const middle = make(world, "cell middle", `<div><p><strong>8</strong><span>websites</span></p><p><strong>0</strong><span>templates</span></p></div>`);
[...cells, { el: middle, ...centre(PLACES[8]) }].forEach(({ el, x, y }) => Object.assign(el.style, { left: `${x - W / 2}px`, top: `${y - VIEW / 2}px` }));

const FAR_VIEW = { ...centre(PLACES[8]), s: FAR };
function camera(t) {
  if (t < FLY[0]) return { ...FAR_VIEW, s: FAR * lerp(1, 1.03, t / FLY[0]) };
  if (t >= OUT) {
    const k = io(go(t, OUT, 1)), into = io(go(t, T.end - 0.4, 0.7)), from = cells[7];
    const s = Math.exp(lerp(0, Math.log(FAR), k));
    return { x: lerp(from.x, FAR_VIEW.x, k), y: lerp(from.y, FAR_VIEW.y, k), s: s * Math.exp(into * Math.log(1 / FAR)) };
  }
  const i = FLY.findLastIndex((at) => t >= at), k = io(go(t, FLY[i], 1)), to = cells[i];
  if (i === 0) return { x: lerp(FAR_VIEW.x, to.x, k), y: lerp(FAR_VIEW.y, to.y, k), s: Math.exp(lerp(Math.log(FAR * 1.03), 0, k)) };
  const from = cells[i - 1];
  return { x: lerp(from.x, to.x, k), y: lerp(from.y, to.y, k), s: 1 - 0.45 * Math.sin(Math.PI * k) ** 1.5 };
}

function drawWall(t) {
  const cam = camera(t), out = clamp((1 - cam.s) / (1 - FAR));
  world.style.transform = `translate(${W / 2 - cam.x * cam.s}px,${VIEW / 2 - cam.y * cam.s}px) scale(${cam.s})`;
  const inView = ({ x, y }) => Math.abs(x - cam.x) * cam.s < (W + W * cam.s) / 2 && Math.abs(y - cam.y) * cam.s < (VIEW + VIEW * cam.s) / 2;
  const landing = (el, i) => {
    const k = go(t, LAND[i] - 0.12, 0.3), wave = t > T.look - 0.1 ? Math.sin(Math.PI * go(t, T.look + i * 0.125, 0.4)) * 0.07 : 0;
    el.style.transform = t < 3 ? `scale(${lerp(1.5, 1, back(k))}) rotate(${(1 - out3(k)) * (i % 2 ? 7 : -7)}deg)` : `scale(${1 + wave})`;
    el.style.zIndex = wave > 0 ? 2 : t < 3 ? i : 0;
    return k > 0;
  };
  cells.forEach((cell, i) => {
    const seen = inView(cell);
    show_(cell.el, landing(cell.el, i) && seen);
    if (!seen) return;
    const final = t >= OUT && i !== 7, now = final ? cell.last : cell.layers.findLastIndex((l) => t >= l.at);
    cell.strip.style.height = `${lerp(STRIP, STRIP * 1.6, out)}px`;
    // A long name gets smaller: up close it shares the strip with the address, from far it has the strip to itself.
    cell.name.style.fontSize = `${lerp(Math.min(STRIP * 0.6, (W * 0.52) / cell.long), Math.min(STRIP * 1.02, (W * 0.9) / cell.long), out)}px`;
    cell.label.style.opacity = 1 - clamp(out * 4);
    cell.label.textContent = cell.layers[now].words;
    const under = cell.layers[now].come === "over" ? now - 1 : now;
    const far = 2.1 * back(go(t, T.facts, 0.4));
    cell.layers.forEach((l, n) => {
      const next = cell.layers[n + 1], going = !final && next && t < next.at + 0.5 && t >= next.at;
      const live = n === now || n === under || (going && n === now - 1) || (going && cell.layers[n + 1].come !== "over" && n >= now - 2);
      show_(l.el, live);
      if (!live) return;
      const y = final ? l.rest ?? 0 : l.scroll ? follow(l.scroll, t) : 0;
      const k = final || n === 0 || l.come === "cut" ? 1 : go(t, l.at - 0.02, 0.42);
      if (l.come === "over") l.el.style.transform = "";
      else if (l.come === "paste") l.el.style.transform = `translateY(${-y + (1 - out5(k)) * SCREEN * 0.5}px) rotate(${(1 - out5(k)) * -9}deg) scale(${lerp(1.25, 1, out5(k))})`, l.el.style.visibility = k > 0 ? "inherit" : "hidden";
      else l.el.style.transform = `translateY(${(1 - out5(k)) * SCREEN - y + (l.el.shadow ? 0 : STRIP * 0.6 * out)}px)`;
      if (l.move && !final) { const { x = 0, y: up = 0, s = 1, r = 0, from = "50% 50%" } = l.move(t); l.el.style.transform += ` translate(${x}px,${up}px) scale(${s}) rotate(${r}deg)`; l.el.style.transformOrigin = from; }
      if (l.el.shadow) {
        l.el.style.setProperty("--in", final ? 1 : out3(go(t, l.at, 1.4)).toFixed(4));
        l.el.style.setProperty("--keep", Math.max(l.keep ? back(go(t, l.keep[0], 0.35)) * (1 - out3(go(t, l.keep[1], 0.25))) : 0, t >= T.facts ? far : 0).toFixed(3));
      }
      l.el.play?.(t);
      l.draw?.(t, l.el);
    });
  });
  show_(middle, landing(middle, 8) && inView({ ...centre(PLACES[8]) }));
  const swap = io(go(t, T.template - 0.15, 0.45));
  [...middle.firstChild.children].forEach((p, i) => { p.style.transform = `translateY(${(i - swap) * VIEW}px)`; });
}

// ---------------------------------------------------------------- the pointer, for the one click in the film
let button;
function drawCursor(t) {
  const live = button && between(t, T.click - 1.2, T.click + 0.12);
  show_(cursor, live);
  if (!live) return;
  const k = io(go(t, T.click - 1.15, 0.9)), [x, y] = [lerp(W * 0.8, button.x, k), lerp(VIEW + 60, button.y, k)];
  cursor.style.transform = `translate(${x}px,${y}px) scale(${1 - 0.18 * Math.sin(Math.PI * go(t, T.click - 0.1, 0.2))})`;
}

// ---------------------------------------------------------------- the caption bar and the end
const lines = CAPTIONS.map(([at, text], i) => { const el = make(bar, "line"); el.textContent = text; return { at, until: CAPTIONS[i + 1]?.[0] ?? LENGTH + 1, el, text }; });
const EDGE = tall ? 64 : 60;
function sizeLines() {
  for (const l of lines) {
    if (!l.text) continue;
    Object.assign(l.el.style, { left: `${EDGE}px`, right: `${EDGE}px`, fontStretch: "125%" });
    for (let size = tall ? 124 : 122; size > 40; size -= 2) {
      l.el.style.fontSize = `${size}px`;
      if (l.el.scrollWidth <= W - EDGE * 2 && l.el.offsetHeight <= (tall ? 310 : BAR - 36)) break;
    }
    l.h = l.el.offsetHeight;
  }
}
function drawBar(t) {
  const grow = io(go(t, T.end - 0.25, 0.45));
  bar.style.height = `${lerp(BAR, H, grow)}px`;
  bar.style.background = grow > 0 ? mix("#1d2bd1", "#ff4a26", grow) : "";
  for (const l of lines) {
    const live = l.text && t >= l.at - 0.02 && t < l.until + 0.16;
    show_(l.el, live);
    if (!live) continue;
    const a = l.at === 0 ? 1 : out5(go(t, l.at, 0.3)), b = io(go(t, l.until - 0.02, 0.16));
    l.el.style.top = `${tall ? (340 - l.h) / 2 + 10 : (BAR - l.h) / 2}px`;
    l.el.style.transform = `translateY(${(1 - a - b) * BAR}px)`;
  }
}
const [h1, tagline, install] = end.children;
/** Makes `el` as large as fits `width`. */
const fit = (el, width) => { el.style.fontSize = "100px"; el.style.fontSize = `${(100 * width) / el.offsetWidth}px`; };
function sizeEnd() {
  h1.style.fontStretch = "125%";
  fit(h1, W - EDGE * 2);
  fit(tagline, tall ? W - EDGE * 2 : W * 0.6);
  const top = tall ? 560 : 215, gap = tall ? 70 : 64;
  Object.assign(h1.style, { left: `${EDGE}px`, top: `${top}px` });
  Object.assign(tagline.style, { left: `${EDGE + 6}px`, top: `${top + h1.offsetHeight + gap}px` });
  Object.assign(install.style, { left: `${EDGE}px`, right: `${EDGE}px`, height: `${tall ? 150 : 140}px`, padding: "0 48px", fontSize: tall ? "40px" : "", top: `${top + h1.offsetHeight + tagline.offsetHeight + gap * 2 + 10}px` });
}
function drawEnd(t) {
  show_(end, t >= T.end);
  if (t < T.end) return;
  h1.style.fontStretch = `${lerp(62, 125, out3(go(t, T.end + 0.05, 0.7)))}%`;
  h1.style.transform = `translateY(${(1 - out5(go(t, T.end + 0.05, 0.5))) * H * 0.7}px)`;
  tagline.style.transform = `translateY(${(1 - out5(go(t, T.yours + 0.4, 0.45))) * H}px)`;
  install.style.clipPath = `inset(0 ${(1 - out5(go(t, T.install - 0.4, 0.4))) * 100}% 0 0)`;
  install.firstElementChild.textContent = typedAt(typing.install, t) + (t % 0.8 < 0.45 ? "_" : "");
}

export function show(t) {
  for (const draw of [drawWall, drawCursor, drawBar, drawEnd]) draw(t);
  setClock(t);
}

async function start() {
  await Promise.all([...document.fonts].map((f) => f.load()));
  await Promise.all(images.map((i) => i.decode()));
  for (const cell of cells) { cell.name.style.fontSize = "100px"; cell.long = cell.name.offsetWidth / 100; }
  sizeLines();
  sizeEnd();
  // Where the play button is when its page fills the view.
  const play_ = cells[5].layers.map((l) => l.el.shadow?.querySelector(".play")).find(Boolean);
  if (play_) {
    show(T.click - 1.5);
    const [a, b] = [stage, play_].map((el) => el.getBoundingClientRect()), s = a.width / W;
    button = { x: (b.x + b.width * 0.6 - a.x) / s, y: (b.y + b.height * 0.55 - a.y) / s };
  }
  await play({ show, size: [W, H] });
}
start();
