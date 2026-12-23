import { back, between, clamp, go, io, lerp, mix, out3, out5, pageFrame, play, setClock, show_ } from "../lib/stage.js";
import { PAGES, SITE } from "./pages.js";
import { BONKS, CAPTIONS, CLAIM, CLAIMS, FIXES, FLY, LAND, LENGTH, OUT, PAPERS, T, typedAt, typing } from "./timeline.js";

const tall = new URLSearchParams(location.search).has("tall");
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
/** A screenshot of a real page. */
const shot = (name) => { const el = make(document.createDocumentFragment(), "shot"), img = new Image(); img.src = `img/${name}-${tall ? "tall" : "wide"}.webp`; el.append(img); images.push(img); return el; };
/** An example page, in a shadow root. `height` is in screens. */
const page = (name, height = 1) => { const { el, root } = pageFrame(SITE, PAGES[name]); el.style.height = `${SCREEN * height}px`; el.shadow = root; return el; };
const PAGE = "Example page", MADE_UP = "Made-up example";

// Each layer: [when it comes, what it is, the words on the strip, how far it scrolls, how it comes in].
const RAIN = pick(2.68, 2.12);
const claims = make(document.createDocumentFragment(), "claims"), game = make(document.createDocumentFragment(), "game");
const SITES = [
  { name: "Elatage", paper: "#12372a", ink: "#ffc93c", last: 3, layers: [
    [0, shot("elatage"), "Coming soon", pick([[0, 0, 0], [T.window - 0.5, 1.2, 640]], [[0, 0, 0], [T.window - 0.5, 1, 1010], [T.window + 0.7, 0.8, 2640]])],
    [T.ramen, shot("ramen"), "Example restaurant"],
    [T.harry, shot("harry"), "Example restaurant"],
    [T.pancakes, shot("stapel"), "Example restaurant", [[0, 0, 0], [T.stack - 0.1, 1.6, pick(620, 960)]]],
    [T.noMenu, shot("nomenu"), "Example restaurant", [[0, 0, 0], [T.whole + 0.1, 0.9, pick(780, 0)]]],
  ] },
  { name: "Shippibility", paper: "#111", ink: "#fff", last: 2, layers: [
    [0, shot("shippibility"), "shippibility.com"],
    [T.list - 0.25, shot("products"), "shippibility.com", [[0, 0, 0], [T.list, 3.6, pick(1150, 2600), (k) => k]]],
    [T.pirates - 0.1, shot("nakama"), "shippibility.com/nakama-ui", [[0, 0, 0], [T.pirates + 0.9, 1.4, pick(330, 520)]]],
    [T.techno, shot("techno"), "shippibility.com/technomachina", [[0, 0, 0], [T.looks - 0.25, 1, pick(400, 520)]]],
  ] },
  { name: "Manolea", paper: "#ffe14d", ink: "#111", last: 2, layers: [
    [0, shot("manolea"), "manolea.nl"],
    [T.anybody, claims, "manolea.nl", 0, "over"],
    [T.prove + 0.5, shot("website"), "A maker on manolea.nl", [[0, 0, 0], [T.prove + 2.2, 1.4, pick(640, 520)]]],
  ] },
  { name: "Derivite", paper: "#4a1424", ink: "#e3b45c", last: 1, layers: [
    [0, shot("derivite"), "derivite.nl"],
    [T.one, page("desk"), PAGE],
  ] },
  { name: "Mijn Pop-up", paper: "#0f6b41", ink: "#fff", last: 4, layers: [
    [0, shot("mijnpopup"), "mijnpopup.com"],
    ...PAPERS.map((at, i) => [at, page(`shop${i}`), PAGE, 0, i ? "cut" : "up"]),
  ] },
  { name: "Games AI Made", paper: "#1557ff", ink: "#fff", last: 1, layers: [
    [0, shot("games"), "gamesaimade.com"],
    [T.feels, page("moth"), PAGE],
    [T.click + 0.1, game, "Example game", 0, "cut"],
  ] },
  { name: "Peperb.us", paper: "#ffd400", ink: "#000", last: 1, layers: [
    [0, shot("peperbus"), "peperb.us"],
    [T.under, page("rain", RAIN), PAGE, [[0, 0, 0], [T.going - 0.1, 3.2, SCREEN * (RAIN - 1), (k) => lerp(k, io(k), 0.6)]], "paste"],
  ] },
  { name: "I Didn’t Ask For This", paper: "#ff5436", ink: "#111", last: 1, layers: [
    [0, shot("wall"), "ididntaskforthis.com"],
    [T.deleted, shot("missing"), MADE_UP, [[0, 0, 0], [T.missing + 0.3, 1.5, pick(560, 760)]]],
    [T.six, shot("six"), MADE_UP, [[0, 0, 0], [T.six + 0.9, 2.6, pick(1850, 1850), (k) => k], [T.comma - 0.45, 0.5, pick(2950, 2950)]]],
  ] },
];
const cells = SITES.map((site, i) => {
  const el = make(world, "cell"), screen = make(el, "screen");
  const strip = make(el, "strip", `<b></b><span></span>`);
  strip.firstChild.textContent = site.name;
  Object.assign(strip.style, { background: site.paper, color: site.ink });
  const layers = site.layers.map(([at, node, words, scroll, come = "up"]) => { screen.append(node); return { at, el: node, words, scroll, come }; });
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
    cell.layers.forEach((l, n) => {
      const next = cell.layers[n + 1], going = !final && next && t < next.at + 0.5 && t >= next.at;
      const live = n === now || n === under || (going && n === now - 1) || (going && cell.layers[n + 1].come !== "over" && n >= now - 2);
      show_(l.el, live);
      if (!live) return;
      const y = Array.isArray(l.scroll) ? (final ? 0 : follow(l.scroll, t)) : 0;
      const k = final || n === 0 || l.come === "cut" ? 1 : go(t, l.at - 0.02, 0.42);
      if (l.come === "over") l.el.style.transform = "";
      else if (l.come === "paste") l.el.style.transform = `translateY(${-y + (1 - out5(k)) * SCREEN * 0.5}px) rotate(${(1 - out5(k)) * -9}deg) scale(${lerp(1.25, 1, out5(k))})`, l.el.style.visibility = k > 0 ? "inherit" : "hidden";
      else l.el.style.transform = `translateY(${(1 - out5(k)) * SCREEN - y + (l.el.shadow ? 0 : STRIP * 0.6 * out)}px)`;
    });
  });
  show_(middle, landing(middle, 8) && inView({ ...centre(PLACES[8]) }));
  const swap = io(go(t, T.template - 0.15, 0.45));
  [...middle.firstChild.children].forEach((p, i) => { p.style.transform = `translateY(${(i - swap) * VIEW}px)`; });
}

