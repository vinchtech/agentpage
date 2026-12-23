import { findFaded } from "./faded.js";
import { findHidden, mergeOutlines, pageElements } from "./hidden.js";
import { decodeEntities } from "./html.js";
/** Looked at per page. A slot that no longer fits is checked by its placeholder only. */
const MAX_DRAWN = 4_000;
const TOKEN_RE = /<!--[\s\S]*?-->|<(\/?)([a-z][\w:-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>|[^<]+|</gi;
const ATTR_RE = /([^\s=>"'/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
const VOID = new Set(["area", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);
/** Nothing in these shows, or the browser draws it in its own way. */
const NEVER_SHOWN = new Set(["script", "style", "template", "noscript", "title", "datalist"]);
const SEALED = new Set([...NEVER_SHOWN, "svg", "select", "textarea", "iframe", "video", "audio", "object", "canvas"]);
const CONTROLS = new Set(["button", "input", "select", "textarea", "summary", "iframe"]);
const PICTURES = new Set(["img", "svg", "video", "audio", "object", "canvas"]);
/** The elements of HTML that the host wrote. It is trusted, so this only has to follow ordinary markup. */
function readHtml(html) {
    const out = [];
    const open = [];
    TOKEN_RE.lastIndex = 0;
    for (let m = TOKEN_RE.exec(html); m; m = TOKEN_RE.exec(html)) {
        const parent = open[open.length - 1] ?? -1;
        if (m[2] === undefined) {
            if (parent >= 0 && !m[0].startsWith("<!--") && decodeEntities(m[0]).trim())
                out[parent].text = true;
            continue;
        }
        const tag = m[2].toLowerCase();
        if (m[1]) {
            const at = open.map((i) => out[i].tag).lastIndexOf(tag);
            if (at >= 0)
                open.length = at;
            continue;
        }
        const attrs = new Map(Array.from(m[3].matchAll(ATTR_RE), (a) => [a[1].toLowerCase(), decodeEntities(a[2] ?? a[3] ?? a[4] ?? "")]));
        // What is in its shadow root cannot be styled from here, but the element around it can.
        if (tag === "template" && attrs.has("shadowrootmode") && parent >= 0)
            out[parent].shows = true;
        if (SEALED.has(tag) && !m[3].endsWith("/")) {
            const end = new RegExp(`</${tag}\\s*>`, "gi");
            end.lastIndex = TOKEN_RE.lastIndex;
            TOKEN_RE.lastIndex = end.exec(html) ? end.lastIndex : html.length;
        }
        if (NEVER_SHOWN.has(tag))
            continue;
        const control = CONTROLS.has(tag) || (tag === "a" && attrs.has("href")) || tag.includes("-");
        const index = out.push({
            tag,
            ...(attrs.get("id") ? { id: attrs.get("id") } : {}),
            classes: (attrs.get("class") ?? "").split(/\s+/).filter(Boolean),
            ...(attrs.get("style") ? { style: attrs.get("style") } : {}),
            parent,
            text: false,
            shows: (control || PICTURES.has(tag)) && attrs.get("aria-hidden") !== "true",
            control,
            off: attrs.has("hidden") || (tag === "input" && attrs.get("type")?.toLowerCase() === "hidden") || (parent >= 0 && out[parent].off),
        }) - 1;
        if (!VOID.has(tag) && !SEALED.has(tag) && !m[3].endsWith("/"))
            open.push(index);
    }
    return out;
}
/** The page's elements with what the host draws in place of the slots, as far as that is or holds a protected part. */
export function drawnOutline(outline, slots, spec) {
    const inSlot = [];
    const tops = [];
    outline.forEach((el, i) => {
        inSlot[i] = el.parent >= 0 && (inSlot[el.parent] || outline[el.parent].slot !== undefined);
        if (el.slot !== undefined && !inSlot[i])
            tops.push(i);
    });
    let placement = 0;
    let room = MAX_DRAWN;
    /** What to keep of one slot: each protected part whole, and around it only what a selector can reach it by. */
    const keep = (name, html) => {
        if (!html?.trim() || room <= 0)
            return null;
        const els = readHtml(html);
        const own = spec.protectedSlotNames.has(name) ? { slot: name, at: placement++ } : null;
        const within = [];
        const around = new Set([-1]);
        els.forEach((el, i) => {
            const cls = own || (el.parent >= 0 && within[el.parent]) ? undefined : el.classes.find((c) => spec.protectedSlotClasses.has(c.toLowerCase()));
            within[i] = own ?? (el.parent >= 0 ? within[el.parent] : null) ?? (cls === undefined ? null : { slot: `.${cls}`, at: placement++ });
            if (cls !== undefined)
                for (let p = el.parent; p >= 0 && !around.has(p); p = els[p].parent)
                    around.add(p);
        });
        if (!within.some(Boolean))
            return null;
        const at = new Map([[-1, -1]]);
        const kept = [];
        els.forEach(({ tag, id, classes, style, parent, text, shows, control, off }, i) => {
            if (!within[i] && !around.has(parent))
                return;
            const part = within[i] && !off && (text || shows) ? { part: { ...within[i], text, control } } : {};
            at.set(i, kept.push({ el: { tag, ...(id ? { id } : {}), classes, ...(style ? { style } : {}), text: false, hidden: false, behaviour: false, byHost: true, ...part }, parent: at.get(parent) }) - 1);
        });
        if (kept.length > room)
            return null;
        room -= kept.length;
        return kept;
    };
    // The protected slots first, so nothing else can use up the room.
    const drawn = new Map();
    const isProtected = (i) => spec.protectedSlotNames.has(outline[i].slot);
    for (const i of [...tops.filter(isProtected), ...tops.filter((i) => !isProtected(i))]) {
        const kept = keep(outline[i].slot, slots.placed[tops.indexOf(i)]);
        if (kept)
            drawn.set(i, kept);
    }
    const out = [];
    const last = new Map();
    const add = (el) => {
        const index = out.push({ ...el, previous: last.get(el.parent) ?? -1 }) - 1;
        last.set(el.parent, index);
        return index;
    };
    const put = (kept, parent, line, column) => {
        const at = [];
        for (const k of kept)
            at.push(add({ ...k.el, parent: k.parent < 0 ? parent : at[k.parent], line, column }));
    };
    const outside = (list) => { for (const { name, html } of list)
        put(keep(name, html) ?? [], -1, 0, 0); };
    outside(slots.above);
    const moved = [];
    outline.forEach((el, i) => {
        // The template inside a slot is part of what the host drew.
        if (el.parent >= 0 && moved[el.parent] === undefined)
            return;
        const parent = el.parent < 0 ? -1 : moved[el.parent];
        const kept = drawn.get(i);
        if (kept)
            put(kept, parent, el.line, el.column);
        else
            moved[i] = add({ ...el, text: false, parent });
    });
    outside(slots.below);
    return out;
}
/** Controls of a protected part that take no clicks: pointer-events passes on to everything inside. */
function findDisabled(outline, css, spec, scopeClass, inline) {
    const PROP = "pointer-events";
    const { elements, matches } = pageElements(outline, scopeClass);
    const rules = css.rules.filter((r) => r.declarations.has(PROP) && !r.print && !r.pseudo && !r.starting);
    const targets = elements.flatMap((el, e) => (el.part?.control || (el.slot !== undefined && spec.protectedSlotNames.has(el.slot)) ? [e] : []));
    const found = new Map();
    for (const screens of [false, true]) {
        const set = elements.map((el) => {
            const word = el.style ? inline(el.style).get(PROP)?.words[0] : undefined;
            return word === undefined ? null : { word, specificity: Number.POSITIVE_INFINITY, line: undefined };
        });
        for (const rule of rules) {
            const word = rule.declarations.get(PROP).words[0]?.toLowerCase() ?? "";
            // A state may give the clicks back, such as a menu that opens.
            if ((rule.screen && !screens) || (rule.state && (!rule.dynamic || word === "none")))
                continue;
            const hit = matches(rule);
            for (let e = 0; e < hit.length; e++)
                if (hit[e] && rule.specificity >= (set[e]?.specificity ?? 0))
                    set[e] = { word, specificity: rule.specificity, line: rule.line };
        }
        for (const e of targets) {
            let at = e;
            while (at >= 0 && (!set[at] || /^(?:inherit|unset)$/.test(set[at].word)))
                at = elements[at].parent;
            if (at < 0 || set[at].word !== "none" || found.has(e))
                continue;
            const { line } = set[at];
            found.set(e, { element: e, line: elements[e].line, column: elements[e].column, ...(line === undefined ? {} : { cssLine: line }) });
        }
    }
    return [...found.values()];
}
/** What the page's CSS (`css`) does to the protected parts as the host draws and styles (`host`) them. */
export function findDrawn(drawn, host, css, spec, scopeClass, inline) {
    if (!drawn.some((el) => el.part || (el.slot !== undefined && spec.protectedSlotNames.has(el.slot))))
        return [];
    // The page's own elements without their styles.
    const bare = drawn.map((el) => (el.byHost || el.style === undefined ? el : { ...el, style: undefined }));
    const both = mergeOutlines(host, ...css);
    const look = (outline, styles) => {
        const found = new Map();
        const add = (element, finding) => { if (!found.has(element))
            found.set(element, finding); };
        for (const { element, reason, line, column, cssLine } of findHidden(outline, styles, spec, scopeClass, inline))
            add(element, { code: "protected-slot-hidden", reason, line, column, cssLine });
        for (const { element, reason, line, column, cssLine } of findFaded(outline, styles, spec, scopeClass, inline))
            if (element !== undefined)
                add(element, { code: "protected-slot-hidden", reason, line, column, cssLine });
        for (const f of findDisabled(outline, styles, spec, scopeClass, inline))
            add(f.element, { code: "protected-slot-disabled", reason: "", line: f.line, column: f.column, cssLine: f.cssLine });
        return found;
    };
    const before = look(bare, host);
    const seen = new Set();
    return [...look(drawn, both)].flatMap(([element, finding]) => {
        // One problem per placement is enough to act on.
        const place = `${finding.line}:${finding.column}:${finding.code}`;
        if (before.has(element) || seen.has(place))
            return [];
        seen.add(place);
        return [finding];
    });
}
//# sourceMappingURL=drawn.js.map