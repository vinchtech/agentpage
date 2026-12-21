// Bundle 1: core (11 behaviours)
// tabs, accordion, expand, switch, drawer, filter, sort, copy, share, theme, estimate
import { LIMITS } from "../runtime.js";
function docOf(el) {
    return el.ownerDocument ?? document;
}
function fallbackCopyText(text, doc) {
    const ta = doc.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "absolute";
    ta.style.left = "-9999px";
    doc.body.appendChild(ta);
    ta.select();
    try {
        doc.execCommand?.("copy");
    }
    catch {
        /* ignore */
    }
    ta.remove();
}
function copyText(text, doc) {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        return navigator.clipboard.writeText(text).catch(() => fallbackCopyText(text, doc));
    }
    fallbackCopyText(text, doc);
    return Promise.resolve();
}
export const tabs = (el, _raw, ctx) => {
    const heads = ctx.queryAllChild(el, "tab").slice(0, LIMITS.tabsMaxPanels);
    const panels = ctx.queryAllChild(el, "tab-panel").slice(0, LIMITS.tabsMaxPanels);
    const altPanels = panels.length ? panels : ctx.queryAllChild(el, "panel").slice(0, LIMITS.tabsMaxPanels);
    if (!heads.length || !altPanels.length)
        return;
    const listParent = heads[0].parentElement;
    if (listParent) {
        listParent.setAttribute("role", "tablist");
        listParent.classList.add("ap-b-tablist");
    }
    // A tab or panel written without a value (data-b-tab) pairs by position.
    const keyFor = (node, idx, attr) => ctx.getChildAttr(node, attr)?.trim() || String(idx);
    const select = (idx, focus = false) => {
        const activeHead = heads[idx];
        if (!activeHead)
            return;
        const activeKey = keyFor(activeHead, idx, "tab");
        heads.forEach((h, i) => {
            const active = i === idx;
            h.setAttribute("role", "tab");
            h.setAttribute("aria-selected", String(active));
            h.setAttribute("tabindex", active ? "0" : "-1");
            h.classList.add("ap-b-tab");
            if (active && focus && typeof h.focus === "function")
                h.focus();
        });
        altPanels.forEach((p, i) => {
            p.setAttribute("role", "tabpanel");
            const pKey = ctx.getChildAttr(p, "tab-panel")?.trim() || ctx.getChildAttr(p, "panel")?.trim() || String(i);
            const match = pKey === activeKey || (activeKey === String(idx) && i === idx);
            p.hidden = !match;
        });
    };
    heads.forEach((h, i) => {
        const onClick = () => select(i);
        const onKey = (ev) => {
            const ke = ev;
            if (ke.key === "ArrowRight") {
                ke.preventDefault();
                select((i + 1) % heads.length, true);
            }
            else if (ke.key === "ArrowLeft") {
                ke.preventDefault();
                select((i - 1 + heads.length) % heads.length, true);
            }
            else if (ke.key === "Home") {
                ke.preventDefault();
                select(0, true);
            }
            else if (ke.key === "End") {
                ke.preventDefault();
                select(heads.length - 1, true);
            }
        };
        h.addEventListener("click", onClick);
        h.addEventListener("keydown", onKey);
        ctx.addCleanup(() => {
            h.removeEventListener("click", onClick);
            h.removeEventListener("keydown", onKey);
        });
    });
    select(0);
};
export const accordion = (el, raw, ctx) => {
    const opts = ctx.parseOpts(raw);
    const multi = opts.has("multi");
    const details = Array.from(el.querySelectorAll("details"));
    if (details.length > 0) {
        if (multi)
            return;
        details.forEach((d) => {
            const onToggle = () => {
                if (!d.open)
                    return;
                details.forEach((other) => {
                    if (other !== d)
                        other.open = false;
                });
            };
            d.addEventListener("toggle", onToggle);
            ctx.addCleanup(() => d.removeEventListener("toggle", onToggle));
        });
        return;
    }
    // A button and the panel it opens, for content that is not in <details>
    const btn = el.querySelector("button") ?? el;
    const panel = ctx.queryChild(el, "fold-panel") ?? el.nextElementSibling;
    if (!panel)
        return;
    const onClick = () => {
        const open = btn.getAttribute("aria-expanded") !== "true";
        btn.setAttribute("aria-expanded", String(open));
        panel.hidden = !open;
    };
    btn.addEventListener("click", onClick);
    ctx.addCleanup(() => btn.removeEventListener("click", onClick));
};
export const expand = (el, raw, ctx) => {
    const opts = ctx.parseOpts(raw);
    const doc = docOf(el);
    const linesRaw = Number.parseInt(opts.get("lines") ?? "4", 10);
    const lines = Number.isFinite(linesRaw) ? Math.min(LIMITS.expandMaxLines, Math.max(1, linesRaw)) : 4;
    const labelMore = ctx.getChildAttr(el, "label-off") ?? ctx.strings.expandMore;
    const labelLess = ctx.getChildAttr(el, "label-on") ?? ctx.strings.expandLess;
    const btn = doc.createElement("button");
    btn.type = "button";
    btn.className = "ap-b-expand-btn";
    btn.textContent = labelMore;
    btn.setAttribute("aria-expanded", "false");
    const itemsRaw = opts.get("items");
    if (itemsRaw) {
        const maxItems = Math.min(LIMITS.expandMaxItems, Math.max(1, Number.parseInt(itemsRaw, 10) || 3));
        const children = Array.from(el.children);
        if (children.length <= maxItems)
            return;
        const setOpen = (open) => {
            children.forEach((child, i) => {
                if (i >= maxItems)
                    child.hidden = !open;
            });
            btn.setAttribute("aria-expanded", String(open));
            btn.textContent = open ? labelLess : labelMore;
            el.setAttribute("data-expanded", String(open));
        };
        const onClick = () => setOpen(btn.getAttribute("aria-expanded") !== "true");
        btn.addEventListener("click", onClick);
        el.after(btn);
        setOpen(false);
        ctx.addCleanup(() => {
            btn.removeEventListener("click", onClick);
            btn.remove();
        });
        return;
    }
    el.style.setProperty("--ap-expand-lines", String(lines));
    el.classList.add("ap-b-clamped");
    const onClick = () => {
        const open = btn.getAttribute("aria-expanded") !== "true";
        el.classList.toggle("ap-b-clamped", !open);
        btn.setAttribute("aria-expanded", String(open));
        btn.textContent = open ? labelLess : labelMore;
        el.setAttribute("data-expanded", String(open));
    };
    btn.addEventListener("click", onClick);
    el.after(btn);
    ctx.addCleanup(() => {
        btn.removeEventListener("click", onClick);
        btn.remove();
    });
};
export const switchBehaviour = (el, raw, ctx) => {
    // A single button that opens and closes the element named in `toggle-target`
    const targetSel = ctx.getChildAttr(el, "toggle-target");
    if (targetSel) {
        const targetId = targetSel.startsWith("#") ? targetSel.slice(1) : targetSel;
        const target = ctx.root.querySelector(`#${CSS.escape ? CSS.escape(targetId) : targetId}`);
        if (!target)
            return;
        const onClick = () => {
            const next = el.getAttribute("aria-expanded") !== "true";
            el.setAttribute("aria-expanded", String(next));
            target.toggleAttribute("data-open", next);
            target.hidden = !next;
        };
        el.addEventListener("click", onClick);
        ctx.addCleanup(() => el.removeEventListener("click", onClick));
        return;
    }
    // Several states: `switch-to` buttons show the parts whose `when` lists that state
    const triggers = ctx.queryAllChild(el, "switch-to");
    const whenNodes = ctx.queryAllChild(el, "when");
    if (!triggers.length)
        return;
    const opts = ctx.parseOpts(raw);
    const initial = opts.get("default") ?? ctx.getChildAttr(triggers[0], "switch-to") ?? "";
    const setState = (state) => {
        el.setAttribute("data-state", state);
        triggers.forEach((t) => {
            const val = ctx.getChildAttr(t, "switch-to") ?? "";
            t.setAttribute("aria-pressed", String(val === state));
            t.classList.add("ap-b-switch-btn");
        });
        whenNodes.forEach((w) => {
            const vals = (ctx.getChildAttr(w, "when") ?? "")
                .split(/[,\s]+/)
                .filter(Boolean);
            const match = vals.includes(state);
            w.hidden = !match;
            w.toggleAttribute("data-when-active", match);
        });
    };
    triggers.forEach((t) => {
        const onClick = () => setState(ctx.getChildAttr(t, "switch-to") ?? "");
        t.addEventListener("click", onClick);
        ctx.addCleanup(() => t.removeEventListener("click", onClick));
    });
    setState(initial);
};
export const drawer = (el, _raw, ctx) => {
    const trigger = ctx.queryChild(el, "drawer-trigger") ?? el.querySelector("button");
    const panel = el.querySelector("dialog, [role='dialog']");
    if (!trigger || !panel)
        return;
    panel.classList.add("ap-b-drawer");
    const openDrawer = () => {
        panel.hidden = false;
        panel.setAttribute("data-open", "true");
        trigger.setAttribute("aria-expanded", "true");
        if (panel.tagName === "DIALOG" && typeof panel.showModal === "function") {
            try {
                panel.showModal();
            }
            catch {
                panel.setAttribute("open", "");
            }
        }
        else {
            panel.setAttribute("open", "");
        }
    };
    const closeDrawer = () => {
        panel.removeAttribute("data-open");
        trigger.setAttribute("aria-expanded", "false");
        if (panel.tagName === "DIALOG" && typeof panel.close === "function") {
            try {
                panel.close();
            }
            catch {
                panel.removeAttribute("open");
            }
        }
        else {
            panel.removeAttribute("open");
        }
        panel.hidden = true;
        trigger.focus?.();
    };
    const closeBtns = ctx.queryAllChild(panel, "drawer-close");
    const onKey = (ev) => {
        if (ev.key === "Escape" && panel.hasAttribute("data-open"))
            closeDrawer();
    };
    trigger.addEventListener("click", openDrawer);
    closeBtns.forEach((b) => b.addEventListener("click", closeDrawer));
    el.addEventListener("keydown", onKey);
    ctx.addCleanup(() => {
        trigger.removeEventListener("click", openDrawer);
        closeBtns.forEach((b) => b.removeEventListener("click", closeDrawer));
        el.removeEventListener("keydown", onKey);
    });
};
export const filter = (el, _raw, ctx) => {
    const buttons = ctx.queryAllChild(el, "filter-by").slice(0, LIMITS.filterMaxTags);
    const altButtons = buttons.length ? buttons : Array.from(el.querySelectorAll("[data-filter]")).slice(0, LIMITS.filterMaxTags);
    const items = ctx.queryAllChild(el, "tags").slice(0, LIMITS.filterMaxItems);
    const altItems = items.length ? items : Array.from(el.querySelectorAll("[data-filter-item]")).slice(0, LIMITS.filterMaxItems);
    const counter = ctx.queryChild(el, "filter-count");
    if (!altButtons.length || !altItems.length)
        return;
    const getTag = (b) => (ctx.getChildAttr(b, "filter-by") ?? b.getAttribute("data-filter") ?? "all").trim().toLowerCase();
    // Tags are separated by commas; without a comma, spaces separate them too. "suske en wiske" also matches as a whole.
    const getItemTags = (item) => {
        const raw = (ctx.getChildAttr(item, "tags") ?? item.getAttribute("data-filter-item") ?? "").toLowerCase();
        const whole = raw.split(",").map((t) => t.trim()).filter(Boolean);
        return raw.includes(",") ? whole : [...whole, ...raw.split(/\s+/).filter(Boolean)];
    };
    const apply = (tag) => {
        let shown = 0;
        altButtons.forEach((b) => {
            b.classList.add("ap-b-filter");
            b.setAttribute("aria-pressed", String(getTag(b) === tag));
        });
        altItems.forEach((item) => {
            const match = tag === "all" || getItemTags(item).includes(tag);
            item.hidden = !match;
            if (match)
                shown++;
        });
        if (counter)
            counter.textContent = String(shown);
    };
    altButtons.forEach((b) => {
        const onClick = () => apply(getTag(b));
        b.addEventListener("click", onClick);
        ctx.addCleanup(() => b.removeEventListener("click", onClick));
    });
    apply("all");
};
const collator = typeof Intl !== "undefined" ? new Intl.Collator(undefined, { numeric: true, sensitivity: "base" }) : null;
const compareText = (a, b) => (collator ? collator.compare(a, b) : a.localeCompare(b));
/**
 * Cards: `data-b-sort-by="price"` (or "price desc") on buttons, `data-b-sort-values="price: 1250; title: Vase"` on the
 * items. Items without that value go last. A button without a value restores the page's own order.
 */
