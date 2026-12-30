// Zero-copy HTML allowlist tokenizer and regenerator.
//
// Security boundary:
// - Reads input into start/end/text tokens and *generates* output exclusively from allowlisted
//   elements and attributes. Text and attribute values are decoded and re-escaped, and every open
//   element is closed. No comment, doctype, raw-text element, `</template>`, or parser quirk can
//   survive in the output.
// - No JavaScript: `<script>`, `<style>`, `<template>`, `<form>`, `<input>`, `on*`, `hx-*`,
//   `data-hx-*`, `javascript:`, `vbscript:`, and `data:` links are always dropped and reported.
// - A page may hold three.js code in `<ap-scene>` when its spec turns scenes on. It is written as an attribute value,
//   which no browser runs; the scene runtime runs it in a sandboxed frame (`src/scene/frame`).
// - Interactivity comes solely from allowlisted behaviour attributes (`data-b-*`, or the
//   spec's own prefix). Dynamic platform data and live forms come solely from allowlisted slots.
import { detectUsedBundles, resolveBehaviourName, suggestBehaviour, } from "../behaviours/manifest.js";
import { suggestOption, unknownOptions } from "../behaviours/options.js";
import { decodeHTML, decodeHTMLAttribute } from "entities/decode";
import { createIssue, enMessage, formatIssues } from "../i18n/index.js";
import { checkScene } from "../scene/check.js";
import { behaviourContract, resolveSlotCardinality, SILENT_LOOP, slotNeedsItem, takesKind } from "../spec/index.js";
import { parseDisclosure } from "../standard/index.js";
import { addressForRule, isUnsafeScheme, isWeb, judgeMedia, readAddress } from "./address.js";
import { isOverBytes, sanitizeInlineStyle, sanitizeSvgValue } from "./css.js";
import { linkMismatch, withoutTrickCharacters } from "./deceptive.js";
import { checkStructure } from "./structure.js";
import { PART } from "./hidden.js";
import { addedElement, adder, isOverCopied, settle, tagsAndComments } from "./parsed.js";
import { droppedVideoSettings, parseVideoUrl } from "./video.js";
/** The one placeholder an author may write as a whole `href` where `links.itemHref` allows it. */
export const ITEM_HREF = "{url}";
const MAX_ERRORS = 50;
const MAX_WARNINGS = 30;
/** Elements that are as wide as their width attribute says, unless the CSS changes that. */
const WIDTH_FROM_ATTR = new Set(["img", "video", "iframe", "svg"]);
const MAX_ICONS_DEFAULT = 300;
const MAX_EXTERNAL_LINKS_DEFAULT = 10;
const MAX_TRACK_LEN = 16_000;
/** Characters of a label, unless its behaviour says how many (`maxLabel`), and of what a scene shows. */
export const MAX_LABEL = 120;
const MAX_SCENE_LABEL = 200;
const words = (s) => new Set(s.trim().split(/\s+/));
export const ALLOWED_HTML_ELEMENTS = [
    ...words(`
    a abbr address article aside audio b blockquote br button caption cite code col colgroup data dd del details dfn div dl dt em
    figcaption figure footer h1 h2 h3 h4 h5 h6 header hgroup hr i img ins kbd li main mark nav ol p picture pre q rp rt ruby s samp
    section small source span strong sub summary sup table tbody td tfoot th thead time tr u ul video wbr`),
];
export const ALLOWED_SVG_ELEMENTS = [
    ...words(`
    svg g path circle ellipse rect line polyline polygon text tspan defs lineargradient radialgradient
    stop clippath mask pattern title desc`),
];
const HTML_ELEMENTS = new Set(ALLOWED_HTML_ELEMENTS);
const SVG_ELEMENTS = new Set(ALLOWED_SVG_ELEMENTS);
const VOID_ELEMENTS = words("br col hr img source wbr");
const ANY_VOID_ELEMENTS = words("area base br col embed hr img input keygen link meta param source track wbr");
const RAW_TEXT_ELEMENTS = words("script style textarea title xmp iframe noembed noframes noscript plaintext template");
const BLOCKY_ELEMENTS = words(`
  address article aside blockquote br details dd div dl dt figcaption figure footer h1 h2 h3 h4 h5 h6
  header hgroup hr li main nav ol p pre section summary table td th tr ul`);
/** ARIA attributes whose value is read out: page text, redacted and reviewed like the rest. */
const ARIA_TEXT_ATTRS = words("aria-label aria-description aria-roledescription aria-valuetext aria-placeholder aria-braillelabel aria-brailleroledescription");
export const GLOBAL_ATTRS = words("class id lang dir title role tabindex hidden translate");
export const ELEMENT_ATTRS = {
    a: words("href hreflang"),
    button: words("type disabled"),
    img: words("src alt width height loading decoding sizes fetchpriority"),
    source: words("src srcset media type sizes"),
    audio: words("src controls preload loop"),
    video: words("src poster width height preload controls muted playsinline loop"),
    details: words("open name"),
    ol: words("start reversed type"),
    li: words("value"),
    td: words("colspan rowspan headers"),
    th: words("colspan rowspan headers scope abbr"),
    col: words("span"),
    colgroup: words("span"),
    time: words("datetime"),
    data: words("value"),
    del: words("datetime"),
    ins: words("datetime"),
    iframe: words("width height title"),
};
export const SVG_ATTRS = words(`
  viewbox fill stroke stroke-width stroke-linecap stroke-linejoin stroke-dasharray stroke-dashoffset
  stroke-miterlimit stroke-opacity fill-opacity fill-rule clip-rule opacity d cx cy r rx ry x y x1 y1
  x2 y2 dx dy width height points transform offset stop-color stop-opacity gradientunits gradienttransform
  spreadmethod fx fy fr preserveaspectratio text-anchor dominant-baseline font-size font-weight font-family
  font-style letter-spacing clip-path mask patternunits patterncontentunits patterntransform pathlength
  focusable maskunits maskcontentunits clippathunits vector-effect`);
