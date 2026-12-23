// Bundle "scene": 3D scenes. Runs the three.js code the sanitizer put in `data-<prefix>-three` in a sandboxed frame and
// is all that frame can talk to: it hands over the scene's files, the page's colours, scroll and pointer, and takes back
// a state word for the page's CSS. The code never runs in the page itself. See `src/scene/frame`.
import { FRAME_INIT, FRAME_READY, type FromScene, type ScenePayload, type SceneView, type ToScene } from "../../scene/protocol.js";
import type { BehaviourContext, BehaviourFn } from "../runtime.js";

declare global {
  interface Window {
    /** Address of the folder with `frame.html`, when the bundle itself is inlined and cannot tell. */
    __agentpageScene?: string;
  }
}

const START_WITHIN_MS = 45_000;
const PING_EVERY_MS = 5_000;
const HUNG_AFTER = 4;
const MAX_FILE_BYTES = 64 * 1024 * 1024;
const STATE_RE = /^[a-z0-9-]{0,32}$/;

const ownSrc = typeof document === "undefined" ? "" : ((document.currentScript as HTMLScriptElement | null)?.src ?? "");
const frameUrl = (): string | null => {
  const base = window.__agentpageScene ?? (ownSrc && new URL("scene/", ownSrc).href);
  return base ? new URL("frame.html", base).href : null;
};

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** How far the visitor has scrolled past an element: over its own length when it is taller than the window. */
function scrolled(el: Element): number {
  const r = el.getBoundingClientRect();
  const h = window.innerHeight;
  const p = r.height > h ? -r.top / (r.height - h) : (h - r.top) / (h + r.height);
  return Math.round(clamp01(p) * 10_000) / 10_000;
}

/** Values of the page's colours at the scene, resolved by the browser (`var()`, `light-dark()`). */
function readColors(el: HTMLElement, names: readonly string[]): Record<string, string> {
  const out: Record<string, string> = {};
  if (!names.length) return out;
  const own = getComputedStyle(el);
  const probe = document.createElement("i");
  probe.hidden = true;
  el.append(probe);
  for (const name of names) {
    if (!own.getPropertyValue(name).trim() || !CSS.supports("color", own.getPropertyValue(name).trim())) continue;
    probe.style.color = `var(${name})`;
    out[name] = getComputedStyle(probe).color;
  }
  probe.remove();
  return out;
}

async function readFile(url: string, signal: AbortSignal): Promise<Blob> {
  const { protocol } = new URL(url, document.baseURI);
  if (protocol !== "https:" && protocol !== "http:") throw new Error("not a web address");
  // Never with the visitor's cookies: what comes back goes to the author's code.
  const res = await fetch(url, { credentials: "omit", signal });
  if (!res.ok) throw new Error(`status ${res.status}`);
  if (Number(res.headers.get("content-length")) > MAX_FILE_BYTES) throw new Error("larger than 64 MB");
  const blob = await res.blob();
  if (blob.size > MAX_FILE_BYTES) throw new Error("larger than 64 MB");
  return blob;
}