// ---------------------------------------------------------------- the parts that stay the site's
const keepers = { desk: cells[3].layers[1].el, shop: cells[4].layers[4].el, moth: cells[5].layers[1].el, rain: cells[6].layers[1].el };
function drawKeep(t) {
  const lit = (a, b) => back(go(t, a, 0.35)) * (1 - out3(go(t, b, 0.25)));
  const all = t >= T.facts - 0.1 ? 2.1 * back(go(t, T.facts, 0.4)) : 0;
  const at = { desk: lit(T.from + 0.1, FLY[4] - 0.3), shop: lit(T.keeps + 0.6, FLY[5] - 0.3), moth: 0, rain: lit(T.then - 1.1, T.then + 0.3) };
  for (const [name, el] of Object.entries(keepers)) el.style.setProperty("--keep", Math.max(at[name], all).toFixed(3));
}

// ---------------------------------------------------------------- Shippibility: the colour goes out of the list, and the techno page dances
function drawMood(t) {
  const [, list, , techno] = cells[1].layers;
  list.el.style.filter = between(t, T.list - 0.5, T.pirates + 0.6) ? `grayscale(${go(t, T.list + 0.2, 1.2)})` : "";
  if (between(t, T.looks, FLY[2] + 0.2)) techno.el.style.transform += ` scale(${1 + 0.03 * (1 - out3(((t - T.looks + 0.25) % 0.5) / 0.4))})`;
}

// ---------------------------------------------------------------- Manolea: what anybody can say
const said = CLAIMS.map((at, i) => { const p = document.createElement("p"); p.textContent = CLAIM; claims.append(p); return { p, at, x: pick([120, 1130, 620, 160, 1180, 700, 1090], [60, 330, 130, 370, 80, 260, 160])[i], y: pick([70, 130, 250, 400, 360, 560, 620], [90, 250, 420, 590, 760, 930, 1090])[i] }; });
function drawClaims(t) {
  for (const { p, at, x, y } of said) { show_(p, t >= at); p.style.transform = `translate(${x}px,${y}px) scale(${lerp(0.7, 1, back(go(t, at, 0.2)))})`; p.style.transformOrigin = "0 0"; }
}

