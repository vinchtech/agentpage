import { findFaded } from "./faded.js";
import { mergeOutlines, PART } from "./hidden.js";
import { fadedAtTimes } from "./moments.js";
import { addedElement, adder, isOverCopied, readPage, startTags } from "./parsed.js";
import { findUnseen } from "./shown.js";
import { Work } from "./work.js";
/** Looked at per page. A slot that no longer fits is checked by its placeholder only. */
const MAX_DRAWN = 4_000;
/** The same for the check on readable text, which takes the first ones: the items of a long list look alike. */
const MAX_READ = 2_000;
/** Nothing in these shows, or the browser draws it in its own way. */
const NEVER_SHOWN = new Set(["script", "style", "template", "noscript", "title", "datalist"]);
const SEALED = new Set(["svg", "select", "textarea", "iframe", "video", "audio", "object", "canvas"]);
const CONTROLS = new Set(["button", "input", "select", "textarea", "summary", "iframe"]);
const PICTURES = new Set(["img", "svg", "video", "audio", "object", "canvas"]);
/**
 * All of the page's HTML. `asWritten` has what the author put in a template slot, and not the list that the host made of it.
 * A slot without anything in it is one element: a protected part may come later.
 */
function runsOf({ parts, outline, placed, icons, above, below }, spec, asWritten) {
    const runs = [];
    let next = 0;
    let use = 0;
    let icon = 0;
    const author = (html, absent = false) => {
        runs.push({ html, el: next, ...(absent ? { absent } : {}) });
        next += startTags(html).length;
    };
    // The comment marks the place, also of a slot that has only text.
    const host = (slot, html, el) => void runs.push({ html: `<!---->${html}`, slot, el });
    const write = (list, inTemplate) => {
        for (const part of list) {
            if (part.kind === "html")
                author(part.html);
            if (part.kind === "icon")
                author("<svg></svg>", !inTemplate && !icons[icon++]);
            if (part.kind !== "slot")
                continue;
            const at = next;
            const { name, template } = part.slot;
            const html = inTemplate ? undefined : placed[use++];
            const { tag } = outline[at];
            if (template && (asWritten || html === undefined)) {
                author(`<${tag}>`);
                write(template, true);
                author(`</${tag}>`);
            }
            else if (html === undefined || (!html.trim() && spec.protectedSlotNames.has(name)))
                author(`<${tag}></${tag}>`);
            else {
                host(name, html, at);
                next++;
            }
            // The template inside a slot is part of what the host drew.
            while ((outline[next]?.parent ?? -1) >= at)
                next++;
        }
    };
    for (const { name, html } of above)
        host(name, html, -1);
    write(parts, false);
    for (const { name, html } of below)
        host(name, html, -1);
    return runs;
}
/**
 * The page's elements, nested as the browser does it. Of what the host draws they have, with
 * - `slots`: one element per slot of the author, for the checks on the page itself;
 * - `parts`: each protected part whole, and around it only what a selector can reach it by;
 * - `all`: everything with its text, for the check on readable text.
 *
 * `read` can keep what it read: these three often have the same HTML.
 *
 * Null when a browser makes far more elements of the page than were written: it copies a <b> or an <a> that is still open
 * into every block after it.
 */