function start(el: HTMLElement, scene: ScenePayload, ctx: BehaviourContext): void {
  const url = frameUrl();
  const stop = new AbortController();
  const { signal } = stop;
  let port: MessagePort | null = null;
  const send = (msg: ToScene) => port?.postMessage(msg);

  const frame = document.createElement("iframe");
  frame.setAttribute("sandbox", "allow-scripts allow-pointer-lock");
  frame.title = scene.label;
  // A light frame in a dark page, or the other way round, gets an opaque background.
  frame.style.colorScheme = "light";

  const end = () => {
    stop.abort();
    port?.close();
    frame.remove();
  };
  const fail = (reason: string) => {
    if (signal.aborted) return;
    end();
    console.warn(`[pagebyagent] The scene "${scene.label}" was stopped: ${reason}`);
    el.setAttribute("data-scene-status", "failed");
    el.setAttribute("role", "img");
    el.setAttribute("aria-label", scene.label);
    if (el.querySelector("[data-scene-poster]")) return;
    const p = document.createElement("p");
    p.setAttribute("data-scene-fallback", "");
    p.textContent = scene.label;
    el.append(p);
  };
  ctx.addCleanup(end);
  if (!url) return fail("the scene files are not on this site (pagebyagent copy-assets --three)");

  // ---------- What the scene hears of the page ----------
  const root = ctx.root as ParentNode;
  const track = (scene.track && root.querySelector(`#${CSS.escape(scene.track)}`)) || el;
  let mouse: { x: number; y: number } | null = null;
  const view = (): SceneView => {
    const r = el.getBoundingClientRect();
    return {
      scroll: scrolled(track),
      pointer: mouse && r.width && r.height ? { x: ((mouse.x - r.left) / r.width) * 2 - 1, y: 1 - ((mouse.y - r.top) / r.height) * 2 } : null,
    };
  };
  let queued = false;
  const sendView = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      send({ t: "view", ...view() });
    });
  };
  const sendColors = () => scene.colors.length && send({ t: "colors", colors: readColors(el, scene.colors) });
  const watch = () => {
    addEventListener("scroll", sendView, { passive: true, capture: true, signal });
    addEventListener("resize", sendView, { signal });
    addEventListener(
      "pointermove",
      (ev) => {
        mouse = { x: ev.clientX, y: ev.clientY };
        sendView();
      },
      { passive: true, signal },
    );
    const themes = new MutationObserver(sendColors);
    const options = { attributes: true, attributeFilter: ["class", "style", "data-theme", "data-theme-active"] };
    themes.observe(document.documentElement, options);
    themes.observe(document.body, options);
    if (ctx.hostElement) themes.observe(ctx.hostElement, options);
    for (let p = el.parentElement; p; p = p.parentElement) themes.observe(p, options);
    signal.addEventListener("abort", () => themes.disconnect());
    matchMedia("(prefers-color-scheme: dark)").addEventListener("change", sendColors, { signal });
    signal.addEventListener("abort", ctx.onReducedMotion((reducedMotion) => send({ t: "motion", reducedMotion })));
    root.addEventListener(
      "click",
      (ev) => {
        const button = (ev.target as Element | null)?.closest?.(ctx.prefixes.map((p) => `[data-${p}-scene-send]`).join(","));
        const value = button && ctx.getChildAttr(button, "scene-send");
        if (!value) return;
        // "globe: spin" is for the scene with that id, "spin" for all of them.
        const [, id, text] = /^(?:([A-Za-z][\w-]*)\s*:\s*)?([^]*)$/.exec(value)!;
        const known = id && root.querySelector(`#${CSS.escape(id)}`);
        if (!known) send({ t: "message", value });
        else if (known === el) send({ t: "message", value: text! });
      },
      { signal },
    );
  };

  // ---------- What the page hears of the scene ----------
  let unanswered = 0;
  const receive = (msg: FromScene) => {
    if (msg.t === "ready") el.setAttribute("data-scene-status", "ready");
    else if (msg.t === "started") clearTimeout(late);
    else if (msg.t === "pong") unanswered = 0;
    else if (msg.t === "state") {
      if (STATE_RE.test(String(msg.value))) el.setAttribute("data-scene-state", msg.value);
    } else if (msg.t === "error") {
      const text = `${String(msg.message).slice(0, 500)}${msg.line ? ` (line ${Number(msg.line)} of the scene)` : ""}`;
      if (msg.fatal) fail(text);
      else console.warn(`[pagebyagent] The scene "${scene.label}": ${text}`);
    }
  };
  // Code stuck in a loop: browsers that give the frame a process of its own keep the page itself going meanwhile.
  const ping = setInterval(() => {
    if (!port || document.hidden) return;
    if (++unanswered > HUNG_AFTER) fail("it stopped answering");
    else send({ t: "ping" });
  }, PING_EVERY_MS);
  const late = setTimeout(() => fail("it did not start in time"), START_WITHIN_MS);
  signal.addEventListener("abort", () => {
    clearInterval(ping);
    clearTimeout(late);
  });

  addEventListener(
    "message",
    (ev) => {
      if (port || ev.source !== frame.contentWindow || ev.data !== FRAME_READY) return;
      const channel = new MessageChannel();
      port = channel.port1;
      port.onmessage = (m) => !signal.aborted && receive(m.data as FromScene);
      // The frame has no origin to name here; it is ours, and cannot be sent elsewhere by what runs in it.
      frame.contentWindow!.postMessage(FRAME_INIT, "*", [channel.port2]);
      send({ t: "init", code: scene.code, modules: scene.modules, files: scene.files.map(([name]) => name), colors: readColors(el, scene.colors), reducedMotion: ctx.reducedMotion(), ...view() });
      for (const [name, from] of scene.files) {
        readFile(from, signal).then(
          (blob) => send({ t: "file", name, blob }),
          (err: Error) => send({ t: "file", name, error: `Could not load "${name}": ${err.message}` }),
        );
      }
      watch();
    },
    { signal },
  );

  frame.src = url;
  el.setAttribute("data-scene-status", "loading");
  el.removeAttribute("role");
  el.removeAttribute("aria-label");
  el.append(frame);
}

export const scene: BehaviourFn = (el, raw, ctx) => {
  let payload: ScenePayload;
  try {
    payload = JSON.parse(raw) as ScenePayload;
  } catch {
    return;
  }
  if (typeof payload.code !== "string" || !Array.isArray(payload.modules) || !Array.isArray(payload.files) || !Array.isArray(payload.colors)) return;
  if (typeof IntersectionObserver === "undefined") return start(el, payload, ctx);
  // three.js is large: only fetch it for a scene the visitor gets near.
  const io = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      start(el, payload, ctx);
    },
    { rootMargin: "400px" },
  );
  io.observe(el);
  ctx.addCleanup(() => io.disconnect());
};

export const SCENE_BEHAVIOURS: Readonly<Record<string, BehaviourFn>> = { three: scene };
