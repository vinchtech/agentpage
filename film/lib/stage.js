// What both films use to draw: easing, line breaks that stay put, and the player.
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const out3 = (k) => 1 - (1 - clamp(k)) ** 3;
export const out5 = (k) => 1 - (1 - clamp(k)) ** 5;
export const io = (k) => { k = clamp(k); return k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2; };
export const back = (k) => { k = clamp(k); return 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2; };
export const go = (t, at, d) => clamp((t - at) / d);
export const between = (t, a, b) => t >= a && t < b;
// "inherit", so nothing inside a hidden scene shows.
export const show_ = (el, on) => { el.style.visibility = on ? "inherit" : "hidden"; };
export const mix = (a, b, k) => {
  const p = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], k))).join(",")})`;
};

/** Fixes the line breaks, so the words stay put while the letters get wider. */
export function keepBreaks(el) {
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

const roots = [];
/** Puts the CSS animation of every agent page at `t` seconds. A document does not list what moves inside a shadow root. */
export function setClock(t, speed = () => 1) {
  for (const a of roots.flatMap((root) => root.getAnimations())) { a.pause(); a.currentTime = t * 1000 * speed(a.effect.getComputedTiming().duration / 1000); }
}
/** An agent page in its own shadow root, with what the site adds around it. `set` draws another page in it. */
export function pageFrame(site, page) {
  const el = document.createElement("div"), host = document.createElement("div");
  el.className = "page";
  el.append(host);
  const root = host.attachShadow({ mode: "open" });
  roots.push(root);
  // Decoded with the rest of the page, so a picture never comes a frame late.
  const set = (css, body) => { body = body.replaceAll("<img ", '<img decoding="sync" '); root.innerHTML = `<style>${site}</style><style>${css}</style><div class="fill"><div class="ap-page">${body}</div></div>`; };
  if (page) set(page.css, page.body);
  return { el, root, set };
}

/** Waits for the pictures in the agent pages that show now. */
const settled = () => Promise.all(roots.flatMap((root) => [...root.querySelectorAll("img")].filter((i) => !i.complete).map((i) => i.decode())));

/** Plays the film on the page with its sound, or hands `show` to the renderer when the address says ?render. */
export async function play({ show, size }) {
  const $ = (s) => document.querySelector(s);
  if (new URLSearchParams(location.search).has("render")) {
    document.documentElement.className = "render";
    show(0);
    window.show = show;
    window.settled = settled;
    window.ready = true;
    return;
  }
  const [W, H] = size, sound = $("#sound"), button = $("#play"), seek = $("#seek");
  // Loaded whole, so moving through the film also works on a server that can't send part of a file.
  sound.src = URL.createObjectURL(await (await fetch("sound.m4a")).blob());
  const place = () => {
    const room = innerHeight - $("#controls").offsetHeight, s = Math.min(innerWidth / W, room / H);
    $("#stage").style.transform = `translate(${(innerWidth - W * s) / 2}px,${(room - H * s) / 2}px) scale(${s})`;
  };
  addEventListener("resize", place);
  place();
  const toggle = () => (sound.paused ? sound.play() : sound.pause());
  button.onclick = $("#stage").onclick = toggle;
  button.disabled = false;
  button.textContent = "Play";
  sound.onplay = () => (button.textContent = "Pause");
  sound.onpause = () => (button.textContent = "Play");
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
