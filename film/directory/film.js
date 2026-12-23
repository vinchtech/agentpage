// The film. `show(t)` draws the picture at t seconds and depends on nothing else, so it plays live and renders frame by frame.
import { back, between, clamp, go, io, keepBreaks, lerp, mix, out3, out5, pageFrame, play, setClock, show_ } from "../lib/stage.js";
import { dish, street } from "./art.js";
import { ATTACKS, CODE, FIXED, PAGES, SITE, SOURCE } from "./pages.js";
import { ADDRESS, CAPTIONS, CHAT, FALL, LAND, LENGTH, MENU, NAME, SHOUTS, T, flipAt, typedAt, typing } from "./timeline.js";

const tall = new URLSearchParams(location.search).has("tall");
const [W, H] = tall ? [1080, 1920] : [1920, 1080];
const BAR = tall ? 520 : 200; // the tall bar leaves room for the buttons apps draw over a video
const VIEW = H - BAR;

const $ = (s) => document.querySelector(s);
const stage = $("#stage");
stage.style.setProperty("--w", `${W}px`);
stage.style.setProperty("--h", `${H}px`);
stage.style.setProperty("--view", `${VIEW}px`);
const make = (parent, className, html = "") => { const el = document.createElement("div"); el.className = className; el.innerHTML = html; parent.append(el); return el; };
const place = (el, [x, y, w, h]) => Object.assign(el.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
/** Follows camera moves [at, seconds, { x, y, s }, easing]: the zoom goes evenly, whatever its size. */
function follow(moves, t) {
  let now = moves[0][2];
  for (const [at, d, to, ease = io] of moves) {
    if (t < at) break;
    const k = ease(go(t, at, d));
    now = { x: lerp(now.x, to.x, k), y: lerp(now.y, to.y, k), s: Math.exp(lerp(Math.log(now.s), Math.log(to.s), k)) };
  }
  return now;
}
const transformOf = (c) => `translate(${W / 2 - c.x * c.s}px,${VIEW / 2 - c.y * c.s}px) scale(${c.s})`;

// ---------------------------------------------------------------- 1. the street
const streetEl = $("#street");
streetEl.innerHTML = `<g>${street()}</g>`;
const flames = [...streetEl.querySelectorAll(".flame")], waves = [...streetEl.querySelectorAll(".wave")];
const STREET = [
  [0, 0.01, { x: tall ? -700 : -420, y: tall ? -560 : -330, s: 0.85 }],
  [0, T.town + 0.1, { x: tall ? 500 : 640, y: tall ? -560 : -330, s: 0.85 }, (k) => k],
  [T.town, 1.2, { x: 250, y: -640, s: tall ? 0.76 : 0.55 }],
  [T.town + 1.2, 1.2, { x: 250, y: -640, s: tall ? 0.72 : 0.52 }, (k) => k],
  [T.nonna - 0.2, 0.8, { x: 250, y: tall ? -330 : -215, s: tall ? 1.52 : 1.48 }],
  [T.nonna + 0.6, 2.6, { x: 250, y: tall ? -330 : -215, s: tall ? 1.6 : 1.55 }, (k) => k],
];
function drawStreet(t) {
  const live = t < T.form + 0.4;
  show_(streetEl, live);
  if (!live) return;
  streetEl.firstChild.style.transform = transformOf(follow(STREET, t));
  flames.forEach((f) => { f.style.transformOrigin = "140px -40px"; f.style.transform = `scale(${1 + 0.05 * Math.sin(t * 19)},${1 + 0.1 * Math.sin(t * 13)})`; });
  waves.forEach((w, i) => { w.style.transform = `translateX(${(t * (30 + i * 14)) % 200}px)`; });
}

const SPOTS = tall ? [[90, 150, -7], [420, 380, 5], [150, 900, -4], [60, 330, -6], [350, 520, 5], [90, 690, -4]] : [[30, 330, -7], [1075, 400, 6], [1260, 640, -5], [880, 270, -5], [1080, 450, 5], [1140, 670, -4]];
const shouts = SHOUTS.map(([, words], i) => {
  const el = make($("#shouts"), "shout");
  el.textContent = words;
  Object.assign(el.style, { left: `${SPOTS[i][0]}px`, top: `${SPOTS[i][1]}px`, fontSize: `${tall ? 100 : i < 3 ? 112 : 98}px` });
  return el;
});
function drawShouts(t) {
  shouts.forEach((el, i) => {
    const at = SHOUTS[i][0], off = i < 3 ? T.form - 0.15 : T.noBox - 0.25;
    const live = between(t, at, off + 0.2);
    show_(el, live);
    if (live) el.style.transform = `rotate(${SPOTS[i][2] + Math.sin((t - at) * 30) * 3 * Math.max(0, 1 - (t - at) * 2)}deg) scale(${back(go(t, at, 0.28)) * (1 - io(go(t, off, 0.18)))})`;
  });
}

// ---------------------------------------------------------------- the directory: one template, many restaurants
const CW = 880, CH = 940;
const FIT = tall ? 1.22 : 0.98;
const row = (i) => 512 + i * 72;
const cardHtml = (r) => `${dish(r.pics[0])}${dish(r.pics[1])}<h3>${r.name}</h3><address>${r.address}</address>${r.menu.map(([n, p], i) => `<div class="row" style="top:${row(i)}px"><span>${n}</span><b>${p}</b></div>`).join("")}<div class="btn">Book a table</div>`;
const FOUR = [
  { name: NAME, address: ADDRESS, menu: MENU, pics: ["pizza", "slice"] },
  { name: "Shizu", address: "Stiltegracht 3, Amsterdam", menu: [["Nigiri", 8], ["Maki", 7], ["Omakase", 65]], pics: ["sushi", "roll"] },
  { name: "Bull &amp; Bone", address: "Vuurplein 1, Amsterdam", menu: [["Ribeye", 38], ["T-bone", 72], ["Fries", 5]], pics: ["steak", "fries"] },
  { name: "Just Soup", address: "Lepelstraat 40, Amsterdam", menu: [["Soup", 6], ["Soup, large", 8], ["More soup", 4]], pics: ["soup", "soup"] },
];
const CELLS = tall ? [[0, 0], [1, 0], [1, 1], [0, 1]] : [[0, 0], [1, 0], [2, 0], [3, 0]];
const NAMES = ["Midnight", "Stapel", "Haring Harry", "Taco Lunes", "Eight Bowls", "Lick Fast", "No Menu", "Noon", "De Lepel", "Casa Pia", "Oma Greet", "Bao Bar", "Zout", "Piri", "Het Anker", "Little Hanoi", "Souk", "Brood"];
const KINDS = ["noodles", "salad", "pizza", "roll", "fries", "soup", "steak", "sushi", "slice"];
const world = make($("#dir"), "");
world.id = "world";
const cards = [];
const [cols, rows] = tall ? [[-6, 7], [-7, 8]] : [[-10, 13], [-5, 5]];
for (let y = rows[0]; y <= rows[1]; y++) for (let x = cols[0]; x <= cols[1]; x++) {
  const own = CELLS.findIndex(([a, b]) => a === x && b === y), n = Math.abs(x * 7 + y * 13 + x * y);
  const el = make(world, "card", cardHtml(FOUR[own] ?? { name: NAMES[n % NAMES.length], address: "Amsterdam", menu: [["Lunch", 9 + (n % 7)], ["Dinner", 19 + (n % 9)], ["Dessert", 7]], pics: [KINDS[n % 9], KINDS[(n + 4) % 9]] }));
  el.style.left = `${x * CW}px`; el.style.top = `${y * CH}px`;
  if (own >= 0) cards[own] = el; else el.dataset.far = "1";
}
const others = [...world.querySelectorAll("[data-far]")];
// Where everything sits in the template: two pictures, name, address, three dishes, button.
const SLOTS = [[40, 40, 350, 270], [410, 40, 350, 270], [40, 346, 430, 72], [40, 430, 460, 42], ...[0, 1, 2].map((i) => [40, row(i) - 4, 720, 50]), [40, 744, 720, 80]];
const holes = SLOTS.map((r) => { const el = make(cards[0], "ph"); place(el, r); cards[0].prepend(el); return el; });
const parts = [...cards[0].querySelectorAll("svg, h3, address, .row, .btn")];
const wires = make(world, "wires");
wires.style.position = "absolute";
SLOTS.forEach(([x, y, w, h]) => { const el = make(wires, "wire"); el.style.position = "absolute"; place(el, [x - 14, y - 14, w + 28, h + 28]); });

const cell = (i, s = 1) => ({ x: CELLS[i][0] * CW + 400, y: CELLS[i][1] * CH + 430, s: FIT * s });
const four = tall ? { x: 840, y: 900, s: 0.58 } : { x: 1720, y: 430, s: 0.53 };
const pickCam = tall ? { x: 400, y: 660, s: 0.98 } : { x: 844, y: 430, s: 0.9 };
const DIR = [
  [0, 0.01, cell(0)],
  [T.neighbours, 1.6, { ...cell(0, 0.6), x: cell(0).x + (tall ? 440 : 500) }],
  [T.sushi - 0.4, 0.6, cell(1)], [T.steak - 0.5, 0.5, cell(2)], [T.soup - 0.5, 0.5, cell(3)],
  [T.standOut - 0.1, 0.9, four],
  [T.colour - 0.45, 0.5, pickCam],
  [T.mess - 0.1, 1, { ...four, s: four.s * 0.62 }],
  [T.mess + 1, 7, { ...four, s: 0.1 }, (k) => 1 - (1 - k) ** 2],
];
const picker = $("#picker"), swatches = [...picker.querySelectorAll("span")], GREYS = ["#8b8b95", "#968f85", "#7c8aa3"];
swatches.forEach((s, i) => { s.firstChild.style.background = GREYS[i]; });
const PICK = tall ? [156, 1010] : [1080, 270];
function drawDirectory(t) {
  const live = between(t, T.template, T.butNow + 0.2);
  show_($("#dir"), live);
  show_(picker, live && between(t, T.colour, T.mess));
  if (!live) return;
  world.style.transform = `${transformOf(follow(DIR, t))}`;
  const wide = t > T.neighbours;
  for (const el of others) el.style.visibility = t > T.colour ? "inherit" : "hidden";
  cards.slice(1).forEach((c) => show_(c, wide));
  $("#dir").style.filter = t > T.neighbours ? `grayscale(${clamp(go(t, T.neighbours, 24))})` : "";
  const up = back(go(t, T.template + 0.25, 0.45));
  cards[0].style.transform = t < T.nice ? `translateY(${(1 - up) * 1100}px)` : `scale(${1 + 0.05 * Math.sin(Math.PI * go(t, T.nice, 0.35))})`;
  parts.forEach((p, i) => { p.style.visibility = t >= (LAND[i] ?? T.template + 3.5) + 0.35 ? "inherit" : "hidden"; });
  holes.forEach((p, i) => { p.style.visibility = t >= (LAND[i] ?? T.template + 3.5) + 0.35 ? "hidden" : "inherit"; });
  const same = [[T.same1, 1], [T.same2, 2], [T.same3, 3]].find(([at]) => between(t, at, at + 1.2));
  show_(wires, same);
  if (same) {
    wires.style.left = `${CELLS[same[1]][0] * CW}px`; wires.style.top = `${CELLS[same[1]][1] * CH}px`;
    [...wires.children].forEach((w, i) => { const k = go(t, same[0] + i * 0.03, 0.18); w.style.transform = `scale(${lerp(1.25, 1, out3(k))})`; w.style.opacity = k > 0 ? 1 - io(go(t, same[0] + 0.95, 0.25)) : 0; });
  }
  const hop = Math.sin(Math.PI * go(t, T.withSoup, 0.5));
  [...cards[3].querySelectorAll("svg")].forEach((s, i) => { s.style.transform = `rotate(${hop * (i ? 9 : -9)}deg) scale(${1 + hop * 0.18})`; });
  const pick = t >= T.colour + 1.5 ? 2 : t >= T.colour + 0.75 ? 1 : 0;
  swatches.forEach((s, i) => { s.className = i === pick ? "picked" : ""; });
  cards[0].style.setProperty("--btn", GREYS[t < T.colour ? 0 : pick]);
  Object.assign(picker.style, { left: `${PICK[0]}px`, top: `${PICK[1]}px`, transform: `scale(${back(go(t, T.colour - 0.05, 0.3)) * (1 - io(go(t, T.mess - 0.2, 0.2)))})` });
}

// ---------------------------------------------------------------- the form, and its pieces flying into the template
const formEl = $("#form");
const P = tall ? [40, 40, 1000, 1320] : [210, 40, 1500, 800];
const FORM = tall
  ? { name: [40, 180, 920, 92], address: [40, 340, 920, 92], menu: [40, 500, 920], pics: [[40, 850, 445, 430], [515, 850, 445, 430]], picLabel: [40, 806] }
  : { name: [50, 180, 660, 92], address: [50, 336, 660, 92], menu: [50, 492, 660], pics: [[790, 180, 660, 280], [790, 476, 660, 280]], picLabel: [790, 138] };
const panel = make(formEl, "panel", `<h2 style="left:${FORM.name[0]}px;top:40px">Add your restaurant</h2>`);
place(panel, P);
const label = (words, x, y) => { const el = document.createElement("label"); el.textContent = words; Object.assign(el.style, { left: `${x}px`, top: `${y}px` }); panel.append(el); };
label("Name", FORM.name[0], FORM.name[1] - 40); label("Address", FORM.address[0], FORM.address[1] - 40); label("Menu", FORM.menu[0], FORM.menu[1] - 40); label("Pictures", ...FORM.picLabel);
const menuBox = (i) => [FORM.menu[0], FORM.menu[1] + i * 92, FORM.menu[2], 80];
const boxes = [...FORM.pics, FORM.name, FORM.address, menuBox(0), menuBox(1), menuBox(2)].map((r) => { const el = make(panel, "in"); place(el, r); return el; });
const FILLED = [T.pictures, T.pictures + 0.5, T.name, T.address, T.menu, T.menu + 0.45, T.menu + 0.9];
const words = [null, null, typing.name, typing.address, typing.menu0, typing.menu1, typing.menu2];
const movers = boxes.map((_, i) => make($("#movers"), "mover", i < 2 ? dish(FOUR[0].pics[i]) : ""));
const formRect = (i) => { const [x, y, w, h] = [...FORM.pics, FORM.name, FORM.address, menuBox(0), menuBox(1), menuBox(2)][i]; return i < 2 ? [P[0] + x + 10, P[1] + y + 10, w - 8, h - 8] : [P[0] + x + 30, P[1] + y + (h - 44) / 2 + 6, w - 60, 44]; };
const cardRect = (i) => { const c = cell(0), at = (x, y) => [W / 2 + (x - c.x) * c.s, VIEW / 2 + (y - c.y) * c.s]; const [x, y, w, h] = i < 2 ? SLOTS[i] : i === 2 ? [40, 350, 720, 64] : i === 3 ? [40, 434, 720, 32] : [40, row(i - 4), 720, 38]; return [...at(x, y), w * c.s, h * c.s]; };
function drawForm(t) {
  const live = between(t, T.form - 0.3, T.template + 0.6), flying = between(t, T.name, LAND.at(-1) + 0.35);
  show_(formEl, live);
  if (live) {
    const fall = Math.max(0, t - T.template) ** 2 * 5200;
    panel.style.transform = `translateY(${(1 - back(go(t, T.form - 0.2, 0.45))) * VIEW * 1.1 + fall}px) rotate(${fall / 240}deg)`;
    boxes.forEach((b, i) => { b.className = between(t, FILLED[i], i === 6 ? T.pictures : FILLED[i] + 0.5) || (i === 2 && between(t, T.name, T.address)) || (i === 3 && between(t, T.address, T.menu)) ? "in on" : "in"; });
  }
  movers.forEach((m, i) => {
    const on = flying && t >= FILLED[i] && t < LAND[i] + 0.35;
    show_(m, on);
    if (!on) return;
    const k = io(go(t, LAND[i] - 0.1, 0.45)), a = formRect(i), b = cardRect(i), r = a.map((v, j) => lerp(v, b[j], k));
    // Between the form and the template the pieces hang in the air for a moment.
    const float = Math.sin(t * 5 + i) * 8 * clamp(go(t, T.template, 0.3)) * (1 - k);
    if (i < 2) { place(m, r); m.style.transform = `translateY(${float - Math.sin(k * Math.PI) * 60}px) scale(${back(go(t, FILLED[i], 0.3))})`; return; }
    Object.assign(m.style, { left: `${r[0]}px`, top: `${r[1]}px`, width: `${r[2]}px`, fontSize: `${r[3]}px`, fontFamily: k > 0.5 ? "system-ui" : "", display: "flex", justifyContent: "space-between", transform: `translateY(${float - Math.sin(k * Math.PI) * 60}px)`, color: i === 3 ? mix("#2a2a33", "#7a7a85", k) : "" });
    const typed = typedAt(words[i], t), done = typed.length === words[i].text.length;
    const html = `<span>${typed}${!done && t % 0.3 < 0.18 ? "|" : ""}</span>${i > 3 && done ? `<b>${MENU[i - 4][1]}</b>` : ""}`;
    if (m.dataset.html !== html) { m.dataset.html = html; m.innerHTML = html; }
  });
}

// ---------------------------------------------------------------- 3. the template goes, except for what has to be yours
const tpl = $("#tpl"), rules = $("#rules"), code = rules.firstElementChild;
const R = tall ? { code: [40, 40, W - 80, 540], sheet: { x: W / 2, y: 985, s: 0.9 } } : { code: [40, 40, 860, VIEW - 80], sheet: { x: 1410, y: VIEW / 2, s: 0.94 } };
rules.style.setProperty("--code", tall ? "36px" : "50px");
place(code, R.code);
const sheet = make(tpl, "card"), pieces = SLOTS.map((r) => { const el = make(sheet, "ph"); place(el, r); return el; });
const free = make(sheet, "free", "theirs"), booking = make(sheet, "own", "Book a table"), reporting = make(sheet, "own", "Report this page");
place(free, [40, 124, 720, 590]); place(booking, SLOTS[7]); place(reporting, [430, 36, 330, 64]);
reporting.style.fontSize = "30px";
Object.assign(sheet.style, { left: "-400px", top: "-430px" });
const RULES = "slots: {\n  book: {\n    protected: true,\n  },\n  report: {\n    protected: true,\n  },\n},";
function drawRules(t) {
  const live = between(t, T.throwOut - 0.6, T.chat + 0.4);
  show_(tpl, live); show_(rules, live && t > T.keep - 0.4);
  if (!live) return;
  const fall = (at) => Math.max(0, t - at) ** 2 * 5200, gone = fall(T.chat - 0.3);
  pieces.forEach((p, i) => { const f = i < 7 ? fall(FALL[i]) : 0; p.style.transform = `translate(${f * (i % 2 ? 0.08 : -0.08)}px,${f}px) rotate(${f * (i % 2 ? 0.03 : -0.03)}deg)`; });
  show_(pieces[7], t < T.booking);
  const k = io(go(t, T.keep - 0.3, 0.6)), at = { x: lerp(W / 2, R.sheet.x, k), y: lerp(VIEW / 2, R.sheet.y, k), s: lerp(FIT, R.sheet.s, k) };
  sheet.style.transform = `translate(${at.x}px,${at.y + gone}px) scale(${at.s}) rotate(${gone * -0.01}deg)`;
  code.style.transform = `translate(${tall ? 0 : (1 - k) * -W}px,${(tall ? (1 - k) * -VIEW : 0) - gone}px)`;
  const typed = RULES.slice(0, Math.round(RULES.length * go(t, T.keep + 0.2, 2)));
  const lit = t >= T.theirs ? "" : t >= T.report ? "report" : t >= T.booking ? "book" : "";
  const html = typed.split("\n").map((l) => (lit && l.trim().startsWith(lit) ? `  <mark>${l.trim()}</mark>` : l)).join("\n");
  if (code.lastElementChild.dataset.html !== html) { code.lastElementChild.dataset.html = html; code.lastElementChild.innerHTML = html; }
  [[booking, T.booking], [reporting, T.report], [free, T.theirs + 0.35]].forEach(([el, when]) => { show_(el, t >= when); el.style.transform = `scale(${lerp(el === free ? 0.9 : 1.25, 1, back(go(t, when, 0.35)))})`; });
}

// ---------------------------------------------------------------- 4. the agent makes a page
const chat = $("#chat"), chatText = chat.querySelector("p");
const chatSize = { w: tall ? 960 : 1560, h: 0 };
function drawChat(t) {
  const live = between(t, T.chat - 0.2, T.send + 0.4);
  show_(chat, live);
  if (!live) return;
  chatText.textContent = typedAt(typing.chat, t) + (t % 0.4 < 0.25 && t < T.send - 0.3 ? "|" : "");
  chat.style.transform = `translateY(${(1 - back(go(t, T.chat - 0.1, 0.4))) * VIEW}px) scale(${1 - io(go(t, T.send + 0.1, 0.2))})`;
  chat.lastElementChild.style.background = t >= T.send ? "#ff4a26" : "";
}

const D = tall
  ? { html: [40, 620, W - 80, 270], css: [40, 884, W - 80, VIEW - 924], view: [40, 96, W - 80, 504] }
  : { html: [40, 40, 820, 340], css: [40, 374, 820, VIEW - 414], view: [900, 96, W - 940, VIEW - 136] };
const desk = $("#desk"), [htmlField, cssField] = desk.querySelectorAll(".field");
place(htmlField, D.html); place(cssField, D.css);
const draft = pageFrame(SITE);
desk.append(draft.el);
const addr = make(desk, "addr", "your-directory.example/da-rosa");
place(addr, [D.view[0], D.view[1] - 56, D.view[2], 56]);
const last = { page: "", html: "", css: "" };
const scroll = (field, text, h) => { field.lastElementChild.textContent = text; field.lastElementChild.style.transform = `translateY(${-33 * Math.max(0, text.split("\n").length - Math.floor((h - 40) / 33))}px)`; };
function drawDesk(t) {
  const live = between(t, T.send + 0.1, T.quiet + 1.1);
  show_(desk, live);
  if (!live) return;
  const open = (i) => out5(go(t, T.send + 0.2 + i * 0.12, 0.5));
  htmlField.style.transform = `translateX(${(1 - open(0)) * -W}px)`;
  cssField.style.transform = `translateX(${(1 - open(1)) * -W}px)`;
  const wroteHtml = go(t, T.send + 1.2, T.css - T.send - 0.8), wroteCss = go(t, T.css - 0.25, T.zoom - T.css - 0.1);
  const html = SOURCE.html.slice(0, Math.round(SOURCE.html.length * wroteHtml)), css = SOURCE.css.slice(0, Math.round(SOURCE.css.length * wroteCss));
  if (html !== last.html) { last.html = html; scroll(htmlField, html, D.html[3]); }
  if (css !== last.css) { last.css = css; scroll(cssField, css, D.css[3]); }
  // The page shows what is written so far, up to the last whole line.
  const body = wroteHtml >= 1 ? PAGES.rosa.body : html.slice(0, html.lastIndexOf("\n") + 1), styles = wroteCss >= 1 ? PAGES.rosa.css : css.slice(0, css.lastIndexOf("\n") + 1);
  const key = `${body.length}/${styles.length}`;
  if (key !== last.page) { last.page = key; draft.set(styles, body); }
  const z = io(go(t, T.zoom - 0.1, 0.6)), r = D.view.map((n, i) => lerp(n, [0, 0, W, VIEW][i], z));
  const near = io(go(t, T.tickets, 0.7)) - io(go(t, T.shout, 0.5));
  place(draft.el, r);
  show_(addr, z === 0);
  addr.style.transform = `translateX(${(1 - open(2)) * W}px)`;
  Object.assign(draft.el.style, { border: `${lerp(6, 0, z)}px solid var(--ink)`, transformOrigin: "0 6%", transform: z < 1 ? `translateX(${(1 - open(2)) * W}px)` : `scale(${1 + near * (tall ? 0.9 : 0.75)}) translateX(${-near * W * (tall ? 0.24 : 0.2) * go(t, T.tickets + 0.3, 1.9)}px)` });
}

// ---------------------------------------------------------------- 5. the neighbours get their own
const gallery = $("#gallery");
const shots = [["sushi", T.quiet], ["steak", T.loud], ["soup", T.soupPage]].map(([name, at], i) => {
  const page = pageFrame(SITE, PAGES[name]);
  place(page.el, [0, 0, W, VIEW]);
  page.el.style.zIndex = i;
  gallery.append(page.el);
  return { el: page.el, at };
});
// And all four together: nobody had to design them for you.
const quads = ["rosa", "sushi", "steak", "soup"].map((name, i) => {
  const page = pageFrame(SITE, PAGES[name]);
  place(page.el, [(i % 2) * W / 2, Math.floor(i / 2) * VIEW / 2, W / 2, VIEW / 2]);
  page.el.style.zIndex = 10 + i;
  gallery.append(page.el);
  return page.el;
});
function drawGallery(t) {
  const live = between(t, T.quiet, T.strangers + 0.5);
  show_(gallery, live);
  gallery.style.filter = t >= T.wait ? "grayscale(1) contrast(.8)" : "";
  quads.forEach((q, i) => { const at = T.design + i * 0.25; q.style.visibility = live && t >= at ? "inherit" : "hidden"; q.style.transform = `scale(${lerp(1.35, 1, out5(go(t, at, 0.3)))})`; });
  shots.forEach((s, i) => {
    const seen = live && t < T.design + 1.2 && t >= s.at && t < (shots[i + 1]?.at ?? LENGTH) + 0.6;
    s.el.style.visibility = seen ? "inherit" : "hidden";
    if (!seen) return;
    s.el.style.transform = i === 0 ? `translateY(${(io(go(t, s.at, 1)) - 1) * VIEW}px)` : i === 1 ? `scale(${lerp(1.9, 1, out5(go(t, s.at, 0.22)))})` : `translateY(${(1 - out5(go(t, s.at, 0.6))) * VIEW}px)`;
  });
}

// ---------------------------------------------------------------- 6. checked first
const wall = $("#wall");
const LINE = 40, REST = 18;
const flat = CODE.flat();
const EVIL = tall ? { "0/22": "<script>steal()</script>", "1/31": '<input type="password">', "0/43": ".report{display:none}" } : { "0/22": "<script>steal()</script>", "2/29": '<input type="password">', "1/35": ".report{display:none}" };
const colW = tall ? 520 : 470, wallRows = [];
for (let c = 0; c < (tall ? 2 : 4); c++) {
  const box = make(wall, ""), pre = document.createElement("pre");
  Object.assign(box.style, { left: `${40 + c * colW}px`, top: 0, width: `${colW - 30}px`, height: `${VIEW}px`, overflow: "hidden", paddingLeft: "14px" });
  box.append(pre);
  for (let i = 0; i < REST + VIEW / LINE + 1; i++) {
    const el = document.createElement("span"), evil = EVIL[`${c}/${i}`];
    el.textContent = evil ?? flat[(c * 47 + i) % flat.length];
    pre.append(el);
    wallRows.push({ el, y: (i - REST) * LINE + 20, evil });
  }
  wallRows.at(-1).pre = pre;
}
const pres = wallRows.filter((r) => r.pre).map((r) => r.pre);
const beam = make(wall, "beam");
function drawWall(t) {
  const live = between(t, T.strangers - 0.1, T.script + 0.3);
  show_(wall, live);
  if (!live) return;
  wall.style.transform = `translateY(${(1 - out5(go(t, T.strangers - 0.1, 0.5))) * VIEW}px)`;
  pres.forEach((p) => { p.style.transform = `translateY(${-REST * LINE * out3(go(t, T.strangers, T.checked - T.strangers))}px)`; });
  const y = lerp(-30, VIEW + 30, go(t, T.checked + 0.1, 2.1));
  beam.style.top = `${y}px`;
  for (const r of wallRows) { const c = t > T.checked && y > r.y ? (r.evil ? "bad" : "ok") : ""; if (r.el.className !== c) r.el.className = c; }
}

const check = $("#check"), [badHtml, badCss] = check.querySelectorAll(".field"), status = check.querySelector(".status"), stamp = check.querySelector(".stamp"), title = check.querySelector("h2");
check.style.background = "var(--paper)";
check.style.setProperty("--code", tall ? "29px" : "44px");
const K = tall
  ? { title: [44, 44], html: [40, 170, 1000, 744], both: [40, 170, 1000, 420], css: [40, 584, 1000, 330], status: [40, 950, 1000, 250], stamp: [330, 720, 120], text: 52 }
  : { title: [64, 36], html: [60, 156, 1800, 500], both: [60, 156, 1090, 500], css: [1144, 156, 716, 500], status: [60, 690, 1800, 140], stamp: [1120, 470, 128], text: 50 };
Object.assign(title.style, { left: `${K.title[0]}px`, top: `${K.title[1]}px` });
place(status, K.status); status.style.fontSize = `${K.text}px`;
const tries = [[T.script, T.refused1], [T.login, T.refused2], [T.hide, T.refused3]].map(([at, no], i) => ({ ...ATTACKS[i], at, no }));
const marked = (text, line, kind = "") => text.split("\n").map((l, i) => { const [, pad, rest] = l.match(/^(\s*)(.*)$/); return i + 1 === line ? `${pad}<mark class="${kind}">${esc(rest)}</mark>` : esc(l); }).join("\n");
const set = (el, html) => { if (el.dataset.html !== html) { el.dataset.html = html; el.innerHTML = html; } };
function drawCheck(t) {
  const live = between(t, T.script - 0.15, T.model + 0.4);
  show_(check, live);
  if (!live) return;
  const now = tries.findLast((a) => t >= a.at - 0.15) ?? tries[0], refused = t >= now.no, third = now === tries[2];
  const enter = 1 - out5(go(t, now.at - 0.15, 0.4)), shake = refused && t < T.why ? Math.sin((t - now.no) * 70) * 16 * Math.max(0, 1 - (t - now.no) * 3) : 0;
  check.style.transform = now === tries[0] ? `translateY(${enter * VIEW}px)` : "";
  const x = (now === tries[0] ? 0 : enter * W) + shake;
  [title, badHtml, badCss].forEach((el) => { el.style.transform = `translateX(${x}px)`; });
  place(badHtml, now.css ? K.both : K.html); place(badCss, K.css);
  show_(badCss, now.css);
  const fixing = t >= T.fix, passed = t >= T.passed;
  set(badHtml.lastElementChild, marked(now.html, refused && !fixing ? now.problem.line : 0));
  if (now.css) {
    const line = fixing ? FIXED.css.split("\n")[1] : "";
    const code = fixing ? FIXED.css.replace(line, line.slice(0, 2 + Math.round((line.length - 2) * go(t, T.fix, 0.6)))) : now.css;
    set(badCss.lastElementChild, marked(code, refused ? 2 : 0, fixing ? "good" : ""));
  }
  show_(status, refused);
  status.style.background = passed ? "#00805a" : fixing ? "#1d2bd1" : "#e0220a";
  set(status, passed ? "Checked again. Nothing to refuse." : fixing ? "The agent fixes its page" : `Line ${now.problem.line}: ${esc(now.problem.message)}`);
  status.style.transform = `translateY(${(1 - out5(go(t, now.no + 0.1, 0.3))) * 700}px)`;
  const on = refused && t < T.why;
  show_(stamp, on);
  if (on) Object.assign(stamp.style, { left: `${K.stamp[0] - (third && !tall ? 760 : 0)}px`, top: `${K.stamp[1] - (tall ? (third ? 310 : 170) : 0)}px`, fontSize: `${K.stamp[2]}px`, transform: `rotate(-7deg) scale(${lerp(2.4, 1, out5(go(t, now.no, 0.2)))})` });
}

// ---------------------------------------------------------------- 7. the decision model
const judge = $("#judge"), ask = judge.querySelector(".ask"), verdict = judge.querySelector(".verdict");
judge.style.background = "var(--paper)";
const J = tall ? { page: [40, 40, 1000, 620], ask: [40, 690, 1000, 680] } : { page: [50, 50, 1080, 780], ask: [1160, 50, 710, 780] };
place(ask, J.ask);
const judged = ["rosa", "rude"].map((name) => { const p = pageFrame(SITE, PAGES[name]); judge.append(p.el); place(p.el, J.page); return p; });
const reading = make(judge, "");
reading.style.cssText += "background:#ffffff59;border-block:8px solid #ffd93d";
const QUESTIONS = [["Attacks someone else?", 2, 97], ["Hateful?", 1, 9], ["Really a restaurant?", 99, 99]];
const qs = QUESTIONS.map(([words], i) => { const el = make(judge.querySelector(".qs"), "q", `${words}<span class="n"></span><div class="track"><i></i></div>`); el.style.top = `${(tall ? 180 : 190) + i * (tall ? 125 : 148)}px`; return el; });
function drawJudge(t) {
  const live = between(t, T.model - 0.1, T.same + 0.2);
  show_(judge, live);
  if (!live) return;
  judge.style.transform = `translateX(${(1 - out5(go(t, T.model - 0.1, 0.5))) * W}px)`;
  const second = t >= T.poison;
  judged.forEach((p, i) => { p.el.style.visibility = (i === 1) === second ? "inherit" : "hidden"; p.el.style.transform = second ? `scale(${1 + 0.02 * Math.sin(Math.PI * go(t, T.poison, 0.3))})` : ""; });
  // Closer, so everybody can read the line it is about.
  const close = 1 + (tall ? 0.8 : 1.35) * io(go(t, T.fine - 0.6, 0.6));
  judged.forEach((p) => { p.root.host.style.transformOrigin = tall ? "0 92%" : "0 86%"; p.root.host.style.transform = `scale(${close})`; });
  const said = second ? t >= T.poison + 0.2 : t >= T.fine;
  const line = judged[second ? 1 : 0].root.querySelector("header strong");
  line.style.cssText = said ? "background:#ffd93d;color:#2a0a05;box-shadow:0 0 0 .3em #ffd93d" : "";
  const k = go(t, T.model + 0.7, 2.6), on = k > 0 && k < 1;
  show_(reading, on);
  if (on) place(reading, [J.page[0], J.page[1] + (J.page[3] - 90) * k, J.page[2], 90]);
  qs.forEach((q, i) => {
    const up = back(go(t, T.guidelines + i * 0.4, 0.3));
    q.style.transform = `scale(${up})`;
    show_(q, t >= T.guidelines + i * 0.4);
    const first = out3(go(t, T.fine + i * 0.4, 0.45)), then = out3(go(t, T.poison + 1.4 + i * 0.3, 0.45));
    const value = lerp(QUESTIONS[i][1] * first, QUESTIONS[i][2], then);
    q.querySelector("i").style.width = `${value}%`;
    q.querySelector("i").style.background = i === 0 && value > 50 ? "#e0220a" : "";
    q.querySelector(".n").textContent = first > 0 ? `${Math.round(value)}%` : "";
  });
  const good = between(t, T.fine + 1.4, T.poison), bad = t >= T.not;
  show_(verdict, good || bad);
  verdict.textContent = bad ? "Not published" : "Goes live";
  verdict.style.background = bad ? "#e0220a" : "#00805a";
  verdict.style.clipPath = `inset(0 ${(1 - out5(go(t, bad ? T.not : T.fine + 1.4, 0.35))) * 100}% 0 0)`;
}

// ---------------------------------------------------------------- 8. the same directory
const grid = $("#grid");
const ORDER = tall
  ? ["ramen", "steak", "pancake", "sushi", "rosa", "garden", "thali", "nomenu", "taco", "gelato", "soup", "herring"]
  : ["ramen", "steak", "thali", "pancake", "sushi", "rosa", "taco", "garden", "nomenu", "soup", "gelato", "herring"];
const LOOK = { rosa: FOUR[0], sushi: FOUR[1], steak: FOUR[2], soup: FOUR[3] };
const RANK = { rosa: 0, sushi: 1, steak: 2, soup: 3, ramen: 4, garden: 5, nomenu: 6, thali: 7, herring: 8, pancake: 9, taco: 10, gelato: 11 };
const across = tall ? 3 : 4, gw = W / across, gh = VIEW / (12 / across);
const cells = ORDER.map((name, i) => {
  const el = make(grid, "cell"), front = make(el, "front"), page = pageFrame(SITE, PAGES[name]), n = RANK[name];
  place(el, [Math.floor((i % across) * gw), Math.floor(Math.floor(i / across) * gh), Math.ceil(gw), Math.ceil(gh)]);
  const card = make(front, "card", cardHtml(LOOK[name] ?? { name: NAMES[n], address: "Amsterdam", menu: [["Lunch", 11], ["Dinner", 24], ["Dessert", 7]], pics: [KINDS[n % 9], KINDS[(n + 4) % 9]] }));
  const s = (gh - 24) / 860;
  Object.assign(card.style, { transformOrigin: "0 0", transform: `scale(${s})`, left: `${(gw - 800 * s) / 2}px`, top: "12px", filter: "grayscale(1)" });
  place(page.el, [0, 0, Math.ceil(gw), Math.ceil(gh)]);
  el.append(page.el);
  return { front, page: page.el, at: flipAt(n) };
});
function drawGrid(t) {
  const live = between(t, T.same - 0.4, T.end + 0.4);
  show_(grid, live);
  if (!live) return;
  const r = ORDER.indexOf("rosa");
  grid.style.transformOrigin = `${((r % across) + 0.5) * gw}px ${(Math.floor(r / across) + 0.5) * gh}px`;
  grid.style.transform = `translateY(${(1 - out5(go(t, T.same - 0.4, 0.45))) * VIEW}px) scale(${1 + 0.05 * io(go(t, T.nobody, 8))})`;
  cells.forEach((c) => {
    const k = go(t, c.at, 0.36);
    show_(c.front, k < 0.5); c.page.style.visibility = k >= 0.5 ? "inherit" : "hidden";
    c.front.style.transform = `scaleY(${1 - clamp(k * 2)})`;
    c.page.style.transform = `scaleY(${out3(clamp(k * 2 - 1))})`;
  });
}

// ---------------------------------------------------------------- the pointer
const cursor = $("#cursor");
function drawCursor(t) {
  const target = (i) => [PICK[0] + 48 + 236 * i + 100, PICK[1] + 190], out = [W * 1.05, VIEW * 0.95];
  let p = null;
  const walk = (stops) => { let i = stops.findIndex(([at]) => at > t); if (i < 1) i = stops.length - 1; const [a, A] = stops[i - 1], [b, B] = stops[i], k = io(go(t, a, b - a)); return [lerp(A[0], B[0], k), lerp(A[1], B[1], k)]; };
  if (between(t, T.colour + 0.1, T.mess - 0.1)) p = walk([[T.colour + 0.1, out], [T.colour + 0.65, target(1)], [T.colour + 0.95, target(1)], [T.colour + 1.4, target(2)], [T.mess, target(2)]]);
  if (between(t, T.send - 1, T.send + 0.3)) p = walk([[T.send - 1, out], [T.send - 0.1, [W / 2 + chatSize.w / 2 - 110, VIEW / 2 + chatSize.h / 2 - 70]], [T.send + 1, [W / 2 + chatSize.w / 2 - 110, VIEW / 2 + chatSize.h / 2 - 70]]]);
  show_(cursor, p);
  if (!p) return;
  const press = Math.max(...[T.colour + 0.75, T.colour + 1.5, T.send].map((c) => (t >= c - 0.06 && t < c + 0.16 ? 1 - Math.abs(t - c) / 0.16 : 0)));
  cursor.style.transform = `translate(${p[0] - 8}px,${p[1] - 6}px) scale(${1 - press * 0.22})`;
}

// ---------------------------------------------------------------- caption bar, which grows into a full screen
const bar = $("#bar");
const lines = CAPTIONS.map(([at, text, full], i) => { const el = make(bar, "line"); el.textContent = text; return { at, until: CAPTIONS[i + 1]?.[0] ?? LENGTH + 1, el, full, text }; });
function sizeLines() {
  const pad = tall ? 64 : 60;
  for (const l of lines) {
    if (!l.text) continue;
    Object.assign(l.el.style, { left: `${pad}px`, right: `${pad}px`, fontStretch: "125%" });
    const maxH = l.full ? H * 0.8 : tall ? 310 : BAR - 36;
    for (let size = l.full ? (tall ? 260 : 330) : tall ? 124 : 122; size > 40; size -= 2) {
      l.el.style.fontSize = `${size}px`;
      if (l.el.scrollWidth <= W - pad * 2 && l.el.offsetHeight <= maxH) break;
    }
    if (l.full) keepBreaks(l.el);
    l.h = l.el.offsetHeight;
  }
}
const RED = [[T.wait, T.strangers], [T.refused1, T.login - 0.15], [T.refused2, T.hide - 0.15], [T.refused3, T.why], [T.not, T.same]];
function drawBar(t) {
  const grow = clamp(io(go(t, T.butNow - 0.25, 0.4)) - io(go(t, T.throwOut - 0.4, 0.4)) + io(go(t, T.end - 0.25, 0.45)));
  const height = lerp(BAR, H, grow);
  bar.style.height = `${height}px`;
  const grey = clamp(go(t, T.neighbours + 1, 22)) * (1 - go(t, T.butNow - 0.2, 0.2));
  stage.style.setProperty("--ink", mix("#1d2bd1", "#77777f", grey));
  stage.style.setProperty("--paper", mix("#ffc3d6", "#e6e6ea", grey));
  bar.style.background = grow > 0 ? (t < T.butNow + 1 ? mix("#77777f", "#ff4a26", go(t, T.butNow - 0.25, 0.25)) : mix("#1d2bd1", "#ff4a26", grow)) : RED.some(([a, b]) => between(t, a, b)) ? "#e0220a" : "";
  for (const l of lines) {
    const live = l.text && t >= l.at - 0.02 && t < l.until + 0.16;
    show_(l.el, live);
    if (!live) continue;
    const a = l.at === 0 ? 1 : out5(go(t, l.at, 0.3)), b = io(go(t, l.until - (l.full ? 0.2 : 0.02), 0.16));
    const travel = l.full ? H * 0.5 : BAR;
    l.el.style.top = `${l.full ? (height - l.h) / 2 : tall ? (340 - l.h) / 2 + 10 : (BAR - l.h) / 2}px`;
    l.el.style.transform = `translateY(${(1 - a) * travel - b * (l.full ? H : travel)}px)`;
    l.el.style.fontStretch = l.full ? `${lerp(62, 125, out3(go(t, l.at, 0.55)))}%` : "125%";
  }
}

// ---------------------------------------------------------------- the end
const end = $("#end"), [h1, tagline, install] = end.children;
function drawEnd(t) {
  show_(end, t >= T.end);
  if (t < T.end) return;
  h1.style.fontStretch = `${lerp(62, 125, out3(go(t, T.end + 0.05, 0.7)))}%`;
  h1.style.transform = `translateY(${(1 - out5(go(t, T.end + 0.05, 0.5))) * H * 0.6}px)`;
  tagline.style.transform = `translateY(${(1 - out5(go(t, T.last - 0.05, 0.45))) * H}px)`;
  install.style.clipPath = `inset(0 ${(1 - out5(go(t, T.install - 0.3, 0.4))) * 100}% 0 0)`;
  install.firstElementChild.textContent = typedAt(typing.install, t) + (t % 0.8 < 0.45 ? "_" : "");
}
function fit(el, size) { el.style.fontStretch = "125%"; for (el.style.fontSize = `${size}px`; el.scrollWidth > W - 2 * parseFloat(el.style.left) && size > 60; size -= 2) el.style.fontSize = `${size}px`; }
function layoutEnd() {
  if (tall) {
    h1.innerHTML = "Agent<br>pages"; tagline.innerHTML = "No more<br>templates.";
    Object.assign(h1.style, { left: "56px", top: "400px" }); Object.assign(tagline.style, { left: "64px", top: "900px" });
    Object.assign(install.style, { left: "64px", right: "64px", top: "1270px", height: "150px", padding: "0 34px", fontSize: "50px" });
    install.lastElementChild.style.display = "none";
  } else {
    Object.assign(h1.style, { left: "78px", top: "170px" }); Object.assign(tagline.style, { left: "92px", top: "490px" });
    Object.assign(install.style, { left: "92px", right: "92px", top: "750px", height: "160px", padding: "0 48px", fontSize: "62px" });
  }
  fit(h1, 272); fit(tagline, tall ? 160 : 170);
}

export function show(t) {
  t = clamp(t, 0, LENGTH);
  for (const draw of [drawStreet, drawShouts, drawDirectory, drawForm, drawRules, drawChat, drawDesk, drawGallery, drawWall, drawCheck, drawJudge, drawGrid, drawCursor, drawBar, drawEnd]) draw(t);
  // The agent pages bring their own CSS animation. It follows the film's clock, and stops when the film does.
  setClock(between(t, T.wait, T.strangers) ? T.wait : t);
}

async function start() {
  await Promise.all([...document.fonts].map((f) => f.load()));
  // Every picture in the agent pages, held here so the browser keeps it ready.
  start.pictures = await Promise.all([...new Set(JSON.stringify(PAGES).match(/img\/[a-z0-9-]+\.webp/g))].map(async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; }));
  sizeLines();
  layoutEnd();
  Object.assign(chat.style, { width: `${chatSize.w}px`, left: `${(W - chatSize.w) / 2}px` });
  chatText.textContent = CHAT;
  chatText.style.minHeight = `${chatText.offsetHeight}px`;
  chatSize.h = chat.offsetHeight;
  chat.style.top = `${(VIEW - chatSize.h) / 2}px`;
  await play({ show, size: [W, H] });
}
start();
