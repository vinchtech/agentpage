// The film. `show(t)` draws the picture at t seconds and depends on nothing else, so it plays live and renders frame by frame.
import { createForm, clamp, lerp, FIELDS } from "./form.js";
import { BASE, PAGES, SOURCE } from "./pages.js";
import { T, BEAT, LENGTH, POP, popAt, CUT, cutAt, CAPTIONS, typing, typedAt } from "./timeline.js";

const params = new URLSearchParams(location.search);
const tall = params.has("tall");
const [W, H] = tall ? [1080, 1920] : [1920, 1080];
const BAR = tall ? 520 : 200; // the tall bar leaves room for the buttons apps draw over a video
const VIEW = H - BAR;

const $ = (s) => document.querySelector(s);
const stage = $("#stage"), world = $("#world"), bar = $("#bar"), bland = $("#bland"), chat = $("#chat"), desk = $("#desk"), ask = $("#ask"), gallery = $("#gallery"), cursor = $("#cursor"), end = $("#end");
stage.style.setProperty("--w", `${W}px`);
stage.style.setProperty("--h", `${H}px`);

const out3 = (k) => 1 - (1 - clamp(k)) ** 3;
const out5 = (k) => 1 - (1 - clamp(k)) ** 5;
const io = (k) => { k = clamp(k); return k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2; };
const back = (k) => { k = clamp(k); return 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2; };
const go = (t, at, d) => clamp((t - at) / d);
const between = (t, a, b) => t >= a && t < b;
const show_ = (el, on) => { el.style.visibility = on ? "visible" : "hidden"; };
const mix = (a, b, k) => {
  const p = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], k))).join(",")})`;
};

const form = createForm(world, tall);
const box = (id) => form.boxes.get(id);

// ---------------------------------------------------------------- camera
const fit = Math.min((W - 40) / form.size.w, (VIEW - 40) / form.size.h);
const whole = { x: form.size.w / 2, y: form.size.h / 2, s: fit };
const on = (ids, part = 0.86) => {
  const r = [ids].flat().map((id) => box(id).rect);
  const x0 = Math.min(...r.map((b) => b.x)), y0 = Math.min(...r.map((b) => b.y));
  const x1 = Math.max(...r.map((b) => b.x + b.w)), y1 = Math.max(...r.map((b) => b.y + b.h));
  return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, s: Math.min((W * part) / (x1 - x0), (VIEW * part) / (y1 - y0)) };
};
const MOVES = [
  [-1, 0.01, on(tall ? ["pizza", "who"] : ["pizza", "oven", "clock"], tall ? 1.12 : 1.05)],
  [0, 3, on(tall ? ["pizza", "who"] : ["pizza", "oven", "clock"], tall ? 1 : 0.96), (k) => k],
  [2.9, 1.3, whole],
  [6.9, 0.9, on(["hydration", "close"], tall ? 0.86 : 0.62)],
  [T.angle - 0.75, 0.6, on(["hydration", "close", "angle"], tall ? 0.92 : 0.78)],
  [13, 0.01, whole],
  [27, 0.01, { ...whole, s: fit * 1.25 }],
  [T.burst, 1.4, whole, out5],
  [29.75, 0.8, on("pizza", 0.98)],
  [T.complex, 0.45, on("toppings", 0.92)],
  [32.5, 0.4, on("oven", 0.84)],
  [33.25, 0.4, on("droop", 0.84)],
  [T.melody - 0.05, 0.4, on("melody", 0.92)],
  [35.5, 0.35, on("swirl", 0.84)],
  [T.fun, 0.35, on("blister", 0.84)],
  [T.fun + 0.5, 0.35, on("heat", 0.84)],
  [T.all, 0.9, whole],
];
function camera(t) {
  let now = MOVES[0][2];
  for (const [at, d, to, ease = io] of MOVES) {
    if (t < at) break;
    const k = ease(go(t, at, d));
    now = { x: lerp(now.x, to.x, k), y: lerp(now.y, to.y, k), s: Math.exp(lerp(Math.log(now.s), Math.log(to.s), k)) };
  }
  return now;
}
const onScreen = (cam, x, y) => [W / 2 + (x - cam.x) * cam.s, VIEW / 2 + (y - cam.y) * cam.s];

// ---------------------------------------------------------------- form
const mid = { x: form.size.w / 2, y: form.size.h / 2 };
const distance = (b) => Math.hypot(b.cx - box("pizza").cx, b.cy - box("pizza").cy) / Math.hypot(form.size.w, form.size.h);
const popTime = new Map(POP.map((id, i) => [id, popAt(i)]));
const cutTime = new Map(CUT.map((id, i) => [id, cutAt(i)]));
const spinOf = new Map(CUT.map((id, i) => [id, i % 2 ? 1 : -1]));

function drawForm(t, cam) {
  const visible = t < 13 || between(t, T.simplify, T.bland + 0.3) || between(t, T.burst, T.template + 0.3);
  show_(world, visible);
  if (!visible) { for (const b of form.boxes.values()) b.el.style.visibility = "hidden"; return; }
  world.style.transform = `translate(${W / 2 - cam.x * cam.s}px,${VIEW / 2 - cam.y * cam.s}px) scale(${cam.s})`;
  const user = {};
  if (between(t, T.user, 13)) {
    if (t >= T.hydration) { user.hydration = typedAt(typing.hydration, t); user.hydrationError = t >= 9; }
    if (t >= T.angle - 0.25) { user.angle = typedAt(typing.angle, t); user.angleError = t >= T.angle + 1; }
    user.focus = t >= T.angle - 0.25 ? "angle" : t >= T.hydration ? "hydration" : "";
    user.blink = t % 0.5 < 0.3;
    user.press = t >= T.closed;
  }
  for (const [id, b] of form.boxes) {
    const s = { user };
    if (t < 13) {
      const k = go(t, popTime.get(id), 0.32);
      s.scale = k <= 0 ? 0 : back(k);
      // The form as the developer sees it: everything set and moving. The user gets it empty.
      s.flood = 0;
      s.fill = ["hydration", "angle", "pizza", "color", "note"].includes(id) ? 0 : 0.8 * io(go(t, popTime.get(id) + 0.2, 1)) * (1 - io(go(t, T.user - 0.3, 0.5)));
      s.dance = t < T.user ? Math.max(0.001, t / BEAT) * (t > popTime.get(id) ? 1 : 0) : 0;
      if (t >= T.closed + 0.1) {
        const c = io(go(t, T.closed + 0.1, 0.22)), to = box("close");
        s.x = (to.cx - b.cx) * c; s.y = (to.cy - b.cy) * c; s.scale = 1 - c;
      }
    } else if (t < T.burst) {
      const at = cutTime.get(id), fall = Math.max(0, t - at - 0.22);
      s.scale = t < T.simplify + 0.3 ? back(go(t, T.simplify, 0.3)) : 1;
      s.strike = go(t, at, 0.16);
      s.y = fall * fall * 5200; s.x = spinOf.get(id) * fall * 260; s.turn = spinOf.get(id) * fall * 70;
      if (s.y > form.size.h * 1.6) s.scale = 0;
      b.el.style.zIndex = fall > 0 ? 2 : "";
    } else {
      const far = distance(b);
      const k = go(t, T.burst + far * 0.35, 0.6), p = back(k);
      s.x = (mid.x - b.cx) * (1 - p); s.y = (mid.y - b.cy) * (1 - p);
      s.scale = k <= 0 ? 0 : lerp(0.15, 1, p);
      s.turn = (1 - p) * spinOf.get(id) * 50;
      const slow = id === "pizza" || id === "toppings";
      s.fill = go(t, T.burst + 0.5 + far * 1.6, slow ? 2.4 : 0.9);
      s.dance = t > T.complex - 0.5 ? (t - 31) / BEAT : 0;
      // The bell plays from its first note while the camera looks at it.
      if (id === "melody") s.dance = t >= T.melody ? (t - T.melody) / BEAT + 0.001 : 0;
      if (id === "pizza" && t < T.all) s.dance = 0;
    }
    form.draw(id, s);
  }
}

// ---------------------------------------------------------------- the user's pointer
const inBox = (id, fx, fy) => ({ box: id, fx, fy });
const PATH = [
  [6.6, { sx: W * 1.1, sy: VIEW * 0.9 }], [7.3, inBox("hydration", 0.95, 1.6)], [7.65, inBox("hydration", 0.1, 0.95)], [T.hydration, inBox("hydration", 0.4, 0.62)],
  [9.1, inBox("hydration", 0.44, 0.7)], [9.5, inBox("hydration", 0.8, 0.45)], [9.75, inBox("hydration", 0.62, 0.8)], [T.angle - 0.25, inBox("angle", 0.52, 0.6)],
  [T.angle + 1.1, inBox("angle", 0.55, 0.66)], [T.angle + 1.4, inBox("angle", 0.4, 0.9)], [T.angle + 1.65, inBox("angle", 0.6, 0.55)], [T.closed - 0.1, inBox("close", 0.5, 0.5)], [T.closed + 0.6, inBox("close", 0.5, 0.5)],
];
function drawCursor(t, cam) {
  let p = null;
  if (between(t, 6.6, 12.95)) {
    // In the tall form the angle box is next to the other one too, so one path serves both.
    const point = (q) => (q.box ? onScreen(cam, box(q.box).rect.x + box(q.box).rect.w * q.fx, box(q.box).rect.y + box(q.box).rect.h * q.fy) : [q.sx, q.sy]);
    let i = PATH.findIndex(([at]) => at > t);
    if (i < 1) i = PATH.length - 1;
    const [a, from] = PATH[i - 1], [b, to] = PATH[i];
    const k = io(go(t, a, b - a)), A = point(from), B = point(to);
    p = [lerp(A[0], B[0], k), lerp(A[1], B[1], k) + Math.sin(k * Math.PI) * 26];
  } else if (between(t, T.bland + 0.5, 20.75)) {
    const m = [W / 2 + 20, VIEW / 2 + 10], g = [W / 2 + 40, VIEW / 2 + 165];
    const a = [W * 1.05, VIEW];
    p = t < T.order - 0.4 ? a.map((v, i) => lerp(v, m[i], io(go(t, T.bland + 0.5, 0.6)))) : m.map((v, i) => lerp(v, g[i], io(go(t, T.order - 0.35, 0.3))));
  } else if (between(t, T.chat, T.burst)) {
    const r = [W / 2 + chatSize.w / 2 - 110, VIEW / 2 + chatSize.h / 2 - 70];
    p = [lerp(W * 1.05, r[0], io(go(t, 26.4, 0.6))), lerp(VIEW, r[1], io(go(t, 26.4, 0.6)))];
  }
  show_(cursor, p);
  if (!p) return;
  const clicks = [T.hydration, T.angle - 0.25, T.closed, T.order - 0.65, T.order, T.send];
  const press = Math.max(...clicks.map((c) => (t >= c - 0.06 && t < c + 0.16 ? 1 - Math.abs(t - c) / 0.16 : 0)));
  cursor.style.transform = `translate(${p[0] - 8}px,${p[1] - 6}px) scale(${1 - press * 0.22})`;
}

// ---------------------------------------------------------------- caption bar, which grows into a full screen
const lines = CAPTIONS.map(([at, words], i) => {
  const el = document.createElement("div");
  el.className = "line";
  el.textContent = words;
  $("#bar .lines").append(el);
  return { at, until: CAPTIONS[i + 1]?.[0] ?? LENGTH + 1, el, full: (at >= T.butNow && at < T.chat) || at === T.pages, words };
});
const pad = tall ? 64 : 60;
/** Fixes the line breaks, so the words stay put while the letters get wider. */
function keepBreaks(el) {
  const words = el.textContent.split(" "), node = el.firstChild, range = document.createRange();
  let at = 0, top = null, out = "";
  for (const w of words) {
    range.setStart(node, at); range.setEnd(node, at + w.length);
    const y = range.getBoundingClientRect().top;
    out += top === null ? w : Math.abs(y - top) > 20 ? `\n${w}` : ` ${w}`;
    top = y; at += w.length + 1;
  }
  el.textContent = out;
  el.style.whiteSpace = "pre";
}
function sizeLines() {
  for (const l of lines) {
    if (!l.words) continue;
    const maxW = W - pad * 2, maxH = l.full ? H * 0.8 : tall ? 260 : BAR - 50;
    l.el.style.left = l.el.style.right = `${pad}px`;
    l.el.style.fontStretch = "125%";
    l.el.style.whiteSpace = l.full || tall ? "normal" : "nowrap";
    let size = l.full ? (tall ? 260 : 330) : tall ? 124 : 122;
    for (; size > 40; size -= 2) {
      l.el.style.fontSize = `${size}px`;
      if (l.el.scrollWidth <= maxW && l.el.offsetHeight <= maxH) break;
    }
    if (l.full) keepBreaks(l.el);
    l.h = l.el.offsetHeight;
  }
}
function drawBar(t) {
  const grow = Math.max(io(go(t, T.butNow - 0.25, 0.4)) - io(go(t, T.chat - 0.2, 0.4)), io(go(t, T.pages - 0.25, 0.4)) - io(go(t, T.template - 0.15, 0.4)), io(go(t, T.end - 0.25, 0.45)));
  const height = lerp(BAR, H, clamp(grow));
  bar.style.height = `${height}px`;
  const grey = clamp(go(t, 15.5, 2) - go(t, T.butNow - 0.3, 0.3));
  stage.style.setProperty("--ink", mix("#1d2bd1", "#77777f", grey));
  stage.style.setProperty("--paper", mix("#ffc3d6", "#e9e9ec", clamp(go(t, 15.5, 2) - go(t, T.burst - 0.05, 0.1))));
  bar.style.background = between(t, T.butNow - 0.3, T.chat) ? mix("#77777f", "#ff4a26", go(t, T.butNow - 0.25, 0.25)) : between(t, T.chat, T.burst) ? "#ff4a26" : "";
  for (const l of lines) {
    const live = l.words && t >= l.at - 0.02 && t < l.until + 0.16;
    show_(l.el, live);
    if (!live) continue;
    const a = l.at === 0 ? 1 : out5(go(t, l.at, 0.3)), b = io(go(t, l.until - (l.full ? 0.2 : 0.02), 0.16));
    const center = l.full ? (height - l.h) / 2 : tall ? (300 - l.h) / 2 + 10 : (BAR - l.h) / 2;
    const travel = l.full ? H * 0.5 : BAR;
    l.el.style.top = `${center}px`;
    l.el.style.transform = `translateY(${(1 - a) * travel - b * (l.full ? H : travel)}px)`;
    l.el.style.fontStretch = l.full ? `${lerp(62, 125, out3(go(t, l.at, 0.55)))}%` : "125%";
  }
}

// ---------------------------------------------------------------- the simple form, and the chat
const chatSize = { w: tall ? 960 : 1500, h: 0 };
function drawSmall(t) {
  const up = between(t, T.bland, T.burst);
  show_(bland, up);
  if (up) {
    const s = back(go(t, T.bland, 0.35)) * (tall ? 1.15 : 1);
    bland.style.left = `${W / 2 - 380}px`;
    bland.style.top = `${VIEW / 2 - bland.offsetHeight / 2}px`;
    bland.style.transform = `translateY(${lerp(0, -VIEW * 1.1, io(go(t, T.chat, 0.45)))}px) scale(${s})`;
    bland.querySelector(".m").className = t >= T.order - 0.65 ? "m picked" : "m";
    bland.querySelector(".go").style.background = t >= T.order ? "#6d6d74" : "";
    bland.querySelector(".go").textContent = t >= T.order + 0.1 ? "Thank you" : "Continue";
  }
  const talk = between(t, T.chat, T.burst + 0.2);
  show_(chat, talk);
  if (talk) {
    const p = chat.firstElementChild;
    p.textContent = typedAt(typing.chat, t) + (t < 26.6 && t % 0.4 < 0.25 ? "|" : "");
    const k = back(go(t, T.chat + 0.1, 0.4)), gone = io(go(t, T.send + 0.1, 0.2));
    chat.style.transform = `translateY(${(1 - k) * VIEW}px) scale(${1 - gone})`;
    chat.lastElementChild.style.background = t >= T.send ? "#ff4a26" : "";
  }
}

// ---------------------------------------------------------------- the page form
const pageRoot = (name) => {
  const el = document.createElement("div");
  el.className = "page";
  const host = document.createElement("div");
  el.append(host);
  const root = host.attachShadow({ mode: "open" });
  // What the site itself adds: its base styles, and a page that fills the screen.
  const site = `${BASE}:host{display:block}.ap-page{height:100%;box-sizing:border-box}.fill{height:100%;container-type:size}`;
  const set = (css, body) => { root.innerHTML = `<style>${site}</style><style>${css}</style><div class="fill"><div class="ap-page">${body}</div></div>`; };
  if (name) set(PAGES[name].css, PAGES[name].body);
  return { el, root, set };
};
const D = tall
  ? { ask: [40, 640, W - 80, VIEW - 680], view: [40, 40, W - 80, 560], cut: 250 }
  : { ask: [40, 40, 820, VIEW - 80], view: [900, 40, W - 940, VIEW - 80], cut: 340 };
const draft = pageRoot();
desk.append(draft.el);
desk.style.height = `${VIEW}px`;
gallery.style.height = `${VIEW}px`;
Object.assign(ask.style, { left: `${D.ask[0]}px`, top: `${D.ask[1]}px`, width: `${D.ask[2]}px`, height: `${D.ask[3]}px` });
const htmlLines = SOURCE.html.split("\n"), cssLines = SOURCE.css.split("\n");
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const [htmlField, cssField] = ask.querySelectorAll(".field");
const status = ask.querySelector(".status");
const TEMPLATE = [`.ap-page{background:#fff;color:#8a8a92;font:500 2.6cqw/1.5 system-ui;padding:6cqw}h1{font-size:6cqw;font-weight:600;margin:0 0 3cqw}div{background:#e4e4e8;height:34cqh;margin:0 0 3cqw}p{margin:0;max-width:60cqw}`, `<h1>Business name</h1><div></div><p>Welcome to our website. We are passionate about what we do.</p>`];
let lastDraft = "", lastHtml = "", lastCss = "";

function drawDesk(t) {
  const live = between(t, T.template - 0.3, T.gallery);
  show_(desk, live);
  if (!live) return;
  const unfold = io(go(t, T.code - 0.35, 0.45));
  const templates = ask.querySelector(".templates");
  templates.style.transform = `scaleY(${1 - unfold})`;
  templates.style.opacity = 1 - unfold;
  [...templates.children].forEach((c, i) => { c.style.borderColor = Math.floor((t - T.template) * 3) % 3 === i ? "#6d6d74" : ""; });
  const top = tall ? 0 : 118, full = D.ask[3] - top;
  ask.querySelector("h2").style.visibility = tall && unfold > 0.5 ? "hidden" : "inherit";
  // The two fields open from the bottom edge.
  const y0 = lerp(D.ask[3], top, unfold), h1 = D.cut;
  Object.assign(htmlField.style, { top: `${y0}px`, height: `${h1}px` });
  Object.assign(cssField.style, { top: `${lerp(D.ask[3] + 100, top + h1, unfold)}px`, height: `${full - h1}px` });

  const wroteHtml = go(t, T.code + 0.1, 1.05), wroteCss = go(t, T.code + 1.2, 2);
  const all = SOURCE.html.length, chars = Math.round(all * wroteHtml);
  const cut = SOURCE.html.slice(0, chars);
  const bad = SOURCE.problem.line - 1, isBad = t >= T.refused, isFixed = t >= T.fixed;
  let shown = esc(cut);
  if (isBad) {
    const rows = htmlLines.map(esc);
    const k = isFixed ? go(t, T.fixed, 0.3) : 0;
    const line = isFixed ? SOURCE.fixed.split("\n")[bad] : htmlLines[bad];
    rows[bad] = `<mark class="${isFixed ? "good" : ""}">${esc(isFixed ? line.slice(0, Math.round(line.length * k)) : line)}</mark>`;
    shown = rows.join("\n");
  }
  if (shown !== lastHtml) htmlField.lastElementChild.innerHTML = lastHtml = shown;
  const rowsShown = isBad ? 0 : cut.split("\n").length - Math.floor((h1 - 40) / 33);
  const settle = isBad ? 1 - io(go(t, T.refused, 0.3)) : 1;
  const tail = Math.max(0, htmlLines.length - Math.floor((h1 - 40) / 33));
  htmlField.lastElementChild.style.transform = `translateY(${-33 * (isBad ? tail * settle : Math.max(0, rowsShown))}px)`;

  const css = SOURCE.css.slice(0, Math.round(SOURCE.css.length * wroteCss));
  if (css !== lastCss) cssField.lastElementChild.textContent = lastCss = css;
  cssField.lastElementChild.style.transform = `translateY(${-33 * Math.max(0, css.split("\n").length - Math.floor((full - h1 - 40) / 33))}px)`;

  // The page shows what is written so far, up to the last whole line.
  const html = cut.slice(0, wroteHtml >= 1 ? undefined : cut.lastIndexOf("\n") + 1);
  const styles = css.slice(0, wroteCss >= 1 ? undefined : css.lastIndexOf("\n") + 1);
  const old = t < T.code;
  const key = old ? "template" : `${html.length}/${styles.length}`;
  if (key !== lastDraft) { lastDraft = key; if (old) draft.set(...TEMPLATE); else draft.set(styles, wroteHtml >= 1 ? PAGES.rosa.body : html); }
  const z = io(go(t, T.zoom, 0.6)), v = D.view, big = [0, 0, W, VIEW];
  const r = v.map((n, i) => lerp(n, big[i], z));
  const opened = out5(go(t, T.template + 0.1, 0.5));
  Object.assign(draft.el.style, { left: `${r[0]}px`, top: `${r[1]}px`, width: `${r[2]}px`, height: `${r[3]}px`, border: `${lerp(6, 0, z)}px solid var(--ink)`, zIndex: 2, transform: `scaleX(${opened})`, visibility: opened > 0 ? "inherit" : "hidden" });

  const word = t >= T.published ? "Published." : isBad ? (isFixed ? "Fixing line 4" : `Line ${SOURCE.problem.line}: ${SOURCE.problem.message}`) : "";
  status.style.visibility = word ? "inherit" : "hidden";
  status.style.background = t >= T.published ? "#00805a" : isFixed ? "#1d2bd1" : "#d61f08";
  status.textContent = word;
  status.style.transform = `translateY(${(1 - out5(go(t, T.refused, 0.25))) * 120}px)`;
}

// ---------------------------------------------------------------- the gallery
const shots = ["rosa", "synth", "swim", "chess", "honey"].map((name, i) => {
  const page = pageRoot(name);
  Object.assign(page.el.style, { width: `${W}px`, height: `${VIEW}px`, zIndex: i });
  gallery.append(page.el);
  return { ...page, at: T.gallery + i };
});
function drawGallery(t) {
  const live = between(t, T.gallery, T.end + 0.4);
  show_(gallery, live);
  shots.forEach((s, i) => {
    const seen = live && t >= s.at && t < s.at + 1.3 + (i === 4 ? 1 : 0);
    s.el.style.visibility = seen ? "inherit" : "hidden";
    if (!seen) return;
    const k = i ? 1 - out5(go(t, s.at, 0.32)) : 0;
    s.el.style.transform = `translate(${i % 2 ? k * W : 0}px,${i % 2 ? 0 : k * VIEW}px)`;
  });
}

// ---------------------------------------------------------------- the end
function drawEnd(t) {
  const live = t >= T.end;
  show_(end, live);
  if (!live) return;
  const h1 = end.children[0], p = end.children[1], install = end.children[2];
  const a = out5(go(t, T.end + 0.1, 0.5));
  h1.style.fontStretch = `${lerp(62, 125, out3(go(t, T.end + 0.1, 0.7)))}%`;
  h1.style.transform = `translateY(${(1 - a) * H * 0.6}px)`;
  p.style.transform = `translateY(${(1 - out5(go(t, T.end + 0.75, 0.5))) * H}px)`;
  const k = out5(go(t, T.end + 1.2, 0.4));
  install.style.clipPath = `inset(0 ${(1 - k) * 100}% 0 0)`;
  install.firstElementChild.textContent = typedAt(typing.install, t) + (t % 0.8 < 0.45 ? "_" : "");
}
function layoutEnd() {
  const [h1, p, install] = end.children;
  if (tall) {
    h1.innerHTML = "Agent<br>pages";
    Object.assign(h1.style, { left: "56px", top: "430px", fontSize: "262px" });
    Object.assign(p.style, { left: "64px", right: "64px", top: "940px", fontSize: "82px" });
    Object.assign(install.style, { left: "64px", right: "64px", top: "1240px", height: "150px", padding: "0 34px", fontSize: "50px" });
    install.lastElementChild.style.display = "none";
  } else {
    Object.assign(h1.style, { left: "78px", top: "190px", fontSize: "272px" });
    Object.assign(p.style, { left: "92px", right: "92px", top: "500px", fontSize: "76px" });
    Object.assign(install.style, { left: "92px", right: "92px", top: "690px", height: "160px", padding: "0 48px", fontSize: "62px" });
  }
  // Stay inside the frame at the widest setting.
  h1.style.fontStretch = "125%";
  for (let size = parseFloat(h1.style.fontSize); h1.scrollWidth > W - 2 * parseFloat(h1.style.left) && size > 60; size -= 2) h1.style.fontSize = `${size}px`;
}

// ---------------------------------------------------------------- everything together
function counter(t) {
  const l = lines.find((x) => x.at === T.burst);
  const done = Math.round(FIELDS * clamp(go(t, T.burst + 0.4, T.filled - T.burst - 0.4)));
  l.el.textContent = t < T.filled ? `${done} of ${FIELDS} filled in.` : "Every box, filled in.";
}

export function show(t) {
  t = clamp(t, 0, LENGTH);
  const cam = camera(t);
  drawForm(t, cam);
  drawCursor(t, cam);
  drawBar(t);
  counter(t);
  drawSmall(t);
  drawDesk(t);
  drawGallery(t);
  drawEnd(t);
  // The agent pages bring their own CSS animation. It follows the film's clock.
  for (const a of document.getAnimations()) { a.pause(); a.currentTime = t * 1000 * (a.effect?.getComputedTiming().duration > 10000 ? 3 : 1); }
}

async function start() {
  await Promise.all([...document.fonts].map((f) => f.load()));
  sizeLines();
  layoutEnd();
  Object.assign(chat.style, { width: `${chatSize.w}px`, left: `${(W - chatSize.w) / 2}px` });
  if (tall) chat.firstElementChild.style.minHeight = "5.4em";
  chatSize.h = chat.offsetHeight;
  chat.style.top = `${(VIEW - chatSize.h) / 2}px`;

  if (params.has("render")) {
    document.documentElement.className = "render";
    show(0);
    window.show = show;
    window.ready = true;
    return;
  }
  const sound = $("#sound"), play = $("#play"), seek = $("#seek");
  // Loaded whole, so moving through the film also works on a server that can't send part of a file.
  sound.src = URL.createObjectURL(await (await fetch("music.m4a")).blob());
  const place = () => {
    const room = innerHeight - $("#controls").offsetHeight, s = Math.min(innerWidth / W, room / H);
    stage.style.transform = `translate(${(innerWidth - W * s) / 2}px,${(room - H * s) / 2}px) scale(${s})`;
  };
  addEventListener("resize", place);
  place();
  const toggle = () => (sound.paused ? sound.play() : sound.pause());
  play.onclick = stage.onclick = toggle;
  sound.onplay = () => (play.textContent = "Pause");
  sound.onpause = () => (play.textContent = "Play");
  seek.oninput = () => { sound.currentTime = +seek.value; };
  // The sound's own clock moves in jumps, so the picture runs on the screen's clock and is pulled back when they differ.
  let t = 0, before = performance.now();
  const frame = (now) => {
    t = sound.paused ? sound.currentTime : t + (now - before) / 1000;
    if (Math.abs(t - sound.currentTime) > 0.06) t = sound.currentTime;
    before = now;
    if (document.activeElement !== seek || !sound.paused) seek.value = t;
    show(t);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
start();
