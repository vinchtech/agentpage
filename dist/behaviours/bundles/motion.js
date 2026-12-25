// Bundle 3: motion (9 behaviours)
// reveal, count-up, marquee, parallax, scroll-progress, typewriter, tilt, spotlight, countdown
import { LIMITS } from "../limits.js";
function clamp01(v) {
    return v < 0 ? 0 : v > 1 ? 1 : v;
}
const ENTRANCES = {
    fade: {},
    up: { translate: "0 2rem" },
    down: { translate: "0 -2rem" },
    left: { translate: "2rem 0" },
    right: { translate: "-2rem 0" },
    scale: { scale: "0.94" },
};
/** With a direction it animates by itself. Without one it only sets data-revealed, for the page's own CSS. */
export const reveal = (el, raw, ctx) => {
    if (ctx.reducedMotion() || typeof IntersectionObserver === "undefined") {
        el.setAttribute("data-revealed", "true");
        return;
    }
    const from = Object.hasOwn(ENTRANCES, raw.trim()) ? ENTRANCES[raw.trim()] : undefined;
    // Held on its first frame until the element is in view. Without this script the element is just there.
    const entrance = from && typeof el.animate === "function" ? el.animate([{ opacity: 0, ...from }, {}], { duration: 700, easing: "cubic-bezier(.2,.7,.2,1)", fill: "backwards" }) : undefined;
    entrance?.pause();
    const show = () => {
        el.setAttribute("data-revealed", "true");
        io.disconnect();
    };
    const io = new IntersectionObserver((entries) => {
        if (!entries.some((e) => e.isIntersecting))
            return;
        show();
        entrance?.play();
    }, 
    // A tenth of something much taller than the screen never fits on it.
    { threshold: Math.min(0.1, (0.1 * (window.innerHeight || 900)) / Math.max(1, el.offsetHeight || 1)) });
    io.observe(el);
    const forPrint = () => {
        show();
        entrance?.finish();
    };
    window.addEventListener("beforeprint", forPrint);
    ctx.addCleanup(() => {
        window.removeEventListener("beforeprint", forPrint);
        io.disconnect();
        entrance?.cancel();
    });
};
/** 1,234.56 and 1.234,56: groups of three. Any other comma or point is the decimal sign: 12,50 and 4.8. */
const GROUPED_RE = /^[1-9]\d{0,2}([.,])\d{3}(?:\1\d{3})*(?:(?!\1)[.,](\d+))?$/;
const PLAIN_RE = /^\d+(?:([.,])(\d+))?$/;
/** Counts in the notation the author wrote, and ends on exactly what they wrote. */
export const countUp = (el, _raw, ctx) => {
    const [, before = "", number = "", after = ""] = /^(\D*)([\d.,]*\d)(.*)$/s.exec(el.textContent ?? "") ?? [];
    const grouped = GROUPED_RE.exec(number);
    const read = grouped ?? PLAIN_RE.exec(number);
    if (!read || ctx.reducedMotion() || typeof requestAnimationFrame === "undefined")
        return;
    const group = grouped ? grouped[1] : "";
    const decimals = read[2]?.length ?? 0;
    const sign = number.at(-1 - decimals);
    const target = Number((group ? number.replaceAll(group, "") : number).replace(",", "."));
    const fmt = (n) => {
        const [whole, rest] = n.toFixed(decimals).split(".");
        return `${before}${group ? whole.replace(/\B(?=(\d{3})+(?!\d))/g, group) : whole}${rest ? sign + rest : ""}${after}`;
    };
    const written = Array.from(el.childNodes);
    const restore = () => el.replaceChildren(...written);
    let raf = 0;
    const run = () => {
        const start = performance.now();
        const duration = 900;
        const step = (now) => {
            const p = clamp01((now - start) / duration);
            if (p === 1)
                return restore();
            el.textContent = fmt(target * (1 - Math.pow(1 - p, 3)));
            raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
    };
    ctx.addCleanup(() => {
        if (!raf)
            return;
        cancelAnimationFrame(raf);
        restore();
    });
    if (typeof IntersectionObserver !== "undefined") {
        const io = new IntersectionObserver((entries) => {
            if (entries.some((e) => e.isIntersecting)) {
                run();
                io.disconnect();
            }
        });
        io.observe(el);
        ctx.addCleanup(() => io.disconnect());
    }
    else
        run();
};
export const marquee = (el, raw, ctx) => {
    if (ctx.reducedMotion())
        return;
    const opts = ctx.parseOpts(raw);
    const durMs = Math.max(LIMITS.marqueeMinMs, Number.parseInt(opts.get("ms") ?? "24000", 10) || 24_000);
    const children = Array.from(el.children);
    if (!children.length || children.length > LIMITS.marqueeMaxNodes / 2)
        return;
    el.classList.add("ap-b-marquee-wrap");
    const track = (el.ownerDocument ?? document).createElement("div");
    track.className = "ap-b-marquee";
    track.style.setProperty("--ap-marquee-dur", `${durMs}ms`);
    children.forEach((c) => track.appendChild(c));
    children.forEach((c) => {
        const clone = c.cloneNode(true);
        clone.setAttribute("aria-hidden", "true");
        track.appendChild(clone);
    });
    el.appendChild(track);
};
export const parallax = (el, raw, ctx) => {
    if (ctx.reducedMotion() || typeof window === "undefined")
        return;
    const factor = Math.min(0.5, Math.max(-0.5, Number.parseFloat(raw) || 0.2));
    const layers = ctx.queryAllChild(el, "depth-layer");
    const onScroll = () => {
        const y = (window.scrollY || 0) * factor * -0.4;
        if (layers.length > 0) {
            layers.forEach((layer, i) => {
                layer.style.transform = `translateY(${((y * (i + 1)) / layers.length).toFixed(2)}px)`;
            });
        }
        else {
            el.style.transform = `translateY(${y.toFixed(2)}px)`;
        }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    ctx.addCleanup(() => window.removeEventListener("scroll", onScroll));
};
export const scrollProgress = (el, raw, ctx) => {
    if (typeof window === "undefined")
        return;
    const wholePage = raw.trim() === "page";
    const update = () => {
        if (wholePage) {
            const room = document.documentElement.scrollHeight - window.innerHeight;
            el.style.setProperty("--scroll-p", (room > 0 ? clamp01(window.scrollY / room) : 0).toFixed(4));
            return;
        }
        const rect = el.getBoundingClientRect();
        const vh = window.innerHeight || 900;
        const total = vh + rect.height;
        const progress = total > 0 ? clamp01((vh - rect.top) / total) : 0;
        el.style.setProperty("--scroll-p", progress.toFixed(4));
    };
    window.addEventListener("scroll", update, { passive: true });
    update();
    ctx.addCleanup(() => window.removeEventListener("scroll", update));
};
export const typewriter = (el, raw, ctx) => {
    const phrases = raw
        ? raw
            .split("|")
            .map((p) => p.trim().slice(0, LIMITS.typewriterMaxChars))
            .filter(Boolean)
        : [(el.textContent ?? "").trim().slice(0, LIMITS.typewriterMaxChars)];
    if (!phrases.length)
        return;
    if (ctx.reducedMotion()) {
        el.textContent = phrases[0];
        return;
    }
    let timer = null;
    let phraseIdx = 0;
    let charIdx = 0;
    el.textContent = "";
    const tick = () => {
        const target = phrases[phraseIdx];
        charIdx++;
        el.textContent = target.slice(0, charIdx);
        if (charIdx < target.length) {
            timer = setTimeout(tick, Math.max(LIMITS.typewriterMinMs, 45));
        }
        else if (phrases.length > 1) {
            timer = setTimeout(() => {
                charIdx = 0;
                phraseIdx = (phraseIdx + 1) % phrases.length;
                tick();
            }, 1500);
        }
    };
    tick();
    ctx.addCleanup(() => {
        if (timer)
            clearTimeout(timer);
    });
};
export const tilt = (el, _raw, ctx) => {
    if (ctx.reducedMotion())
        return;
    const maxDeg = 8;
    const onMove = (ev) => {
        const pe = ev;
        const rect = el.getBoundingClientRect();
        if (!rect.width || !rect.height)
            return;
        const px = (pe.clientX - rect.left) / rect.width - 0.5;
        const py = (pe.clientY - rect.top) / rect.height - 0.5;
        el.style.transform = `perspective(800px) rotateX(${(-py * maxDeg).toFixed(2)}deg) rotateY(${(px * maxDeg).toFixed(2)}deg)`;
    };
    const onLeave = () => {
        el.style.transform = "";
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    ctx.addCleanup(() => {
        el.removeEventListener("pointermove", onMove);
        el.removeEventListener("pointerleave", onLeave);
    });
};
export const spotlight = (el, _raw, ctx) => {
    const onMove = (ev) => {
        const pe = ev;
        const rect = el.getBoundingClientRect();
        const x = pe.clientX - rect.left;
        const y = pe.clientY - rect.top;
        el.style.setProperty("--mx", `${x.toFixed(1)}px`);
        el.style.setProperty("--my", `${y.toFixed(1)}px`);
        el.setAttribute("data-pointer-active", "true");
    };
    const onLeave = () => el.removeAttribute("data-pointer-active");
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    ctx.addCleanup(() => {
        el.removeEventListener("pointermove", onMove);
        el.removeEventListener("pointerleave", onLeave);
    });
};
export const countdown = (el, raw, ctx) => {
    const dateStr = raw.trim() || ctx.getChildAttr(el, "date") || "";
    const endMs = Date.parse(dateStr);
    if (!Number.isFinite(endMs))
        return;
    let timer = null;
    const tick = () => {
        const left = Math.max(0, endMs - Date.now());
        if (left === 0) {
            el.textContent = ctx.strings.ended;
            el.setAttribute("data-ended", "true");
            if (timer) {
                clearInterval(timer);
                timer = null;
            }
            return;
        }
        const days = Math.floor(left / 86_400_000);
        const hours = Math.floor((left % 86_400_000) / 3_600_000);
        const mins = Math.floor((left % 3_600_000) / 60_000);
        const secs = Math.floor((left % 60_000) / 1_000);
        el.textContent = `${days}d ${hours}h ${mins}m ${secs}s`;
    };
    tick();
    timer = setInterval(tick, 1000);
    ctx.addCleanup(() => {
        if (timer)
            clearInterval(timer);
    });
};
export const MOTION_BEHAVIOURS = {
    reveal,
    "count-up": countUp,
    marquee,
    parallax,
    "scroll-progress": scrollProgress,
    typewriter,
    tilt,
    spotlight,
    countdown,
};
//# sourceMappingURL=motion.js.map