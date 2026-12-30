import { contrast, lightDark, over, parseColour } from "./colours.js";
import { blend } from "./blend.js";
import { answersTo, countAnswered, eachSituation, holds, idOf, maybe, RECENT, sizeOf, toAnswer, VISITOR } from "./conditions.js";
import { EFFECTS, everyValue, fadedIn, onto, OWN_INK, PREFIXED, READS, SAME, solid, tooMany } from "./faded.js";
import { filterColours } from "./filter.js";
import { IMPORTANT, inlineLayers, LAYER, pageElements } from "./hidden.js";
import { variables, variablesFor } from "./shown.js";
import { selectorStates, VISITED } from "./states.js";
import { filledIn, inBrackets, isTooMuchToRead, listed, measure, pieces, readerFor, movesNothing } from "./values.js";
import { ANIMATION, framesAt, LAST, playsOf } from "./plays.js";
import { longhands } from "./shown.js";
import { KEPT, toKeep, toRead, TooMuchWork, Work } from "./work.js";
/** In how many situations the colours of one part are looked at. */
const MOST_SITUATIONS = 5_000;
/** The longest an animation or a transition may keep the text of a part away, in ms. */
/** So many colours of one gradient are tried behind the text. */
const MOST_STOPS = 12;
/** A shadow inside a box covers the text once it comes this far in, in px, and an outline that starts this far in. */
const WIDE_OUTLINE = 8;
/** Of the size of the text: an outline of the letters this wide takes away their own colour, and with this much they run together. */
const [STROKE_COVERS, STROKE_CLOTS] = [0.08, 0.25];
/** Two colours that differ less than this in each channel are one behind the text. */
const ONE_COLOUR = 0.02;
/** An image counts as the background of the text when it lies behind this much of the part. */
const COVERS = 0.75;
const PLAYS = ANIMATION;
const PIECES = ["", "first-line", "first-letter", "before", "after"];
/** What a line through the text is made of. One this thick, of the size of the text, leaves nothing to read. */
const LINES = ["text-decoration-line", "text-decoration-thickness", "text-decoration-color"];
const LINE_COVERS = 0.45;
/** What `::before` and `::after` draw behind the text when they stand in a layer below it, and where. */
const BEHIND = ["position", "z-index", "opacity", "transform", "scale", "translate", "clip-path", "top", "right", "bottom", "left", "inset", "width", "height"];
const PADDING = ["padding-top", "padding-right", "padding-bottom", "padding-left"];
/** What can leave the text outside the background of its own part. */
const SPILLS = ["display", "line-height", "text-indent", "width", "max-width", "min-width", "height", "max-height", "min-height"];
/** Whether a value can do that: a small size, or one that is worked out. */
const spills = (prop, text) => {
    if (/var\(|(?:calc|min|max|clamp)\(/i.test(text))
        return true;
    if (prop === "display")
        return /contents/i.test(text);
    if (prop === "font")
        return /\/\s*0?(?:\.\d+)?(?:[a-z%]+)?\s/i.test(text);
    if (prop === "text-indent")
        return /[1-9]/.test(text);
    const n = /^\+?((?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(%|[a-z]*)$/i.exec(text);
    return n !== null && Number(n[1]) < (n[2] === "%" ? 60 : /^(?:|r?em|v[a-z]+|cq[a-z]+|in|cm|pc)$/i.test(n[2]) ? 0.8 : 20);
};
/** What a shorthand sets here. */
const PARTS = {
    background: ["background-color", "background-image", "background-size", "background-repeat", "background-position", "background-clip", "background-blend-mode"],
    "-webkit-background-clip": ["background-clip"],
    "background-position-x": ["background-position"],
    "background-position-y": ["background-position"],
    "-webkit-text-stroke": ["-webkit-text-stroke-width", "-webkit-text-stroke-color"],
    font: ["font-size", "line-height"],
    animation: PLAYS,
    ...Object.fromEntries(["padding", "padding-inline", "padding-block", "padding-inline-start", "padding-inline-end", "padding-block-start", "padding-block-end"].map((prop) => [prop, longhands(prop, "0", false).map(([name]) => name)])),
    "text-decoration": LINES,
    outline: ["outline-width", "outline-style", "outline-color"],
    // The rest of `border` says nothing about colours, but it takes this one away.
    border: ["border-image"],
    "border-image-source": ["border-image"],
    "border-image-slice": ["border-image"],
};
const GROUND = ["background-color", "background-image", "background-size", "background-repeat", "background-position", "background-clip", "background-blend-mode", "box-shadow", "border-image"];
const OUTLINE = ["outline-width", "outline-style", "outline-color", "outline-offset"];
const STROKE = ["-webkit-text-stroke-width", "-webkit-text-stroke-color"];
const INHERITED = new Set(["color", "-webkit-text-fill-color", "color-scheme", "font-size", "line-height", "text-indent", ...STROKE]);
/** What `:visited` can change. */
const OF_VISITED = new Set(["color", "background", "background-color", "-webkit-text-fill-color", "-webkit-text-stroke-color", "outline-color"]);
const SLIDES = ["transition", "transition-duration", "transition-delay"];
/** What this check reads of colours, besides variables. */
export const PAINTING_PROPERTIES = new Set([...Object.keys(PARTS), ...Object.values(PARTS).flat(), ...GROUND, ...OUTLINE, ...LINES, ...BEHIND, ...PADDING, ...SPILLS, ...INHERITED]);
/** With less contrast than this the browser's own colour of links is hard to read. */
const FAINT_LINK = 2;
const WIDE_WORD = /^(?:inherit|initial|unset|revert|revert-layer)$/i;
/** Whether this is a gradient in the colour of the text only. */
const onlyInk = (text) => GRADIENT.test(text) && listed(text).length === 1 && inBrackets(text).toLowerCase().split(/[\s,]+/).every((word) => /^(?:|currentcolor|to|from|at|in|top|left|right|bottom|center|circle|ellipse|srgb|oklab|[-+]?[\d.]+[a-z%]*)$/.test(word));
const PICTURE = /^(?:url|image-set|-webkit-image-set|src|image|cross-fade|element|paint)\(/i;
const GRADIENT = /^(?:-webkit-|-moz-)?(?:repeating-)?(?:linear|radial|conic)-gradient\(/i;
const NOT_A_COLOUR = /^(?:[-+.\d]|\/$|,$|(?:calc|min|max|clamp|round|mod|rem|abs|sign|env|var|circle|ellipse)\(|(?:none|repeat|repeat-x|repeat-y|no-repeat|space|round|scroll|fixed|local|border-box|padding-box|content-box|border-area|text|center|top|left|right|bottom|cover|contain|auto|inset|thin|medium|thick|dotted|dashed|solid|double|groove|ridge|outset|hidden|to|at|from|in|circle|ellipse|closest-side|closest-corner|farthest-side|farthest-corner|srgb|hsl|oklab|oklch|lch|lab|shorter|longer|increasing|decreasing|hue|fill|stretch)$)/i;
/** The colours that a browser has by itself, in light and in dark. */
const SYSTEM = {
    canvas: ["#fff", "#121212"], canvastext: ["#000", "#fff"], linktext: ["#0000ee", "#9e9eff"], buttonface: ["#efefef", "#6b6b6b"], buttontext: ["#000", "#fff"],
    field: ["#fff", "#3b3b3b"], fieldtext: ["#000", "#fff"], mark: ["#ff0", "#ff0"], marktext: ["#000", "#000"], graytext: ["#808080", "#808080"], highlighttext: ["#000", "#fff"],
};
const SYSTEM_WORD = new RegExp(`(?<![\\w(#-])(?:${Object.keys(SYSTEM).join("|")})(?![\\w(-])`, "gi");
const [BLACK, WHITE] = [parseColour("#000"), parseColour("#fff")];
const PREFERS = "prefers-color-scheme";
/** Asked when a page draws its colours for both. */
const DARK = { about: PREFERS, answers: ["light", "dark"], yes: (a) => a === "dark" };
const literal = ({ r, g, b, a }) => `rgb(${r * 255} ${g * 255} ${b * 255} / ${a})`.replace(/\d+(?:\.\d+)?e-\d+/g, "0");
const says = (d, text) => `${d.prop}: ${text.length > 80 ? `${text.slice(0, 79)}…` : text}`;
/** calc() and the like in a colour, worked out. */
const calculated = (text) => {
    let out = text;
    for (let m = /(?:calc|min|max|clamp)\(/i.exec(out); m; m = /(?:calc|min|max|clamp)\(/i.exec(out)) {
        let end = m.index + m[0].length;
        for (let depth = 1; depth > 0 && end < out.length; end++)
            depth += out[end] === "(" ? 1 : out[end] === ")" ? -1 : 0;
        const whole = out.slice(m.index, end);
        const share = /%/.test(whole);
        const n = measure(whole.replace(/deg|%/gi, (u) => (u === "%" ? "px" : "")), { font: 16, width: 1280, height: 800, whole: null });
        if (n === null)
            return text;
        out = `${out.slice(0, m.index)} ${n}${share ? "%" : ""} ${out.slice(end)}`;
    }
    return out;
};
/** How much of a normal distribution lies before this many times its deviation. */
const normal = (z) => 1 / (1 + Math.exp(-1.7 * z));
/** The one longer property out of a shorthand. */
function partOf(name, prop, text) {
    if (prop === name || prop === "-webkit-background-clip" || WIDE_WORD.test(text))
        return text;
    if (prop === "border")
        return "none";
    if (name === "background-blend-mode")
        return "normal";
    if (prop === "animation")
        return "initial";
    if (prop === "font" || prop.startsWith("padding"))
        return longhands(prop, text, false).find(([one]) => one === name)?.[1] ?? "initial";
    if (prop.startsWith("border-image"))
        return text;
    if (prop.startsWith("background-position"))
        return "?";
    const layers = prop === "background" ? listed(text) : [text];
    const of = (layer) => {
        const p = pieces(layer);
        const colour = p.find((t) => !PICTURE.test(t) && !GRADIENT.test(t) && !NOT_A_COLOUR.test(t));
        switch (name) {
            case "background-image": return p.find((t) => PICTURE.test(t) || GRADIENT.test(t)) ?? "none";
            case "background-size": return p.includes("/") ? p.slice(p.indexOf("/") + 1).filter((t) => /^(?:[-+.\d]|calc|min|max|clamp|auto|cover|contain)/i.test(t)).slice(0, 2).join(" ") || "auto" : "auto";
            case "background-repeat": return p.filter((t) => /^(?:repeat|repeat-x|repeat-y|no-repeat|space|round)$/i.test(t)).join(" ") || "repeat";
            case "background-position": return (p.includes("/") ? p.slice(0, p.indexOf("/")) : p).filter((t) => /^(?:[-+.\d]|calc|min|max|clamp|center$|top$|left$|right$|bottom$)/i.test(t)).join(" ") || "0% 0%";
            case "background-clip": return p.filter((t) => /^(?:border-box|padding-box|content-box|text)$/i.test(t)).at(-1) ?? "border-box";
            case "outline-style": return p.find((t) => /^(?:none|hidden|auto|dotted|dashed|solid|double|groove|ridge|inset|outset)$/i.test(t)) ?? "none";
            case "text-decoration-line": return p.filter((t) => /^(?:underline|overline|line-through)$/i.test(t)).join(" ") || "none";
            case "text-decoration-thickness": return p.find((t) => /^(?:[-+.\d]|calc|min|max|clamp)/i.test(t)) ?? "auto";
            case "text-decoration-color": return p.find((t) => !/^(?:underline|overline|line-through|solid|double|dotted|dashed|wavy|auto|from-font|none|[-+.\d].*|(?:calc|min|max|clamp)\(.*)$/is.test(t)) ?? "currentcolor";
            case "outline-width":
            case "-webkit-text-stroke-width": return p.find((t) => /^(?:[+.\d]|calc|min|max|clamp|thin$|medium$|thick$)/i.test(t)) ?? (name === "outline-width" ? "medium" : "0");
            default: return colour ?? (name === "background-color" ? "transparent" : "currentcolor");
        }
    };
    if (name === "background-color")
        return of(layers.at(-1) ?? "");
    return layers.map(of).join(", ");
}
/**
 * What the CSS does to the colours of protected parts at each moment, or an animation in the end. Not what the site's own
 * styles (`host`) do at the same one: that is up to the site.
 */
export function fadedAtTimes(outline, css, spec, scopeClass, inline, work = new Work()) {
    const { elements } = pageElements(outline, scopeClass, spec.isolation, work);
    const read = readerFor(work);
    const isSpot = (el) => el.part?.text || (el.slot !== undefined && spec.protectedSlotNames.has(el.slot));
    const spots = elements.flatMap((el, e) => (isSpot(el) ? [e] : []));
    if (spots.length === 0)
        return [];
    const near = new Set();
    for (const spot of spots)
        for (let e = spot; e >= 0 && !near.has(e); e = elements[e].parent)
            near.add(e);
    const spotSet = new Set(spots);
    const styles = new Map([...near].flatMap((e) => (elements[e].style ? [[e, inlineLayers(elements[e].style, inline)]] : [])));
    // What is worth reading: without a blend mode or a filter only the colours themselves count.
    const inStyles = [...styles.values()].flatMap((list) => list.map(([set]) => set));
    const sheets = [...new Set([...css.rules.map((r) => r.declarations), ...inStyles])];
    const effects = sheets.some((set) => set.has("filter") || [...EFFECTS].some((p) => set.has(p)));
    const reads = new Set([...PAINTING_PROPERTIES, ...(effects ? READS : [])]);
    const frameSets = [...css.frames.values()].flatMap((frames) => frames.flatMap((f) => [f.declarations, ...(f.unsure ? [f.unsure] : [])]));
    const used = variablesFor(new Set([...reads, ...PLAYS, ...SLIDES]), [...sheets, ...frameSets], work);
    /** Whether something of the page's own can put the text of a part outside its background, or a line through it. */
    const strange = [...new Set([...css.rules.filter((r) => r.origin !== "host").map((r) => r.declarations), ...[...styles].flatMap(([e, list]) => (elements[e].byHost ? [] : list.map(([set]) => set)))])];
    const said = (props, test) => strange.some((set) => props.some((prop) => { const text = set.get(prop)?.text; return text !== undefined && test(prop, text); }));
    const spilling = said([...SPILLS, "font"], spills);
    const lined = said(["text-decoration", "text-decoration-line"], (_, text) => /line-through|var\(/i.test(text));
    if (!spilling)
        for (const prop of SPILLS)
            if (prop !== "display" && !prop.endsWith("height"))
                reads.delete(prop);
    if (!lined)
        for (const prop of [...LINES, "text-decoration"])
            reads.delete(prop);
    /** Whether the page puts something of its own behind what is in an element. */
    const layered = css.rules.some((r) => r.origin !== "host" && (r.pseudo === "before" || r.pseudo === "after") && r.declarations.has("z-index"));
    if (!layered)
        for (const prop of BEHIND)
            if (!SPILLS.includes(prop) && !READS.has(prop))
                reads.delete(prop);
    const boxed = spilling || said(["box-shadow", "outline-offset", "outline"], () => true) || said(["background-size", "background"], (prop, text) => prop === "background-size" || text.includes("/"));
    if (!boxed)
        for (const prop of [...PADDING, "font", "display", "line-height", "height", "min-height", "max-height", ...Object.keys(PARTS).filter((name) => name.startsWith("padding"))])
            if (prop !== "font")
                reads.delete(prop);
    const counts = (prop) => reads.has(prop) || used.has(prop);
    const moves = new Set([...css.frames].filter(([, frames]) => frames.some((f) => [...(f.unsure ?? f.declarations).keys()].some(counts))).map(([name]) => name));
    if (moves.size > 0)
        for (const prop of PLAYS)
            reads.add(prop);
    /** Animations of the site for which the page has frames of its own: then those play on what the site draws. */
    const usurped = new Set([...(css.siteFrames ?? [])].filter(([name, frames]) => moves.has(name) && css.frames.get(name).some((f) => !frames.includes(f))).map(([name]) => name));
    const starts = css.rules.some((r) => r.starting && [...r.declarations.keys()].some(counts));
    if (starts)
        for (const prop of SLIDES)
            reads.add(prop);
    // Of a link that was followed before browsers change the colours, and nothing else.
    const follows = css.rules.some((r) => r.states.includes("visited"));
    const { when: states, conditions } = selectorStates(elements, spec.behaviourPrefix, near, spec.isolation, work);
    const { when: visitedStates } = follows ? selectorStates(elements, spec.behaviourPrefix, near, spec.isolation, work, true) : { when: states };
    const linkFor = (e) => { for (let i = e; i >= 0; i = elements[i].parent)
        if (elements[i].tag === "a")
            return true; return false; };
    const NEW = follows ? conditions.not(maybe(VISITED, "no")) : true;
    const boxes = css.rules.filter((r) => ["container", "container-name", "container-type"].some((p) => r.declarations.has(p)));
    const around = new Map();
    /** The elements around this one that can be the container that a rule asks about. The same ones are the same question. */
    const boxesAround = (e) => {
        let out = around.get(e);
        if (out === undefined) {
            const found = [];
            for (let i = elements[e].parent; i >= 0; i = elements[i].parent) {
                work.spend(1 + boxes.length);
                if (elements[i].style?.includes("container") || boxes.some((rule) => states(rule)(i) !== false))
                    found.push(i);
            }
            around.set(e, (out = found.join()));
        }
        return out;
    };
    // Per element, and per first line and letter of one, what can set each property, the strongest last.
    const own = new Map();
    const appearing = new Map();
    let last = 0;
    const known = new Map();
    const put = (key, prop, value, d, of) => {
        const lists = own.get(key) ?? own.set(key, new Map()).get(key);
        const name = `${of} ${prop} ${idOf(d.when)}`;
        const one = { ...d, prop, value, id: known.get(name) ?? known.set(name, ++last).get(name) };
        for (const long of d.visited && prop === "background" ? ["background-color"] : (PARTS[prop] ?? [prop]))
            (lists.get(long) ?? lists.set(long, []).get(long)).push(one);
        work.keep(KEPT.object * 2 + KEPT.inMap);
    };
    css.rules.forEach((rule, n) => {
        work.spend(0.2);
        if (!layered && (rule.pseudo === "before" || rule.pseudo === "after"))
            return;
        const all = [...rule.declarations].filter(([prop]) => counts(prop));
        if (all.length === 0)
            return;
        const asksVisited = follows && rule.states.includes("visited");
        for (const said of asksVisited ? [all.filter(([prop]) => OF_VISITED.has(prop)), all.filter(([prop]) => !OF_VISITED.has(prop))] : [all]) {
            const coloured = asksVisited && said.some(([prop]) => OF_VISITED.has(prop));
            const match = (coloured ? visitedStates : states)(rule);
            for (const e of said.length ? near : []) {
                if (rule.pseudo === "first-letter" && !spotSet.has(e))
                    continue;
                const here = match(e);
                if (here === false)
                    continue;
                const asked = (rule.boxes ?? []).map(({ name, when }) => conditions.askedOf(`box ${boxesAround(e)} ${name ?? ""}`, when));
                const when = conditions.all(rule.when, here, rule.recent ? RECENT : true, rule.link && linkFor(e) ? NEW : true, ...asked);
                if (when === false)
                    continue;
                work.spend(said.length / 2);
                if (rule.starting) {
                    (appearing.get(e) ?? appearing.set(e, []).get(e)).push({ declarations: rule.declarations, weight: rule.specificity, when });
                    continue;
                }
                for (const [prop, value] of said)
                    put(`${e} ${rule.pseudo ?? ""}`, prop, value, { weight: rule.specificity, when, line: rule.line, site: rule.origin === "host", around: rule.host, ...(coloured ? { visited: true } : {}) }, `${n}`);
            }
        }
    });
    for (const [e, layers] of styles) {
        const { byHost, line, style } = elements[e];
        for (const [set, weight] of layers)
            for (const [prop, value] of set)
                if (counts(prop))
                    put(`${e} `, prop, value, { weight, when: true, line, site: byHost === true, around: false }, read.mark(style));
    }
    const looksBack = [...sheets, ...frameSets].some((set) => [...set.values()].some(({ text }) => text !== undefined && /revert-layer/i.test(text)));
    const sorted = (site) => new Map([...own].map(([key, lists]) => [key, new Map([...lists].map(([prop, list]) => {
            const all = (site ? list.filter((d) => d.site) : list).sort((a, b) => a.weight - b.weight);
            work.spend(all.length / 2);
            // What is weaker than one that always holds never counts, unless that one looks back at it.
            const again = looksBack || all.some((d) => d.around);
            let from = 0;
            if (!again)
                all.forEach((d, i) => { if (d.when === true)
                    from = i; });
            return [prop, all.slice(from)];
        }))]));
    const [ours, theirs] = [sorted(false), sorted(true)];
    const filter = filterColours(work);
    const written = everyValue({ ...css, rules: [] }, work);
    const veils = ["backdrop-filter", ...(effects && sheets.some((set) => set.has(PREFIXED)) ? [PREFIXED] : [])];
    const shadow = spec.isolation === "shadow-dom";
    const colours = new Map();
    /** The colour that a text is here; null when it cannot be worked out. */
    const colourOf = (text, dark, current) => {
        if (text === "")
            return null;
        const mixes = /currentcolor/i.test(text);
        const key = `${dark} ${mixes && current ? literal(current) : ""} ${text}`;
        let out = colours.get(key);
        if (out === undefined) {
            if (isTooMuchToRead(text))
                throw new TooMuchWork();
            work.spend(4 * toRead(text));
            const whole = lightDark(text, dark).replace(SYSTEM_WORD, (name) => SYSTEM[name.toLowerCase()][dark ? 1 : 0]);
            out = mixes && /currentcolor/i.test(whole) && !current ? null : parseColour(calculated(whole.replace(/currentcolor/gi, current ? literal(current) : "")));
            work.keep(toKeep(key) + KEPT.inMap + KEPT.object);
            colours.set(key, out);
        }
        return out;
    };
    const partsOf = (name, prop, text) => (prop === name ? text : read.text(`${name} of ${prop}`, text, (t) => partOf(name, prop, t)));
    /** Works out the colours along one path, from the page's root to a part. */
    const look = (path, lists, on, s, kind, overs, stop) => {
        work.spend(3 * path.length);
        const extra = new Map();
        for (const { e, declarations, weight } of overs) {
            const set = extra.get(e) ?? extra.set(e, new Map()).get(e);
            for (const [prop, value] of declarations)
                if (counts(prop))
                    for (const long of PARTS[prop] ?? [prop])
                        (set.get(long) ?? set.set(long, []).get(long)).push({ id: 0, prop, value, weight, when: true, line: 0, site: false, around: false });
        }
        const vars = new Map();
        const listOf = (key, e, prop) => {
            const list = lists.get(key)?.get(prop) ?? [];
            const more = key.endsWith(" ") ? extra.get(e)?.get(prop) : undefined;
            return more ? [...list, ...more].sort((a, b) => a.weight - b.weight) : list;
        };
        /** The first text from the strongest declaration on; one that looks back at an earlier layer goes on there. */
        const strongest = (key, e, prop, read) => {
            const list = listOf(key, e, prop);
            let layer = Number.POSITIVE_INFINITY;
            for (let i = list.length - 1; i >= 0; i--) {
                const d = list[i];
                if ((d.when !== true && !on(d.when)) || Math.floor(d.weight / LAYER) >= layer)
                    continue;
                work.spend(0.5);
                const text = read(d);
                if (text === null)
                    continue;
                if (/^revert-layer$/i.test(text))
                    layer = Math.floor(d.weight / LAYER);
                else
                    return { text, by: d };
            }
            return null;
        };
        const names = (key, e) => new Set([...(lists.get(key)?.keys() ?? []), ...(key.endsWith(" ") ? (extra.get(e)?.keys() ?? []) : [])].filter((prop) => prop.startsWith("--")));
        const variablesAt = (key, e, above) => {
            const set = new Map();
            for (const name of names(key, e)) {
                const found = strongest(key, e, name, (d) => (d.value.text ?? "").trim());
                if (found)
                    set.set(name, found.text);
            }
            return variables(above, set, work);
        };
        /** What an element is set to, with its variables filled in; null when nothing sets it, or takes it back. */
        const won = (key, e, prop, only) => strongest(key, e, prop, (d) => {
            if ((only === "around" && !d.around) || (only === "new" && d.visited))
                return null;
            const whole = d.value.text ?? "";
            const filled = /var\(/i.test(whole) ? filledIn(d.prop, whole, (name) => vars.get(key).get(name) ?? null, work) : whole.trim();
            const text = filled === null ? "unset" : partsOf(prop, d.prop, filled);
            // What the root does not set itself, the element around it can.
            return e === 0 && !d.around && INHERITED.has(prop) && /^(?:inherit|unset|revert)$/i.test(text) ? null : text;
        });
        /** A colour for links that were followed before is as see-through as the one for the others. */
        const asNew = (w, key, e, prop, c, dark, current, none) => {
            if (!w.by.visited || !c)
                return c;
            const other = won(key, e, prop, "new");
            return { ...c, a: other && !WIDE_WORD.test(other.text) ? (colourOf(other.text, dark, current)?.a ?? none) : none };
        };
        const piece = kind === "first-line in Chromium" || kind === "first-line in Firefox" ? "first-line" : kind === "in Firefox" || kind === "past its background" || kind === "on its layers" ? "" : kind;
        const looks = [];
        const inks = new Map();
        const colourIn = new Map();
        const grounds = new Map();
        /** What of the page's own CSS made a ground unknown, or empty. */
        const blame = new Map();
        const colourBy = new Map();
        let stops = 1;
        let state = { colour: { c: shadow ? BLACK : null, by: null, browser: false }, fill: null, dark: false, stroke: { width: null, colour: null }, font: 16 };
        let above = new Map();
        let behind;
        let stroke = null;
        const keep = (won) => (won && /^(?:inherit|unset|revert)$/i.test(won.text) ? null : won);
        /** What an element does to the text in it. */
        const step = (key, e, before) => {
            const tag = key.endsWith(" ") ? elements[e].tag : "";
            const scheme = keep(won(key, e, "color-scheme"));
            const both = scheme && /\blight\b/i.test(scheme.text) && /\bdark\b/i.test(scheme.text);
            const dark = scheme ? (both ? s.get(PREFERS) === "dark" : /\bdark\b/i.test(scheme.text)) : before.dark;
            let { colour, fill } = before;
            const ink = won(key, e, "color");
            const browsers = OWN_INK.has(tag) && (!ink || /^revert$/i.test(ink.text));
            if (browsers)
                colour = { c: tag === "a" && !dark ? parseColour(s.get(VISITED) === "yes" ? "#551a8b" : "#0000ee") : null, by: ink, browser: true };
            else if (ink && /^initial$/i.test(ink.text))
                colour = { c: dark ? WHITE : BLACK, by: ink, browser: false };
            else if (ink && !/^(?:inherit|unset|revert|currentcolor)$/i.test(ink.text))
                colour = { c: asNew(ink, key, e, "color", colourOf(ink.text, dark, before.colour.c), dark, before.colour.c, 1), by: ink, browser: false };
            const plain = kind === "first-line in Chromium" && !key.endsWith(" ");
            const filling = plain ? null : keep(won(key, e, "-webkit-text-fill-color"));
            if (filling)
                fill = /^(?:initial|currentcolor)$/i.test(filling.text) ? null : { c: asNew(filling, key, e, "-webkit-text-fill-color", colourOf(filling.text, dark, colour.c), dark, colour.c, 1), by: filling };
            const [width, paint] = STROKE.map((prop) => (plain ? null : won(key, e, prop)));
            const sized = lists.get(key)?.has("font-size") ? keep(won(key, e, "font-size")) : null;
            const font = sized ? (measure(sized.text, { font: before.font, width: 1280, height: 800, whole: before.font }) ?? before.font) : before.font;
            return { colour, fill, dark, font: font > 0 ? font : before.font, stroke: { width: width && /^(?:inherit|unset|revert)$/i.test(width.text) ? before.stroke.width : (width ?? before.stroke.width), colour: paint && /^(?:inherit|unset|revert)$/i.test(paint.text) ? before.stroke.colour : (paint ?? before.stroke.colour) } };
        };
        /** The colour that a gradient has behind the text: one of its own, or null when it holds something that is not known. */
        const gradient = (text, dark, current) => {
            const own = read.text("colours of a gradient", text, (t) => listed(inBrackets(t)).flatMap((arg) => pieces(arg).filter((p) => !NOT_A_COLOUR.test(p)).slice(0, 1)));
            const list = own.map((t) => colourOf(t, dark, current));
            if (list.length === 0 || list.some((c) => c === null))
                return null;
            const [one, ...more] = list;
            const kinds = more.every((c) => ["r", "g", "b", "a"].every((k) => Math.abs(c[k] - one[k]) <= ONE_COLOUR)) ? [one] : list;
            if (kinds.length > MOST_STOPS)
                return null;
            stops = Math.max(stops, kinds.length);
            return kinds[Math.min(stop, kinds.length - 1)];
        };
        const sizeIn = (e, prop, font, whole = null) => {
            const w = lists.get(`${e} `)?.has(prop) || extra.get(e)?.has(prop) ? won(`${e} `, e, prop) : null;
            return w && !WIDE_WORD.test(w.text) ? measure(w.text, { font, width: 1280, height: 800, whole }) : null;
        };
        /** One that it takes from the elements around it. */
        const handed = (e, prop) => {
            for (let i = path.indexOf(e); i >= 0; i--) {
                const w = lists.get(`${path[i]} `)?.has(prop) || extra.get(path[i])?.has(prop) ? won(`${path[i]} `, path[i], prop) : null;
                if (w && !/^(?:inherit|unset|revert|revert-layer)$/i.test(w.text))
                    return /^initial$/i.test(w.text) ? null : w;
            }
            return null;
        };
        const boxes = new Map();
        /** About how large its box is, with its text on one line. */
        /** How high its lines are. In a short text the first line is all there is. */
        const leading = (e) => {
            const first = (elements[e].textLength ?? 0) <= 30 && lists.get(`${e} first-line`)?.has("line-height") ? won(`${e} first-line`, e, "line-height") : null;
            return first && !WIDE_WORD.test(first.text) ? first : handed(e, "line-height");
        };
        const boxOf = (e, font) => {
            let out = boxes.get(e);
            if (!out) {
                const [pt, pr, pb, pl] = PADDING.map((prop) => Math.max(0, sizeIn(e, prop, font, 1000) ?? 0));
                const of = leading(e);
                const line = !of || /^normal$/i.test(of.text) ? 1.2 * font : (measure(of.text, { font, width: 1280, height: 800, whole: font }) ?? 1.2 * font) * (/^[-+.\d]+$/.test(of.text) ? font : 1);
                const within = (axis, own) => Math.max(Math.min(sizeIn(e, axis, font) ?? own, sizeIn(e, `max-${axis}`, font) ?? 1e9), sizeIn(e, `min-${axis}`, font) ?? 0);
                const text = Math.max(1, elements[e].textLength ?? 8) * font * 0.5;
                boxes.set(e, (out = { line, up: Math.min(pt, pb), left: Math.min(pl, pr), high: within("height", line) + pt + pb, wide: within("width", text) + pl + pr, text }));
            }
            return out;
        };
        /** What puts the text of this part outside its own box, or most of it. */
        const spilt = (e, font) => {
            if (!spilling)
                return null;
            const shown = lists.get(`${e} `)?.has("display") ? won(`${e} `, e, "display") : null;
            const kind = shown && !WIDE_WORD.test(shown.text) ? shown.text.toLowerCase() : /^(?:a|span|b|i|em|strong|small|label|mark|abbr|code)$/.test(elements[e].tag) ? "inline" : "block";
            // The background of a piece of a line is as high as its letters, whatever its sizes are.
            if (kind === "inline")
                return null;
            const box = boxOf(e, font);
            const by = (...props) => props.map((prop) => (lists.get(`${e} `)?.has(prop) ? won(`${e} `, e, prop) : null)).find((w) => w && !w.by.site) ?? null;
            const dent = handed(e, "text-indent");
            const off = dent ? (measure(dent.text, { font, width: 1280, height: 800, whole: 300 }) ?? 0) : 0;
            if (off < 0 && -off > box.left + box.text / 2)
                return dent;
            if (off > 0 && (sizeIn(e, "width", font) ?? sizeIn(e, "max-width", font) ?? 1e9) + box.left < off)
                return dent;
            if (box.high < 0.6 * font)
                return by("height", "max-height") ?? leading(e);
            if (box.wide < font)
                return by("width", "max-width");
            const low = by("height", "max-height");
            const narrow = by("width", "max-width");
            if (!low && !narrow)
                return null;
            // Too narrow for its text it has more lines, and too low for those they go on below it. What is a word long stays on one.
            const word = Math.min(box.text, 2.5 * font);
            const [across, down] = [box.wide - box.left, box.high - box.up];
            const line = Math.max(word, narrow ? box.wide - 2 * box.left : box.text);
            const share = Math.min(1, across / Math.min(line, box.text)) * (low ? Math.min(1, down / (box.line * Math.ceil(box.text / line))) : 1);
            return share < 0.35 ? (low ?? narrow) : null;
        };
        /** What it lays down behind the text, on `under`, the background that it has apart from this piece. */
        const ground = (key, e, now, under) => {
            const has = (prop) => (lists.get(key)?.has(prop) || (key.endsWith(" ") && extra.get(e)?.has(prop))) ?? false;
            const [colour, image, clip] = ["background-color", "background-image", "background-clip"].map((prop) => (has(prop) ? won(key, e, prop) : null));
            let out = under;
            const mine = (w, picture = false) => { if (w && !w.by.site)
                blame.set(e, { by: w.by, text: w.by.value.text ?? w.text, picture }); };
            const from = (w) => {
                if (!w || /^(?:initial|unset|none|transparent)$/i.test(w.text))
                    return undefined;
                if (/^inherit$/i.test(w.text))
                    return behind;
                const c = asNew(w, key, e, "background-color", colourOf(w.text, now.dark, now.colour.c), now.dark, now.colour.c, 0);
                return c && (c.a === 0 ? undefined : c);
            };
            const byBrowser = key.endsWith(" ") && elements[e].tag !== "a" && OWN_INK.has(elements[e].tag) && (!colour || /^revert$/i.test(colour.text));
            let base = byBrowser ? null : colour && /^revert$/i.test(colour.text) ? undefined : from(colour);
            if (base === null || base === undefined)
                mine(colour);
            if (e === 0 && !colour?.by.around && !solid(base) && has("background-color"))
                base = onto(base, from(won(key, e, "background-color", "around")));
            if (key.endsWith(" "))
                behind = base;
            // Only in the shape of the letters.
            if (clip && /\btext\b/i.test(clip.text))
                mine(clip);
            else {
                const under = out;
                /** What it lays down itself: its images blend with each other and with its colour, and not with what is behind it. */
                let own = base;
                const modes = has("background-blend-mode") ? won(key, e, "background-blend-mode") : null;
                const modeOf = modes && !WIDE_WORD.test(modes.text) ? listed(modes.text) : [];
                if (image && !WIDE_WORD.test(image.text)) {
                    const list = listed(image.text);
                    const [sizes, repeats, places] = ["background-size", "background-repeat", "background-position"].map((prop) => { const w = has(prop) ? won(key, e, prop) : null; return { w, list: w && !WIDE_WORD.test(w.text) ? listed(w.text) : [] }; });
                    let strips = 0;
                    for (let i = list.length - 1; i >= 0; i--) {
                        const text = list[i];
                        if (!text || /^none$/i.test(text))
                            continue;
                        work.spend(1 + toRead(text) / 5);
                        const size = sizes.list.length ? sizes.list[i % sizes.list.length] : "auto";
                        const repeats_ = repeats.list.length ? repeats.list[i % repeats.list.length] : "repeat";
                        if (pieces(size).some((t) => /^[-+]?(?:0*\.)?0+(?:\.0*)?(?:%|[a-z]+)?$/i.test(t) || Math.abs(measure(t, { font: now.font, width: 1280, height: 800, whole: null }) ?? 1) < 0.5)) {
                            mine(sizes.w);
                            if (kind === "in Firefox" && i === list.length - 1 && /^(?:repeat|round|space)(?:\s|$)/i.test(repeats_)) {
                                const before = stops;
                                const c = GRADIENT.test(text) ? gradient(text, now.dark, now.colour.c) : null;
                                stops = before;
                                if (!c || c.a === 1)
                                    own = undefined;
                            }
                            continue;
                        }
                        // Once it is not repeated, it is only as large as it says and only where it stands.
                        const box = boxOf(e, now.font);
                        const sizes_ = pieces(size);
                        /** How much of the box it covers, from side to side or from top to bottom. */
                        const covers = (axis) => {
                            const repeated = /^repeat-[xy]$/i.test(repeats_) ? (/x$/i.test(repeats_) ? axis === 0 : axis === 1) : !/^no-repeat$/i.test(pieces(repeats_)[axis] ?? pieces(repeats_)[0] ?? "");
                            const text = sizes_[axis] ?? (/^(?:cover|contain)$/i.test(sizes_[0] ?? "") ? sizes_[0] : "auto");
                            if (repeated || /^(?:auto|cover|contain)$/i.test(text))
                                return 1;
                            const whole = axis === 0 ? box.wide : box.high;
                            return Math.max(0, Math.min(1, (measure(text, { font: now.font, width: 1280, height: 800, whole }) ?? 0) / whole));
                        };
                        const placed = (places.list.length ? places.list[i % places.list.length] : "0% 0%");
                        /** What a small shift leaves of it, when it is as large as the box. */
                        const shifts = pieces(placed).map((t) => (/^[-+]?[\d.]+px$/i.test(t) ? Math.abs(Number.parseFloat(t)) : 0));
                        const area = [0, 1].reduce((all, axis) => { const n = covers(axis); return all * (n === 1 ? Math.max(0, 1 - (shifts[axis] ?? 0) / (axis === 0 ? box.wide : box.high)) : n); }, 1);
                        const small = area < COVERS;
                        const nudged = covers(0) === 1 && covers(1) === 1 && /^(?:(?:0|[-+]?[\d.]+px|0%|center|top|left|right|bottom|50%|100%)\s*){1,2}$/i.test(placed);
                        const off = !nudged && !/^(?:(?:0|0%|0px|center|top|left|right|bottom|50%|100%)\s*)*$/i.test(placed);
                        if (!/^(?:repeat|round|space)(?:\s+(?:repeat|round|space))?$/i.test(repeats_) && (small || (off && !/^cover$/i.test(size)))) {
                            mine([sizes.w, places.w, repeats.w].find((w) => w && !w.by.site) ?? null);
                            // Several small ones can cover it together.
                            if (off || (strips += area) < COVERS)
                                continue;
                        }
                        const c = GRADIENT.test(text) ? gradient(text, now.dark, now.colour.c) : null;
                        if (c === null)
                            mine(image, !GRADIENT.test(text));
                        const mode = modeOf.length ? modeOf[i % modeOf.length].toLowerCase() : "normal";
                        let top = c;
                        if (mode !== "normal" && own !== undefined && (!c || c.a > 0)) {
                            mine(modes);
                            top = c && own && solid(own) ? blend(mode, own, c) : null;
                        }
                        own = onto(top && top.a === 0 ? undefined : top, own);
                    }
                }
                out = onto(own, under);
            }
            // Firefox draws no shadow on a first line.
            const shadows = has("box-shadow") && !(kind === "first-line in Firefox" && key.endsWith(" first-line")) ? won(key, e, "box-shadow") : null;
            if (shadows && /inset/i.test(shadows.text)) {
                for (const one of listed(shadows.text).reverse()) {
                    work.spend(toRead(one));
                    const p = pieces(one);
                    if (!p.some((t) => /^inset$/i.test(t)))
                        continue;
                    const [x = 0, y = 0, blur = 0, spread = 0] = p.filter((t) => /^(?:[-+.\d]|(?:calc|min|max|clamp)\()/i.test(t)).map((t) => measure(t, { font: now.font, width: 1280, height: 800, whole: null }) ?? 0);
                    // How much of it lies in the middle of the box, between the shadows of its edges. Further out there is more.
                    // On a first line it is drawn around the letters of that line only.
                    const box = key === `${e} ` || !/ first-/.test(key) ? boxOf(e, now.font) : { ...boxOf(e, now.font), up: 0, left: 0, high: 1.2 * now.font, wide: boxOf(e, now.font).text };
                    const half = Math.min(box.high, box.wide) / 2;
                    const past = (d) => (blur > 0 ? normal(d / (blur / 2)) : d >= 0 ? 1 : 0);
                    const share = Math.max(1 - (past(half - spread) - past(spread - half)), past(spread + Math.abs(y) - box.high + box.up), past(spread + Math.abs(x) - box.wide + box.left));
                    if (share < 0.05)
                        continue;
                    const word = p.find((t) => !NOT_A_COLOUR.test(t));
                    const c = word ? colourOf(word, now.dark, now.colour.c) : now.colour.c;
                    if (c === null || c.a > 0) {
                        mine(shadows);
                        out = onto(c && { ...c, a: c.a * Math.min(1, share) }, out);
                    }
                }
            }
            const border = has("border-image") ? won(key, e, "border-image") : null;
            if (border && /\bfill\b/i.test(border.text)) {
                const source = pieces(border.text).find((t) => GRADIENT.test(t) || PICTURE.test(t));
                const c = source && GRADIENT.test(source) ? gradient(source, now.dark, now.colour.c) : null;
                mine(border, !source || !GRADIENT.test(source));
                out = onto(c, out);
            }
            return out;
        };
        let over = null;
        /** A layer that does not cover all of the element, or that moves: nobody can say what of the text is on it. */
        let loose = null;
        /** One that covers all of the part, so the text is on nothing else. */
        let laid = false;
        for (const e of path) {
            const key = `${e} `;
            const at = variablesAt(key, e, above);
            vars.set(key, at);
            above = at;
            state = step(key, e, state);
            let paint = ground(key, e, state, undefined);
            const line = piece && `${e} ${piece}`;
            const spot = e === path.at(-1);
            if (line && lists.has(line) && (piece === "first-line" || spot)) {
                vars.set(line, variablesAt(line, e, above));
                state = step(line, e, state);
                paint = ground(line, e, state, paint);
            }
            const alone = lists.get(key)?.has("display") ? won(key, e, "display") : null;
            if (alone && /^contents$/i.test(alone.text) && e !== 0) {
                paint = undefined;
                if (!alone.by.site)
                    blame.set(e, { by: alone.by, text: alone.text, picture: false });
            }
            if (spot) {
                over = spilt(e, state.font);
                if (over && kind === "past its background") {
                    paint = undefined;
                    if (!over.by.site)
                        blame.set(e, { by: over.by, text: over.text, picture: false });
                }
            }
            if (kind === "on its layers") {
                for (const layer of ["before", "after"]) {
                    const at = `${e} ${layer}`;
                    if (!lists.has(at))
                        continue;
                    vars.set(at, variablesAt(at, e, above));
                    const on = (prop) => { const w = won(at, e, prop); return w && !WIDE_WORD.test(w.text) ? w : null; };
                    const [place, z, seen] = [on("position"), on("z-index"), on("opacity")];
                    if (!/^(?:absolute|fixed)$/i.test(place?.text ?? "") || !(Number(z?.text) < 0) || Number(seen?.text ?? 1) < 0.1 || /^(?:none|contents)$/i.test(on("display")?.text ?? ""))
                        continue;
                    const all = (props, test) => props.every((prop) => test.test((on(prop) ?? on("inset"))?.text ?? ""));
                    const whole = [["left", "right", "width"], ["top", "bottom", "height"]].every(([from, to, size]) => all([from, to], /^(?:0[a-z%]*|-[\d.]+[a-z%]+)(?:\s|$)/i) || (all([from], /^0/) && /^(?:\d{3,}%)$/.test(on(size)?.text ?? "")));
                    const moved = ["transform", "scale", "translate", "clip-path"].map((prop) => [prop, on(prop)]).find(([prop, w]) => w && !movesNothing(prop, w.text))?.[1];
                    // Squeezed to nothing it draws nothing.
                    if (moved && /^scale[xy]?\(\s*0*\.?0*\s*[,)]|^0+(?:\s|$)/i.test(moved.text) && moved.by.prop !== "translate" && moved.by.prop !== "clip-path")
                        continue;
                    const own = ground(at, e, state, undefined);
                    if (own === undefined)
                        continue;
                    if (e !== path.at(-1) || !whole || moved || Number(seen?.text ?? 1) < 0.9)
                        loose ??= z;
                    else
                        laid = true;
                    paint = onto(own, paint);
                }
            }
            grounds.set(e, paint);
            colourIn.set(e, state.colour.c);
            colourBy.set(e, state.fill?.by ?? state.colour.by);
            const by = state.fill?.by ?? state.colour.by;
            const c = state.fill ? state.fill.c : state.colour.c;
            const value = { numbers: [], words: [], scales: [], text: c ? literal(c) : "" };
            // What nobody set comes from around the page, so that is not known.
            const set = state.fill || by || state.colour.browser;
            inks.set(e, set ? { prop: state.fill ? "-webkit-text-fill-color" : "color", value, line: by?.by.line ?? 0 } : state.dark ? { prop: "color", browser: null } : null);
            const mine = new Map();
            // Without a box of its own nothing that works on a box does anything.
            if (effects && !(alone && /^contents$/i.test(alone.text) && e !== 0)) {
                for (const prop of READS) {
                    if (PARTS[prop] || prop.startsWith("background") || prop === "color" || prop === "-webkit-text-fill-color")
                        continue;
                    const w = won(key, e, prop);
                    if (!w || /^(?:inherit|unset|initial|revert)$/i.test(w.text))
                        continue;
                    const plain = w.text === (w.by.value.text ?? "").trim();
                    const p = plain ? [] : pieces(w.text);
                    mine.set(prop, { value: plain ? w.by.value : { text: w.text, scales: [], words: p.map((t) => t.toLowerCase().replace(/\(.*$/s, "")), numbers: p.flatMap((t) => { const m = /^([-+]?[\d.]+(?:e[-+]?\d+)?)(%|[a-z]*)$/i.exec(t); return m ? [{ value: Number(m[1]), unit: m[2].toLowerCase() }] : []; }) }, specificity: 0, line: w.by.line });
                }
            }
            // What `:host` paints lies around the page's root, not in it.
            const root = e === 0 ? won(key, e, "background-color") : null;
            const back = root && /^(?:initial|unset|revert|transparent)$/i.test(root.text) ? (won(key, e, "background-color", "around") ?? root) : root;
            if (back)
                mine.set("background-color", { value: back.by.value, specificity: 0, line: back.by.line, around: back.by.around });
            looks[e] = mine;
            if (spot) {
                const { width, colour } = state.stroke;
                const wide = width && !/^initial$/i.test(width.text) ? ({ thin: 1, medium: 3, thick: 5 }[width.text.toLowerCase()] ?? measure(width.text, { font: state.font, width: 1280, height: 800, whole: null }) ?? 0) : 0;
                if (wide > 0)
                    stroke = { width: wide / state.font, colour: colour && !/^initial$/i.test(colour.text) ? colourOf(colour.text, state.dark, state.colour.c) : state.colour.c, by: width.by, text: width.by.value.text ?? "" };
            }
        }
        const spot = path.at(-1);
        /** Whether an outline this far inside a box lies over most of the text in it. */
        const crosses = (box, deep, wide) => {
            const d = Math.min(deep, box.high / 2);
            const [from, to] = [Math.max(0, box.high / 2 - 8), box.high / 2 + 8];
            const over = (a, b) => Math.max(0, Math.min(b, to) - Math.max(a, from));
            const [top, low] = [[d - wide, d], [box.high - d, box.high - d + wide]];
            return over(top[0], top[1]) + over(low[0], low[1]) - over(Math.max(top[0], low[0]), Math.min(top[1], low[1])) >= 0.5 * (to - from);
        };
        /** A line through the text, as thick as its letters are high. One of an element around it goes on in a piece of its line. */
        const struck = (() => {
            if (!lined)
                return null;
            const own = path.at(-1);
            for (const e of [...path].reverse()) {
                for (const key of [`${e} `, ...(piece && (piece === "first-line" || e === own) ? [`${e} ${piece}`] : [])]) {
                    const [line, thick, colour] = LINES.map((prop) => (lists.get(key)?.has(prop) || (key.endsWith(" ") && extra.get(e)?.has(prop)) ? won(key, e, prop) : null));
                    if (!line || !/line-through/i.test(line.text) || !thick || (measure(thick.text, { font: state.font, width: 1280, height: 800, whole: state.font }) ?? 0) < LINE_COVERS * state.font)
                        continue;
                    const c = colour && !WIDE_WORD.test(colour.text) && !/^currentcolor$/i.test(colour.text) ? colourOf(colour.text, state.dark, state.colour.c) : null;
                    if (!c || c.a >= 0.5)
                        return { by: thick.by, text: thick.by.value.text ?? "" };
                }
                const shown = lists.get(`${e} `)?.has("display") ? won(`${e} `, e, "display") : null;
                if (/^inline-|^(?:float|absolute)/i.test(shown?.text ?? "") || elements[e].tag === "button")
                    break;
            }
            return null;
        })();
        /** Its background is the colour of its text, whatever that is. */
        const alike = (() => {
            if (state.fill)
                return null;
            for (const e of [...path].reverse()) {
                if (kind === "past its background" && e === path.at(-1))
                    continue;
                if (grounds.get(e) === undefined)
                    continue;
                const w = won(`${e} `, e, "background-color");
                const picture = won(`${e} `, e, "background-image");
                const w_ = picture && !WIDE_WORD.test(picture.text) && !/^none$/i.test(picture.text) ? (onlyInk(picture.text) ? picture : null) : w && /^currentcolor$/i.test(w.text) ? w : null;
                return w_ && colourBy.get(e) === colourBy.get(path.at(-1)) ? w_ : null;
            }
            return null;
        })();
        /** What of the page itself has the last word on this, also when all it does is take back what was there. */
        const taken = (e, prop) => { const d = [...listOf(`${e} `, e, prop)].reverse().find((one) => one.when === true || on(one.when)); return d && !d.site ? { text: d.value.text ?? "", by: d } : null; };
        const outlined = (() => {
            // Of the elements around a part only those in what the site draws can lie over its text: the part itself is lifted.
            for (const e of path) {
                if (!elements[e].byHost || !lists.get(`${e} `)?.has("outline-offset"))
                    continue;
                const [width, style, colour, offset] = OUTLINE.map((prop) => won(`${e} `, e, prop));
                const px = (w, other) => (w ? ({ thin: 1, medium: 3, thick: 5 }[w.text.toLowerCase()] ?? measure(w.text, { font: 16, width: 1280, height: 800, whole: null }) ?? other) : other);
                if (!style || /^(?:none|hidden|initial|unset|revert|inherit)$/i.test(style.text) || px(width, 3) < WIDE_OUTLINE || !crosses(boxOf(e, 16), -px(offset, 0), px(width, 3)))
                    continue;
                const c = colour ? colourOf(/^(?:initial|unset|revert|auto)$/i.test(colour.text) ? "currentcolor" : colour.text, false, colourIn.get(e) ?? null) : BLACK;
                if (!c || c.a >= 0.5)
                    return { by: offset.by, text: offset.by.value.text ?? "" };
            }
            return null;
        })();
        return { looks, inks, grounds, blame, stroke, outlined, struck, alike, over, loose, laid: laid && !loose, stops: () => stops, taken, won: (e, prop) => won(`${e} `, e, prop), wonBy: (e, prop) => won(`${e} `, e, prop), spot, colourBy, state };
    };
    const base = { spots: [], effects: new Map(effects ? [...EFFECTS].map((p) => [p, new Set([true])]) : []) };
    /** What is wrong with these colours, as the other check says it. */
    const judged = (path, l, ink) => {
        const spot = path.at(-1);
        for (const veil of veils) {
            const way = { on: new Set(), looks: l.looks, dark: null, veil, known: { ink: (e) => (e === spot && ink ? ink : (l.inks.get(e) ?? null)), ground: (e) => l.grounds.get(e) } };
            const [found] = fadedIn(way, { elements, near, setting: [], styles: new Map(), unsure: new Map(), parts: [], hostPaints: false, ...base, spots: [spot] }, spec, undefined, written, filter, work);
            if (found)
                return found;
        }
        return null;
    };
    const backdrop = (path, l) => {
        let seen;
        for (const e of [...path].reverse()) {
            seen = onto(seen, l.grounds.get(e));
            if (seen === null)
                return { c: null, at: e };
            if (solid(seen))
                return { c: seen, at: e };
        }
        return { c: null, at: -1 };
    };
    /** What a part looks like at one moment, in one of the ways that its first line and its animations can make it. */
    const seenAt = (path, lists, on, s, kind, overs) => {
        const first = look(path, lists, on, s, kind, overs, 0);
        let wrong;
        let gone = 0;
        const spot = path.at(-1);
        // With a gradient behind the text it is only gone when that is so for each of its colours.
        for (let stop = 0; stop < first.stops(); stop++) {
            const l = stop === 0 ? first : look(path, lists, on, s, kind, overs, stop);
            let found;
            const f = judged(path, l);
            if (f) {
                found = { reason: f.reason.replace(/, in line \d+ of the CSS$/, ""), line: f.cssLine };
                const by = l.colourBy.get(spot)?.by;
                const behind = l.blame.get(backdrop(path, l).at) ?? path.map((e) => l.won(e, "background-color")).filter((w) => w && !w.by.site).map((w) => ({ by: w.by }))[0];
                // Nobody picked this colour of text, or the site did: what the page put behind it is what it can do something about.
                if ((!by || by.site) && behind && /the same colour as its background$/.test(found.reason))
                    found = { reason: `${behind.by.prop}: the same colour as the text on it`, line: behind.by.line };
            }
            if (!found && l.stroke) {
                const { width, colour, by, text } = l.stroke;
                if (width >= STROKE_CLOTS && (!colour || colour.a >= 0.5))
                    found = { reason: `${by.prop}: ${text}, so wide that the letters run together`, line: by.line };
                else if (width >= STROKE_COVERS && colour && colour.a >= 0.5 && judged(path, l, { prop: "color", value: { numbers: [], words: [], scales: [], text: literal(colour) }, line: by.line }))
                    found = { reason: `${by.prop}: ${text}, in the colour of the background`, line: by.line };
            }
            if (!found && l.outlined)
                found = { reason: `${says(l.outlined.by, l.outlined.text)}, which draws the outline over the text`, line: l.outlined.by.line };
            if (!found && l.struck)
                found = { reason: `${says(l.struck.by, l.struck.text)}, which draws the line over the text`, line: l.struck.by.line };
            if (!found && l.alike)
                found = { reason: `${says(l.alike.by, l.alike.text)}: the same colour as the text on it`, line: l.alike.by.line };
            if (!found && kind === "past its background" && l.over?.by.prop === "text-indent")
                found = { reason: `${says(l.over.by, l.over.text)}, which moves the text out of its box`, line: l.over.by.line };
            wrong ??= found;
            if (found)
                gone++;
        }
        const partly = wrong && gone < first.stops();
        if (partly)
            wrong = undefined;
        return { partly: partly === true, ...(wrong ? { wrong } : {}), looked: first };
    };
    /** What nobody can say here: the page changed colours that the site had picked into something that is not known. */
    const unsureOf = (path, l, before) => {
        const spot = path.at(-1);
        if (!elements[spot].byHost)
            return undefined;
        const at = l.colourBy.get(spot);
        const ink = l.state.fill ? l.state.fill.c : l.state.colour.c;
        if (at && !at.by.site && !ink && !/^revert$/i.test(at.text))
            return { reason: says(at.by, at.by.value.text ?? at.text), line: at.by.line };
        const [now, own] = [backdrop(path, l), backdrop(path, before)];
        // The blue that a browser gives links is no colour that anybody picked for this background.
        const back = l.state.colour.browser && !l.state.fill && ink && now.c && contrast(ink, now.c) < FAINT_LINK ? l.taken(spot, "color") : null;
        if (back)
            return { reason: `${says(back.by, back.text)}, which gives it the browser's own colour, hard to read on what is behind it`, line: back.by.line };
        if (now.c)
            return undefined;
        const sites = !at || at.by.site;
        if (now.at >= 0) {
            const by = l.blame.get(now.at);
            // A photo behind the text is for the author to judge, unless it takes the place of what the site had there.
            return by && (elements[now.at].byHost || !by.picture) ? { reason: says(by.by, by.text), line: by.by.line } : undefined;
        }
        if (!own.c || own.at < 0)
            return undefined;
        // Without a declaration of the page itself there it was a variable that the site's own one uses.
        const drawn = l.won(own.at, "background-color") ?? l.won(own.at, "background-image") ?? l.taken(own.at, "background-color") ?? l.taken(own.at, "background-image");
        const by = l.blame.get(own.at) ?? (drawn ? { by: drawn.by, text: drawn.by.value.text ?? "" } : undefined);
        return by && ink && (sites || contrast(over(ink, WHITE), WHITE) < SAME) ? { reason: `${says(by.by, by.text)}, with nothing behind the part that is known`, line: by.by.line } : undefined;
    };
    const played = (path, l, on, frames = css.frames) => {
        const out = { stays: [], passes: [] };
        if (moves.size === 0 && !starts)
            return out;
        const time = (text) => pieces(text).reduce((sum, word) => sum + (/m?s$|\)$/i.test(word) ? Math.max(0, measure(word, { font: 16, width: 1280, height: 800, whole: null }) ?? 0) : 0), 0);
        for (const e of path) {
            for (const { name, end, stays, goesOn, adrift } of moves.size === 0 || ["animation", "animation-name"].every((prop) => !l.won(e, prop)) ? [] : playsOf((prop) => l.won(e, prop)?.text, read)) {
                const all = frames.get(name);
                work.spend(1);
                if (!all || !moves.has(name))
                    continue;
                const moments = (list) => [false, true].filter((recent) => !recent || list.some((f) => f.unsure)).map((recent) => list.map((f) => ({ e, declarations: recent ? (f.unsure ?? f.declarations) : f.declarations, weight: IMPORTANT - 1 }))).filter((one) => one.some(({ declarations }) => [...declarations.keys()].some(counts)));
                if (goesOn)
                    out.passes.push(...all.flatMap((f) => moments([f])));
                const by = l.wonBy(e, "animation-name");
                if (adrift && by && !by.by.site && all.some((f) => moments([f]).length > 0))
                    out.adrift ??= { by: by.by, text: `the animation ${name}` };
                if (!stays)
                    continue;
                const { exact, beside } = framesAt(all, end);
                if (exact.length === 1)
                    out.stays.push(...(moments(exact[0])[0] ?? []));
                out.passes.push(...exact.slice(exact.length === 1 ? 1 : 0).flatMap(moments), ...(exact.length === 1 ? moments(exact[0]).slice(1) : []), ...beside.flatMap((f) => moments([f])));
            }
            if (starts && appearing.has(e) && SLIDES.reduce((sum, prop) => sum + time(l.won(e, prop)?.text ?? ""), 0) > LAST) {
                for (const { declarations, weight, when } of appearing.get(e))
                    if (when === true || on(when))
                        out.passes.push([{ e, declarations, weight }]);
            }
        }
        return out;
    };
    // Which conditions matter to a part: only those of what can win somewhere, up to where nothing behind it shows any more.
    const conditionsFor = (path) => {
        const found = new Map();
        for (const lists of [ours, theirs]) {
            const done = new Set();
            const above = new Map(path.map((e, i) => [e, path[i - 1] ?? -1]));
            const text = (e, t, prop) => {
                if (t.includes("--"))
                    for (const name of t.match(/--[\w-]+/g) ?? [])
                        visit(e, name);
                if (/light-dark\(|^\s*(?:initial|revert|revert-layer)\s*$/i.test(t) || t.search(SYSTEM_WORD) >= 0)
                    visit(e, "color-scheme");
                if (/currentcolor/i.test(t) && prop !== "color")
                    visit(e, "color");
            };
            const visit = (e, prop) => {
                const key = `${e} ${prop}`;
                if (e < 0 || done.has(key))
                    return;
                done.add(key);
                work.spend(0.5);
                const passes = INHERITED.has(prop) || prop.startsWith("--");
                let sure = false;
                for (const piece of PIECES) {
                    const list = lists.get(`${e} ${piece}`)?.get(prop) ?? [];
                    for (const d of list) {
                        const t = d.value.text ?? "";
                        if (d.when !== true)
                            found.set(idOf(d.when), d.when);
                        if (prop === "color-scheme" && /light/i.test(t) && /dark/i.test(t))
                            found.set(PREFERS, DARK);
                        text(e, t, prop);
                        if (!piece && d.when === true && !d.around)
                            sure = true;
                    }
                    if (list.some((d) => { const t = partsOf(prop, d.prop, d.value.text ?? ""); return WIDE_WORD.test(t) || /var\(|currentcolor/i.test(t); }))
                        sure = false;
                }
                if (passes && !sure)
                    visit(above.get(e) ?? -1, prop);
            };
            const spot = path.at(-1);
            for (const prop of ["color", "-webkit-text-fill-color", ...STROKE, "font-size"])
                visit(spot, prop);
            if (spilling)
                for (const prop of SPILLS)
                    visit(spot, prop);
            if (boxed)
                for (const prop of [...PADDING, "line-height", "display", "height"])
                    visit(spot, prop);
            if (layered)
                for (const e of path)
                    if (["before", "after"].some((piece) => lists.has(`${e} ${piece}`)))
                        for (const prop of [...BEHIND, "display", ...GROUND])
                            visit(e, prop);
            if (lined)
                for (const e of path)
                    for (const prop of LINES)
                        visit(e, prop);
            let open = true;
            for (const e of [...path].reverse()) {
                if (moves.size) {
                    for (const prop of PLAYS)
                        visit(e, prop);
                    const names = PLAYS.slice(0, 2).flatMap((prop) => (lists.get(`${e} `)?.get(prop) ?? []));
                    if (names.length)
                        for (const name of moves)
                            if (names.some((d) => /var\(/i.test(d.value.text ?? "") || d.value.text?.includes(name)))
                                for (const f of css.frames.get(name))
                                    for (const [prop, v] of f.unsure ?? f.declarations) {
                                        if (!counts(prop))
                                            continue;
                                        text(e, v.text ?? "", prop);
                                        for (const long of PARTS[prop] ?? [prop])
                                            visit(e, long);
                                    }
                }
                if (starts && appearing.has(e)) {
                    for (const prop of SLIDES)
                        visit(e, prop);
                    for (const { when, declarations } of appearing.get(e)) {
                        if (when !== true)
                            found.set(idOf(when), when);
                        for (const [prop, v] of declarations)
                            if (counts(prop)) {
                                text(e, v.text ?? "", prop);
                                for (const long of PARTS[prop] ?? [prop])
                                    visit(e, long);
                            }
                    }
                }
                if (elements[e].byHost)
                    for (const prop of OUTLINE)
                        visit(e, prop);
                if (effects)
                    for (const prop of READS)
                        if (!PARTS[prop])
                            visit(e, prop);
                if (!open)
                    continue;
                for (const prop of GROUND)
                    visit(e, prop);
                const list = lists.get(`${e} `)?.get("background-color") ?? [];
                const clips = lists.get(`${e} `)?.get("background-clip") ?? [];
                if (!effects && moves.size === 0 && !starts && list[0]?.when === true && list.every((d) => { const t = d.value.text ?? ""; return !/var\(/i.test(t) && solid(colourOf(partsOf("background-color", d.prop, t), false, null)); }) && !clips.some((d) => /text|var\(/i.test(d.value.text ?? "")))
                    open = false;
            }
        }
        return [...found.values()];
    };
    // Parts with the same around them are looked at once.
    const signs = new Map();
    const signOf = (e) => {
        if (e < 0)
            return "";
        let out = signs.get(e);
        if (out === undefined) {
            const el = elements[e];
            const mine = PIECES.map((piece) => [...(ours.get(`${e} ${piece}`) ?? [])].map(([prop, list]) => `${prop}:${list.map((d) => d.id).join()}`).join(" ")).join("|");
            const appears = (appearing.get(e) ?? []).map((a) => `${idOf(a.when)}:${numberOf(a.declarations)}`).join();
            out = read.mark(`${signOf(el.parent)}>${el.tag} ${el.byHost === true} ${el.slot !== undefined} ${mine} ${appears}`);
            work.spend(toRead(mine));
            work.keep(toKeep(out) + KEPT.inMap);
            signs.set(e, out);
        }
        return out;
    };
    const numbers = new Map();
    const numberOf = (of) => numbers.get(of) ?? numbers.set(of, numbers.size).get(of);
    const groups = new Map();
    for (const spot of spots)
        (groups.get(signOf(spot)) ?? groups.set(signOf(spot), []).get(signOf(spot))).push(spot);
    const findings = [];
    for (const [first, ...rest] of groups.values()) {
        const path = [];
        for (let e = first; e >= 0; e = elements[e].parent)
            path.unshift(e);
        // Nothing of the page's own says something about any of these.
        if (!path.some((e) => PIECES.some((piece) => [...(ours.get(`${e} ${piece}`)?.values() ?? [])].some((list) => list.some((d) => !d.site)))) &&
            !(usurped.size && path.some((e) => PLAYS.some((prop) => ours.get(`${e} `)?.has(prop)))))
            continue;
        const when = conditionsFor(path);
        work.spend(toAnswer(when));
        const asked = [...answersTo(when)];
        if (countAnswered(new Map(), asked) > MOST_SITUATIONS)
            return [tooMany(outline, spec)];
        const size = when.reduce((sum, c) => sum + sizeOf(c), 1);
        const variants = [""];
        if (path.some((e) => ours.has(`${e} first-line`)))
            variants.push("first-line");
        if (path.some((e) => ["-webkit-text-fill-color", ...STROKE].some((prop) => ours.get(`${e} first-line`)?.has(prop))))
            variants.push("first-line in Chromium");
        if (path.some((e) => ours.get(`${e} first-line`)?.has("box-shadow")))
            variants.push("first-line in Firefox");
        if (path.some((e) => ours.get(`${e} `)?.get("background-size")?.some((d) => !d.site && (d.prop === "background-size" || /\/|var\(/i.test(d.value.text ?? "")))))
            variants.push("in Firefox");
        if (ours.has(`${first} first-letter`))
            variants.push("first-letter");
        let wrong;
        let unsure;
        /** Only while a visitor points at it: then it is still there to press. */
        let passing;
        const seen = new Set();
        let situation = new Map();
        eachSituation(asked, (s) => { situation = s; }, () => {
            if (wrong)
                return;
            const goes = (situation.get(VISITOR) ?? "no") !== "no";
            work.spend(size / 5);
            const answers = new Map(when.map((c) => [idOf(c), holds(c, situation)]));
            const key = [...answers.values()].map(Number).join("");
            if (seen.has(key))
                return;
            work.keep(toKeep(key) + KEPT.inSet);
            seen.add(key);
            const on = (c) => answers.get(idOf(c)) ?? holds(c, situation);
            work.apart(() => {
                let before;
                const site = () => {
                    if (before)
                        return before;
                    before = seenAt(path, theirs, on, situation, "", []);
                    const { stays, passes } = before.wrong ? { stays: [], passes: [] } : played(path, before.looked, on, css.siteFrames);
                    for (const overs of [...(stays.length ? [stays] : []), ...passes.map((one) => [...stays, ...one])])
                        if (!before.wrong) {
                            const { wrong } = seenAt(path, theirs, on, situation, "", overs);
                            if (wrong)
                                before = { ...before, wrong };
                        }
                    return before;
                };
                const tryIt = (kind, overs) => {
                    const now = seenAt(path, ours, on, situation, kind, overs);
                    if (goes) {
                        if (now.wrong && !site().wrong)
                            passing ??= now.wrong;
                        return now.looked;
                    }
                    if (now.wrong && !site().wrong && now.looked.loose) {
                        unsure ??= { reason: `${now.wrong.reason}, in a layer behind the text`, line: now.wrong.line || now.looked.loose.by.line };
                        return now.looked;
                    }
                    if (now.wrong && !site().wrong) {
                        wrong = overs.length ? { reason: `${now.wrong.reason}, in an animation or a transition`, line: now.wrong.line } : situation.get(VISITED) === "yes" && now.wrong.line ? { ...now.wrong, reason: `${now.wrong.reason}, for visitors who were there before` } : now.wrong;
                        return null;
                    }
                    if (!unsure && !now.wrong) {
                        const by = now.partly && !site().partly && now.looked.blame.get(backdrop(path, now.looked).at);
                        unsure = by ? { reason: `${says(by.by, by.text)}, which is the colour of the text in one place`, line: by.by.line } : unsureOf(path, now.looked, site().looked);
                    }
                    return now.looked;
                };
                for (const piece of variants) {
                    const deep = !piece && layered && path.some((e) => ours.has(`${e} before`) || ours.has(`${e} after`));
                    const onLayers = deep ? tryIt("on its layers", []) : undefined;
                    if (onLayers === null)
                        return;
                    // On a layer that covers all of it the text is on nothing else.
                    const l = onLayers?.laid ? onLayers : tryIt(piece, []);
                    if (!l)
                        return;
                    if (piece)
                        continue;
                    if (l.over && !tryIt("past its background", []))
                        return;
                    const { stays, passes, adrift } = played(path, l, on);
                    if (stays.length && !tryIt("", stays))
                        return;
                    for (const one of passes)
                        if (!tryIt("", [...stays, ...one]))
                            return;
                    if (adrift)
                        unsure ??= { reason: `${adrift.text}, which can stop where none of its frames says what it looks like`, line: adrift.by.line };
                }
            });
        });
        const found = wrong ?? passing ?? unsure;
        if (!found)
            continue;
        const reason = `${found.reason}${found.line ? `, in line ${found.line} of the CSS` : ""}`;
        for (const e of [first, ...rest]) {
            const { line, column } = elements[e];
            findings.push({ ...(wrong ? {} : { code: passing ? "protected-slot-hover" : "protected-slot-unsure" }), reason, line, column, inHtml: true, element: e, cssLine: found.line });
        }
    }
    return findings;
}
//# sourceMappingURL=moments.js.map