function sortCards(el, buttons, ctx) {
    const items = ctx.queryAllChild(el, "sort-values").slice(0, LIMITS.filterMaxItems);
    if (!items.length)
        return;
    const parentOf = new Map(items.map((item) => [item, item.parentElement]));
    const apply = (button) => {
        const [key = "", dir = ""] = (ctx.getChildAttr(button, "sort-by") ?? "").trim().toLowerCase().split(/\s+/);
        const sign = dir === "desc" ? -1 : 1;
        const value = (item) => ctx.parseOpts(ctx.getChildAttr(item, "sort-values") ?? "").get(key);
        const sorted = key
            ? [...items].sort((a, b) => {
                const av = value(a);
                const bv = value(b);
                if (av === undefined || bv === undefined)
                    return av === bv ? 0 : av === undefined ? 1 : -1;
                return compareText(av, bv) * sign;
            })
            : items;
        sorted.forEach((item) => parentOf.get(item).appendChild(item));
        buttons.forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
    };
    buttons.forEach((b) => {
        b.classList.add("ap-b-sort");
        b.setAttribute("aria-pressed", String(!(ctx.getChildAttr(b, "sort-by") ?? "").trim()));
        const onClick = () => apply(b);
        b.addEventListener("click", onClick);
        ctx.addCleanup(() => b.removeEventListener("click", onClick));
    });
}
export const sort = (el, _raw, ctx) => {
    const buttons = ctx.queryAllChild(el, "sort-by").slice(0, LIMITS.filterMaxTags);
    if (buttons.length) {
        sortCards(el, buttons, ctx);
        return;
    }
    const table = el.tagName === "TABLE" ? el : el.querySelector("table");
    if (!table || !table.tBodies[0])
        return;
    const tbody = table.tBodies[0];
    const headers = Array.from(table.querySelectorAll("thead th"));
    headers.forEach((th, colIdx) => {
        let dir = 1;
        const onClick = () => {
            const rows = Array.from(tbody.querySelectorAll(":scope > tr"));
            rows.sort((a, b) => {
                const aCells = a.querySelectorAll("td, th");
                const bCells = b.querySelectorAll("td, th");
                const av = (aCells[colIdx]?.textContent ?? "").trim();
                const bv = (bCells[colIdx]?.textContent ?? "").trim();
                return compareText(av, bv) * dir;
            });
            rows.forEach((r) => tbody.appendChild(r));
            headers.forEach((h) => h.removeAttribute("aria-sort"));
            th.setAttribute("aria-sort", dir === 1 ? "ascending" : "descending");
            dir = dir === 1 ? -1 : 1;
        };
        th.style.cursor = "pointer";
        th.addEventListener("click", onClick);
        ctx.addCleanup(() => th.removeEventListener("click", onClick));
    });
};
export const copy = (el, raw, ctx) => {
    const doc = docOf(el);
    let timer = null;
    const onClick = () => {
        const explicit = ctx.getChildAttr(el, "copy-text") ?? (raw || null);
        const code = el.closest("pre")?.querySelector("code") ?? el.parentElement?.querySelector("code, pre");
        const text = explicit ?? (code?.textContent ?? "").trim();
        if (!text)
            return;
        void copyText(text, doc).then(() => {
            el.setAttribute("data-copied", "true");
            if (timer)
                clearTimeout(timer);
            timer = setTimeout(() => el.removeAttribute("data-copied"), 1800);
        });
    };
    el.addEventListener("click", onClick);
    ctx.addCleanup(() => {
        el.removeEventListener("click", onClick);
        if (timer)
            clearTimeout(timer);
    });
};
export const share = (el, _raw, ctx) => {
    const doc = docOf(el);
    let timer = null;
    const onClick = () => {
        const title = ctx.getChildAttr(el, "share-title") ?? doc.title;
        const text = ctx.getChildAttr(el, "share-text") ?? "";
        const url = ctx.getChildAttr(el, "share-url") ?? (typeof location !== "undefined" ? location.href : "");
        if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
            void navigator.share({ title, text, url }).catch(() => { });
            return;
        }
        if (url) {
            void copyText(url, doc).then(() => {
                el.setAttribute("data-copied", "true");
                if (timer)
                    clearTimeout(timer);
                timer = setTimeout(() => el.removeAttribute("data-copied"), 1800);
            });
        }
    };
    el.addEventListener("click", onClick);
    ctx.addCleanup(() => {
        el.removeEventListener("click", onClick);
        if (timer)
            clearTimeout(timer);
    });
};
export const theme = (el, raw, ctx) => {
    const opts = ctx.parseOpts(raw);
    const target = ctx.hostElement ?? el;
    const toggles = ctx.queryAllChild(el, "theme-toggle");
    const buttons = toggles.length ? toggles : [el];
    const getCurrent = () => {
        const attr = target.getAttribute("data-theme") ?? el.getAttribute("data-theme");
        if (attr === "dark" || attr === "light")
            return attr;
        if (typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches)
            return "dark";
        return "light";
    };
    const storageKey = opts.get("key") ? `ap-theme:${opts.get("key")}` : null;
    const apply = (mode) => {
        target.setAttribute("data-theme", mode);
        el.setAttribute("data-theme-active", mode);
        buttons.forEach((b) => {
            b.classList.add("ap-b-theme-toggle");
            b.setAttribute("aria-pressed", String(mode === "dark"));
            b.setAttribute("aria-label", mode === "dark" ? ctx.strings.themeToLight : ctx.strings.themeToDark);
        });
        if (storageKey) {
            try {
                sessionStorage.setItem(storageKey, mode);
            }
            catch {
                /* ignore */
            }
        }
    };
    let initial = getCurrent();
    if (storageKey) {
        try {
            const saved = sessionStorage.getItem(storageKey);
            if (saved === "light" || saved === "dark")
                initial = saved;
        }
        catch {
            /* ignore */
        }
    }
    apply(initial);
    buttons.forEach((b) => {
        const onClick = () => apply(getCurrent() === "dark" ? "light" : "dark");
        b.addEventListener("click", onClick);
        ctx.addCleanup(() => b.removeEventListener("click", onClick));
    });
};
export const estimate = (el, raw, ctx) => {
    const opts = ctx.parseOpts(raw);
    const currency = opts.get("currency") ?? "";
    const optionEls = ctx.queryAllChild(el, "option").slice(0, LIMITS.estimateMaxOptions);
    const totalEl = ctx.queryChild(el, "total");
    if (!optionEls.length)
        return;
    const selected = new Set();
    const priceOf = (node) => {
        const v = Number.parseFloat(ctx.getChildAttr(node, "option") ?? "0");
        if (!Number.isFinite(v))
            return 0;
        return Math.min(LIMITS.estimateMaxPrice, Math.max(0, v));
    };
    const recalc = () => {
        let sum = 0;
        selected.forEach((node) => {
            sum += priceOf(node);
        });
        if (totalEl)
            totalEl.textContent = `${currency} ${sum.toLocaleString("en-US", { maximumFractionDigits: 2 })}`.trim();
    };
    optionEls.forEach((node) => {
        const onClick = () => {
            if (selected.has(node)) {
                selected.delete(node);
                node.setAttribute("aria-pressed", "false");
                node.removeAttribute("data-selected");
            }
            else {
                selected.add(node);
                node.setAttribute("aria-pressed", "true");
                node.setAttribute("data-selected", "true");
            }
            recalc();
        };
        node.addEventListener("click", onClick);
        ctx.addCleanup(() => node.removeEventListener("click", onClick));
    });
    recalc();
};
export const CORE_BEHAVIOURS = {
    tabs,
    accordion,
    expand,
    switch: switchBehaviour,
    drawer,
    filter,
    sort,
    copy,
    share,
    theme,
    estimate,
};
//# sourceMappingURL=core.js.map