export function pageOutline(page, spec, show, read = (html) => readPage(html, spec.isolation === "shadow-dom")) {
    const { outline } = page;
    const runs = runsOf(page, spec, show === "slots");
    const starts = [];
    /** The author's elements by the place of their tag in the HTML. */
    const written = new Map();
    let length = 0;
    for (const { html, slot, el } of runs) {
        starts.push(length);
        if (slot === undefined)
            startTags(html).forEach((at, i) => written.set(length + at, el + i));
        length += html.length;
    }
    const html = runs.map((r) => r.html).join("");
    const nodes = read(html);
    if (isOverCopied(nodes, startTags(html).length))
        return null;
    const runAt = (at) => {
        let [from, to] = [0, starts.length];
        while (to - from > 1) {
            const middle = (from + to) >> 1;
            if (starts[middle] <= at)
                from = middle;
            else
                to = middle;
        }
        return from;
    };
    /** The slot that a node was drawn in. What a browser adds belongs to what is around it. */
    const drawnIn = [];
    const bySlot = new Map();
    const noIcon = new Set();
    nodes.forEach(({ at, parent }, n) => {
        const run = at === undefined ? drawnIn[parent] : runAt(at);
        if (run !== undefined && runs[run].absent)
            noIcon.add(n);
        drawnIn.push(run === undefined || runs[run].slot === undefined ? undefined : run);
        if (drawnIn[n] === undefined)
            return;
        if (!bySlot.has(drawnIn[n]))
            bySlot.set(drawnIn[n], []);
        bySlot.get(drawnIn[n]).push(n);
    });
    const own = (n) => outline[written.get(nodes[n]?.at ?? -1) ?? -1];
    let placement = 0;
    let room = show === "all" ? MAX_READ : MAX_DRAWN;
    const kept = new Map();
    /** One that the site draws above or below the page has no element of the author. */
    const slotOf = (run) => {
        const { slot, el } = runs[run];
        return outline[el] ?? { tag: spec.slotTag, classes: [], slot: slot, ...(spec.protectedSlotNames.has(slot) ? { attributes: new Map([[PART, slot]]) } : {}), text: false, hidden: false, behaviour: false, line: 0, column: 0 };
    };
    /** What to keep of one slot; false for a slot that stays a placeholder. */
    const keep = (run) => {
        const { slot: name, el: at } = runs[run];
        if (room <= 0)
            return false;
        const elements = drawnElements(run);
        if (elements.length === 0)
            return false;
        const byNode = new Map(elements.map((el, i) => [el.node, i]));
        const part = spec.protectedSlotNames.has(name) ? { slot: name, at: placement++ } : null;
        const within = [];
        const around = new Set([-1]);
        for (const { parent, classes } of elements) {
            const inside = part ?? within[byNode.get(parent) ?? -1] ?? null;
            const cls = inside ? undefined : classes.find((c) => spec.protectedSlotClasses.has(c.toLowerCase()));
            within.push(inside ?? (cls === undefined ? null : { slot: `.${cls}`, at: placement++ }));
            if (cls !== undefined)
                for (let p = parent; p >= 0 && !around.has(p); p = elements[byNode.get(p)].parent)
                    around.add(p);
        }
        const { line, column } = outline[at] ?? { line: 0, column: 0 };
        const mine = [];
        elements.forEach(({ node, parent, attributes, classes, shows, control, off }, i) => {
            const { tag, text } = nodes[node];
            const [id, style] = [attributes.get("id"), attributes.get("style")];
            const el = { tag, ...(id ? { id } : {}), classes, ...(style ? { style } : {}), attributes, hidden: false, byHost: true, line, column };
            if (show === "all") {
                if (mine.length < room)
                    mine.push([node, { ...el, text: text && !off, behaviour: [...attributes.keys()].some((a) => a.startsWith(`data-${spec.behaviourPrefix}-`)), within: name }]);
            }
            else if (within[i] || around.has(parent)) {
                mine.push([node, { ...el, text: false, filled: (text || shows) && !off, behaviour: false, ...(within[i] && !off && (text || shows) ? { part: { ...within[i], text, control } } : {}) }]);
            }
        });
        if (mine.length > room)
            return false;
        room -= mine.length;
        for (const [node, el] of mine)
            kept.set(node, el);
        if (!part || show === "all")
            return true;
        // The comment in front stands for the slot itself while there is nothing to see in it.
        const comment = bySlot.get(run).find((n) => nodes[n].at === starts[run]);
        if (comment !== undefined && !mine.some(([, el]) => el.part))
            kept.set(comment, { ...slotOf(run), absent: true });
        return true;
    };
    const drawnElements = (run) => {
        const elements = [];
        const byNode = new Map();
        const closed = new Set();
        for (const n of bySlot.get(run) ?? []) {
            const { tag, attrs } = nodes[n];
            let parent = nodes[n].parent;
            while (parent >= 0 && drawnIn[parent] !== run)
                parent = nodes[parent].parent;
            const around = byNode.get(parent);
            const attributes = new Map(attrs.map(({ name, value }) => [name, value]));
            // What is in its shadow root cannot be styled from here, but the element around it can.
            if (tag === "template" && attributes.has("shadowrootmode") && around)
                around.shows = true;
            if (closed.has(parent))
                closed.add(n);
            if (closed.has(n) || tag === "#comment")
                continue;
            // Not to be seen, but a selector counts it: `:nth-child(3)` is about the third one with a <style> before it too.
            const unseen = NEVER_SHOWN.has(tag);
            if (unseen || SEALED.has(tag))
                closed.add(n);
            const control = CONTROLS.has(tag) || (tag === "a" && attributes.has("href")) || tag.includes("-");
            const el = {
                node: n,
                parent,
                attributes,
                classes: (attributes.get("class") ?? "").split(/\s+/).filter(Boolean),
                shows: (control || PICTURES.has(tag)) && attributes.get("aria-hidden") !== "true",
                control,
                off: unseen || attributes.has("hidden") || (tag === "input" && attributes.get("type")?.toLowerCase() === "hidden") || (around?.off ?? false),
            };
            byNode.set(n, el);
            elements.push(el);
        }
        return elements;
    };
    // The protected slots first, so nothing else can use up the room.
    const isProtected = (run) => run.slot !== undefined && spec.protectedSlotNames.has(run.slot);
    const drawn = [...runs.keys()].filter((r) => runs[r].slot !== undefined);
    const placeholders = new Set(show === "slots" ? drawn : [...drawn.filter((r) => isProtected(runs[r])), ...drawn.filter((r) => !isProtected(runs[r]))].filter((r) => !keep(r)));
    const out = [];
    const add = adder(out);
    /** A slot stands where the first element is that the host draws in it, or else its text. */
    const standsAt = new Set([...placeholders].map((run) => { const drew = bySlot.get(run) ?? []; return drew.find((n) => nodes[n].tag !== "#comment") ?? drew[0]; }));
    const place = [];
    nodes.forEach((node, n) => {
        const around = node.parent < 0 ? -1 : place[node.parent];
        const run = drawnIn[n];
        if (run === undefined) {
            const el = own(n);
            place.push(node.tag === "#comment" ? around : add(el ? { ...el, text: show !== "parts" && node.text, ...(show === "parts" && node.text ? { filled: true } : {}), ...(noIcon.has(n) ? { absent: true } : {}) } : addedElement(nodes, n, own), around));
        }
        else if (placeholders.has(run)) {
            place.push(standsAt.has(n) ? add({ ...slotOf(run), absent: node.tag === "#comment" }, around) : around);
        }
        else {
            const el = kept.get(n);
            place.push(el ? add(el, around) : around);
        }
    });
    return out;
}
/** What the page's CSS (`css`) does to the protected parts as the host draws and styles (`host`) them. */
export function findDrawn(drawn, host, css, spec, scopeClass, inline, work = new Work()) {
    if (!drawn.some((el) => el.part || (el.slot !== undefined && spec.protectedSlotNames.has(el.slot))))
        return [];
    const both = mergeOutlines(host, ...css);
    // The page's own elements without their styles.
    const bare = drawn.some((el) => !el.byHost && el.style) ? drawn.map((el) => (el.byHost || el.style === undefined ? el : { ...el, style: undefined })) : drawn;
    const fadedBefore = new Set(findFaded(bare, host, spec, scopeClass, inline, undefined, work).map((f) => f.element));
    const faded = findFaded(drawn, both, spec, scopeClass, inline, undefined, work).flatMap(({ element, ...f }) => (element === undefined || fadedBefore.has(element) ? [] : [{ ...f, code: f.code ?? "protected-slot-hidden" }]));
    // What holds always, by its names alone, was looked at now. The rest differs from one moment to the next.
    if (faded.length === 0)
        faded.push(...fadedAtTimes(drawn, both, spec, scopeClass, inline, work).map((f) => ({ ...f, code: f.code ?? "protected-slot-hidden" })));
    // One problem per placement is enough to act on.
    const seen = new Set();
    return [...findUnseen(drawn, both, spec, scopeClass, inline, work), ...faded].filter(({ code, line, column }) => {
        const place = `${line}:${column}:${code}`;
        return !seen.has(place) && seen.add(place);
    });
}
//# sourceMappingURL=drawn.js.map