// ---------------------------------------------------------------- Games AI Made: the game about the moth
const LAMP = pick([960, 300], [540, 520]), CORD = LAMP[1];
game.innerHTML = `<svg viewBox="0 0 ${W} ${SCREEN}"><defs><radialGradient id="light"><stop offset="0" stop-color="#ffd257"/><stop offset=".2" stop-color="#c98222" stop-opacity=".6"/><stop offset="1" stop-color="#0b0a12" stop-opacity="0"/></radialGradient></defs>
  <g class="lamp"><circle cx="${LAMP[0]}" cy="${LAMP[1]}" r="${pick(620, 700)}" fill="url(#light)"/><path d="M${LAMP[0]} -40V${LAMP[1] - 60}" stroke="#ffe9b0" stroke-width="9"/><ellipse cx="${LAMP[0]}" cy="${LAMP[1]}" rx="78" ry="94" fill="#fff6d0"/></g>
  <g class="flier"><g class="wl"><path d="M-4-8C-60-90-160-80-164-20s80 70 160 34z" fill="#e8dcc0"/><path d="M-4 14C-60 20-110 60-84 100s76-10 82-70z" fill="#c9b78f"/></g><g class="wr"><path d="M4-8C60-90 160-80 164-20S84 50 4 14z" fill="#e8dcc0"/><path d="M4 14C60 20 110 60 84 100S8 90 2 30z" fill="#c9b78f"/></g><ellipse rx="15" ry="52" fill="#4a3a20"/><circle cx="-7" cy="-44" r="6" fill="#fff"/><circle cx="7" cy="-44" r="6" fill="#fff"/></g>
  <text class="bonk" text-anchor="middle" font-size="${pick(120, 130)}">Bonk</text><text class="score" x="${pick(60, 50)}" y="${pick(110, 120)}" font-size="${pick(62, 64)}"></text></svg>`;
const [lamp, flier, bonk, score] = [".lamp", ".flier", ".bonk", ".score"].map((s) => game.querySelector(s));
function drawGame(t) {
  if (!between(t, T.click, T.peperbus)) return;
  const hits = BONKS.filter((b) => t >= b).length, last = BONKS[hits - 1] ?? T.click + 0.1, next = BONKS[hits] ?? last + 1.4, k = go(t, last, next - last), side = hits % 2 ? 1 : -1;
  const swing = hits ? Math.sin((t - last) * 13) * 9 * Math.exp(-(t - last) * 2.2) * -side : 0;
  lamp.setAttribute("transform", `rotate(${swing} ${LAMP[0]} ${-CORD * 0.2})`);
  // Away from the lamp, and straight back into it. The first time it comes from below.
  const far = hits ? Math.sin(Math.PI * k) * pick(430, 300) * Math.min(1, (next - last) * 2) : (1 - k ** 2) * 520, turn = hits ? side * 0.35 + (hits % 3) * 0.3 - 0.2 : 1.2;
  const x = LAMP[0] + side * (Math.cos(turn) * far + 90), y = LAMP[1] + Math.sin(turn) * far + 60;
  flier.setAttribute("transform", `translate(${x} ${y}) rotate(${Math.atan2(LAMP[1] - y, LAMP[0] - x) * 57.3 + 90}) scale(${pick(1, 0.95)})`);
  const flap = 0.62 + 0.38 * Math.cos(t * 50);
  flier.children[0].setAttribute("transform", `scale(${flap} 1)`); flier.children[1].setAttribute("transform", `scale(${flap} 1)`);
  bonk.style.visibility = hits && t - last < 0.3 ? "inherit" : "hidden";
  bonk.setAttribute("transform", `translate(${LAMP[0] - side * pick(420, 250)} ${LAMP[1] + pick(-60, -190)}) rotate(${side * 9}) scale(${back(go(t, last, 0.15))})`);
  score.textContent = `Bonks ${hits}`;
}

// ---------------------------------------------------------------- the pointer, for the one click in the film
let button;
function drawCursor(t) {
  const live = between(t, T.click - 1.2, T.click + 0.12);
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
  for (const draw of [drawWall, drawKeep, drawMood, drawClaims, drawGame, drawCursor, drawBar, drawEnd]) draw(t);
  setClock(t);
}

async function start() {
  await Promise.all([...document.fonts].map((f) => f.load()));
  await Promise.all(images.map((i) => i.decode()));
  for (const cell of cells) { cell.name.style.fontSize = "100px"; cell.long = cell.name.offsetWidth / 100; }
  sizeLines();
  sizeEnd();
  // Where the play button is when its page fills the view.
  show(T.click - 1.5);
  const [a, b] = [stage, keepers.moth.shadow.querySelector(".games")].map((el) => el.getBoundingClientRect()), s = a.width / W;
  button = { x: (b.x + b.width * 0.6 - a.x) / s, y: (b.y + b.height * 0.55 - a.y) / s };
  await play({ show, size: [W, H] });
}
start();