const SILENT_IGNORED_ATTRS = words("xmlns xmlns:xlink version target rel referrerpolicy");
export const ID_RE = /^[A-Za-z][A-Za-z0-9_-]{0,127}$/;
const CLASS_RE = /^-?[A-Za-z_][A-Za-z0-9_-]{0,63}$/;
const ICON_NAME_RE = /^([a-z0-9]+(?:-[a-z0-9]+)*):([a-z0-9]+(?:-[a-z0-9]+)*)$/;
const ICON_SIZE_RE = /^\d{1,3}$|^\d{1,4}(\.\d{1,3})?(px|em|rem|%)$/;
/** SVG attributes that browsers read as CSS, where url() can lead somewhere. */
const SVG_PAINT_ATTRS = words("fill stroke clip-path mask");
// Any visible character of any language, but no markup, escapes, braces or invisible characters.
export const BEHAVIOUR_VALUE_RE = /^(?:(?![<>`\\{}])[\p{L}\p{M}\p{N}\p{P}\p{S}\s]){0,300}$/u;
const TRACK_VALUE_RE = /^[0-9,;\s]{1,16000}$/;
/** An address that leaves the site or runs something, anywhere in a behaviour's value. */
const ADDRESS_IN_VALUE_RE = /(?:^|[\s:;|,=("'])(?:https?:|(?:java|vb)script:|[\\/]{2})/i;
const SOURCE_TYPES = new Set(["image/webp", "image/jpeg", "image/png", "image/avif", "video/mp4", "video/webm", "audio/mpeg", "audio/ogg", "audio/wav", "audio/mp4"]);
/** rel on external links unless the host stamps its own: no endorsement, user content, no window.opener. */
const DEFAULT_EXTERNAL_REL = "nofollow ugc noopener";
/** Of an embedded video: what is kept, and what the site writes itself, also when it stands in the code that YouTube and Vimeo give people to copy. */
const PLAYER_ATTRS = words(`
  src title class id allow allowfullscreen webkitallowfullscreen mozallowfullscreen frameborder scrolling
  marginwidth marginheight loading referrerpolicy sandbox`);
// ---------- Entity decoding & escaping ----------
/** As a browser reads them. In an attribute a name without its semicolon only counts when no =, letter or digit follows. */
export function decodeEntities(s, inAttribute = false) {
    if (!s.includes("&"))
        return s;
    return inAttribute ? decodeHTMLAttribute(s) : decodeHTML(s);
}
export const escText = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const escAttr = (s) => escText(s).replace(/"/g, "&quot;");
const isLetter = (c) => !!c && /[A-Za-z]/.test(c);
const isSpace = (c) => c === " " || c === "\n" || c === "\t" || c === "\r" || c === "\f";
/** `codeTag` holds code, kept as written on its start token. `broken` gets what never ends and so swallows what follows. */
function tokenize(s, codeTag, broken) {
    const out = [];
    const n = s.length;
    let i = 0;
    const readName = (from) => {
        let j = from;
        while (j < n && !isSpace(s[j]) && s[j] !== "/" && s[j] !== ">")
            j++;
        return { name: s.slice(from, j).toLowerCase(), end: j };
    };
    while (i < n) {
        if (s[i] !== "<") {
            const j = s.indexOf("<", i);
            const end = j < 0 ? n : j;
            out.push({ t: "text", text: s.slice(i, end), pos: i });
            i = end;
            continue;
        }
        if (s.startsWith("<!--", i)) {
            const j = s.indexOf("-->", i + 4);
            if (j < 0)
                broken.push({ pos: i, what: "The comment <!-- has no -->" });
            i = j < 0 ? n : j + 3;
            continue;
        }
        if (s[i + 1] === "!" || s[i + 1] === "?") {
            const j = s.indexOf(">", i);
            i = j < 0 ? n : j + 1;
            continue;
        }
        if (s[i + 1] === "/" && isLetter(s[i + 2])) {
            const { name, end } = readName(i + 2);
            const j = s.indexOf(">", end);
            out.push({ t: "end", name, pos: i });
            i = j < 0 ? n : j + 1;
            continue;
        }
        if (!isLetter(s[i + 1])) {
            out.push({ t: "text", text: "<", pos: i });
            i++;
            continue;
        }
        const pos = i;
        const { name, end } = readName(i + 1);
        i = end;
        const attrs = [];
        let selfClosing = false;
        let ended = false;
        let quoteOpen = false;
        while (i < n) {
            while (i < n && (isSpace(s[i]) || (s[i] === "/" && s[i + 1] !== ">")))
                i++;
            if (i >= n)
                break;
            if (s[i] === ">") {
                ended = true;
                i++;
                break;
            }
            if (s[i] === "/" && s[i + 1] === ">") {
                ended = true;
                selfClosing = true;
                i += 2;
                break;
            }
            let j = i + 1;
            while (j < n && !isSpace(s[j]) && s[j] !== "/" && s[j] !== ">" && s[j] !== "=")
                j++;
            const attr = s.slice(i, j).toLowerCase();
            if (/["'<]/.test(attr))
                quoteOpen = true;
            i = j;
            while (i < n && isSpace(s[i]))
                i++;
            let value = "";
            if (s[i] === "=") {
                i++;
                while (i < n && isSpace(s[i]))
                    i++;
                const q = s[i];
                if (q === '"' || q === "'") {
                    const k = s.indexOf(q, i + 1);
                    value = s.slice(i + 1, k < 0 ? n : k);
                    i = k < 0 ? n : k + 1;
                }
                else {
                    let k = i;
                    while (k < n && !isSpace(s[k]) && s[k] !== ">")
                        k++;
                    value = s.slice(i, k);
                    i = k;
                }
            }
            attrs.push([attr, decodeEntities(value, true)]);
        }
        if (quoteOpen)
            broken.push({ pos, what: `A quote or > is missing in <${name}>` });
        else if (!ended)
            broken.push({ pos, what: `<${name}> has no >, or a quote in it is not closed` });
        const start = { t: "start", name, attrs, selfClosing, pos };
        out.push(start);
        if ((name === codeTag || RAW_TEXT_ELEMENTS.has(name)) && !selfClosing && name !== "title") {
            const m = new RegExp(`</${name}[\\s/>]`, "i").exec(s.slice(i));
            const close = m ? i + m.index : n;
            if (name === codeTag)
                start.raw = { text: s.slice(i, close), pos: i, closed: m !== null };
            out.push({ t: "end", name, pos: close });
            const gt = m ? s.indexOf(">", close) : -1;
            i = gt < 0 ? n : gt + 1;
        }
    }
    return out;
}
function posToLineCol(source) {
    const lineStarts = [0];
    for (let i = 0; i < source.length; i++) {
        if (source.charCodeAt(i) === 10)
            lineStarts.push(i + 1);
    }
    return (pos) => {
        let lo = 0;
        let hi = lineStarts.length - 1;
        while (lo < hi) {
            const mid = (lo + hi + 1) >> 1;
            if (lineStarts[mid] <= pos)
                lo = mid;
            else
                hi = mid - 1;
        }
        return { line: lo + 1, column: pos - lineStarts[lo] + 1 };
    };
}
function cleanClasses(raw, onBad) {
    const kept = [];
    for (const c of raw.split(/\s+/)) {
        if (!c)
            continue;
        if (CLASS_RE.test(c))
            kept.push(c);
        else
            onBad?.(c);
    }
    return kept.join(" ");
}
/** A link the host may decide about, or answer with: a whole http(s) address, an #anchor or a root-relative path. */
function isResolvable(href) {
    const address = readAddress(href);
    if (!address)
        return false;
    return address.outside ? address.full && isWeb(address.url) : /^[#/]/.test(href);
}
/** An author's `srcset`, each address in it checked by the host like the `src` of an <img>; one refusal refuses it all. */
function checkSrcset(raw, validate) {
    const written = [];
    const sources = [];
    const candidates = raw.split(",");
    for (const candidate of candidates) {
        const m = /^(\S+)(?:\s+(\d{1,5}w|\d{1,2}(?:\.\d{1,3})?x))?$/.exec(candidate.trim());
        if (!m)
            return { reason: "invalid srcset" };
        const res = validate(m[1]);
        if (!res.ok)
            return { reason: res.reason ?? "invalid image source" };
        // A space or comma in the host's address would start another, unchecked one.
        if (/[\s,]/.test(res.resolvedSrc))
            return { reason: "invalid srcset" };
        sources.push(res.resolvedSrc);
        // Of one address the site knows the other sizes. Who wrote a list chose them.
        if (res.srcset && candidates.length === 1)
            return { srcset: res.srcset, sources };
        written.push(m[2] ? `${res.resolvedSrc} ${m[2]}` : res.resolvedSrc);
    }
    return { srcset: written.join(", "), sources };
}
/** What a list draws for a number: digits or, when its style has letters, a word from three letters on (10867 is "pay"). */
function listNumber(n) {
    let word = "";
    for (let rest = n; rest > 0; rest = Math.floor((rest - 1) / 26))
        word = String.fromCharCode(97 + ((rest - 1) % 26)) + word;
    return word.length > 2 ? `${n} ${word}` : String(n);
}
const isSafeSvgAttrValue = (value) => !/javascript\s*:|vbscript\s*:|data\s*:|expression\s*\(/i.test(value);
const SVG_CASE_MAP = {
    viewbox: "viewBox",
    preserveaspectratio: "preserveAspectRatio",
    lineargradient: "linearGradient",
    radialgradient: "radialGradient",
    clippath: "clipPath",
    gradientunits: "gradientUnits",
    gradienttransform: "gradientTransform",
    spreadmethod: "spreadMethod",
    patternunits: "patternUnits",
    patterncontentunits: "patternContentUnits",
    patterntransform: "patternTransform",
    pathlength: "pathLength",
    maskunits: "maskUnits",
    maskcontentunits: "maskContentUnits",
    clippathunits: "clipPathUnits",
};
/** Strip classes, data-*, icons, and slot markers for RSS / llms.txt portable output. */
export function toPortableHtml(parts) {
    const html = parts
        .filter((p) => p.kind === "html")
        .map((p) => p.html)
        .join("");
    // Remove class, id, aria-*, data-*, and style attributes from allowlisted tags.
    return html
        .replace(/<([a-z][a-z0-9-]*)\b([^>]*)>/gi, (_m, tag, rawAttrs) => {
        const lower = tag.toLowerCase();
        if (lower === "svg" || SVG_ELEMENTS.has(lower) || lower === "iframe")
            return "";
        const keptAttrs = [];
        for (const am of rawAttrs.matchAll(/\s+([a-z0-9:-]+)(?:="([^"]*)")?/gi)) {
            const attr = am[1].toLowerCase();
            if (attr === "class" || attr === "id" || attr === "style" || attr.startsWith("data-") || attr.startsWith("aria-"))
                continue;
            keptAttrs.push(am[2] !== undefined ? ` ${attr}="${am[2]}"` : ` ${attr}`);
        }
        return `<${lower}${keptAttrs.join("")}>`;
    })
        .replace(/<\/(svg|g|path|circle|ellipse|rect|line|polyline|polygon|text|tspan|defs|lineargradient|radialgradient|stop|clippath|mask|pattern|title|desc|iframe)>/gi, "")
        .trim();
}
/** Sanitize author HTML according to the given `PageSpec`. */
export function sanitizeHtml(input, spec, options = {}) {
    const raw = input ?? "";
    const ctx = (options.context ?? {});
    const locAt = posToLineCol(raw);
    const transformText = options.transformText ?? ((t) => t);
    const errors = [];
    const warnings = [];
    let tooManyErrors = false;
    let tooManyWarnings = false;
    const pushErr = (pos, code, params) => {
        if (errors.length >= MAX_ERRORS) {
            if (!tooManyErrors) {
                tooManyErrors = true;
                errors.push(createIssue("html-too-many-errors", 1, 1, enMessage("html-too-many-errors", { max: MAX_ERRORS }), { max: MAX_ERRORS }));
            }
            return;
        }
        const { line, column } = locAt(pos);
        errors.push(createIssue(code, line, column, enMessage(code, params), params));
    };
    const pushWarn = (pos, code, params) => {
        if (warnings.length >= MAX_WARNINGS) {
            if (!tooManyWarnings) {
                tooManyWarnings = true;
                warnings.push(createIssue("html-too-many-warnings", 1, 1, enMessage("html-too-many-warnings", { max: MAX_WARNINGS }), { max: MAX_WARNINGS }));
            }
            return;
        }
        const { line, column } = locAt(pos);
        warnings.push(createIssue(code, line, column, enMessage(code, params), params));
    };
    if (isOverBytes(raw, spec.html.maxBytes)) {
        pushErr(0, "html-too-large", { max: spec.html.maxBytes });
        return {
            parts: [],
            html: "",
            errors: formatIssues(errors, options.formatter),
            warnings: [],
            slots: [],
            icons: [],
            links: [],
            videos: [],
            media: [],
            usedBehaviours: [],
            scenes: [],
            usedFonts: [],
            usedBundles: [],
            h1Count: 0,
            text: "",
            searchText: "",
            toc: [],
            outline: [],
            missingAnchors: [],
        };
    }
    let parts = [];
    let buf = "";
    const flush = () => {
        if (buf) {
            parts.push({ kind: "html", html: buf });
            buf = "";
        }
    };
    const slotCounts = new Map();
    const icons = [];
    const externalLinks = [];
    const externalLinkSeen = new Set();
    const anchorCounts = new Map();
    const videos = [];
    const mediaSet = new Set();
    const usedBehaviours = new Set();
    const usedFonts = new Set();
    const scenes = [];
    let behaviourCount = 0;
    let elementCount = 0;
    let h1Count = 0;
    const textChunks = [];
    const toc = [];
    // The page's own parts while a template slot collects its inner HTML.
    let openTemplate = null;
    const outline = [];
    /** Children written so far have this as their last sibling; -1 is the page's root. */
    const lastChild = new Map();
    const openElement = () => {
        for (let i = stack.length - 1; i >= 0; i--)
            if (stack[i].el !== undefined)
                return stack[i].el;
        return -1;
    };
    const add = adder(outline, lastChild);
    /** Every tag that is written gets its own place in the outline, in the same order, and so does every slot and icon. */
    const addToOutline = (pos, el, parent = openElement()) => add({ text: false, hidden: false, behaviour: false, ...el, ...locAt(pos) }, parent);
    /**
     * These parts as one closed piece. When a browser nests them in another way than they were written, so do their elements,
     * the last ones in the outline. `slot` is the one that they are the template of.
     */
    const inOnePiece = (list, slot = -1) => {
        const html = list.map((p, i) => (p.kind === "html" ? p.html : `<!--${i}-->`)).join("");
        const settled = settle(html, outline[outline[slot]?.parent ?? -1]?.tag);
        if (!settled)
            return list;
        const places = tagsAndComments(html);
        if (settled.lost || isOverCopied(settled.nodes, places.length))
            pushErr(0, "html-copied");
        const first = slot + 1;
        const before = outline.splice(first);
        for (const el of lastChild.keys())
            if (el >= slot)
                lastChild.delete(el);
        // What is in a slot has no tag or placeholder in this HTML. It moves along with its slot.
        const inSlot = [];
        for (const { parent } of before)
            inSlot.push(parent >= first && (before[parent - first].slot !== undefined || inSlot[parent - first]));
        const own = [...before.keys()].filter((i) => !inSlot[i]);
        const wrote = new Map(places.map((at, i) => [at, own[i]]));
        const was = (n) => wrote.get(settled.nodes[n]?.at ?? -1) ?? -1;
        const known = (n) => before[was(n)];
        const place = [];
        settled.nodes.forEach(({ parent }, n) => {
            const el = known(n);
            const at = add(el ?? addedElement(settled.nodes, n, known), parent < 0 ? slot : place[parent]);
            place.push(at);
            if (el?.slot === undefined)
                return;
            const old = was(n);
            const moved = at - (old + first);
            for (let i = old + 1; inSlot[i]; i++)
                outline.push({ ...before[i], parent: before[i].parent + moved, previous: before[i].previous < 0 ? -1 : before[i].previous + moved });
        });
        return settled.html.split(/<!--(\d+)-->/).flatMap((s, i) => (i % 2 ? [list[Number(s)]] : s ? [{ kind: "html", html: s }] : []));
    };
    /** Attributes as they are written out; of two with one name a browser keeps the first. */
    const asWritten = (attrs) => new Map([...attrs].reverse().map((a) => { const at = a.indexOf("="); return at < 0 ? [a, ""] : [a.slice(0, at), decodeEntities(a.slice(at + 2, -1), true)]; }));
    const stack = [];
    const inSvg = () => stack.some((e) => e.svg);
    // Skip counter for disallowed elements whose content should be dropped
    const skipStack = [];
    // Active generic/semantic slot tag capture
    let activeTagSlot = null;
    /** Whether a <summary> opened now is the one its <details> shows: the first directly inside it. */
    const firstSummary = () => {
        const parent = stack[stack.length - 1];
        if (parent?.tag !== "details" || parent.hasSummary)
            return false;
        parent.hasSummary = true;
        return true;
    };
    /** Names of the groups of <details> with one that is open: browsers close every other one with that name. */
    const openGroups = new Set();
    const staysOpen = (attrs) => {
        if (!attrs.includes("open"))
            return false;
        const group = asWritten(attrs).get("name");
        const first = !group || !openGroups.has(group);
        if (group)
            openGroups.add(group);
        return first;
    };
    /** The behaviours that can play a video in them. What one of the site's own does is not known here. */
    const players = [...(spec.enabledBehaviours.has("hover-swap") ? ["hover-swap"] : []), ...spec.customBehaviours.keys()].map((name) => `data-${spec.behaviourPrefix}-${name}`);
    /** Whether a behaviour on a video with these attributes, or around it, can play it. */
    const isPlayed = (attrs) => {
        const played = (names) => [...names].some((name) => players.includes(name));
        return played(asWritten(attrs).keys()) || stack.some(({ el }) => el !== undefined && played(outline[el]?.attributes?.keys() ?? [])) || (openTemplate !== null && players.some((name) => openTemplate.use.behaviours?.includes(` ${name}`)));
    };
    /** How the elements open right now hide what is written next, or null when it shows. */
    const hiddenBy = () => {
        for (let i = 0; i < stack.length; i++) {
            const entry = stack[i];
            if (entry.svg)
                return "an <svg> around it, where HTML does not show";
            if (entry.tag === "rp")
                return "an <rp> around it, which browsers never show";
            if (entry.hides === "hidden")
                return "a hidden element around it";
            // The summary of a closed <details> still shows.
            if (entry.hides === "details" && stack[i + 1]?.summary !== true)
                return "a closed <details> around it";
        }
        return null;
    };
    /** A protected slot is written here: no behaviour around it may put something else in its place. */
    const keepBehavioursOff = () => {
        for (const { replaced } of stack) {
            if (!replaced)
                continue;
            for (const { attr, paragraph } of replaced.attrs) {
                if (paragraph && !stack.includes(replaced.firstP))
                    continue;
                pushErr(replaced.pos, "protected-slot-replaced", { attr });
                replaced.without(attr);
                replaced.attrs = replaced.attrs.filter((a) => a.attr !== attr);
            }
        }
    };
    const idOk = (id) => ID_RE.test(id) && !spec.html.reservedIds?.test(id);
    const validateSlotAndPush = (slotName, def, attrs, id, classes, innerText, pos) => {
        if (openTemplate && !def.needsItem) {
            pushErr(pos, "slot-in-template", { name: slotName });
            return null;
        }
        if (!openTemplate && slotNeedsItem(def, ctx)) {
            pushErr(pos, "slot-needs-item", { name: slotName });
            return null;
        }
        if (def.protected) {
            const reason = Object.hasOwn(attrs, "hidden") ? "the hidden attribute" : hiddenBy();
            if (reason) {
                pushErr(pos, "protected-slot-hidden", { reason });
                // On a page that is live it stays when nothing else would show it: a visitor can still open a <details>.
                if (!options.skipCardinalityChecks || (def.fallback && def.fallback !== "none"))
                    return null;
            }
            keepBehavioursOff();
        }
        const validatedAttrs = {};
        if (def.attrs) {
            const parsed = def.attrs.safeParse(attrs);
            if (!parsed.success) {
                for (const issue of parsed.error.issues) {
                    pushErr(pos, "slot-attr-invalid", {
                        attr: issue.path.join(".") || "attrs",
                        name: slotName,
                        reason: issue.message,
                    });
                }
                return null;
            }
            for (const [k, v] of Object.entries(parsed.data)) {
                if (v !== undefined && v !== null)
                    validatedAttrs[k] = String(v);
            }
            for (const attr of Object.keys(attrs)) {
                if (!Object.hasOwn(validatedAttrs, attr))
                    pushWarn(pos, "slot-attr-unknown", { attr, name: slotName });
            }
        }
        else {
            Object.assign(validatedAttrs, attrs);
        }
        const { line, column } = locAt(pos);
        const isPart = spec.protectedSlotNames.has(slotName);
        const slotUse = {
            name: slotName,
            ...(id ? { id } : {}),
            ...(classes ? { classes } : {}),
            attrs: validatedAttrs,
            ...(innerText ? { innerText: transformText(innerText) } : {}),
            ...(isPart ? { protected: true } : {}),
            line,
            column,
        };
        addToOutline(pos, { tag: spec.slots[slotName]?.tag?.toLowerCase() ?? spec.slotTag, id, classes: classes?.split(" ") ?? [], slot: slotName, ...(isPart ? { attributes: new Map([[PART, slotName]]) } : {}) });
        flush();
        parts.push({ kind: "slot", slot: slotUse });
        if (!openTemplate)
            slotCounts.set(slotName, (slotCounts.get(slotName) ?? 0) + 1);
        return slotUse;
    };
    /** Reported once per place, and left out of the page. */
    const plain = (text, pos) => {
        const clean = withoutTrickCharacters(text);
        if (clean !== text)
            pushErr(pos, "text-trick-character", {});
        return clean;
    };
    /** Words that a visitor gets to see or takes along, though they are not text in the HTML: redacted and reviewed all the same. */
    const pageText = (text, pos, kind = "text") => {
        const clean = transformText(plain(text, pos));
        if (clean)
            textChunks.push(` ${kind === "phrases" ? clean.replace(/\|/g, " ") : clean} `);
        return clean;
    };
    const videoRule = spec.media.video;
    const fileRules = {
        image: spec.media.images,
        audio: spec.media.audio,
        video: videoRule?.validateSrc ? { validateSrc: (src, _ctx, use) => videoRule.validateSrc(src, ctx, use), max: videoRule.maxUploaded } : undefined,
        "scene file": spec.scenes?.files,
    };
    const fileCounts = { image: 0, audio: 0, video: 0, "scene file": 0 };
    /** A file the page loads, checked by the site's rule for its kind and counted once against that rule's maximum. */
    const checkFile = (kind, written, use) => {
        const rule = fileRules[kind];
        if (!rule)
            return { reason: `this site takes no ${kind} files` };
        const res = judgeMedia(rule, written, ctx, use);
        if (!res.ok)
            return { reason: res.reason };
        if (rule.max !== undefined && !mediaSet.has(res.resolvedSrc) && ++fileCounts[kind] > rule.max)
            return { max: rule.max };
        mediaSet.add(res.resolvedSrc);
        return res;
    };
    /** The same, reported when it is refused. */
    const takeFile = (kind, written, use, tag, pos) => {
        const file = checkFile(kind, written, use);
        if ("ok" in file)
            return file;
        if ("max" in file)
            pushErr(pos, "attr-media-limit", { kind, max: file.max });
        else
            pushErr(pos, "attr-media-invalid", { tag, reason: file.reason ?? `invalid ${kind} source` });
        return null;
    };
    const embeds = videoRule?.embeds;
    const parseEmbed = (src) => parseVideoUrl(src, { youtube: embeds?.youtube === true, vimeo: embeds?.vimeo === true });
    /** A YouTube or Vimeo video, counted against the site's maximum. */
    const takeEmbed = (video, written, pos, alsoLeftOut = []) => {
        const max = embeds?.max ?? 6;
        if (videos.length >= max) {
            pushErr(pos, "video-too-many", { max });
            return null;
        }
        videos.push(video);
        const leftOut = [...droppedVideoSettings(written, video), ...alsoLeftOut];
        if (leftOut.includes("autoplay"))
            pushWarn(pos, "video-autoplay");
        const settings = leftOut.filter((name) => name !== "autoplay").map((name) => name.slice(0, 40)).slice(0, 10);
        if (settings.length)
            pushWarn(pos, "video-settings", { settings: settings.join(", ") });
        return video;
    };
    /** A label, whole or cut with a warning. Null when it is longer than its behaviour allows (and reported). */
    const labelText = (attr, value, pos, max = MAX_LABEL, limit) => {
        if (limit !== undefined && value.length > limit) {
            pushErr(pos, "label-too-long", { attr, length: value.length, max: limit });
            return null;
        }
        if (limit !== undefined || value.length <= max)
            return value;
        pushWarn(pos, "label-cut", { attr, length: value.length, max });
        return value.slice(0, max);
    };
    /** An address that the page sends visitors to, judged as their browser reads it. Null when it is refused (and reported). */
    const takeLink = (written, pos, details) => {
        const href = written.trim();
        const refuse = (reason) => {
            pushErr(pos, "link-invalid", { href: href.slice(0, 200), reason });
            return null;
        };
        const address = readAddress(href);
        if (!address)
            return refuse("invalid URL");
        const { url } = address;
        if (isUnsafeScheme(url))
            return refuse("unsafe scheme");
        const web = address.outside && isWeb(url);
        if (web && (url.username || url.password))
            return refuse(`it opens ${url.hostname}, not the name before the @`);
        if (web && !address.full)
            return refuse(`it opens ${url.hostname}; write the whole address, starting with https://`);
        const answer = spec.links.resolve && isResolvable(href) ? spec.links.resolve(addressForRule(href), ctx, details) : undefined;
        if (answer) {
            if ("refuse" in answer)
                return refuse(answer.refuse);
            if (!isResolvable(answer.href))
                return refuse("the site's own address for it is not a valid link");
            return {
                href: addressForRule(answer.href),
                host: web ? url.hostname : undefined,
                rel: answer.rel,
                newTab: readAddress(answer.href)?.outside,
                attrs: answer.attrs,
                anchors: href.startsWith("#") ? [href] : (spec.links.requiredAnchors ?? []).filter((r) => r.rewriteTo?.(ctx) === answer.href).map((r) => r.href),
                answered: true,
            };
        }
        if (href.startsWith("#")) {
            const req = spec.links.requiredAnchors?.find((r) => r.href === href);
            const rewritten = req?.rewriteTo?.(ctx);
            if (!rewritten)
                return { href, anchors: [href] };
            const rel = req?.stampRel ? req.stampRel(ctx) : spec.links.stampExternalRel?.(ctx);
            return { href: rewritten, anchors: [href], rel, newTab: /^https?:\/\//i.test(rewritten) };
        }
        if (!address.outside) {
            if (!href.startsWith("/"))
                return refuse("invalid URL");
            return spec.links.allowRelativePaths ? { href } : refuse("relative paths are not allowed");
        }
        if (/^(?:mailto|tel):$/.test(url.protocol) && spec.links.contactLinks !== "allow") {
            pushErr(pos, "link-contact", { href: href.slice(0, 60), hint: spec.links.contactLinkHint ?? "" });
            return null;
        }
        if (url.protocol === "mailto:")
            return { href };
        if (url.protocol !== "https:" && (url.protocol !== "http:" || spec.links.httpsOnly !== false))
            return refuse("only https:// links are allowed");
        if (spec.links.policy === "allowlist") {
            const host = url.hostname;
            if (!(spec.links.allowedDomains ?? []).some((d) => host === d.toLowerCase() || host.endsWith(`.${d.toLowerCase()}`))) {
                pushErr(pos, "link-domain-not-allowed", { href });
                return null;
            }
        }
        if (!externalLinkSeen.has(url.href)) {
            const max = spec.links.maxExternal ?? MAX_EXTERNAL_LINKS_DEFAULT;
            if (externalLinkSeen.size >= max) {
                pushErr(pos, "link-too-many", { max });
                return null;
            }
            externalLinkSeen.add(url.href);
            externalLinks.push(url.href);
        }
        return { href: url.href, host: url.hostname, external: true, rel: spec.links.stampExternalRel?.(ctx) ?? DEFAULT_EXTERNAL_REL, newTab: true };
    };
    /** A behaviour's value, checked as the thing it is. Null when it is refused (and reported). */
    const behaviourValue = (kind, value, tag, pos, behaviour) => {
        if (kind === "text" || kind === "phrases")
            return pageText(value, pos, kind);
        if (kind === "link")
            return takeLink(value, pos, { attrs: {}, behaviour })?.href ?? null;
        if (kind !== "video")
            return takeFile(kind, value, { use: "behaviour", behaviour }, tag, pos)?.resolvedSrc ?? null;
        const video = parseEmbed(value);
        if (video)
            return takeEmbed(video, value, pos) && !embeds?.asLinks?.(ctx) ? video.embed : null;
        if (fileRules.video)
            return takeFile("video", value, { use: "behaviour", behaviour }, tag, pos)?.resolvedSrc ?? null;
        const players = [embeds?.youtube && "YouTube", embeds?.vimeo && "Vimeo"].filter(Boolean).join(" or ");
        pushErr(pos, "attr-media-invalid", { tag, reason: players ? `write the address of a ${players} video` : "this site takes no videos" });
        return null;
    };
    /** A value that no contract says anything about: what it does is not known here, so it may not hold an address. */
    const plainValue = (attr, value, pos) => {
        if (!ADDRESS_IN_VALUE_RE.test(value))
            return value;
        pushErr(pos, "behaviour-value-address", { attr });
        return null;
    };
    const behaviourAttrStart = `data-${spec.behaviourPrefix}-`;
    /** An option that a behaviour does nothing with, once per page. */
    const warnOption = (attr, option, { options = {}, holds = {} }, pos) => {
        const key = `${attr} ${option}`;
        if (optionsWarned.has(key))
            return;
        optionsWarned.add(key);
        const name = option.slice(0, 40);
        if (holds[""])
            return pushWarn(pos, "behaviour-option-typed", { attr, option: name });
        const names = Object.keys(options).filter(Boolean);
        if (!names.length)
            return pushWarn(pos, "behaviour-no-options", { attr, option: name });
        const nearest = suggestOption(option, names);
        pushWarn(pos, nearest ? "behaviour-option-nearest" : "behaviour-option-unknown", { attr, option: name, ...(nearest ? { nearest } : {}), options: names.join(", ") });
    };
    const optionsWarned = new Set();
    /**
     * One `data-*` attribute of the author's: the checked attribute to write, or null when it is dropped (and reported).
     * What it takes the place of goes in `replaced`.
     */
    const behaviourAttr = (attr, rawVal, { name: tag, pos }, replaced) => {
        const written = (val) => (val ? `${attr}="${escAttr(val)}"` : attr);
        if (!attr.startsWith(behaviourAttrStart)) {
            pushWarn(pos, "data-attribute-dropped", { attr, prefix: spec.behaviourPrefix });
            return null;
        }
        const rest = attr.slice(behaviourAttrStart.length);
        if (rest === "three") {
            pushErr(pos, spec.scenes ? "scene-tag" : "scene-not-enabled", { tag: spec.sceneTag, found: attr });
            return null;
        }
        if (spec.allowedChildAttrs.has(rest)) {
            if (rest === "track" && !TRACK_VALUE_RE.test(rawVal)) {
                pushErr(pos, "behaviour-value-invalid", { attr });
                return null;
            }
            if (spec.replacedParts.has(rest))
                replaced.push({ attr, paragraph: false });
            const kind = spec.childValues.get(rest);
            const label = spec.allowedLabelAttrs.has(rest) ? labelText(attr, rawVal, pos, MAX_LABEL, spec.labelLimits.get(rest)) : undefined;
            const val = label !== undefined ? label && pageText(label, pos) : kind && rawVal.trim() ? behaviourValue(kind, rawVal, tag, pos, rest) : plainValue(attr, rawVal, pos);
            return val === null ? null : `${attr}="${escAttr(val)}"`;
        }
        const canonical = spec.customBehaviours.has(rest) ? rest : resolveBehaviourName(rest);
        if (!canonical) {
            const suggestion = suggestBehaviour(rest, [...spec.enabledBehaviours]);
            pushWarn(pos, "behaviour-unknown", { attr, suggestion: suggestion ? ` Did you mean data-${spec.behaviourPrefix}-${suggestion}?` : "" });
            return null;
        }
        if (!spec.enabledBehaviours.has(canonical)) {
            pushWarn(pos, "behaviour-disabled", { name: canonical });
            return null;
        }
        if (behaviourCount >= spec.html.maxBehaviours) {
            pushErr(pos, "behaviour-limit", { max: spec.html.maxBehaviours });
            return null;
        }
        const customPattern = spec.customBehaviours.get(canonical)?.valuePattern;
        if ((rawVal && !BEHAVIOUR_VALUE_RE.test(rawVal)) || (customPattern && !customPattern.test(rawVal.trim()))) {
            pushErr(pos, "behaviour-value-invalid", { attr });
            return null;
        }
        const contract = behaviourContract(spec, canonical);
        const { holds = {}, replaces = [] } = contract;
        for (const option of unknownOptions(contract, rawVal))
            warnOption(attr, option, contract, pos);
        let val = rawVal;
        if (holds[""] && rawVal.trim())
            val = behaviourValue(holds[""], rawVal.trim(), tag, pos, canonical);
        else if (Object.keys(holds).some((k) => k.endsWith(":"))) {
            // Read as the runtime does: settings between semicolons, a name up to the first colon.
            val = rawVal
                .split(";")
                .map((setting) => {
                const colon = setting.indexOf(":") + 1;
                const kind = holds[setting.slice(0, colon).trim().toLowerCase()];
                if (!kind || !setting.slice(colon).trim())
                    return plainValue(attr, setting, pos) ?? "";
                const checked = behaviourValue(kind, setting.slice(colon).trim(), tag, pos, canonical);
                return checked === null ? "" : `${setting.slice(0, colon)} ${checked}`;
            })
                .join(";");
        }
        else
            val = plainValue(attr, rawVal, pos);
        if (val === null)
            return null;
        behaviourCount++;
        usedBehaviours.add(canonical);
        if (replaces.includes(""))
            replaced.push({ attr, paragraph: false });
        else if (replaces.includes("<p>"))
            replaced.push({ attr, paragraph: true });
        return written(val);
    };
    /** Start a template slot: what follows, up to its end tag, is collected as its template. */
    const beginTemplate = (tok, slotName, def, attrs, id, classes) => {
        const { name: tag, pos } = tok;
        // Behaviours on the slot's own tag (a filter, a carousel) go to the host's list element.
        const behaviours = Object.entries(attrs).filter(([k]) => k.startsWith(behaviourAttrStart));
        const rest = Object.fromEntries(Object.entries(attrs).filter(([k]) => !behaviours.some(([b]) => b === k)));
        const use = inSvg() ? null : validateSlotAndPush(slotName, def, rest, id, classes, undefined, pos);
        if (!use) {
            if (inSvg())
                pushErr(pos, "html-inside-svg", { tag });
            skipStack.push(tag);
            return;
        }
        const replaced = [];
        const written = new Map(behaviours.map(([k, v]) => [k, behaviourAttr(k, v, tok, replaced)]).filter((b) => b[1] !== null));
        const write = () => {
            if (written.size)
                use.behaviours = ` ${[...written.values()].join(" ")}`;
            else
                delete use.behaviours;
        };
        const without = (attr) => {
            written.delete(attr);
            write();
        };
        write();
        openTemplate = { use, outer: parts };
        parts = [];
        stack.push({ tag, el: outline.length - 1, outTag: tag, svg: false, template: true, ...(replaced.length ? { replaced: { pos, attrs: replaced, without } } : {}) });
        // The host draws the items of a protected list itself.
        if (def.protected)
            keepBehavioursOff();
    };
    const endTemplate = (slot) => {
        if (!openTemplate)
            return;
        flush();
        const { use, outer } = openTemplate;
        if (parts.some((p) => p.kind !== "html" || p.html.trim()))
            use.template = inOnePiece(parts, slot);
        parts = outer;
        openTemplate = null;
    };
    const closeTag = (entry) => {
        if (entry.template) {
            endTemplate(entry.el);
            return;
        }
        if (entry.link) {
            const wrong = linkMismatch(entry.link.text, entry.link.host);
            if (wrong)
                (wrong.certain ? pushErr : pushWarn)(entry.link.pos, "link-text-mismatch", { shown: wrong.shown, goesTo: wrong.goesTo });
        }
        if (entry.heading) {
            const headingText = transformText(entry.heading.text.replace(/\s+/g, " ").trim());
            if (headingText) {
                toc.push({
                    level: entry.heading.level,
                    ...(entry.heading.id ? { id: entry.heading.id } : {}),
                    text: headingText,
                });
            }
        }
        buf += `</${entry.outTag}>`;
    };
    /** An image, model or other file that a scene loads. */
    const sceneFile = (written, isFile) => {
        const kinds = [
            ["audio", /\.(?:mp3|ogg|wav|m4a)(?:[?#]|$)/i],
            ["video", /\.(?:mp4|webm|mov)(?:[?#]|$)/i],
            ["image", /\.(?:png|jpe?g|webp|avif|gif|svg)(?:[?#]|$)/i],
            ["scene file", /./],
        ];
        let reason;
        // The rule for its kind goes first and gives the reason; an address without an extension may be any of them.
        for (const [kind] of kinds.sort((a, b) => Number(b[1].test(written)) - Number(a[1].test(written)))) {
            if (!fileRules[kind])
                continue;
            const file = checkFile(kind, written, { use: "scene" });
            if ("ok" in file)
                return { url: file.resolvedSrc };
            if ("max" in file)
                return { reason: `too many ${kind} files, at most ${file.max}` };
            reason ??= file.reason ?? "not one of this site's files";
        }
        return isFile && reason ? { reason } : null;
    };
    /** `<ap-scene>`: its checked code goes into an attribute, for the runtime to run in a sandboxed frame. */
    const writeScene = (tok) => {
        const tag = tok.name;
        if (!spec.scenes)
            return pushErr(tok.pos, "scene-not-enabled", { tag, found: `<${tag}>` });
        if (inSvg())
            return pushErr(tok.pos, "html-inside-svg", { tag });
        if (openTemplate)
            return pushErr(tok.pos, "scene-in-template", { tag });
        if (!tok.raw?.closed)
            return pushErr(tok.pos, "scene-unclosed", { tag });
        if (scenes.length >= spec.scenes.max)
            return pushErr(tok.pos, "scene-too-many", { max: spec.scenes.max });
        if (++elementCount > spec.html.maxElements)
            return pushErr(tok.pos, "html-too-many-elements", { max: spec.html.maxElements });
        let label = "";
        let poster = "";
        let track;
        let id;
        let cls = "";
        for (const [attr, value] of tok.attrs) {
            if (attr === "label")
                label = transformText(labelText(attr, value.trim(), tok.pos, MAX_SCENE_LABEL) ?? "");
            else if (attr === "class")
                cls = cleanClasses(value, (bad) => pushWarn(tok.pos, "attr-class-invalid", { value: bad }));
            else if (attr === "id" || attr === "track") {
                if (!idOk(value))
                    pushErr(tok.pos, "attr-id-invalid", { value });
                else if (attr === "id")
                    id = value;
                else
                    track = value;
            }
            else if (attr === "poster") {
                poster = takeFile("image", value, { use: "poster" }, tag, tok.pos)?.resolvedSrc ?? "";
            }
            else if (/^on[a-z]+$/.test(attr))
                pushErr(tok.pos, "attr-event-handler", { attr, tag });
            else
                pushErr(tok.pos, "attr-not-allowed", { attr, tag });
        }
        if (!label)
            pushErr(tok.pos, "scene-label", { tag });
        const { text: code, pos: codePos } = tok.raw;
        if (!code.trim())
            return pushErr(tok.pos, "scene-empty", { tag });
        if (code.length > spec.scenes.maxCode)
            return pushErr(tok.pos, "scene-too-long", { max: spec.scenes.maxCode });
        const checked = checkScene(code, { resolveFile: sceneFile, transformText, maxFiles: spec.scenes.maxFiles });
        for (const e of checked.errors)
            pushErr(codePos + e.at, e.code, e.params);
        for (const w of checked.warnings)
            pushWarn(codePos + w.at, w.code, w.params);
        if (checked.errors.length || !label)
            return;
        textChunks.push(` ${label} `, ...checked.texts.map((t) => ` ${t} `));
        const { line, column } = locAt(tok.pos);
        scenes.push({ code, label, ...(id ? { id } : {}), modules: checked.modules, files: checked.files.map(([, url]) => url), line, column });
        const el = addToOutline(tok.pos, { tag: "div", ...(id ? { id } : {}), classes: cls ? cls.split(" ") : [], behaviour: true });
        if (poster)
            addToOutline(tok.pos, { tag: "img", classes: [] }, el);
        const payload = { code: checked.code, modules: checked.modules, files: checked.files, colors: checked.colors, label, ...(track ? { track } : {}) };
        buf +=
            `<div${id ? ` id="${escAttr(id)}"` : ""}${cls ? ` class="${escAttr(cls)}"` : ""} role="img" aria-label="${escAttr(label)}" data-${spec.behaviourPrefix}-three="${escAttr(JSON.stringify(payload))}">` +
                `${poster ? `<img src="${escAttr(poster)}" alt="${escAttr(label)}" loading="lazy" data-scene-poster>` : ""}</div>`;
    };
    const brokenTags = [];
    const tokens = tokenize(raw, spec.sceneTag, brokenTags);
    // `<x-slot …>` or `<x-icon …>` without its end tag stands for itself, like <img>: it must not swallow the rest of the page.
    // A template slot is left alone: it ends with the element around it.
    const endsAhead = new Map();
    for (let i = tokens.length - 1; i >= 0; i--) {
        const tok = tokens[i];
        if (tok.t === "text" || !(tok.name === spec.iconTag || tok.name === spec.slotTag || spec.slotTagToName.has(tok.name)))
            continue;
        const ends = endsAhead.get(tok.name) ?? 0;
        if (tok.t === "end")
            endsAhead.set(tok.name, ends + 1);
        else if (!tok.selfClosing && ends > 0)
            endsAhead.set(tok.name, ends - 1);
        else if (!tok.selfClosing) {
            const name = spec.slotTagToName.get(tok.name) ?? tok.attrs.find(([k]) => k === "name")?.[1].trim();
            if (tok.name !== spec.iconTag && name !== undefined && spec.slots[name]?.template)
                continue;
            tok.selfClosing = true;
            pushWarn(tok.pos, "slot-unclosed", { tag: tok.name });
        }
    }
    // For the author, so not each time the page is served.
    const missingAnchors = [];
    const missingAt = [];
    /** Where the host's own rule had no answer for a link. It is asked once per link, so it can count them. */
    const unanswered = new Set();
    if (!options.skipCardinalityChecks) {
        for (const { pos, what } of brokenTags)
            pushWarn(pos, "html-broken-tag", { what });
        const { findings, ids, anchors } = checkStructure(tokens, {
            isHostTag: (tag) => tag === spec.iconTag || tag === spec.slotTag || tag === spec.sceneTag || spec.slotTagToName.has(tag),
            iconTag: spec.iconTag,
            behaviourAttrStart,
            lineOf: (pos) => locAt(pos).line,
        });
        for (const { pos, code, params } of findings)
            pushWarn(pos, code, params);
        for (const { id, pos } of anchors) {
            if (ids.has(id) || spec.links.requiredAnchors?.some((a) => a.href === `#${id}`))
                continue;
            missingAnchors.push({ id, ...locAt(pos) });
            missingAt.push(pos);
        }
    }
    for (const tok of tokens) {
        // 1. Inside a disallowed element skip region
        if (skipStack.length > 0) {
            if (tok.t === "start" && !tok.selfClosing && !ANY_VOID_ELEMENTS.has(tok.name)) {
                if (tok.name === skipStack[skipStack.length - 1])
                    skipStack.push(tok.name);
            }
            else if (tok.t === "end") {
                if (tok.name === skipStack[skipStack.length - 1])
                    skipStack.pop();
            }
            continue;
        }
        // 2. Inside a generic or semantic slot tag (e.g. `<shop-product>...</shop-product>`)
        if (activeTagSlot) {
            if (tok.t === "text") {
                activeTagSlot.innerChunks.push(plain(decodeEntities(tok.text), tok.pos));
            }
            else if (tok.t === "end" && tok.name === activeTagSlot.tag) {
                const def = spec.slots[activeTagSlot.slotName];
                const inner = activeTagSlot.innerChunks.join("").trim() || undefined;
                validateSlotAndPush(activeTagSlot.slotName, def, activeTagSlot.attrs, activeTagSlot.id, activeTagSlot.classes, inner, activeTagSlot.pos);
                activeTagSlot = null;
            }
            continue;
        }
        // 3. Plain text
        if (tok.t === "text") {
            const decoded = transformText(plain(decodeEntities(tok.text), tok.pos));
            if (decoded) {
                const top = stack[stack.length - 1];
                if (!top?.svg)
                    textChunks.push(decoded);
                for (let k = stack.length - 1; k >= 0; k--) {
                    if (stack[k].heading) {
                        stack[k].heading.text += decoded;
                        break;
                    }
                }
                for (const entry of stack)
                    if (entry.link)
                        entry.link.text += decoded;
                buf += escText(decoded);
                if (decoded.trim()) {
                    const shown = decoded.replace(/\s+/g, " ");
                    // Chinese, Japanese and Korean characters are as wide as they are high; most others about half.
                    const long = (shown.length + (shown.match(/[\u1100-\u11ff\u2e80-\ud7af\uf900-\ufaff\uff00-\uffef]/g)?.length ?? 0)) / 2;
                    const el = outline[openElement()];
                    if (el)
                        [el.text, el.textLength] = [true, (el.textLength ?? 0) + long];
                }
                const pre = stack.find((e) => e.tag === "pre" && e.el !== undefined);
                if (pre) {
                    const [first = "", ...rest] = decoded.split("\n");
                    const lines = [(pre.preLine ?? 0) + first.length, ...rest.map((l) => l.length)];
                    pre.preLine = lines[lines.length - 1];
                    outline[pre.el].longestLine = Math.max(outline[pre.el].longestLine ?? 0, ...lines);
                }
            }
            continue;
        }
        // 4. End tag
        if (tok.t === "end") {
            let idx = -1;
            for (let k = stack.length - 1; k >= 0; k--) {
                if (stack[k].tag === tok.name) {
                    idx = k;
                    break;
                }
            }
            if (idx >= 0) {
                while (stack.length > idx) {
                    const popped = stack.pop();
                    closeTag(popped);
                }
            }
            continue;
        }
        // 5. Start tag. Of two attributes with one name a browser keeps the first.
        const tag = tok.name;
        const names = new Set();
        tok.attrs = tok.attrs.filter(([name]) => !names.has(name) && names.add(name));
        // The words in a behaviour's value are cleaned where they are read.
        for (const attr of tok.attrs)
            if (!attr[0].startsWith("data-"))
                attr[1] = plain(attr[1], tok.pos);
        // 5a. Icon tag (`<ap-icon>`, or the spec's own `iconTag`)
        if (tag === spec.iconTag) {
            const attrMap = new Map(tok.attrs);
            const rawName = (attrMap.get("name") ?? "").trim();
            const m = ICON_NAME_RE.exec(rawName);
            if (!m) {
                pushErr(tok.pos, "icon-invalid", { name: rawName });
            }
            else if (icons.length >= (spec.icons.maxIcons ?? MAX_ICONS_DEFAULT)) {
                pushErr(tok.pos, "icon-too-many", { max: spec.icons.maxIcons ?? MAX_ICONS_DEFAULT });
            }
            else {
                const set = m[1];
                const iconName = m[2];
                if (spec.icons.allowedSets && !spec.icons.allowedSets.has(set)) {
                    pushErr(tok.pos, "icon-set-not-allowed", { set });
                }
                else if (spec.icons.hasIcon && !spec.icons.hasIcon(set, iconName)) {
                    pushErr(tok.pos, "icon-unknown", { name: rawName });
                }
                else {
                    const rawSize = attrMap.get("size")?.trim();
                    if (rawSize !== undefined && rawSize !== "" && !ICON_SIZE_RE.test(rawSize)) {
                        pushErr(tok.pos, "icon-size-invalid", { size: rawSize.slice(0, 20) });
                    }
                    const size = rawSize && ICON_SIZE_RE.test(rawSize) ? rawSize : undefined;
                    const rawLabel = attrMap.get("label");
                    const label = rawLabel ? transformText(labelText("label", rawLabel, tok.pos) ?? "") : undefined;
                    const classes = attrMap.get("class") ? cleanClasses(attrMap.get("class")) : undefined;
                    if (label)
                        textChunks.push(label);
                    const { line, column } = locAt(tok.pos);
                    const iconUse = {
                        set,
                        name: iconName,
                        ...(size ? { size } : {}),
                        ...(label ? { label } : {}),
                        ...(classes ? { classes } : {}),
                        line,
                        column,
                    };
                    flush();
                    addToOutline(tok.pos, { tag: "svg", classes: ["ap-icon", ...(classes?.split(" ") ?? [])] });
                    parts.push({ kind: "icon", icon: iconUse });
                    icons.push(iconUse);
                }
            }
            if (!tok.selfClosing && !VOID_ELEMENTS.has(tag))
                skipStack.push(tag);
            continue;
        }
        if (tag === spec.sceneTag) {
            writeScene(tok);
            if (!tok.selfClosing)
                skipStack.push(tag);
            continue;
        }
        // 5b. Generic slot tag (`<ap-slot name="...">`, or the spec's own `slotTag`)
        if (tag === spec.slotTag) {
            const attrsObj = {};
            let id;
            let classes;
            let slotName = "";
            for (const [k, v] of tok.attrs) {
                if (k === "name")
                    slotName = v.trim();
                else if (k === "id" && idOk(v))
                    id = v;
                else if (k === "class")
                    classes = cleanClasses(v) || undefined;
                else
                    attrsObj[k] = v;
            }
            const def = spec.slots[slotName];
            if (!slotName || !def) {
                pushErr(tok.pos, "slot-unknown", { name: slotName || "(missing)" });
                if (!tok.selfClosing)
                    skipStack.push(tag);
                continue;
            }
            if (tok.selfClosing) {
                validateSlotAndPush(slotName, def, attrsObj, id, classes, undefined, tok.pos);
            }
            else if (def.template) {
                beginTemplate(tok, slotName, def, attrsObj, id, classes);
            }
            else {
                activeTagSlot = { tag, slotName, id, classes, attrs: attrsObj, innerChunks: [], pos: tok.pos };
            }
            continue;
        }
        // 5c. Semantic custom slot tag (e.g. `<shop-product>`)
        const semanticSlotName = spec.slotTagToName.get(tag);
        if (semanticSlotName) {
            const def = spec.slots[semanticSlotName];
            const attrsObj = {};
            let id;
            let classes;
            for (const [k, v] of tok.attrs) {
                if (k === "id" && idOk(v))
                    id = v;
                else if (k === "class")
                    classes = cleanClasses(v) || undefined;
                else
                    attrsObj[k] = v;
            }
            if (tok.selfClosing || VOID_ELEMENTS.has(tag)) {
                validateSlotAndPush(semanticSlotName, def, attrsObj, id, classes, undefined, tok.pos);
            }
            else if (def.template) {
                beginTemplate(tok, semanticSlotName, def, attrsObj, id, classes);
            }
            else {
                activeTagSlot = { tag, slotName: semanticSlotName, id, classes, attrs: attrsObj, innerChunks: [], pos: tok.pos };
            }
            continue;
        }
        // 5d. Special case: `<iframe>` only for allowed YouTube/Vimeo video embeds
        if (tag === "iframe") {
            const attrMap = new Map(tok.attrs);
            const src = attrMap.get("src") ?? "";
            const video = parseEmbed(src);
            if (!video)
                pushErr(tok.pos, "video-not-allowed");
            const leftOut = [];
            for (const [attr, value] of tok.attrs) {
                if (/^on[a-z]+$/.test(attr))
                    pushErr(tok.pos, "attr-event-handler", { attr, tag });
                else if (attr === "srcdoc")
                    pushErr(tok.pos, "attr-not-allowed", { attr, tag });
                else if (attr === "width" || attr === "height" ? !/^\d{1,4}$/.test(value) : !PLAYER_ATTRS.has(attr))
                    leftOut.push(attr);
            }
            if (!video || !takeEmbed(video, src, tok.pos, leftOut)) {
                if (!tok.selfClosing)
                    skipStack.push("iframe");
                continue;
            }
            const rawTitle = attrMap.get("title")?.trim();
            if (!rawTitle && embeds?.warnMissingTitle !== false)
                pushWarn(tok.pos, "video-title");
            if (embeds?.asLinks?.(ctx)) {
                const label = transformText((rawTitle || "Video").slice(0, 140));
                const extra = attrMap.get("class") ? cleanClasses(attrMap.get("class")) : "";
                const rel = spec.links.stampExternalRel?.(ctx) ?? DEFAULT_EXTERNAL_REL;
                const cls = `${embeds.linkClass ?? "video-link"}${extra ? ` ${extra}` : ""}`;
                addToOutline(tok.pos, { tag: "a", classes: cls.split(" ") });
                buf += `<a class="${escAttr(cls)}" href="${escAttr(video.watch)}" rel="${escAttr(rel)}">▶ ${escText(label)}</a>`;
                textChunks.push(` ${label} `);
                if (!tok.selfClosing)
                    skipStack.push("iframe");
                continue;
            }
            const outAttrs = [
                `src="${escAttr(video.embed)}"`,
                `loading="lazy"`,
                `referrerpolicy="strict-origin-when-cross-origin"`,
                `sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-presentation"`,
                `allow="fullscreen; encrypted-media; picture-in-picture"`,
                `allowfullscreen`,
            ];
            const title = attrMap.get("title");
            if (title) {
                const cleanTitle = transformText(title.slice(0, 140));
                outAttrs.push(`title="${escAttr(cleanTitle)}"`);
                textChunks.push(cleanTitle);
            }
            const cls = attrMap.get("class") ? cleanClasses(attrMap.get("class")) : "";
            if (cls)
                outAttrs.push(`class="${escAttr(cls)}"`);
            const id = attrMap.get("id");
            if (id && idOk(id))
                outAttrs.push(`id="${escAttr(id)}"`);
            for (const dim of ["width", "height"]) {
                const v = attrMap.get(dim);
                if (v && /^\d{1,4}$/.test(v))
                    outAttrs.push(`${dim}="${v}"`);
            }
            addToOutline(tok.pos, { tag: "iframe", ...(id && idOk(id) ? { id } : {}), classes: cls ? cls.split(" ") : [], attributes: asWritten(outAttrs), ...(Number(attrMap.get("width")) > 0 ? { width: Number(attrMap.get("width")) } : {}) });
            buf += `<iframe ${outAttrs.join(" ")}></iframe>`;
            if (!tok.selfClosing)
                skipStack.push("iframe");
            continue;
        }
        // 5e. Context check: SVG vs HTML elements
        const currentlyInSvg = inSvg();
        if (tag === "svg") {
            if (currentlyInSvg) {
                pushErr(tok.pos, "element-not-allowed", { tag });
                if (!tok.selfClosing)
                    skipStack.push(tag);
                continue;
            }
        }
        else if (currentlyInSvg) {
            if (!SVG_ELEMENTS.has(tag)) {
                pushErr(tok.pos, HTML_ELEMENTS.has(tag) ? "html-inside-svg" : "element-not-allowed", { tag });
                if (!tok.selfClosing && !ANY_VOID_ELEMENTS.has(tag))
                    skipStack.push(tag);
                continue;
            }
        }
        else {
            if (spec.scenes && (tag === "script" || tag === "canvas")) {
                pushErr(tok.pos, "scene-tag", { tag: spec.sceneTag, found: `<${tag}>` });
                if (!tok.selfClosing)
                    skipStack.push(tag);
                continue;
            }
            if (!HTML_ELEMENTS.has(tag)) {
                pushErr(tok.pos, SVG_ELEMENTS.has(tag) ? "svg-outside-svg" : "element-not-allowed", { tag });
                if (!tok.selfClosing && !ANY_VOID_ELEMENTS.has(tag))
                    skipStack.push(tag);
                continue;
            }
        }
        // Enforce element & depth limits
        elementCount++;
        if (elementCount > spec.html.maxElements) {
            pushErr(tok.pos, "html-too-many-elements", { max: spec.html.maxElements });
            if (!tok.selfClosing && !ANY_VOID_ELEMENTS.has(tag))
                skipStack.push(tag);
            continue;
        }
        if (stack.length >= spec.html.maxDepth) {
            pushErr(tok.pos, "html-too-deep", { max: spec.html.maxDepth });
            if (!tok.selfClosing && !ANY_VOID_ELEMENTS.has(tag))
                skipStack.push(tag);
            continue;
        }
        // Audio/video element gating
        if (tag === "audio" && !spec.media.audio) {
            pushErr(tok.pos, "element-not-allowed", { tag });
            if (!tok.selfClosing)
                skipStack.push(tag);
            continue;
        }
        if (tag === "video" && !fileRules.video) {
            pushErr(tok.pos, "element-not-allowed", { tag });
            if (!tok.selfClosing)
                skipStack.push(tag);
            continue;
        }
        // 5f. Validate attributes
        const isSvgEl = tag === "svg" || currentlyInSvg;
        const outTag = isSvgEl ? (SVG_CASE_MAP[tag] ?? tag) : tag;
        const allowedOnEl = ELEMENT_ATTRS[tag];
        const outAttrs = [];
        let hasValidSrc = false;
        let idForHeading;
        let link = null;
        let hrefToResolve;
        const pageLink = (href, attrs) => {
            const taken = takeLink(href, tok.pos, { attrs });
            if (taken && !taken.answered)
                unanswered.add(tok.pos);
            for (const anchor of taken?.anchors ?? [])
                anchorCounts.set(anchor, (anchorCounts.get(anchor) ?? 0) + 1);
            return taken;
        };
        const replaced = [];
        let dropElement = false;
        let hasAlt = false;
        let inlineStyle;
        for (const [attr, rawVal] of tok.attrs) {
            if (SILENT_IGNORED_ATTRS.has(attr))
                continue;
            if (/^on[a-z]+$/.test(attr)) {
                pushErr(tok.pos, "attr-event-handler", { attr, tag });
                continue;
            }
            if (attr.startsWith("hx-") || attr.startsWith("data-hx-")) {
                pushErr(tok.pos, "attr-htmx", { attr, tag });
                continue;
            }
            if (attr === "style") {
                if (!spec.css.allowInlineStyles) {
                    pushErr(tok.pos, "attr-inline-style-disallowed");
                    continue;
                }
                const cleaned = sanitizeInlineStyle(rawVal, spec, { context: ctx, formatter: options.formatter });
                errors.push(...cleaned.errors);
                warnings.push(...cleaned.warnings);
                if (cleaned.css) {
                    outAttrs.push(`style="${escAttr(cleaned.css)}"`);
                    inlineStyle = cleaned.css;
                }
                cleaned.usedFonts.forEach((f) => usedFonts.add(f));
                cleaned.media.forEach((m) => mediaSet.add(m));
                continue;
            }
            const maxLen = attr === "d" ? spec.html.maxPathLength : attr.endsWith("-track") ? MAX_TRACK_LEN : Math.max(spec.html.maxAttributeLength, attr.startsWith(behaviourAttrStart) ? (spec.labelLimits.get(attr.slice(behaviourAttrStart.length)) ?? 0) : 0);
            if (rawVal.length > maxLen) {
                pushErr(tok.pos, "attr-too-long", { attr, tag, max: maxLen });
                continue;
            }
            // Global attributes
            if (GLOBAL_ATTRS.has(attr)) {
                if (attr === "id") {
                    if (!idOk(rawVal)) {
                        pushErr(tok.pos, "attr-id-invalid", { value: rawVal });
                        continue;
                    }
                    idForHeading = rawVal;
                    outAttrs.push(`id="${escAttr(rawVal)}"`);
                }
                else if (attr === "class") {
                    const cleaned = cleanClasses(rawVal, (bad) => pushWarn(tok.pos, "attr-class-invalid", { value: bad }));
                    if (cleaned)
                        outAttrs.push(`class="${escAttr(cleaned)}"`);
                }
                else if (attr === "hidden") {
                    outAttrs.push("hidden");
                }
                else if (attr === "title") {
                    const t = transformText(rawVal);
                    if (t)
                        textChunks.push(t);
                    outAttrs.push(`title="${escAttr(t)}"`);
                }
                else {
                    outAttrs.push(`${attr}="${escAttr(rawVal)}"`);
                }
                continue;
            }
            // Who wrote this part's text (an HTML attribute, so not on SVG)
            if (attr === "ai-disclosure" && !isSvgEl) {
                const value = parseDisclosure(rawVal);
                if (value)
                    outAttrs.push(`ai-disclosure="${value}"`);
                else
                    pushErr(tok.pos, "disclosure-invalid");
                continue;
            }
            // ARIA attributes
            if (/^aria-[a-z-]{2,32}$/.test(attr)) {
                const isText = ARIA_TEXT_ATTRS.has(attr);
                const val = isText ? transformText(rawVal) : rawVal;
                if (isText && val)
                    textChunks.push(attr === "aria-label" ? val : ` ${val} `);
                outAttrs.push(`${attr}="${escAttr(val)}"`);
                continue;
            }
            // SVG attributes
            if (isSvgEl) {
                if (!SVG_ATTRS.has(attr) || !isSafeSvgAttrValue(rawVal)) {
                    pushErr(tok.pos, "attr-not-allowed", { attr, tag });
                    continue;
                }
                const val = SVG_PAINT_ATTRS.has(attr) ? sanitizeSvgValue(attr, rawVal, spec, ctx) : rawVal;
                if (val === null)
                    pushErr(tok.pos, "attr-invalid-value", { attr, tag, reason: "write plain CSS; url() takes only a part of this page, as in url(#id)" });
                else
                    outAttrs.push(`${SVG_CASE_MAP[attr] ?? attr}="${escAttr(val)}"`);
                continue;
            }
            // Behaviour attributes (`data-<prefix>-<name>`)
            if (attr.startsWith("data-")) {
                const out = behaviourAttr(attr, rawVal, tok, replaced);
                if (out)
                    outAttrs.push(out);
                continue;
            }
            // Element-specific attributes
            if (allowedOnEl?.has(attr)) {
                if (tag === "a" && attr === "href") {
                    const href = rawVal.trim();
                    if (href.includes(ITEM_HREF) && spec.links.itemHref) {
                        const here = openTemplate !== null || (typeof spec.links.itemHref === "function" && spec.links.itemHref(ctx));
                        if (href === ITEM_HREF && here)
                            link = { href };
                        else
                            pushErr(tok.pos, href === ITEM_HREF ? "link-needs-item" : "link-item-whole", {});
                        continue;
                    }
                    // The site's own rule also gets the other attributes, once they are checked.
                    if (spec.links.resolve)
                        hrefToResolve = href;
                    else
                        link = pageLink(href, {});
                    continue;
                }
                if (tag === "img" && attr === "src") {
                    const res = takeFile("image", rawVal, { use: "img" }, tag, tok.pos);
                    if (!res)
                        continue;
                    hasValidSrc = true;
                    outAttrs.push(`src="${escAttr(res.resolvedSrc)}"`);
                    if (res.srcset)
                        outAttrs.push(`srcset="${escAttr(res.srcset)}"`);
                    if (spec.media.images.referrerPolicy)
                        outAttrs.push(`referrerpolicy="${spec.media.images.referrerPolicy}"`);
                    continue;
                }
                if (tag === "img" && attr === "alt") {
                    const alt = transformText(rawVal);
                    if (alt)
                        textChunks.push(alt);
                    hasAlt = true;
                    outAttrs.push(`alt="${escAttr(alt)}"`);
                    continue;
                }
                if ((tag === "audio" || tag === "video") && attr === "src") {
                    const res = takeFile(tag, rawVal, { use: "player" }, tag, tok.pos);
                    if (res)
                        outAttrs.push(`src="${escAttr(res.resolvedSrc)}"`);
                    continue;
                }
                // A poster and a <source> belong to a picture or player that is counted already.
                if ((tag === "video" && attr === "poster") || (tag === "source" && attr === "src")) {
                    // The rule for what it is in decides. A browser does nothing with a <source> anywhere else.
                    const holder = tag === "source" ? stack.filter((e) => /^(?:picture|video|audio)$/.test(e.tag)).at(-1)?.tag : undefined;
                    const kind = holder === "video" || holder === "audio" ? holder : "image";
                    const rule = fileRules[kind];
                    const res = rule ? judgeMedia(rule, rawVal, ctx, { use: tag === "video" ? "poster" : "source" }) : { ok: false, reason: `this site takes no ${kind} files` };
                    if (!res.ok) {
                        pushErr(tok.pos, "attr-media-invalid", { tag, reason: res.reason || "invalid source URL" });
                        continue;
                    }
                    mediaSet.add(res.resolvedSrc);
                    outAttrs.push(`${attr}="${escAttr(res.resolvedSrc)}"`);
                    // In a <picture> a browser only looks at srcset.
                    if (res.srcset && stack.at(-1)?.tag === "picture" && !tok.attrs.some(([k]) => k === "srcset"))
                        outAttrs.push(`srcset="${escAttr(res.srcset)}"`);
                    continue;
                }
                if (tag === "source" && attr === "srcset") {
                    const candidates = checkSrcset(rawVal, (src) => judgeMedia(spec.media.images, src, ctx, { use: "source" }));
                    if ("reason" in candidates) {
                        pushErr(tok.pos, "attr-media-invalid", { tag, reason: candidates.reason });
                        continue;
                    }
                    for (const src of candidates.sources)
                        mediaSet.add(src);
                    outAttrs.push(`srcset="${escAttr(candidates.srcset)}"`);
                    continue;
                }
                if (tag === "source" && attr === "type") {
                    if (!SOURCE_TYPES.has(rawVal.toLowerCase())) {
                        pushErr(tok.pos, "attr-invalid-value", { attr, tag, reason: "unsupported MIME type" });
                        continue;
                    }
                    outAttrs.push(`type="${escAttr(rawVal.toLowerCase())}"`);
                    continue;
                }
                // The number of a list item is on the page, so it is text like the rest.
                if ((tag === "li" && attr === "value") || (tag === "ol" && attr === "start")) {
                    const n = Number.parseInt(rawVal, 10);
                    if (Number.isSafeInteger(n)) {
                        pageText(listNumber(n), tok.pos);
                        outAttrs.push(`${attr}="${n}"`);
                    }
                    else
                        pushErr(tok.pos, "attr-invalid-value", { attr, tag, reason: "write a whole number" });
                    continue;
                }
                if (attr === "controls" || attr === "loop" || attr === "muted" || attr === "playsinline" || attr === "open" || attr === "disabled" || attr === "reversed") {
                    outAttrs.push(attr);
                    continue;
                }
                outAttrs.push(`${attr}="${escAttr(rawVal)}"`);
                continue;
            }
            pushErr(tok.pos, "attr-not-allowed", { attr, tag });
        }
        if (hrefToResolve !== undefined)
            link = pageLink(hrefToResolve, Object.fromEntries(asWritten(outAttrs)));
        if (link) {
            const { rewriteExternal } = spec.links;
            outAttrs.unshift(`href="${escAttr(link.external && rewriteExternal ? rewriteExternal(link.href, ctx) : link.href)}"`);
            const newTab = link.newTab && spec.links.openExternalInNewTab === true;
            if (newTab)
                outAttrs.push(`target="_blank"`);
            // Whatever the site's own rule writes, a page in a new tab never gets hold of this one.
            const rel = newTab && !/(?:^|\s)noopener(?:\s|$)/i.test(link.rel ?? "") ? `${link.rel ?? ""} noopener`.trim() : link.rel;
            if (rel)
                outAttrs.push(`rel="${escAttr(rel)}"`);
            for (const [n, v] of Object.entries(link.attrs ?? {})) {
                if (!/^data-[a-z][a-z0-9-]{0,40}$/.test(n) || n.startsWith("data-hx-"))
                    continue;
                if (!outAttrs.some((a) => a === n || a.startsWith(`${n}=`)))
                    outAttrs.push(`${n}="${escAttr(v)}"`);
            }
        }
        if (tag === "img" && !hasValidSrc) {
            pushErr(tok.pos, "attr-src-missing", { tag });
            dropElement = true;
        }
        if (dropElement) {
            if (!tok.selfClosing && !VOID_ELEMENTS.has(tag))
                skipStack.push(tag);
            continue;
        }
        if (tag === "video") {
            if (videoRule?.attributes === "silent-loop")
                outAttrs.push(...SILENT_LOOP.filter((name) => !outAttrs.includes(name)));
            else if (!outAttrs.includes("controls") && !isPlayed(outAttrs))
                pushWarn(tok.pos, "video-no-controls", { example: spec.enabledBehaviours.has("hover-swap") ? ` (data-${spec.behaviourPrefix}-hover-swap)` : "" });
        }
        if (tag === "img" && !hasAlt)
            pushWarn(tok.pos, "image-alt");
        if (tag === "h1")
            h1Count++;
        const el = addToOutline(tok.pos, {
            tag,
            id: idForHeading,
            classes: (tok.attrs.find(([k]) => k === "class")?.[1] ?? "").split(/\s+/).filter(Boolean),
            hidden: outAttrs.includes("hidden"),
            ...(WIDTH_FROM_ATTR.has(tag) && Number(tok.attrs.find(([k]) => k === "width")?.[1]) > 0 ? { width: Number(tok.attrs.find(([k]) => k === "width")[1]) } : {}),
            behaviour: outAttrs.some((a) => a.startsWith(behaviourAttrStart)),
            ...(inlineStyle ? { style: inlineStyle } : {}),
            attributes: asWritten(outAttrs),
        });
        const openTag = (attrs) => `<${outTag}${attrs.length ? ` ${attrs.join(" ")}` : ""}>`;
        let without;
        if (replaced.length) {
            // This tag starts a part of its own, so that it can be written again.
            flush();
            const list = parts;
            const at = parts.length;
            let kept = outAttrs;
            without = (attr) => {
                const before = openTag(kept).length;
                kept = kept.filter((a) => a !== attr && !a.startsWith(`${attr}=`));
                const part = list[at];
                if (part?.kind === "html")
                    part.html = openTag(kept) + part.html.slice(before);
                else
                    buf = openTag(kept) + buf.slice(before);
            };
        }
        buf += openTag(outAttrs);
        if (BLOCKY_ELEMENTS.has(tag))
            textChunks.push(" ");
        if (VOID_ELEMENTS.has(tag)) {
            continue;
        }
        if (tok.selfClosing && isSvgEl) {
            buf += `</${outTag}>`;
            continue;
        }
        const headingMatch = /^h([1-6])$/.exec(tag);
        const entry = {
            tag,
            el,
            outTag,
            svg: tag === "svg",
            ...(without ? { replaced: { pos: tok.pos, attrs: replaced, without } } : {}),
            ...(link?.host ? { link: { host: link.host, pos: tok.pos, text: "" } } : {}),
            ...(outAttrs.includes("hidden") ? { hides: "hidden" } : tag === "details" && !staysOpen(outAttrs) ? { hides: "details" } : {}),
            ...(tag === "summary" && firstSummary() ? { summary: true } : {}),
            ...(headingMatch
                ? { heading: { level: Number(headingMatch[1]), ...(idForHeading ? { id: idForHeading } : {}), text: "" } }
                : {}),
        };
        if (tag === "p")
            for (const { replaced: around } of stack)
                if (around)
                    around.firstP ??= entry;
        stack.push(entry);
    }
    // Close any remaining open tags cleanly.
    while (stack.length > 0) {
        closeTag(stack.pop());
    }
    flush();
    parts = inOnePiece(parts);
    // Check slot cardinalities & required anchors
    if (!options.skipCardinalityChecks) {
        for (const [slotName, def] of Object.entries(spec.slots)) {
            const card = resolveSlotCardinality(def, ctx);
            const count = slotCounts.get(slotName) ?? 0;
            if (card.min !== undefined && count < card.min) {
                pushErr(0, "slot-missing", { name: slotName, min: card.min, count });
            }
            if (card.max !== undefined && count > card.max) {
                pushErr(0, "slot-too-many", { name: slotName, max: card.max, count });
            }
            else if (card.max === undefined && count > 1 && def.fallback && def.fallback !== "none") {
                pushWarn(0, "slot-twice", { name: slotName });
            }
        }
        for (const req of spec.links.requiredAnchors ?? []) {
            const min = req.min ?? 1;
            const count = anchorCounts.get(req.href) ?? 0;
            if (count < min) {
                pushErr(0, "link-required-anchor-missing", { href: req.href, min });
            }
        }
    }
    if (spec.html.warnMissingH1 && h1Count !== 1) {
        pushWarn(0, "html-h1-count", { count: h1Count });
    }
    const text = textChunks.join("").replace(/\s+/g, " ").trim();
    const usedBundles = [...detectUsedBundles(usedBehaviours), ...(scenes.length ? ["scene"] : [])];
    const html = parts
        .filter((p) => p.kind === "html")
        .map((p) => p.html)
        .join("");
    return {
        parts,
        html,
        errors: formatIssues(errors, options.formatter),
        warnings: formatIssues(warnings, options.formatter),
        slots: parts.flatMap((p) => (p.kind === "slot" ? [p.slot] : [])),
        icons,
        links: externalLinks,
        videos,
        media: Array.from(mediaSet),
        usedBehaviours: Array.from(usedBehaviours),
        scenes,
        usedFonts: Array.from(usedFonts),
        usedBundles,
        h1Count,
        text,
        searchText: text.slice(0, spec.html.maxText),
        toc,
        outline,
        // A link that the host's own rule answers is the host's to know.
        missingAnchors: spec.links.resolve ? missingAnchors.filter((_, i) => unanswered.has(missingAt[i])) : missingAnchors,
    };
}
//# sourceMappingURL=html.js.map