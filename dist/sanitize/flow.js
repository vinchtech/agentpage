// How high a page still is without a part of it.
//
// A page is as high as what stands in its flow, and what sticks out of it is cut off. So an element with
// `position: absolute` is only in view as far as something else makes room for it, and one with a small height as far as
// something comes after it. This looks for what does. How high text and images are is not known.
import { holds } from "./conditions.js";
import { measure } from "./values.js";
/** So many texts and images next to an element are enough to stand on. */
const ENOUGH = 3;
/** So many are looked at to find those, and so many elements in all. */
const [MOST_WORDS, MOST_ELEMENTS] = [12, 200];
const EMPTY = new Set(["script", "style", "template", "noscript", "title", "datalist", "br", "wbr"]);
const DRAWN = new Set(["img", "svg", "video", "audio", "iframe", "object", "canvas", "input", "select", "textarea", "button", "hr", "progress", "meter", "table"]);
const HEIGHT = /^(?:max-)?(?:height|block-size)$/;
const PLAIN = /^(?:auto|none|initial|unset|revert|min-content|max-content|fit-content)$/i;
const hasWords = (el) => el.text || el.filled === true || el.part !== undefined;
/** Whether this can take an element out of the flow, or make it lower than what is in it. */
const lowers = (prop, text) => prop === "position" ? /absolute|fixed|var\(/i.test(text)
    : HEIGHT.test(prop) ? !PLAIN.test(text)
        : prop.startsWith("container") ? /(?:^|\s)size|var\(/i.test(text)
            : /^grid(?:-template(?:-rows)?|-auto-rows)?$/.test(prop) ? /var\(|calc\(|(?:^|[\s,(/])\+?(?:(?:\d|1[0-4])?(?:\.\d+)?px|0?(?:\.\d+)?(?:r?em|%|fr|vh)?)(?=$|[\s,)/])/i.test(text) && /\d|var\(/.test(text)
                : /^margin(?:-block(?:-end)?|-bottom)?$/.test(prop) && /-\s*[\d.]|var\(|calc\(/i.test(text);
const sets = ({ declarations }, test) => [...declarations].some(([prop, { text = "" }]) => test(prop, text));
/** The elements of these that the page can take out of the flow or make lower. */
export const lowered = (at, { elements, sheets }) => [...at].filter((e) => sheets(e).always.some((s) => (s.rule ? s.rule.origin !== "host" : elements[e].byHost !== true) && sets(s, lowers)));
/** What stands next to these elements and next to what is around them, as far as it is looked at. */
export function besides(at, elements, work) {
    const inside = elements.map(() => []);
    elements.forEach((el, e) => { if (el.parent >= 0)
        inside[el.parent].push(e); });
    work.spend(elements.length / 10);
    const seen = new Set();
    /** Per element those after it and those before it at each level, and whether that was too many to look at. */
    const found = new Map(at.map((e) => {
        let [words, count] = [0, 0];
        const more = () => words < MOST_WORDS && count < MOST_ELEMENTS;
        const visit = (i) => {
            if (!more())
                return;
            const el = elements[i];
            seen.add(i);
            count++;
            if (hasWords(el) || DRAWN.has(el.tag))
                words++;
            for (const child of inside[i])
                visit(child);
        };
        const levels = [];
        for (let i = e; elements[i].parent >= 0; i = elements[i].parent) {
            const around = elements[i].parent;
            const next = inside[around];
            const level = { around, after: next.filter((x) => x > i), before: next.filter((x) => x < i) };
            seen.add(around);
            levels.push(level);
        }
        for (const { after } of levels)
            after.forEach(visit);
        const cut = [!more(), false];
        for (const { before } of levels)
            before.forEach(visit);
        cut[1] = !more();
        work.spend(count + levels.length);
        return [e, { levels, cut }];
    }));
    return { inside, seen, found };
}
export function lowPlaces({ inside, seen, found }, flow, work) {
    const { elements, sheets, split } = flow;
    const hides = (prop, text) => lowers(prop, text) || (prop === "display" && /none|var\(/i.test(text));
    /** Whether it always takes room. */
    const steady = new Map();
    const isSteady = (e) => {
        let out = steady.get(e);
        if (out === undefined)
            steady.set(e, (out = !elements[e].hidden && !elements[e].absent && !sheets(e).always.some((s) => sets(s, hides))));
        return out;
    };
    const wordsIn = (e) => {
        if (!seen.has(e) || !isSteady(e) || EMPTY.has(elements[e].tag))
            return 0;
        let n = hasWords(elements[e]) || DRAWN.has(elements[e].tag) ? 1 : 0;
        for (const child of inside[e])
            if ((n += wordsIn(child)) >= ENOUGH)
                break;
        return n;
    };
    const out = new Map();
    for (const [e, { levels, cut }] of found) {
        const count = (list) => { let n = 0; for (const x of list)
            if ((n += wordsIn(x)) >= ENOUGH)
                break; return n; };
        if (levels.reduce((n, { after }) => (n >= ENOUGH ? n : n + count(after)), 0) >= ENOUGH)
            continue;
        const near = new Set();
        const add = (x) => { if (seen.has(x)) {
            near.add(x);
            inside[x].forEach(add);
        } };
        for (const { around, after, before } of levels) {
            near.add(around);
            after.forEach(add);
            before.forEach(add);
        }
        work.spend(near.size);
        const room = (s, counts) => {
            work.spend(1 + near.size / 2);
            const styleOf = (x) => {
                const set = new Map();
                for (const sheet of sheets(x).always) {
                    if (sheet.rule?.pseudo || !counts(sheet, elements[x]) || !(sheet.when === true || holds(sheet.when, s)))
                        continue;
                    for (const [prop, { text = "" }] of sheet.declarations)
                        if (!prop.startsWith("--"))
                            for (const [name, t] of split(prop, text, false))
                                set.set(name, t);
                }
                const word = (prop) => (set.get(prop) ?? "").trim().toLowerCase();
                /** In px; null when it is not known, 0 when nothing sets it. */
                const px = (prop) => (word(prop) === "" || PLAIN.test(word(prop)) ? 0 : measure(word(prop), { font: 16, width: Number(s.get("width")), height: Number(s.get("height") ?? 800), whole: null }));
                const sum = (...props) => props.reduce((n, prop) => { const add = px(prop); return n === null || add === null ? null : n + Math.max(0, add); }, 0);
                return { word, px, sum };
            };
            const plus = (a, b) => (a === null || b === null ? null : a + b);
            const heightOf = (x) => {
                const el = elements[x];
                if (el.absent || EMPTY.has(el.tag))
                    return 0;
                // Too far to look at.
                if (!seen.has(x))
                    return null;
                const { word, px, sum } = styleOf(x);
                const display = word("display");
                if (display === "none" || (el.hidden && display === ""))
                    return 0;
                const content = () => (hasWords(el) || el.slot !== undefined || DRAWN.has(el.tag) ? null : inside[x].reduce((n, child) => (n === null ? null : plus(n, heightOf(child))), 0));
                if (display === "contents")
                    return content();
                if (/^(?:absolute|fixed)$/.test(word("position")))
                    return 0;
                const pads = sum("margin-top", "margin-bottom", "padding-top", "padding-bottom", "border-top-width", "border-bottom-width");
                const set = word("height") !== "" && !PLAIN.test(word("height")) ? px("height") : null;
                let own = set ?? content();
                const most = word("max-height") !== "" && !PLAIN.test(word("max-height")) ? px("max-height") : null;
                if (most !== null)
                    own = own === null ? (most < 1 ? 0 : null) : Math.min(own, most);
                if (set === null && word("aspect-ratio") !== "" && !PLAIN.test(word("aspect-ratio")))
                    own = null;
                const least = px("min-height");
                return plus(pads, own === null || least === null ? null : Math.max(own, least));
            };
            let [after, all] = cut[0] ? [null, null] : [0, cut[1] ? null : 0];
            for (const level of levels) {
                const { word, sum } = styleOf(level.around);
                // What takes this one out of the flow makes all in it count for nothing.
                if (/^(?:absolute|fixed)$/.test(word("position")))
                    break;
                const own = word("aspect-ratio") !== "" && !PLAIN.test(word("aspect-ratio")) ? null : sum("padding-bottom", "border-bottom-width", "min-height", ...(PLAIN.test(word("height")) ? [] : ["height"]));
                const beside = /flex|grid/.test(word("display")) || level.before.some((x) => sheets(x).always.some((sheet) => sheet.declarations.has("float")));
                const later = after === null ? null : level.after.reduce((n, x) => (n === null ? null : plus(n, heightOf(x))), own);
                const earlier = all === null && !(beside && after !== null) ? null : level.before.reduce((n, x) => (n === null ? null : plus(n, heightOf(x))), 0);
                all = plus(all, plus(plus(later, earlier), sum("padding-top", "border-top-width")));
                after = plus(after, beside ? plus(later, earlier) : later);
            }
            return { after, all };
        };
        out.set(e, { room, enough: levels.reduce((n, { after, before }) => (n >= ENOUGH ? n : n + count(after) + count(before)), 0) >= ENOUGH, sheets: [...near].flatMap((x) => sheets(x).always.filter((sheet) => sets(sheet, (prop, text) => hides(prop, text) || /^(?:display|float|min-|padding|border|margin)/.test(prop)))) });
    }
    return out;
}
//# sourceMappingURL=flow.js.map