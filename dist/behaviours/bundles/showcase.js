// Bundle 4: showcase (7 behaviours)
// tour, sprite, pan, gaze, dialogue, keys, weather
import { LIMITS } from "../limits.js";
function docOf(el) {
    return el.ownerDocument ?? document;
}
export const tour = (el, raw, ctx) => {
    const doc = docOf(el);
    const scenes = ctx.queryAllChild(el, "scene").slice(0, LIMITS.tourMaxScenes);
    if (!scenes.length)
        return;
    const opts = ctx.parseOpts(raw);
    const audioSrc = opts.get("audio");
    const safeAudio = audioSrc && ctx.security.isSafeAudioUrl(audioSrc) ? new Audio(audioSrc) : null;
    let index = 0;
    let playing = false;
    let timer = null;
    const controls = doc.createElement("div");
    controls.className = "ap-b-tour-controls";
    const prevBtn = doc.createElement("button");
    prevBtn.type = "button";
    prevBtn.textContent = ctx.strings.prev;
    const playBtn = doc.createElement("button");
    playBtn.type = "button";
    playBtn.textContent = ctx.strings.play;
    const nextBtn = doc.createElement("button");
    nextBtn.type = "button";
    nextBtn.textContent = ctx.strings.next;
    const count = doc.createElement("span");
    const progress = doc.createElement("div");
    progress.className = "ap-b-tour-progress";
    const show = (nextIdx) => {
        index = Math.min(scenes.length - 1, Math.max(0, nextIdx));
        scenes.forEach((sc, i) => {
            sc.hidden = i !== index;
            sc.toggleAttribute("data-active", i === index);
        });
        count.textContent = `${index + 1} / ${scenes.length}`;
        const frac = scenes.length > 1 ? index / (scenes.length - 1) : 1;
        el.style.setProperty("--ap-tour-progress", frac.toFixed(3));
        el.style.setProperty("--ap-scene-turn", `${Math.round(frac * 360)}deg`);
        prevBtn.disabled = index === 0;
        nextBtn.disabled = index === scenes.length - 1;
    };
    const pause = () => {
        playing = false;
        playBtn.textContent = ctx.strings.play;
        if (timer) {
            clearInterval(timer);
            timer = null;
        }
        safeAudio?.pause();
    };
    const unregisterMedia = ctx.registerMediaPlayer(pause);
    const start = () => {
        if (ctx.reducedMotion())
            return;
        ctx.notifyMediaPlay(pause);
        playing = true;
        playBtn.textContent = ctx.strings.pause;
        void safeAudio?.play?.().catch(() => { });
        if (timer)
            clearInterval(timer);
        timer = setInterval(() => {
            if (index < scenes.length - 1)
                show(index + 1);
            else
                pause();
        }, 4500);
    };
    prevBtn.addEventListener("click", () => show(index - 1));
    nextBtn.addEventListener("click", () => show(index + 1));
    playBtn.addEventListener("click", () => (playing ? pause() : start()));
    controls.append(prevBtn, playBtn, nextBtn, count, progress);
    el.prepend(controls);
    show(0);
    ctx.addCleanup(() => {
        pause();
        unregisterMedia();
        controls.remove();
    });
};
export const sprite = (el, raw, ctx) => {
    const doc = docOf(el);
    const img = el.querySelector("img");
    if (!img)
        return;
    const frames = Math.max(2, Number.parseInt(raw.match(/\d+/)?.[0] ?? "12", 10));
    const cols = Math.max(2, Number.parseInt(ctx.getChildAttr(img, "cols") ?? "6", 10));
    const rows = Math.max(1, Math.ceil(frames / cols));
    const range = doc.createElement("input");
    range.type = "range";
    range.min = "0";
    range.max = String(frames - 1);
    range.value = "0";
    range.setAttribute("aria-label", ctx.strings.turnAround);
    range.style.width = "100%";
    const apply = () => {
        const f = Math.min(frames - 1, Math.max(0, Number(range.value) || 0));
        const col = f % cols;
        const row = Math.floor(f / cols);
        const xPct = cols > 1 ? (col / (cols - 1)) * 100 : 0;
        const yPct = rows > 1 ? (row / (rows - 1)) * 100 : 0;
        img.style.objectPosition = `${xPct.toFixed(1)}% ${yPct.toFixed(1)}%`;
    };
    range.addEventListener("input", apply);
    el.appendChild(range);
    apply();
    ctx.addCleanup(() => {
        range.removeEventListener("input", apply);
        range.remove();
    });
};
export const pan = (el, _raw, ctx) => {
    const doc = docOf(el);
    const img = el.querySelector("img");
    if (!img)
        return;
    const range = doc.createElement("input");
    range.type = "range";
    range.min = "0";
    range.max = "100";
    range.value = "50";
    range.setAttribute("aria-label", ctx.strings.panAround);
    range.style.width = "100%";
    const apply = () => {
        img.style.objectPosition = `${range.value}% 50%`;
    };
    range.addEventListener("input", apply);
    el.appendChild(range);
    apply();
    ctx.addCleanup(() => {
        range.removeEventListener("input", apply);
        range.remove();
    });
};
export const gaze = (el, raw, ctx) => {
    if (ctx.reducedMotion() || typeof window === "undefined")
        return;
    const pupils = ctx.queryAllChild(el, "pupil");
    if (!pupils.length)
        return;
    const radius = Math.min(18, Math.max(2, Number.parseFloat(raw) || 6));
    const onMove = (ev) => {
        const pe = ev;
        pupils.forEach((p) => {
            const rect = p.getBoundingClientRect();
            const cx = rect.left + rect.width / 2;
            const cy = rect.top + rect.height / 2;
            const angle = Math.atan2(pe.clientY - cy, pe.clientX - cx);
            const dx = Math.cos(angle) * radius;
            const dy = Math.sin(angle) * radius;
            p.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
        });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    ctx.addCleanup(() => window.removeEventListener("pointermove", onMove));
};
export const dialogue = (el, _raw, ctx) => {
    const said = ctx.queryChild(el, "said") ?? el.querySelector("p");
    const buttons = Array.from(el.querySelectorAll("button, [data-answer], [data-b-answer]"));
    if (!buttons.length)
        return;
    buttons.forEach((b) => {
        const onClick = () => {
            const ans = ctx.getChildAttr(b, "answer") ?? "";
            if (said && ans)
                said.textContent = ans;
            buttons.forEach((other) => other.setAttribute("aria-pressed", String(other === b)));
        };
        b.addEventListener("click", onClick);
        ctx.addCleanup(() => b.removeEventListener("click", onClick));
    });
};
/** The names people write on a key for what the browser calls it. */
const KEY_NAMES = {
    space: " ", spacebar: " ", esc: "escape", ctrl: "control", return: "enter", del: "delete",
    up: "arrowup", down: "arrowdown", left: "arrowleft", right: "arrowright",
    "↑": "arrowup", "↓": "arrowdown", "←": "arrowleft", "→": "arrowright",
};
export const keys = (el, _raw, ctx) => {
    if (typeof window === "undefined")
        return;
    const map = new Map();
    el.querySelectorAll("kbd").forEach((k) => {
        // One <kbd> may name several keys: "W A S D".
        for (const name of new Set((k.textContent ?? "").trim().toLowerCase().split(/\s+/))) {
            if (!name)
                continue;
            const key = KEY_NAMES[name] ?? name;
            const list = map.get(key) ?? [];
            list.push(k);
            map.set(key, list);
        }
    });
    const onDown = (ev) => {
        const list = map.get(ev.key.toLowerCase());
        list?.forEach((k) => {
            k.classList.add("ap-b-key-down");
            k.setAttribute("data-down", "true");
        });
    };
    const onUp = (ev) => {
        const list = map.get(ev.key.toLowerCase());
        list?.forEach((k) => {
            k.classList.remove("ap-b-key-down");
            k.removeAttribute("data-down");
        });
    };
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    ctx.addCleanup(() => {
        window.removeEventListener("keydown", onDown);
        window.removeEventListener("keyup", onUp);
    });
};
export const weather = (el, raw, ctx) => {
    if (ctx.reducedMotion())
        return;
    const doc = docOf(el);
    const kind = (raw || "snow").trim().toLowerCase();
    const glyph = kind === "rain" ? "|" : kind === "leaves" ? "·" : kind === "sparks" ? "✦" : "•";
    const layer = doc.createElement("div");
    layer.className = "ap-b-weather";
    layer.setAttribute("aria-hidden", "true");
    for (let i = 0; i < LIMITS.weatherMaxParticles; i++) {
        const s = doc.createElement("span");
        s.textContent = glyph;
        s.style.position = "absolute";
        s.style.left = `${(Math.random() * 100).toFixed(2)}%`;
        s.style.top = "-4%";
        s.style.fontSize = "14px";
        s.style.animation = `ap-weather-fall ${(5 + Math.random() * 5).toFixed(2)}s linear infinite`;
        s.style.animationDelay = `-${(Math.random() * 10).toFixed(2)}s`;
        layer.appendChild(s);
    }
    el.style.position = el.style.position || "relative";
    el.appendChild(layer);
    ctx.addCleanup(() => layer.remove());
};
export const SHOWCASE_BEHAVIOURS = {
    tour,
    sprite,
    pan,
    gaze,
    dialogue,
    keys,
    weather,
};
//# sourceMappingURL=showcase.js.map