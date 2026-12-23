import { contrast, over, parseColour, readable, toHex } from "./colours.js";
import { pageElements } from "./hidden.js";
/** Read as written, because their numbers and words alone do not say enough. */
export const TEXT_PROPERTIES = new Set([
    "color", "background", "background-color", "background-image", "font", "font-size", "font-weight", "width", "min-width", "max-width", "inline-size", "block-size",
    "grid-template-columns", "grid-template", "white-space", "outline", "outline-style", "outline-width", "text-shadow", "-webkit-text-fill-color", "color-scheme",
    "filter", "clip-path", "mask", "mask-image", "-webkit-mask", "-webkit-mask-image",
]);
/** What this check reads, on top of the properties of the other checks. */
export const READING_PROPERTIES = [
    ...TEXT_PROPERTIES, "outline-color", "box-shadow", "border", "border-color", "border-width", "border-style", "border-bottom", "border-bottom-color",
    "text-decoration", "text-decoration-line", "text-decoration-color", "text-decoration-thickness", "text-underline-offset",
];
const WHITE = { r: 1, g: 1, b: 1, a: 1 };
const BLACK = { r: 0, g: 0, b: 0, a: 1 };
const LINK_BLUE = parseColour("#0000ee");
const BUTTON_GREY = parseColour("#efefef");
const HEADING_EM = { h1: 2, h2: 1.5, h3: 1.17, h4: 1, h5: 0.83, h6: 0.67 };
const BOLD = new Set(["h1", "h2", "h3", "h4", "h5", "h6", "b", "strong", "th"]);
const MEDIA = new Set(["img", "picture", "video", "iframe", "svg"]);
const FOCUSABLE = new Set(["a", "button", "summary"]);
/** The visitor causes these; without them the element looks as the other rules say. */
const BY_VISITOR = new Set(["hover", "focus", "focus-visible", "focus-within", "active", "target", "visited"]);
const FOCUS = new Set(["focus", "focus-visible", "focus-within"]);
const SHOWS_FOCUS = ["box-shadow", "border", "border-color", "border-width", "border-style", "border-bottom", "border-bottom-color", "background", "background-color", "color", "text-decoration", "text-decoration-line", "text-decoration-color", "text-decoration-thickness", "text-underline-offset", "transform", "scale", "filter"];
const BLOCKS_WIDTH = new Set(["auto", "scroll", "hidden", "clip"]);
/** Wider than this does not fit on any common phone. */
const PHONE = 400;
/** At this size and below, text is too small for many people. */
const TINY = 11;
const MONO_CHARACTER = 7.8;
/** Vertical text without a height of its own breaks its lines at about the height of the screen. */
const SCREEN_HEIGHT = 700;
/** Per kind; the first ones are enough to act on. */
const MAX_PER_CODE = 5;
const byWeight = (a, b) => a.specificity >= b.specificity;
export function findHardToRead(outline, css, spec, scopeClass, inline) {
    const { elements, matches } = pageElements(outline, scopeClass);
    const count = elements.length;
    const rules = css.rules.filter((r) => !r.print && !r.starting);
    /** What each element is set to by the rules that hold, with `background` split into its colour and its image. */
    const cascade = (dark) => {
        const looks = elements.map(() => new Map());
        const set = (e, prop, value, specificity) => {
            const text = value.text ?? "";
            const parts = prop === "background" ? (/url\(|gradient\(|image|var\([^)]*\)\s*\S/i.test(text) ? [["background-color", "?"], ["background-image", "?"]] : [["background-color", text === "none" ? "transparent" : text], ["background-image", "none"]])
                : [[prop, text]];
            for (const [name, written] of parts) {
                const now = looks[e].get(name);
                if (!now || specificity >= now.specificity)
                    looks[e].set(name, { text: written, value, specificity });
            }
        };
        for (const rule of rules) {
            if (rule.pseudo || rule.state || (rule.screen && !(dark && rule.dark)))
                continue;
            const hit = matches(rule);
            for (let e = 0; e < count; e++)
                if (hit[e])
                    for (const [prop, value] of rule.declarations)
                        set(e, prop, value, rule.specificity);
        }
        for (let e = 0; e < count; e++) {
            const style = elements[e].style;
            if (style)
                for (const [prop, value] of inline(style))
                    set(e, prop, value, Number.POSITIVE_INFINITY);
        }
        return looks;
    };
    const up = (e, test) => {
        for (let i = e; i >= 0; i = elements[i].parent)
            if (test(i))
                return i;
        return -1;
    };
    const inside = (e, around) => up(e, (i) => i === around) >= 0;
    // What a state that is not the visitor's own, such as :nth-child or [open], may change: not certain, so left alone.
    const unsure = elements.map(() => new Set());
    /** A ::before or ::after that may lie behind the text. */
    const decorated = new Set();
    /** Set on some screens: a width that only large screens keep is no problem. */
    const onScreens = elements.map(() => new Set());
    for (const rule of rules) {
        const doubtful = rule.states.some((s) => !BY_VISITOR.has(s));
        const flat = ["height", "width"].some((p) => { const n = rule.declarations.get(p)?.numbers[0]; return n?.unit === "px" && n.value <= 8; });
        const layer = rule.pseudo && !flat && ["background", "background-color", "background-image"].some((p) => rule.declarations.has(p));
        if (!doubtful && !layer && !rule.screen)
            continue;
        const hit = matches(rule);
        for (let e = 0; e < count; e++) {
            if (!hit[e])
                continue;
            if (layer)
                decorated.add(e);
            if (rule.pseudo)
                continue;
            for (const prop of rule.declarations.keys()) {
                if (doubtful)
                    unsure[e].add(prop === "background" || prop === "background-image" ? "background-color" : prop);
                if (rule.screen)
                    onScreens[e].add(prop);
            }
        }
    }
    const findings = [];
    const report = (code, e, params) => {
        if (findings.filter((f) => f.code === code).length < MAX_PER_CODE)
            findings.push({ code, params, line: elements[e].line, column: elements[e].column });
    };
    const nameOf = (e) => `<${elements[e].tag}${elements[e].classes[0] ? ` class="${elements[e].classes.join(" ")}"` : ""}>`;
    const read = (looks) => {
        /** var() filled in; null when a variable has no value here. The host may set it, so its fallback says nothing. */
        const fill = (e, text, depth = 0) => {
            const m = /var\(\s*(--[\w-]+)\s*(?:,((?:[^()]|\([^()]*\))*))?\)/.exec(text);
            if (!m)
                return text;
            if (depth > 8)
                return null;
            const from = up(e, (i) => looks[i].has(m[1]) || unsure[i].has(m[1]));
            if (from >= 0 && unsure[from].has(m[1]))
                return null;
            const value = from >= 0 ? fill(from, looks[from].get(m[1]).text, depth + 1) : null;
            return value === null ? null : fill(e, text.slice(0, m.index) + value.trim() + text.slice(m.index + m[0].length), depth + 1);
        };
        const text = (e, prop) => {
            const entry = looks[e].get(prop);
            return unsure[e].has(prop) ? null : entry && fill(e, entry.text)?.trim().toLowerCase();
        };
        const word = (e, prop) => looks[e].get(prop)?.value.words[0]?.toLowerCase();
        const animates = (e, prop) => ["animation", "animation-name"].some((p) => looks[e].get(p)?.value.words.some((w) => css.keyframes.get(w)?.has(prop)));
        /** px, or null when that depends on the screen. */
        const px = (e, written) => {
            const m = /^([\d.]+)(px|rem|em|pt)?$/.exec(written ?? "");
            if (!m || (!m[2] && Number(m[1]) !== 0))
                return null;
            const n = Number.parseFloat(m[1]);
            if (m[2] === "em") {
                const own = fontSize(e);
                return own === null ? null : n * own;
            }
            return m[2] === "rem" ? n * 16 : m[2] === "pt" ? (n * 4) / 3 : n;
        };
        const sizes = new Map();
        const fontSize = (e) => {
            if (e < 0)
                return 16;
            if (sizes.has(e))
                return sizes.get(e);
            const { tag, parent } = elements[e];
            const around = () => fontSize(parent);
            const written = looks[e].get("font-size");
            let size;
            if (unsure[e].has("font-size") || (written && !written.text && !written.value.numbers.length))
                size = null;
            else if (!written) {
                const own = around();
                size = own === null ? null : own * (HEADING_EM[tag] ?? 1);
            }
            else {
                // The `font` shorthand leaves only the number.
                const n = written.value.numbers[0];
                const t = written.text ? text(e, "font-size") : n ? `${n.value}${n.unit}` : null;
                const m = /^([\d.]+)(em|%)$/.exec(t ?? "");
                if (m) {
                    const own = around();
                    size = own === null ? null : (own * Number(m[1])) / (m[2] === "%" ? 100 : 1);
                }
                else
                    size = t === "inherit" ? around() : px(e, t);
            }
            sizes.set(e, size);
            return size;
        };
        const bold = (e) => {
            const at = up(e, (i) => looks[i].has("font-weight") || BOLD.has(elements[i].tag));
            if (at < 0)
                return false;
            const weight = text(at, "font-weight");
            return weight === undefined ? true : weight === "bold" || weight === "bolder" || Number(weight) >= 700;
        };
        /** The colour of text in this element; null when that is not certain. */
        const textColour = (e) => {
            if (e < 0)
                return spec.isolation === "shadow-dom" ? BLACK : null;
            if (animates(e, "color") || looks[e].has("-webkit-text-fill-color"))
                return null;
            const written = text(e, "color");
            const { tag, parent, behaviour } = elements[e];
            if (written === undefined) {
                if (tag === "a")
                    return LINK_BLUE;
                if (tag === "button")
                    return behaviour ? null : BLACK;
                return tag === "mark" || tag === "dialog" ? BLACK : textColour(parent);
            }
            if (written === null)
                return null;
            if (/^(?:inherit|unset|currentcolor)$/.test(written))
                return textColour(parent);
            return written === "initial" ? BLACK : parseColour(written);
        };
        /** The element's own background colour; null when that is not certain or when it is an image. */
        const ownBackground = (e) => {
            if (decorated.has(e) || animates(e, "background-color") || animates(e, "background"))
                return null;
            const image = text(e, "background-image");
            if (image === null || (image !== undefined && image !== "none"))
                return null;
            const written = text(e, "background-color");
            const { tag, behaviour } = elements[e];
            if (written === undefined) {
                if (tag === "button")
                    return behaviour ? null : BUTTON_GREY;
                return tag === "mark" ? { r: 1, g: 1, b: 0, a: 1 } : tag === "dialog" ? WHITE : { ...BLACK, a: 0 };
            }
            return written === null ? null : /^(?:none|initial|unset)$/.test(written) ? { ...BLACK, a: 0 } : parseColour(written);
        };
        // Pictures and empty boxes that are placed freely: text near them may stand on them.
        const loose = elements.flatMap((el, e) => {
            const placed = word(e, "position") === "absolute" || looks[e].has("grid-area") || (looks[e].has("grid-row") && looks[e].has("grid-column"));
            const paints = MEDIA.has(el.tag) || el.slot !== undefined || looks[e].has("background-color") || looks[e].has("background-image");
            if (!placed || !paints || el.text || elements.some((o, i) => o.text && i > e && inside(i, e)))
                return [];
            const box = word(e, "position") === "absolute" ? up(el.parent, (i) => i === 0 || /^(?:relative|absolute|sticky)$/.test(word(i, "position") ?? "") || looks[i].has("transform")) : el.parent;
            return [{ e, box }];
        });
        /** Text and what is behind it, both opaque; null when that is not certain. */
        const pair = (e) => {
            let fg = textColour(e);
            if (!fg || looks[e].has("text-shadow"))
                return null;
            const veils = [];
            for (let i = e; i >= 0; i = elements[i].parent) {
                const own = ownBackground(i);
                if (!own || loose.some((l) => l.box === i && !inside(e, l.e)))
                    return null;
                if (own.a > 0)
                    veils.push(own);
                if (own.a >= 1) {
                    let bg = veils.pop();
                    while (veils.length)
                        bg = over(veils.pop(), bg);
                    return { fg: over(fg, bg), bg };
                }
                // From here on it may lie over something other than its parent.
                const shift = looks[i].get("margin-top")?.value.numbers[0] ?? looks[i].get("margin")?.value.numbers[0];
                if (/^(?:absolute|sticky)$/.test(word(i, "position") ?? "") || looks[i].has("mix-blend-mode") || (shift && shift.value < 0))
                    return null;
                const see = looks[i].get("opacity")?.value.numbers[0];
                if (see && !elements[i].behaviour && !animates(i, "opacity") && !onScreens[i].has("opacity")) {
                    const alpha = see.unit === "%" ? see.value / 100 : see.value;
                    if (alpha < 0.1 || (alpha < 1 && veils.length))
                        return null;
                    fg = { ...fg, a: fg.a * Math.min(1, alpha) };
                }
            }
            return null;
        };
        return { text, word, px, fontSize, bold, pair };
    };
    const drawing = elements.map((_, e) => up(e, (i) => elements[i].tag === "svg") >= 0);
    const schemes = rules.some((r) => r.declarations.has("color-scheme"));
    const seen = new Set();
    const checkContrast = (page, where) => {
        elements.forEach((el, e) => {
            if (!el.text || drawing[e])
                return;
            const found = page.pair(e);
            if (!found)
                return;
            const size = page.fontSize(e);
            const needed = size === null || size >= 24 || (size >= 18.66 && page.bold(e)) ? 3 : 4.5;
            const ratio = contrast(found.fg, found.bg);
            const [text, background] = [toHex(found.fg), toHex(found.bg)];
            if (ratio >= needed || seen.has(text + background))
                return;
            seen.add(text + background);
            report("contrast-low", e, { element: nameOf(e), text, background, where, ratio: Math.floor(ratio * 100) / 100, needed, use: readable(found.fg, found.bg, needed) });
        });
    };
    const looks = cascade(false);
    const page = read(looks);
    // With color-scheme the browser picks other colours of its own, so nothing here is certain.
    if (!schemes)
        checkContrast(page, "");
    if (!schemes && rules.some((r) => r.dark))
        checkContrast(read(cascade(true)), " when the visitor uses dark mode");
    const tiny = new Set();
    elements.forEach((el, e) => {
        if (!el.text || drawing[e] || onScreens[e].has("font-size") || up(e, (i) => /^su[bp]$/.test(elements[i].tag)) >= 0)
            return;
        const size = page.fontSize(e);
        if (size === null || size <= 1 || size >= TINY || tiny.has(size))
            return;
        tiny.add(size);
        report("text-tiny", e, { element: nameOf(e), size: Math.round(size * 10) / 10 });
    });
    // A focus ring that is taken away, and nothing that takes its place.
    const strip = (r) => {
        const none = (p) => /^(?:none|0(?:px)?)$|\bnone\b/i.test(r.declarations.get(p)?.text ?? "");
        return none("outline") || none("outline-style") || none("outline-width");
    };
    const own = rules.filter((r) => !r.pseudo && !r.states.includes("not"));
    for (const [at, rule] of own.entries()) {
        if (!strip(rule) || rule.states.some((s) => !BY_VISITOR.has(s)))
            continue;
        const hit = matches(rule);
        const instead = own.filter((r, i) => r.states.some((s) => FOCUS.has(s)) && !strip(r) && (SHOWS_FOCUS.some((p) => r.declarations.has(p)) || (r.declarations.has("outline") && (r.specificity > rule.specificity || (i > at && byWeight(r, rule)))))).map(matches);
        const e = elements.findIndex((el, i) => FOCUSABLE.has(el.tag) && hit[i] && !instead.some((m) => m[i] || up(i, (o) => m[o] === 1) >= 0));
        if (e < 0)
            continue;
        report("focus-invisible", e, { element: nameOf(e), line: rule.line });
        break;
    }
    // Wider than a phone, with nothing around it that scrolls.
    const contained = (e) => up(e, (i) => i > 0 && ["overflow", "overflow-x"].some((p) => looks[i].get(p)?.value.words.some((w) => BLOCKS_WIDTH.has(w)))) >= 0;
    const wide = new Set();
    const tooWide = (e, what, fix) => {
        if (up(e, (i) => wide.has(i)) >= 0)
            return;
        wide.add(e);
        report("wider-than-phone", e, { element: nameOf(e), what, fix });
    };
    /** In vertical text a line runs down the page, and inline-size is a height. */
    const upright = (e) => /^(?:vertical|sideways)/.test(page.word(up(e, (i) => i === 0 || looks[i].has("writing-mode")), "writing-mode") ?? "");
    for (let e = 1; e < count; e++) {
        const el = elements[e];
        const { parent, tag } = el;
        if (drawing[parent] || contained(parent) || elements[parent].behaviour || up(e, (i) => page.word(i, "position") === "absolute") >= 0)
            continue;
        const changes = (...props) => props.some((p) => onScreens[e].has(p) || unsure[e].has(p));
        if (changes("display", "width", "inline-size", "block-size", "writing-mode", "min-width", "max-width"))
            continue;
        const size = (p) => page.px(e, page.text(e, p));
        const limit = page.text(e, "max-width");
        const limited = limit !== undefined && limit !== "none" && (size("max-width") ?? 0) < PHONE;
        const min = size("min-width");
        const inlineSize = upright(e) ? "block-size" : "inline-size";
        const width = size("width") ?? size(inlineSize);
        const sized = looks[e].has("width") || looks[e].has(inlineSize);
        if (min !== null && min >= PHONE)
            tooWide(e, `min-width is ${page.text(e, "min-width")}`, "Leave min-width out, or set it only in a @media (min-width: …) rule.");
        else if (width !== null && width >= PHONE && !limited && !/flex$/.test(page.word(parent, "display") ?? ""))
            tooWide(e, `its width is ${page.text(e, "width") ?? page.text(e, inlineSize)}`, "Add max-width: 100%.");
        else if (el.width !== undefined && el.width >= PHONE && !sized && !limited)
            tooWide(e, `its width attribute is ${el.width}`, `Add ${tag} { max-width: 100%; height: auto; } to the CSS.`);
        else if (!changes("grid-template-columns", "grid-template")) {
            const columns = page.text(e, "grid-template-columns");
            const least = columns ? leastWidth(columns, (t) => page.px(e, t)) : 0;
            if (least >= PHONE)
                tooWide(e, `its columns need at least ${Math.round(least)}px`, "Use repeat(auto-fit, minmax(min(100%, 16rem), 1fr)), or set the columns only in a @media (min-width: …) rule.");
        }
        // A block with vertical text grows sideways with every line, also when it could scroll.
        if (upright(e) && !upright(parent) && !changes("max-block-size", "height") && !["width", "max-width", "block-size", "max-block-size"].some((p) => looks[e].has(p))) {
            let length = 0;
            for (let i = e; i < count && inside(i, e); i++)
                length += elements[i].textLength ?? 0;
            const font = page.fontSize(e) ?? 16;
            const lines = Math.ceil((length * font) / Math.max(size("height") ?? size("inline-size") ?? SCREEN_HEIGHT, font));
            if (lines * font * 1.5 >= PHONE)
                tooWide(e, `its vertical text takes about ${Math.round(lines * font * 1.5)}px`, "Give it max-width: 100% and overflow-x: auto, so people can scroll to the rest.");
        }
        if (tag === "pre" && !upright(e) && (el.longestLine ?? 0) * MONO_CHARACTER > PHONE && !contained(e) && !changes("overflow", "overflow-x", "white-space") && !/wrap|break|line/.test((page.text(e, "white-space") ?? "").replace("nowrap", ""))
            && !elements.some((_, i) => i > e && inside(i, e) && ["overflow", "overflow-x"].some((p) => looks[i].has(p))))
            tooWide(e, `its longest line has ${el.longestLine} characters`, "Add overflow-x: auto.");
    }
    return findings;
}
/** The least that these grid columns take, in px. A track that can shrink counts as nothing. */
function leastWidth(columns, px) {
    const open = /repeat\(\s*(\d+|auto-fit|auto-fill)\s*,((?:[^()]|\((?:[^()]|\([^()]*\))*\))*)\)/g;
    const flat = columns.replace(open, (_, times, tracks) => ` ${Array(Math.min(Number(times) || 1, 1000)).fill(tracks).join(" ")} `);
    let total = 0;
    for (const track of flat.match(/[\w-]+\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)|[^\s()]+/g) ?? []) {
        const least = /^minmax\(\s*([^,()]+),/.exec(track)?.[1] ?? track;
        total += px(least.trim()) ?? 0;
    }
    return total;
}
//# sourceMappingURL=legibility.js.map