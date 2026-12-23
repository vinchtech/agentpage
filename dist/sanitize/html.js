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
import { createIssue, enMessage, formatIssues } from "../i18n/index.js";
import { checkScene } from "../scene/check.js";
import { resolveSlotCardinality, slotNeedsItem } from "../spec/index.js";
import { parseDisclosure } from "../standard/index.js";
import { sanitizeInlineStyle } from "./css.js";
import { linkMismatch, withoutTrickCharacters } from "./deceptive.js";
import { checkStructure } from "./structure.js";
import { parseVideoUrl } from "./video.js";
/** The one placeholder an author may write as a whole `href` where `links.itemHref` allows it. */
export const ITEM_HREF = "{url}";
const MAX_ERRORS = 50;
const MAX_WARNINGS = 30;
/** Elements that are as wide as their width attribute says, unless the CSS changes that. */
const WIDTH_FROM_ATTR = new Set(["img", "video", "iframe", "svg"]);
const MAX_ICONS_DEFAULT = 300;
const MAX_EXTERNAL_LINKS_DEFAULT = 10;
const MAX_TRACK_LEN = 16_000;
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
const PLAYER_IGNORED_ATTRS = words(`
  allow allowfullscreen frameborder loading referrerpolicy sandbox scrolling
  marginwidth marginheight webkitallowfullscreen mozallowfullscreen`);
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
// Any visible character of any language, but no markup, escapes, braces or invisible characters. URLs in it are checked by the runtime.
export const BEHAVIOUR_VALUE_RE = /^(?:(?![<>`\\{}])[\p{L}\p{M}\p{N}\p{P}\p{S}\s]){0,300}$/u;
const TRACK_VALUE_RE = /^[0-9,;\s]{1,16000}$/;
const SOURCE_TYPES = new Set(["image/webp", "image/jpeg", "image/png", "image/avif", "video/mp4", "video/webm", "audio/mpeg", "audio/ogg", "audio/wav", "audio/mp4"]);
/** rel on external links unless the host stamps its own: no endorsement, user content, no window.opener. */
const DEFAULT_EXTERNAL_REL = "nofollow ugc noopener";
// ---------- Entity decoding & escaping ----------
const NAMED_ENTITIES = {
    amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0", shy: "\u00ad", euro: "€",
    copy: "©", reg: "®", trade: "™", hellip: "…", mdash: "—", ndash: "–", lsquo: "‘", rsquo: "’",
    ldquo: "“", rdquo: "”", sbquo: "‚", bdquo: "„", laquo: "«", raquo: "»", middot: "·", bull: "•",
    times: "×", divide: "÷", deg: "°", plusmn: "±", para: "¶", sect: "§", larr: "←", rarr: "→",
    uarr: "↑", darr: "↓", harr: "↔", check: "✓", star: "☆", hearts: "♥",
    eacute: "é", egrave: "è", ecirc: "ê", euml: "ë", aacute: "á", agrave: "à", acirc: "â", auml: "ä",
    iacute: "í", iuml: "ï", oacute: "ó", ocirc: "ô", ouml: "ö", uacute: "ú", uuml: "ü", ccedil: "ç",
    ntilde: "ñ", szlig: "ß", Eacute: "É", Auml: "Ä", Ouml: "Ö", Uuml: "Ü",
    frac12: "½", frac14: "¼", frac34: "¾", sup2: "²", sup3: "³", micro: "µ", pound: "£", yen: "¥",
    cent: "¢", infin: "∞", ne: "≠", le: "≤", ge: "≥", minus: "−", prime: "′", Prime: "″",
    thinsp: "\u2009", ensp: "\u2002", emsp: "\u2003", zwj: "\u200d", zwnj: "\u200c",
};
function webAddress(href) {
    if (!/^https?:/i.test(href))
        return null;
    try {
        return new URL(href);
    }
    catch {
        return null;
    }
}
export function decodeEntities(s) {
    if (!s.includes("&"))
        return s;
    return s.replace(/&(#[0-9]{1,7}|#[xX][0-9a-fA-F]{1,6}|[A-Za-z][A-Za-z0-9]{1,31});?/g, (m, ref) => {
        if (ref[0] === "#") {
            const code = ref[1] === "x" || ref[1] === "X" ? Number.parseInt(ref.slice(2), 16) : Number.parseInt(ref.slice(1), 10);
            const bad = !code || code > 0x10ffff || (code >= 0xd800 && code <= 0xdfff);
            return bad ? "\ufffd" : String.fromCodePoint(code);
        }
        return NAMED_ENTITIES[ref] ?? m;
    });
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
            attrs.push([attr, decodeEntities(value)]);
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
function isDangerousScheme(raw) {
    const compact = raw.replace(/[\s\x00-\x1f]+/g, "").toLowerCase();
    return /^(?:javascript|vbscript|data):/.test(compact);
}
/** A link the host may decide about, or answer with: http(s), an #anchor or a root-relative path. */
function isResolvable(href) {
    if (href.startsWith("#"))
        return true;
    if (href.startsWith("/"))
        return !/^\/[\\/]/.test(href);
    return /^https?:\/\//i.test(href) && URL.canParse(href);
}
/** An author's `srcset`, each address in it checked by the host like the `src` of an <img>; one refusal refuses it all. */
function checkSrcset(raw, validate) {
    const written = [];
    const sources = [];
    for (const candidate of raw.split(",")) {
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
        written.push(m[2] ? `${res.resolvedSrc} ${m[2]}` : res.resolvedSrc);
    }
    return { srcset: written.join(", "), sources };
}
function isSafeSvgAttrValue(name, value) {
    if (/javascript\s*:|vbscript\s*:|data\s*:|expression\s*\(/i.test(value))
        return false;
    if (name === "clip-path" || name === "mask" || name === "fill" || name === "stroke") {
        // Allow url(#localId) only, never external urls.
        if (/url\s*\(/i.test(value)) {
            const matches = [...value.matchAll(/url\s*\(\s*['"]?([^)'"]+)['"]?\s*\)/gi)];
            return matches.every((m) => /^#[A-Za-z_][A-Za-z0-9_-]{0,63}$/.test((m[1] ?? "").trim()));
        }
    }
    return true;
}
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
    const byteLen = new TextEncoder().encode(raw).length;
    if (byteLen > spec.html.maxBytes) {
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
    const slots = [];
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
    let imageCount = 0;
    let audioCount = 0;
    let videoUploadCount = 0;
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
    const addToOutline = (pos, el) => {
        const parent = openElement();
        const index = outline.push({ text: false, hidden: false, behaviour: false, ...el, parent, previous: lastChild.get(parent) ?? -1, ...locAt(pos) }) - 1;
        lastChild.set(parent, index);
        return index;
    };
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
    /** How the elements open right now hide what is written next, or null when it shows. */
    const hiddenBy = () => {
        for (let i = 0; i < stack.length; i++) {
            const entry = stack[i];
            if (entry.hides === "hidden")
                return "a hidden element around it";
            // The summary of a closed <details> still shows.
            if (entry.hides === "details" && stack[i + 1]?.summary !== true)
                return "a closed <details> around it";
        }
        return null;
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
                return null;
            }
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
        const slotUse = {
            name: slotName,
            ...(id ? { id } : {}),
            ...(classes ? { classes } : {}),
            attrs: validatedAttrs,
            ...(innerText ? { innerText: transformText(innerText) } : {}),
            line,
            column,
        };
        addToOutline(pos, { tag: spec.slots[slotName]?.tag?.toLowerCase() ?? spec.slotTag, id, classes: classes?.split(" ") ?? [], slot: slotName });
        flush();
        parts.push({ kind: "slot", slot: slotUse });
        if (!openTemplate) {
            slots.push(slotUse);
            slotCounts.set(slotName, (slotCounts.get(slotName) ?? 0) + 1);
        }
        return slotUse;
    };
    const behaviourAttrStart = `data-${spec.behaviourPrefix}-`;
    /** One `data-*` attribute of the author's: the checked attribute to write, or null when it is dropped (and reported). */
    const behaviourAttr = (attr, rawVal, pos) => {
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
            const isLabel = spec.allowedLabelAttrs.has(rest);
            const cleanVal = isLabel ? transformText(rawVal.slice(0, 120)) : rawVal;
            if (isLabel && cleanVal)
                textChunks.push(cleanVal);
            return `${attr}="${escAttr(cleanVal)}"`;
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
        behaviourCount++;
        usedBehaviours.add(canonical);
        // What the runtime shows of a value is page text too: redacted, and part of what moderation reads.
        const shown = (s) => {
            const clean = transformText(s);
            textChunks.push(` ${clean.replace(/\|/g, " ")} `);
            return clean;
        };
        if (canonical === "typewriter" && rawVal)
            return written(shown(rawVal));
        if (canonical === "estimate")
            return written(rawVal.replace(/((?:^|;)\s*currency\s*:)([^;]*)/gi, (_, key, currency) => key + shown(currency)));
        return written(rawVal);
    };
    /** Start a template slot: what follows, up to its end tag, is collected as its template. */
    const beginTemplate = (tag, slotName, def, attrs, id, classes, pos) => {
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
        const written = behaviours.map(([k, v]) => behaviourAttr(k, v, pos)).filter((x) => x !== null);
        if (written.length)
            use.behaviours = ` ${written.join(" ")}`;
        openTemplate = { use, outer: parts };
        parts = [];
        stack.push({ tag, el: outline.length - 1, outTag: tag, svg: false, template: true });
    };
    const endTemplate = () => {
        if (!openTemplate)
            return;
        flush();
        const { use, outer } = openTemplate;
        if (parts.some((p) => p.kind !== "html" || p.html.trim()))
            use.template = parts;
        parts = outer;
        openTemplate = null;
    };
    const closeTag = (entry) => {
        if (entry.template) {
            endTemplate();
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
    /** An image, model or other file, checked by the host's rule for it and counted once against that rule's maximum. */
    const sceneFile = (written, isFile) => {
        const audio = spec.media.audio;
        const video = spec.media.video;
        const rules = [
            { test: /\.(?:mp3|ogg|wav|m4a)(?:[?#]|$)/i, rule: audio, count: () => ++audioCount, kind: "audio" },
            { test: /\.(?:mp4|webm|mov)(?:[?#]|$)/i, rule: video?.validateSrc ? { validateSrc: video.validateSrc, max: video.maxUploaded } : undefined, count: () => ++videoUploadCount, kind: "video" },
            { test: /\.(?:png|jpe?g|webp|avif|gif|svg)(?:[?#]|$)/i, rule: spec.media.images, count: () => ++imageCount, kind: "image" },
            { test: /./, rule: spec.scenes?.files, count: () => ++sceneFileCount, kind: "scene file" },
        ];
        let reason;
        // The rule for its kind goes first and gives the reason; an address without an extension may be any of them.
        for (const { test, rule, count, kind } of rules.sort((a, b) => Number(b.test.test(written)) - Number(a.test.test(written)))) {
            if (!rule)
                continue;
            const res = rule.validateSrc(written, ctx);
            if (!res.ok) {
                reason ??= res.reason ?? "not one of this site's files";
                continue;
            }
            if (!mediaSet.has(res.resolvedSrc) && rule.max !== undefined && count() > rule.max)
                return { reason: `too many ${kind} files, at most ${rule.max}` };
            mediaSet.add(res.resolvedSrc);
            return { url: res.resolvedSrc };
        }
        return isFile && reason ? { reason } : null;
    };
    let sceneFileCount = 0;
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
                label = transformText(value.trim().slice(0, 200));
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
                const res = spec.media.images.validateSrc(value, ctx);
                if (!res.ok)
                    pushErr(tok.pos, "attr-media-invalid", { tag, reason: res.reason ?? "invalid image source" });
                else if (spec.media.images.max !== undefined && !mediaSet.has(res.resolvedSrc) && ++imageCount > spec.media.images.max)
                    pushErr(tok.pos, "attr-media-limit", { kind: "image", max: spec.media.images.max });
                else
                    mediaSet.add((poster = res.resolvedSrc));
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
            if (ids.has(id) || spec.links.requiredAnchors?.some((a) => a.href === `#${id}`) || spec.links.resolve?.(`#${id}`, ctx))
                continue;
            missingAnchors.push({ id, ...locAt(pos) });
        }
    }
    /** Reported once per place, and left out of the page. */
    const plain = (text, pos) => {
        const clean = withoutTrickCharacters(text);
        if (clean !== text)
            pushErr(pos, "text-trick-character", {});
        return clean;
    };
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
                const el = outline[openElement()];
                if (el && decoded.trim()) {
                    el.text = true;
                    const shown = decoded.replace(/\s+/g, " ");
                    // Chinese, Japanese and Korean characters are as wide as they are high; most others about half.
                    el.textLength = (el.textLength ?? 0) + (shown.length + (shown.match(/[\u1100-\u11ff\u2e80-\ud7af\uf900-\ufaff\uff00-\uffef]/g)?.length ?? 0)) / 2;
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
        // 5. Start tag
        const tag = tok.name;
        // Behaviour values have their own check.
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
                    const label = rawLabel ? transformText(rawLabel.slice(0, 120)) : undefined;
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
                beginTemplate(tag, slotName, def, attrsObj, id, classes, tok.pos);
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
                beginTemplate(tag, semanticSlotName, def, attrsObj, id, classes, tok.pos);
            }
            else {
                activeTagSlot = { tag, slotName: semanticSlotName, id, classes, attrs: attrsObj, innerChunks: [], pos: tok.pos };
            }
            continue;
        }
        // 5d. Special case: `<iframe>` only for allowed YouTube/Vimeo video embeds
        if (tag === "iframe") {
            const embeds = spec.media.video?.embeds;
            if (!embeds || (!embeds.youtube && !embeds.vimeo)) {
                pushErr(tok.pos, "video-not-allowed");
                if (!tok.selfClosing)
                    skipStack.push("iframe");
                continue;
            }
            const attrMap = new Map(tok.attrs);
            const src = attrMap.get("src") ?? "";
            const video = parseVideoUrl(src, { youtube: embeds.youtube, vimeo: embeds.vimeo });
            if (!video) {
                pushErr(tok.pos, "video-not-allowed");
                if (!tok.selfClosing)
                    skipStack.push("iframe");
                continue;
            }
            const maxVideos = embeds.max ?? 6;
            if (videos.length >= maxVideos) {
                pushErr(tok.pos, "video-too-many", { max: maxVideos });
                if (!tok.selfClosing)
                    skipStack.push("iframe");
                continue;
            }
            videos.push(video);
            if (/[?&]autoplay=(?!0)/i.test(src))
                pushWarn(tok.pos, "video-autoplay");
            const rawTitle = attrMap.get("title")?.trim();
            if (!rawTitle && embeds.warnMissingTitle !== false)
                pushWarn(tok.pos, "video-title");
            if (embeds.asLinks?.(ctx)) {
                const label = transformText((rawTitle || "Video").slice(0, 140));
                const extra = attrMap.get("class") ? cleanClasses(attrMap.get("class")) : "";
                const rel = spec.links.stampExternalRel?.(ctx) ?? DEFAULT_EXTERNAL_REL;
                buf += `<a class="${escAttr(`${embeds.linkClass ?? "video-link"}${extra ? ` ${extra}` : ""}`)}" href="${escAttr(video.watch)}" rel="${escAttr(rel)}">▶ ${escText(label)}</a>`;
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
        if (tag === "video" && !spec.media.video?.validateSrc) {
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
        let anchorHref = null;
        /** Where the author's own address goes, before the site rewrites it. */
        let linkHost;
        let stampedRel = null;
        let openInNewTab = false;
        const hostAttrs = new Map();
        let dropElement = false;
        let hasAlt = false;
        let inlineStyle;
        for (const [attr, rawVal] of tok.attrs) {
            if (SILENT_IGNORED_ATTRS.has(attr))
                continue;
            if (tag === "iframe" && PLAYER_IGNORED_ATTRS.has(attr))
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
                continue;
            }
            const maxLen = attr === "d" ? spec.html.maxPathLength : attr.endsWith("-track") ? MAX_TRACK_LEN : spec.html.maxAttributeLength;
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
                if (SVG_ATTRS.has(attr) && isSafeSvgAttrValue(attr, rawVal)) {
                    outAttrs.push(`${SVG_CASE_MAP[attr] ?? attr}="${escAttr(rawVal)}"`);
                }
                else {
                    pushErr(tok.pos, "attr-not-allowed", { attr, tag });
                }
                continue;
            }
            // Behaviour attributes (`data-<prefix>-<name>`)
            if (attr.startsWith("data-")) {
                const out = behaviourAttr(attr, rawVal, tok.pos);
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
                            anchorHref = ITEM_HREF;
                        else
                            pushErr(tok.pos, href === ITEM_HREF ? "link-needs-item" : "link-item-whole", {});
                        continue;
                    }
                    if (isDangerousScheme(href)) {
                        pushErr(tok.pos, "link-invalid", { href: href.slice(0, 40), reason: "unsafe scheme" });
                        continue;
                    }
                    const web = webAddress(href);
                    if (web && (web.username || web.password)) {
                        pushErr(tok.pos, "link-invalid", { href: href.slice(0, 60), reason: `it opens ${web.hostname}, not the name before the @` });
                        continue;
                    }
                    linkHost = web?.hostname;
                    const answer = spec.links.resolve && isResolvable(href) ? spec.links.resolve(href, ctx) : undefined;
                    if (answer) {
                        if ("refuse" in answer) {
                            pushErr(tok.pos, "link-invalid", { href, reason: answer.refuse });
                            continue;
                        }
                        if (!isResolvable(answer.href)) {
                            pushErr(tok.pos, "link-invalid", { href, reason: "the site's own address for it is not a valid link" });
                            continue;
                        }
                        const counted = href.startsWith("#") ? [href] : (spec.links.requiredAnchors ?? []).filter((r) => r.rewriteTo?.(ctx) === answer.href).map((r) => r.href);
                        for (const anchor of counted)
                            anchorCounts.set(anchor, (anchorCounts.get(anchor) ?? 0) + 1);
                        anchorHref = answer.href;
                        stampedRel = answer.rel ?? null;
                        openInNewTab = /^https?:/i.test(answer.href);
                        for (const [n, v] of Object.entries(answer.attrs ?? {})) {
                            if (/^data-[a-z][a-z0-9-]{0,40}$/.test(n) && !n.startsWith("data-hx-"))
                                hostAttrs.set(n, v);
                        }
                        continue;
                    }
                    if (href.startsWith("#")) {
                        anchorCounts.set(href, (anchorCounts.get(href) ?? 0) + 1);
                        const req = spec.links.requiredAnchors?.find((r) => r.href === href);
                        if (req?.rewriteTo) {
                            const rewritten = req.rewriteTo(ctx);
                            if (rewritten) {
                                anchorHref = rewritten;
                                if (req.stampRel)
                                    stampedRel = req.stampRel(ctx);
                                else if (spec.links.stampExternalRel)
                                    stampedRel = spec.links.stampExternalRel(ctx);
                                openInNewTab = /^https?:\/\//i.test(rewritten);
                                continue;
                            }
                        }
                        anchorHref = href;
                        continue;
                    }
                    if (href.startsWith("/") && !href.startsWith("//")) {
                        if (spec.links.allowRelativePaths) {
                            anchorHref = href;
                        }
                        else {
                            pushErr(tok.pos, "link-invalid", { href, reason: "relative paths are not allowed" });
                        }
                        continue;
                    }
                    if (/^(?:mailto|tel):/i.test(href) && spec.links.contactLinks !== "allow") {
                        pushErr(tok.pos, "link-contact", { href: href.slice(0, 60), hint: spec.links.contactLinkHint ?? "" });
                        continue;
                    }
                    if (/^mailto:/i.test(href)) {
                        anchorHref = href;
                        continue;
                    }
                    let parsedUrl;
                    try {
                        parsedUrl = new URL(href);
                    }
                    catch {
                        pushErr(tok.pos, "link-invalid", { href, reason: "invalid URL" });
                        continue;
                    }
                    if (parsedUrl.protocol !== "https:" && (parsedUrl.protocol !== "http:" || spec.links.httpsOnly !== false)) {
                        pushErr(tok.pos, "link-invalid", { href, reason: "only https:// links are allowed" });
                        continue;
                    }
                    if (spec.links.policy === "allowlist") {
                        const host = parsedUrl.hostname.toLowerCase();
                        const okDomain = (spec.links.allowedDomains ?? []).some((d) => host === d.toLowerCase() || host.endsWith(`.${d.toLowerCase()}`));
                        if (!okDomain) {
                            pushErr(tok.pos, "link-domain-not-allowed", { href });
                            continue;
                        }
                    }
                    const maxExt = spec.links.maxExternal ?? MAX_EXTERNAL_LINKS_DEFAULT;
                    const normKey = parsedUrl.toString();
                    if (!externalLinkSeen.has(normKey)) {
                        if (externalLinkSeen.size >= maxExt) {
                            pushErr(tok.pos, "link-too-many", { max: maxExt });
                            continue;
                        }
                        externalLinkSeen.add(normKey);
                        externalLinks.push(normKey);
                    }
                    anchorHref = spec.links.rewriteExternal ? spec.links.rewriteExternal(parsedUrl.toString(), ctx) : parsedUrl.toString();
                    stampedRel = spec.links.stampExternalRel?.(ctx) ?? DEFAULT_EXTERNAL_REL;
                    openInNewTab = true;
                    continue;
                }
                if (tag === "img" && attr === "src") {
                    const res = spec.media.images.validateSrc(rawVal, ctx);
                    if (!res.ok) {
                        pushErr(tok.pos, "attr-media-invalid", { tag, reason: res.reason ?? "invalid image source" });
                        continue;
                    }
                    if (spec.media.images.max !== undefined && !mediaSet.has(res.resolvedSrc)) {
                        imageCount++;
                        if (imageCount > spec.media.images.max) {
                            pushErr(tok.pos, "attr-media-limit", { kind: "image", max: spec.media.images.max });
                            continue;
                        }
                    }
                    mediaSet.add(res.resolvedSrc);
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
                if (tag === "audio" && attr === "src") {
                    const rule = spec.media.audio;
                    const res = rule.validateSrc(rawVal, ctx);
                    if (!res.ok) {
                        pushErr(tok.pos, "attr-media-invalid", { tag, reason: res.reason ?? "invalid audio source" });
                        continue;
                    }
                    if (rule.max !== undefined && !mediaSet.has(res.resolvedSrc)) {
                        audioCount++;
                        if (audioCount > rule.max) {
                            pushErr(tok.pos, "attr-media-limit", { kind: "audio", max: rule.max });
                            continue;
                        }
                    }
                    mediaSet.add(res.resolvedSrc);
                    hasValidSrc = true;
                    outAttrs.push(`src="${escAttr(res.resolvedSrc)}"`);
                    continue;
                }
                if (tag === "video" && (attr === "src" || attr === "poster")) {
                    const validator = attr === "poster" ? spec.media.images.validateSrc : spec.media.video?.validateSrc;
                    if (!validator)
                        continue;
                    const res = validator(rawVal, ctx);
                    if (!res.ok) {
                        pushErr(tok.pos, "attr-media-invalid", { tag, reason: res.reason ?? "invalid media source" });
                        continue;
                    }
                    if (attr === "src") {
                        const maxV = spec.media.video?.maxUploaded;
                        if (maxV !== undefined && !mediaSet.has(res.resolvedSrc)) {
                            videoUploadCount++;
                            if (videoUploadCount > maxV) {
                                pushErr(tok.pos, "attr-media-limit", { kind: "video", max: maxV });
                                continue;
                            }
                        }
                        hasValidSrc = true;
                    }
                    mediaSet.add(res.resolvedSrc);
                    outAttrs.push(`${attr}="${escAttr(res.resolvedSrc)}"`);
                    continue;
                }
                if (tag === "source" && attr === "src") {
                    const imgRes = spec.media.images.validateSrc(rawVal, ctx);
                    const vidRes = !imgRes.ok && spec.media.video?.validateSrc ? spec.media.video.validateSrc(rawVal, ctx) : null;
                    const audRes = !imgRes.ok && (!vidRes || !vidRes.ok) && spec.media.audio ? spec.media.audio.validateSrc(rawVal, ctx) : null;
                    const chosen = imgRes.ok ? imgRes : vidRes?.ok ? vidRes : audRes?.ok ? audRes : null;
                    if (!chosen) {
                        pushErr(tok.pos, "attr-media-invalid", { tag, reason: "invalid source URL" });
                        continue;
                    }
                    mediaSet.add(chosen.resolvedSrc);
                    hasValidSrc = true;
                    outAttrs.push(`src="${escAttr(chosen.resolvedSrc)}"`);
                    continue;
                }
                if (tag === "source" && attr === "srcset") {
                    const candidates = checkSrcset(rawVal, (src) => spec.media.images.validateSrc(src, ctx));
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
                if (attr === "controls" || attr === "loop" || attr === "muted" || attr === "playsinline" || attr === "open" || attr === "disabled" || attr === "reversed") {
                    outAttrs.push(attr);
                    continue;
                }
                outAttrs.push(`${attr}="${escAttr(rawVal)}"`);
                continue;
            }
            pushErr(tok.pos, "attr-not-allowed", { attr, tag });
        }
        if (tag === "a" && anchorHref) {
            outAttrs.unshift(`href="${escAttr(anchorHref)}"`);
            if (openInNewTab && spec.links.openExternalInNewTab === true)
                outAttrs.push(`target="_blank"`);
            if (stampedRel)
                outAttrs.push(`rel="${escAttr(stampedRel)}"`);
            for (const [n, v] of hostAttrs) {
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
        });
        buf += `<${outTag}${outAttrs.length ? ` ${outAttrs.join(" ")}` : ""}>`;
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
        stack.push({
            tag,
            el,
            outTag,
            svg: tag === "svg",
            ...(tag === "a" && anchorHref && linkHost ? { link: { host: linkHost, pos: tok.pos, text: "" } } : {}),
            ...(outAttrs.includes("hidden") ? { hides: "hidden" } : tag === "details" && !outAttrs.includes("open") ? { hides: "details" } : {}),
            ...(tag === "summary" && firstSummary() ? { summary: true } : {}),
            ...(headingMatch
                ? { heading: { level: Number(headingMatch[1]), ...(idForHeading ? { id: idForHeading } : {}), text: "" } }
                : {}),
        });
    }
    // Close any remaining open tags cleanly.
    while (stack.length > 0) {
        closeTag(stack.pop());
    }
    flush();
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
    // The page's text, for moderation and search: cut at maxText, never a reason to refuse the page (maxBytes is).
    const text = textChunks.join("").replace(/\s+/g, " ").trim().slice(0, spec.html.maxText);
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
        slots,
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
        toc,
        outline,
        missingAnchors,
    };
}
//# sourceMappingURL=html.js.map