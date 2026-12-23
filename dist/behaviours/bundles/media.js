// Bundle 2: media (8 behaviours)
// carousel, lightbox, zoom, before-after, hover-swap, video-facade, hotspots, audio
import { LIMITS } from "../limits.js";
function docOf(el) {
    return el.ownerDocument ?? document;
}
export const carousel = (el, raw, ctx) => {
    const doc = docOf(el);
    const opts = ctx.parseOpts(raw);
    const loop = opts.has("loop");
    const slides = Array.from(el.children).slice(0, LIMITS.carouselMaxSlides);
    if (slides.length < 2)
        return;
    el.classList.add("ap-b-carousel");
    const track = doc.createElement("div");
    track.className = "ap-b-track";
    slides.forEach((s) => track.appendChild(s));
    el.appendChild(track);
    let idx = 0;
    const dotsWrap = doc.createElement("div");
    dotsWrap.className = "ap-b-dots";
    const dots = [];
    /** Where the track stands when this slide is at its start; the last ones may share the end. */
    const placeOf = (slide) => {
        const [s, t] = [slide.getBoundingClientRect(), track.getBoundingClientRect()];
        const room = Math.max(0, track.scrollWidth - track.clientWidth);
        return getComputedStyle(track).direction === "rtl"
            ? Math.max(-room, Math.min(0, track.scrollLeft + s.right - t.right))
            : Math.min(room, Math.max(0, track.scrollLeft + s.left - t.left));
    };
    const mark = (now) => {
        idx = now;
        dots.forEach((d, i) => d.setAttribute("aria-current", String(i === idx)));
        el.setAttribute("data-slide-index", String(idx));
    };
    const go = (nextRaw) => {
        mark(loop ? (nextRaw + slides.length) % slides.length : Math.min(slides.length - 1, Math.max(0, nextRaw)));
        if (typeof track.scrollTo === "function") {
            track.scrollTo({ left: placeOf(slides[idx]), behavior: ctx.reducedMotion() ? "auto" : "smooth" });
        }
    };
    // After a swipe, or a button: which slide is it now? Only once it stands still, so a button's own way there doesn't count.
    let still;
    const onScroll = () => {
        clearTimeout(still);
        still = setTimeout(() => {
            const away = slides.map((s) => Math.abs(placeOf(s) - track.scrollLeft));
            const least = Math.min(...away);
            if (away[idx] > least + 1)
                mark(away.map((d) => d <= least + 1).lastIndexOf(true));
        }, 120);
    };
    track.addEventListener("scroll", onScroll, { passive: true });
    slides.forEach((_s, i) => {
        const dot = doc.createElement("button");
        dot.type = "button";
        dot.className = "ap-b-dot";
        dot.setAttribute("aria-label", `${ctx.strings.slide} ${i + 1}`);
        dot.addEventListener("click", () => go(i));
        dotsWrap.appendChild(dot);
        dots.push(dot);
    });
    const prev = doc.createElement("button");
    prev.type = "button";
    prev.className = "ap-b-prev";
    prev.textContent = "‹";
    prev.setAttribute("aria-label", ctx.strings.prev);
    prev.addEventListener("click", () => go(idx - 1));
    const next = doc.createElement("button");
    next.type = "button";
    next.className = "ap-b-next";
    next.textContent = "›";
    next.setAttribute("aria-label", ctx.strings.next);
    next.addEventListener("click", () => go(idx + 1));
    const onKey = (ev) => {
        const ke = ev;
        if (ke.key === "ArrowRight") {
            ke.preventDefault();
            go(idx + 1);
        }
        else if (ke.key === "ArrowLeft") {
            ke.preventDefault();
            go(idx - 1);
        }
    };
    // The part that scrolls takes the focus; its keys reach the carousel too.
    track.setAttribute("tabindex", "0");
    el.addEventListener("keydown", onKey);
    el.append(prev, next, dotsWrap);
    go(0);
    ctx.addCleanup(() => {
        clearTimeout(still);
        track.removeEventListener("scroll", onScroll);
        el.removeEventListener("keydown", onKey);
    });
};
/** An https image the page already shows: opening it larger loads nothing new, whichever host it is on. */
const SHOWN_IMAGE = /^https:\/\/[^\s"'<>\\]{1,2000}$/i;
export const lightbox = (el, _raw, ctx) => {
    const doc = docOf(el);
    const imgs = el.tagName === "IMG"
        ? [el]
        : Array.from(el.querySelectorAll("img"));
    const isSafe = (src) => ctx.security.isSafeImageUrl(src) || SHOWN_IMAGE.test(src ?? "");
    const safeImgs = imgs.filter((im) => isSafe(im.getAttribute("src")));
    if (!safeImgs.length)
        return;
    let dialog = null;
    let current = 0;
    const ensureDialog = () => {
        if (dialog)
            return dialog;
        dialog = doc.createElement("dialog");
        dialog.className = "ap-b-lightbox";
        const imgEl = doc.createElement("img");
        const cap = doc.createElement("p");
        const closeBtn = doc.createElement("button");
        closeBtn.type = "button";
        closeBtn.textContent = ctx.strings.close;
        closeBtn.addEventListener("click", () => dialog?.close?.());
        dialog.append(imgEl, cap, closeBtn);
        dialog.addEventListener("keydown", (ev) => {
            if (ev.key === "ArrowRight") {
                show((current + 1) % safeImgs.length);
            }
            else if (ev.key === "ArrowLeft") {
                show((current - 1 + safeImgs.length) % safeImgs.length);
            }
            else if (ev.key === "Escape") {
                dialog?.close?.();
            }
        });
        // Inside the page itself, where its own styles reach: a modal dialog is drawn above everything from anywhere.
        const mountTarget = ctx.root.nodeType === 9 ? doc.body : ctx.root;
        mountTarget.appendChild(dialog);
        ctx.addCleanup(() => dialog?.remove());
        return dialog;
    };
    const show = (idx) => {
        const srcImg = safeImgs[idx];
        if (!srcImg)
            return;
        const src = srcImg.getAttribute("src");
        if (!isSafe(src))
            return;
        current = idx;
        const d = ensureDialog();
        const preview = d.querySelector("img");
        const cap = d.querySelector("p");
        const policy = srcImg.getAttribute("referrerpolicy");
        if (policy)
            preview.setAttribute("referrerpolicy", policy);
        else
            preview.removeAttribute("referrerpolicy");
        preview.setAttribute("src", src);
        preview.setAttribute("alt", srcImg.getAttribute("alt") ?? "");
        cap.textContent = ctx.getChildAttr(srcImg, "caption") ?? srcImg.getAttribute("alt") ?? "";
        if (typeof d.showModal === "function") {
            try {
                d.showModal();
            }
            catch {
                d.setAttribute("open", "");
            }
        }
        else {
            d.setAttribute("open", "");
        }
    };
    safeImgs.forEach((im, i) => {
        im.classList.add("ap-b-lightbox-trigger");
        const onClick = () => show(i);
        im.addEventListener("click", onClick);
        ctx.addCleanup(() => im.removeEventListener("click", onClick));
    });
};
export const zoom = (el, _raw, ctx) => {
    const doc = docOf(el);
    const img = (el.tagName === "IMG" ? el : el.querySelector("img"));
    if (!img)
        return;
    const btn = doc.createElement("button");
    btn.type = "button";
    btn.className = "ap-b-zoom-btn";
    btn.textContent = ctx.strings.zoomIn;
    btn.setAttribute("aria-pressed", "false");
    const toggle = () => {
        const on = btn.getAttribute("aria-pressed") !== "true";
        btn.setAttribute("aria-pressed", String(on));
        btn.textContent = on ? ctx.strings.zoomOut : ctx.strings.zoomIn;
        img.style.transform = on ? "scale(2)" : "";
        img.style.transition = ctx.reducedMotion() ? "" : "transform .2s ease";
    };
    btn.addEventListener("click", toggle);
    el.after(btn);
    ctx.addCleanup(() => {
        btn.removeEventListener("click", toggle);
        btn.remove();
    });
};
export const beforeAfter = (el, _raw, ctx) => {
    const doc = docOf(el);
    const layers = Array.from(el.children).filter((c) => c.tagName !== "INPUT");
    if (layers.length < 2)
        return;
    const top = layers[1];
    el.classList.add("ap-b-before-after");
    const range = doc.createElement("input");
    range.type = "range";
    range.min = "0";
    range.max = "100";
    range.value = "50";
    range.className = "ap-b-range";
    range.setAttribute("aria-label", ctx.strings.compare);
    const apply = () => {
        const pct = Math.min(100, Math.max(0, Number(range.value) || 0));
        top.style.clipPath = `inset(0 ${100 - pct}% 0 0)`;
    };
    range.addEventListener("input", apply);
    el.appendChild(range);
    apply();
    ctx.addCleanup(() => {
        range.removeEventListener("input", apply);
        range.remove();
    });
};
export const hoverSwap = (el, raw, ctx) => {
    const video = el.querySelector("video");
    if (video) {
        const onEnter = () => {
            if (ctx.reducedMotion())
                return;
            ctx.notifyMediaPlay(() => video.pause());
            void video.play?.().catch(() => { });
        };
        const onLeave = () => video.pause?.();
        el.addEventListener("pointerenter", onEnter);
        el.addEventListener("pointerleave", onLeave);
        ctx.addCleanup(() => {
            el.removeEventListener("pointerenter", onEnter);
            el.removeEventListener("pointerleave", onLeave);
        });
        return;
    }
    const img = el.querySelector("img");
    if (!img || ctx.reducedMotion())
        return;
    const still = img.getAttribute("src");
    const altSrc = (raw || ctx.getChildAttr(img, "clip") || "").trim();
    if (!still || !ctx.security.isSafeImageUrl(altSrc))
        return;
    const swap = () => {
        img.setAttribute("src", altSrc);
        el.setAttribute("data-swapped", "true");
    };
    const restore = () => {
        img.setAttribute("src", still);
        el.removeAttribute("data-swapped");
    };
    el.addEventListener("pointerenter", swap);
    el.addEventListener("pointerleave", restore);
    el.addEventListener("focusin", swap);
    el.addEventListener("focusout", restore);
    ctx.addCleanup(() => {
        el.removeEventListener("pointerenter", swap);
        el.removeEventListener("pointerleave", restore);
        el.removeEventListener("focusin", swap);
        el.removeEventListener("focusout", restore);
    });
};
export const videoFacade = (el, raw, ctx) => {
    const doc = docOf(el);
    const src = raw.trim();
    const isEmbed = ctx.security.isSafeEmbedUrl(src);
    const isVideo = !isEmbed && ctx.security.isSafeVideoUrl(src);
    if (!isEmbed && !isVideo)
        return;
    let btn = el.querySelector("button");
    if (!btn) {
        const created = doc.createElement("button");
        created.type = "button";
        created.className = "ap-b-video-play";
        created.textContent = ctx.strings.watchVideo;
        el.appendChild(created);
        btn = created;
    }
    const mount = () => {
        if (isEmbed) {
            const iframe = doc.createElement("iframe");
            iframe.setAttribute("src", src);
            iframe.setAttribute("loading", "lazy");
            iframe.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
            iframe.setAttribute("sandbox", "allow-scripts allow-same-origin allow-presentation");
            iframe.setAttribute("allow", "fullscreen; picture-in-picture");
            iframe.setAttribute("title", el.getAttribute("title") ?? ctx.strings.watchVideo);
            el.replaceChildren(iframe);
            return;
        }
        const v = doc.createElement("video");
        v.setAttribute("src", src);
        v.controls = true;
        v.playsInline = true;
        const stop = ctx.registerMediaPlayer(() => v.pause?.());
        ctx.notifyMediaPlay(() => v.pause?.());
        ctx.addCleanup(stop);
        el.replaceChildren(v);
        void v.play?.().catch(() => { });
    };
    btn.addEventListener("click", mount, { once: true });
    ctx.addCleanup(() => btn.removeEventListener("click", mount));
};
export const hotspots = (el, _raw, ctx) => {
    el.classList.add("ap-b-hotspots");
    const pins = ctx.queryAllChild(el, "pin").slice(0, LIMITS.hotspotsMaxPins);
    const buttons = pins.length ? pins : Array.from(el.querySelectorAll("button")).slice(0, LIMITS.hotspotsMaxPins);
    const readout = ctx.queryChild(el, "spot-out");
    if (!buttons.length)
        return;
    const activate = (target) => {
        buttons.forEach((b) => {
            const active = b === target;
            b.setAttribute("aria-expanded", String(active));
            b.setAttribute("aria-pressed", String(active));
        });
        const text = ctx.getChildAttr(target, "spot") ?? target.getAttribute("aria-label") ?? "";
        if (readout && text)
            readout.textContent = text;
    };
    buttons.forEach((b) => {
        // From the start, not on the first press: the class places the pin, so adding it later makes pins jump.
        b.classList.add("ap-b-pin");
        const onClick = () => activate(b);
        b.addEventListener("click", onClick);
        ctx.addCleanup(() => b.removeEventListener("click", onClick));
    });
};
export const audio = (el, raw, ctx) => {
    const doc = docOf(el);
    const src = raw.trim();
    if (!ctx.security.isSafeAudioUrl(src))
        return;
    const player = new Audio(src);
    const btn = doc.createElement("button");
    btn.type = "button";
    btn.className = "ap-b-audio-toggle";
    btn.textContent = "▶";
    btn.setAttribute("aria-label", ctx.strings.soundOn);
    btn.setAttribute("aria-pressed", "false");
    const pauseSelf = () => {
        player.pause();
        btn.textContent = "▶";
        btn.setAttribute("aria-label", ctx.strings.soundOn);
        btn.setAttribute("aria-pressed", "false");
        el.removeAttribute("data-audio-playing");
    };
    const unregister = ctx.registerMediaPlayer(pauseSelf);
    const onClick = () => {
        if (player.paused) {
            ctx.notifyMediaPlay(pauseSelf);
            void player.play?.().catch(() => { });
            btn.textContent = "❚❚";
            btn.setAttribute("aria-label", ctx.strings.soundOff);
            btn.setAttribute("aria-pressed", "true");
            el.setAttribute("data-audio-playing", "true");
        }
        else {
            pauseSelf();
        }
    };
    btn.addEventListener("click", onClick);
    el.classList.add("ap-b-audio-player");
    el.appendChild(btn);
    ctx.addCleanup(() => {
        btn.removeEventListener("click", onClick);
        pauseSelf();
        unregister();
    });
};
export const MEDIA_BEHAVIOURS = {
    carousel,
    lightbox,
    zoom,
    "before-after": beforeAfter,
    "hover-swap": hoverSwap,
    "video-facade": videoFacade,
    hotspots,
    audio,
};
//# sourceMappingURL=media.js.map