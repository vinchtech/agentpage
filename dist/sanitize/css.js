// Hardened css-tree AST allowlist sanitizer supporting both Shadow DOM and scoped-CSS isolation.
//
// Security guarantees:
// - Parses via `css-tree/parser` -> plain AST -> validated/rewritten -> `css-tree/generator`.
// - Comments, CSS escapes in names/selectors, and unknown syntax do not survive.
// - `</` and `<!` in generated output are escaped as `\3c /` and `\3c !`, so decoded values like `content:"\3c/style>"`
//   can never break out of a `<style>` element. A `<` on its own stays: `@media (width < 48rem)` needs it.
// - Shadow DOM mode: `:host` is allowed only on its own and may set custom properties (`--*`) only
//   (protecting outer host `contain: paint; isolation: isolate` from `:host { contain: none !important }`).
// - `!important` is taken out, unless the spec has `css.allowImportant`. Then `keepsImportant` says where it can stay, and
//   the checks on the whole page weigh it as browsers do (`IMPORTANT` in hidden.ts).
//   `html`, `body`, and `:root` rewrite cleanly to `.${rootClass}`. In `body a` the root keeps the weight of an
//   element, so the rule does not suddenly outweigh `.button`.
// - Scoped-CSS mode: every selector is prefixed with `.${rootClass}` (`:scope`, `:host`, `html`,
//   `body`, `:root` at selector start become `.${rootClass}`). Optional `spareLinkSelectorClass`
//   protects primary buttons from bare `a` rules via `:where(:not(.button))`.
// - Protected-slot anti-hiding: rules targeting any `protected: true` slot's tag, `[name="<slot>"]`,
//   or the classes in `protectedClasses` and `styleHooks` cannot hide, shrink, disable pointer events, or smuggle `var()` on protected
//   visibility/geometry properties.
import parse from "css-tree/parser";
import generate from "css-tree/generator";
import convertor from "css-tree/convertor";
import { ident } from "css-tree/utils";
import { createIssue, enMessage, formatIssues } from "../i18n/index.js";
import { behaviourStateAttrs } from "../behaviours/manifest.js";
import { SCENE_STATE_ATTRS } from "../scene/styles.js";
import { isFontAllowed } from "../spec/index.js";
import { isUnsafeScheme, judgeMedia, readAddress } from "./address.js";
import { all, containerCondition, maybe, mediaCondition, supportsCondition } from "./conditions.js";
import { COVERING_PROPERTIES } from "./covered.js";
import { addFrames, HIDING_PROPERTIES, IMPORTANT, newSet, THEME_STATE } from "./hidden.js";
import { READING_PROPERTIES } from "./legibility.js";
import { PAINTING_PROPERTIES } from "./moments.js";
import { SHOWING_PROPERTIES } from "./shown.js";
import { ABSOLUTE_UNITS, declarations, valueText } from "./values.js";
const noOutline = () => ({ rules: [], keyframes: new Map(), frames: new Map(), layers: [], naming: [] });
const DEFAULTS = {
    selectorsPerRule: 20,
    compoundsPerSelector: 5,
    simpleSelectorsPerSelector: 16,
    atRuleDepth: 2,
    counterValue: 100,
    px: 20_000,
    viewport: 2_000,
    fontRelative: 1_000,
    number: 1_000,
    mathFactor: 100,
    stringLength: 200,
    errors: 50,
    warnings: 30,
    importantWarning: 15,
};
/** A lower text-indent moves text out of sight. */
const MIN_TEXT_INDENT = -200;
const words = (s) => new Set(s.trim().split(/\s+/));
const box = (p) => [p, `${p}-top`, `${p}-right`, `${p}-bottom`, `${p}-left`, `${p}-inline`, `${p}-block`, `${p}-inline-start`, `${p}-inline-end`, `${p}-block-start`, `${p}-block-end`].join(" ");
const borderSides = ["", "-top", "-right", "-bottom", "-left", "-inline", "-block", "-inline-start", "-inline-end", "-block-start", "-block-end"]
    .flatMap((s) => [`border${s}`, `border${s}-width`, `border${s}-style`, `border${s}-color`])
    .join(" ");
const BASE_SELECTOR_ELEMENTS = words(`
  a abbr address article aside audio b blockquote br button caption cite code col colgroup data dd del details dfn div dl dt em
  figcaption figure footer h1 h2 h3 h4 h5 h6 header hgroup hr i iframe img ins kbd li main mark nav ol p picture pre q rp rt ruby s samp
  section small source span strong sub summary sup table tbody td tfoot th thead time tr u ul video wbr
  svg g path circle ellipse rect line polyline polygon text tspan defs stop lineargradient radialgradient clippath mask pattern`);
const PSEUDO_CLASSES = words(`
  hover focus focus-visible focus-within active visited link first-child last-child only-child first-of-type
  last-of-type only-of-type open disabled checked not is where has host scope`);
const NTH_PSEUDO_CLASSES = words("nth-child nth-last-child nth-of-type nth-last-of-type");
const PSEUDO_ELEMENTS = words("before after marker placeholder first-line first-letter selection");
const LEGACY_PSEUDO_ELEMENTS = words("before after first-line first-letter");
const ALLOWED_PROPERTIES = words(`
  display box-sizing width min-width max-width height min-height max-height inline-size min-inline-size
  max-inline-size block-size min-block-size max-block-size aspect-ratio ${box("margin")} ${box("padding")}
  overflow overflow-x overflow-y overflow-wrap word-break hyphens float clear position top right bottom left inset inset-inline
  inset-block inset-inline-start inset-inline-end inset-block-start inset-block-end z-index visibility opacity
  vertical-align object-fit object-position
  flex flex-direction flex-wrap flex-flow flex-grow flex-shrink flex-basis order justify-content justify-items
  justify-self align-content align-items align-self place-content place-items place-self gap row-gap column-gap
  grid grid-template grid-template-columns grid-template-rows grid-template-areas grid-auto-columns grid-auto-rows
  grid-auto-flow grid-column grid-column-start grid-column-end grid-row grid-row-start grid-row-end grid-area
  container container-type container-name
  color background background-color background-image background-position background-position-x background-position-y
  background-size background-repeat background-clip background-origin background-blend-mode mix-blend-mode
  filter backdrop-filter clip-path mask mask-image mask-size mask-position mask-repeat
  font font-family font-size font-weight font-style font-variant font-variant-numeric font-feature-settings
  font-variation-settings font-stretch font-optical-sizing
  writing-mode text-orientation
  line-height letter-spacing word-spacing text-align text-align-last text-decoration text-decoration-line
  text-decoration-color text-decoration-style text-decoration-thickness text-underline-offset text-transform
  text-indent text-overflow text-wrap text-shadow white-space tab-size
  ${borderSides} border-radius border-top-left-radius border-top-right-radius border-bottom-left-radius
  border-bottom-right-radius border-start-start-radius border-start-end-radius border-end-start-radius
  border-end-end-radius border-collapse border-spacing outline outline-width outline-style outline-color
  outline-offset box-shadow
  transform transform-origin transform-style translate rotate scale perspective perspective-origin
  backface-visibility
  transition transition-property transition-duration transition-timing-function transition-delay
  animation animation-name animation-duration animation-timing-function animation-delay
  animation-iteration-count animation-direction animation-fill-mode animation-play-state
  animation-timeline animation-range animation-range-start animation-range-end
  scroll-timeline scroll-timeline-name scroll-timeline-axis view-timeline view-timeline-name view-timeline-axis view-timeline-inset timeline-scope
  interpolate-size corner-shape text-box text-box-trim text-box-edge initial-letter
  scrollbar-color scrollbar-width scrollbar-gutter shape-outside shape-margin shape-image-threshold
  -webkit-text-stroke -webkit-text-stroke-width -webkit-text-stroke-color
  counter-reset counter-increment
  list-style list-style-type list-style-position table-layout caption-side empty-cells
  cursor pointer-events user-select content quotes image-rendering color-scheme isolation will-change
  scroll-behavior scroll-margin scroll-margin-top scroll-margin-bottom scroll-snap-type scroll-snap-align
  scroll-snap-stop overscroll-behavior touch-action -webkit-tap-highlight-color appearance -webkit-appearance
  fill fill-opacity stroke stroke-width stroke-opacity stroke-dasharray stroke-dashoffset stroke-linecap
  stroke-linejoin stop-color stop-opacity vector-effect
  appearance -webkit-appearance -webkit-backdrop-filter -webkit-tap-highlight-color backdrop-filter color-scheme
  container container-name container-type isolation will-change touch-action scroll-behavior scroll-snap-align
  scroll-snap-stop scroll-snap-type overscroll-behavior overscroll-behavior-x overscroll-behavior-y
  columns column-count column-width column-span column-fill column-rule column-rule-width column-rule-style column-rule-color
  font-variant-caps font-variant-ligatures font-kerning text-underline-position text-wrap-mode text-wrap-style
  white-space-collapse line-break line-clamp -webkit-line-clamp -webkit-box-orient -webkit-font-smoothing -moz-osx-font-smoothing
  background-attachment -webkit-background-clip -webkit-text-fill-color accent-color caret-color
  border-image border-image-source border-image-slice border-image-width border-image-outset border-image-repeat
  mask-origin mask-clip -webkit-mask -webkit-mask-image -webkit-mask-size -webkit-mask-position -webkit-mask-repeat
  transition-behavior list-style-image counter-set scroll-margin-left scroll-margin-right`);
const ALLOWED_FUNCTIONS = words(`
  var calc min max clamp round mod rem abs sign
  rgb rgba hsl hsla hwb lab lch oklab oklch color color-mix light-dark
  linear-gradient radial-gradient conic-gradient repeating-linear-gradient repeating-radial-gradient repeating-conic-gradient
  translate translatex translatey translatez translate3d rotate rotatex rotatey rotatez rotate3d scale scalex scaley scalez scale3d
  skew skewx skewy matrix matrix3d perspective
  cubic-bezier steps linear
  blur brightness contrast drop-shadow grayscale hue-rotate invert opacity saturate sepia
  repeat minmax fit-content inset circle ellipse polygon url image-set -webkit-image-set env scroll view`);
/** env() only reads the safe-area insets. */
const SAFE_ENV_VARS = words("safe-area-inset-top safe-area-inset-right safe-area-inset-bottom safe-area-inset-left");
const IMAGE_SET_FUNCTIONS = words("image-set -webkit-image-set");
const IMAGE_SET_PARTS = /^(?:url|type|(?:repeating-)?(?:linear|radial|conic)-gradient)$/i;
/** Properties where url() and image-set() may appear when urlsOnlyInImageProperties is on. */
const IMAGE_PROPERTIES = words(`background background-image list-style list-style-image border-image border-image-source
  mask mask-image -webkit-mask -webkit-mask-image`);
/** Properties that may point at an SVG part of the page itself: url(#gradient). */
const SVG_REFERENCE_PROPERTIES = words("fill stroke clip-path filter mask");
const PAGE_REFERENCE_RE = /^#[a-zA-Z_][a-zA-Z0-9_-]{0,63}$/;
/** counter() / counters() styles that draw digits or bullets, never words: with letters, every number is a word. */
const COUNTER_STYLES = words("decimal decimal-leading-zero lower-roman upper-roman disc circle square none");
const COUNTER_PROPERTIES = words("counter-reset counter-set counter-increment");
/**
 * Scoped-CSS mode: what a rule for the page's root box may not set. The box sits between the host's own lines, so it
 * may not move, slide over them, disappear, undo its clipping or mix with what the host paints behind it (shadow-dom
 * mode protects `:host` the same way). What fades, cuts or moves a protected part in it, the check on those parts sees.
 */
const ROOT_REFUSED_RE = /^(?:position|top|right|bottom|left|inset(?:-.+)?|margin(?:-.+)?|transform|translate|rotate|scale|float|order|isolation|mix-blend-mode|contain|overflow(?:-[xy])?|animation(?:-.+)?|zoom)$/;
const NO_VAR_PROPERTIES = words(`content quotes position z-index cursor filter backdrop-filter -webkit-backdrop-filter clip-path
  display visibility pointer-events writing-mode list-style list-style-type text-overflow`);
const PROTECTED_NO_VAR_PROPERTIES = words("opacity transform scale width height max-width max-height min-width min-height inline-size block-size max-inline-size max-block-size font-size overflow overflow-x overflow-y");
const STRING_PROPERTIES = words("font font-family font-feature-settings font-variation-settings grid grid-template grid-template-areas");
const CONTENT_KEYWORDS = words("none normal open-quote close-quote no-open-quote no-close-quote");
const ALLOWED_POSITIONS = words("static relative absolute sticky initial inherit unset revert revert-layer");
const HOOKS_POSITIONS = words("static relative absolute initial inherit unset revert revert-layer");
const MEDIA_TYPES = words("all screen print");
const MEDIA_FEATURES = words(`
  width min-width max-width height min-height max-height aspect-ratio min-aspect-ratio max-aspect-ratio
  orientation prefers-color-scheme prefers-reduced-motion prefers-contrast prefers-reduced-transparency
  hover any-hover pointer any-pointer resolution min-resolution max-resolution forced-colors`);
const RANGE_FEATURES = words("width height aspect-ratio resolution");
const CONTAINER_FEATURES = words(`
  width min-width max-width height min-height max-height inline-size min-inline-size max-inline-size
  block-size min-block-size max-block-size aspect-ratio min-aspect-ratio max-aspect-ratio orientation`);
const CONTAINER_RANGE_FEATURES = words("width height inline-size block-size aspect-ratio");
const RESERVED_CONTAINER_NAMES = words("none and not or initial inherit unset revert revert-layer");
const KEYFRAME_NAME_RE = /^[a-zA-Z][a-zA-Z0-9_-]{0,47}$/;
const RESERVED_ANIMATION_NAMES = words("none initial inherit unset revert revert-layer default");
const CUSTOM_PROP_RE = /^--[a-zA-Z_][a-zA-Z0-9_-]{0,47}$/;
const PLAIN_NAME_RE = /^-?[a-zA-Z_][a-zA-Z0-9_-]{0,63}$/;
/** Attribute names a selector may test besides the page's own data-<prefix>-* attributes. */
const SAFE_ATTR_SELECTOR_RE = /^(?:aria-[a-z]{2,30}|open|hidden|disabled|role|lang|dir)$/;
const FONT_SHORTHAND_KEYWORDS = words(`
  normal italic oblique small-caps bold bolder lighter caption icon menu message-box small-caption status-bar
  xx-small x-small small medium large x-large xx-large xxx-large larger smaller ultra-condensed extra-condensed
  condensed semi-condensed semi-expanded expanded extra-expanded ultra-expanded inherit initial unset revert
  serif sans-serif monospace cursive fantasy system-ui ui-sans-serif ui-serif ui-monospace ui-rounded math emoji fangsong`);
// Fonts that come with the reader's own system: nothing to load, so they are always fine in a font stack.
const SYSTEM_FONT_FAMILIES = new Set([
    "-apple-system", "blinkmacsystemfont", "segoe ui", "helvetica neue", "helvetica", "arial", "verdana", "tahoma", "trebuchet ms",
    "georgia", "cambria", "times new roman", "times", "palatino", "palatino linotype", "book antiqua",
    "sfmono-regular", "sf mono", "menlo", "monaco", "consolas", "cascadia code", "cascadia mono", "liberation mono", "dejavu sans mono", "courier new", "courier",
    "apple color emoji", "segoe ui emoji", "segoe ui symbol", "noto color emoji",
]);
const GENERIC_FONT_FAMILIES = words("serif sans-serif monospace cursive fantasy system-ui ui-sans-serif ui-serif ui-monospace ui-rounded math emoji fangsong inherit initial unset revert");
/** No character takes less than a byte, so text that is far too long is not encoded first. */
export const isOverBytes = (text, max) => text.length > max || new TextEncoder().encode(text).length > max;
const hasEscape = (v) => typeof v === "string" && v.includes("\\");
/** CSS for inside a `<style>` element: what could end the element there is escaped. */
export const escStyleText = (css) => css.replace(/<(?=[/!])/g, String.raw `\3c `);
function locOf(node) {
    const loc = node?.loc;
    return {
        line: loc?.start?.line ?? 1,
        column: loc?.start?.column ?? 1,
    };
}
function listChildren(node) {
    return Array.isArray(node?.children) ? node.children : [];
}
function hasZeroScaleTransform(nodes) {
    for (const n of nodes) {
        if (n.type !== "Function")
            continue;
        const fname = String(n.name ?? "").toLowerCase();
        if (fname === "scale" || fname === "scalex" || fname === "scaley" || fname === "scalez" || fname === "scale3d") {
            const args = listChildren(n).filter((c) => c.type === "Number" || c.type === "Percentage");
            for (const a of args) {
                const raw = Number.parseFloat(String(a.value ?? "1"));
                const val = a.type === "Percentage" ? raw / 100 : raw;
                if (Number.isFinite(val) && Math.abs(val) < 0.25)
                    return true;
            }
        }
        if (fname === "matrix") {
            const nums = listChildren(n).filter((c) => c.type === "Number");
            const sx = nums[0] ? Number.parseFloat(String(nums[0].value ?? "1")) : 1;
            const sy = nums[3] ? Number.parseFloat(String(nums[3].value ?? "1")) : 1;
            if ((Number.isFinite(sx) && Math.abs(sx) < 0.25) || (Number.isFinite(sy) && Math.abs(sy) < 0.25))
                return true;
        }
    }
    return false;
}
function isTinySize(token) {
    if (!token)
        return false;
    if (token.type === "Number") {
        const val = Number.parseFloat(String(token.value ?? "1"));
        return Number.isFinite(val) && val <= 0;
    }
    if (token.type === "Dimension") {
        const val = Number.parseFloat(String(token.value ?? "1"));
        return Number.isFinite(val) && val <= 1;
    }
    if (token.type === "Percentage") {
        const val = Number.parseFloat(String(token.value ?? "1"));
        return Number.isFinite(val) && val <= 0;
    }
    return false;
}
function isTinyFontSize(token) {
    if (!token)
        return false;
    if (token.type === "Number") {
        const val = Number.parseFloat(String(token.value ?? "16"));
        return Number.isFinite(val) && val <= 0;
    }
    if (token.type === "Dimension") {
        const val = Number.parseFloat(String(token.value ?? "16"));
        const unit = String(token.unit ?? "").toLowerCase();
        if (!Number.isFinite(val))
            return false;
        if (unit === "px")
            return val < 8;
        if (unit === "rem" || unit === "em")
            return val < 0.5;
        if (unit === "pt")
            return val < 6;
        return val <= 0;
    }
    return false;
}
let cachedSpareButtonNode = null;
function spareButtonNode(cls) {
    if (cls === "button" && cachedSpareButtonNode) {
        return structuredClone(cachedSpareButtonNode);
    }
    const parsed = convertor.toPlainObject(parse(`:where(:not(.${cls}))`, { context: "selector" }));
    const node = listChildren(parsed)[0];
    if (!node)
        throw new Error("spareLinkSelectorClass failed to parse");
    if (cls === "button")
        cachedSpareButtonNode = node;
    return structuredClone(node);
}
/** The page's root with the weight of one element, whatever element the host made it: `:where()` counts for nothing. */
function lightRootNodes(scopeClass) {
    return listChildren(convertor.toPlainObject(parse(`:where(.${scopeClass}):not(a)`, { context: "selector" })));
}
function makeCtx(spec, context, scopeClass) {
    const allowedElements = new Set(BASE_SELECTOR_ELEMENTS);
    for (const tag of spec.slotTagToName.keys())
        allowedElements.add(tag);
    allowedElements.add(spec.slotTag);
    allowedElements.add(spec.iconTag);
    const stateAttrs = new Set([...behaviourStateAttrs(spec.enabledBehaviours), ...(spec.scenes ? SCENE_STATE_ATTRS : [])].map((a) => `data-${a}`));
    const s = {
        spec,
        ctx: context,
        scopeClass,
        allowedElements,
        errors: [],
        warnings: [],
        media: [],
        mediaSeen: new Set(),
        usedFonts: [],
        fontsSeen: new Set(),
        rules: 0,
        declarations: 0,
        importantCount: 0,
        tooManyErrors: false,
        tooManyWarnings: false,
        inOwnLayer: false,
        hooks: (() => {
            const list = spec.css.hooks?.(context);
            return list ? new Set(list.map((c) => c.replace(/^\./, ""))) : null;
        })(),
        refusedFunctions: new Set((spec.css.refusedFunctions ?? []).map((f) => f.toLowerCase())),
        attrNameOk: (name) => spec.css.attributeSelectorNames
            ? spec.css.attributeSelectorNames.test(name)
            : SAFE_ATTR_SELECTOR_RE.test(name) || stateAttrs.has(name) || (name.startsWith(`data-${spec.behaviourPrefix}-`) && /^[a-z-]{2,30}$/.test(name.slice(spec.behaviourPrefix.length + 6))),
        positions: ALLOWED_POSITIONS,
        err(node, code, params) {
            if (this.errors.length >= DEFAULTS.errors) {
                if (!this.tooManyErrors) {
                    this.tooManyErrors = true;
                    this.errors.push(createIssue("css-too-many-errors", 1, 1, enMessage("css-too-many-errors", { max: DEFAULTS.errors }), { max: DEFAULTS.errors }));
                }
                return;
            }
            const { line, column } = locOf(node);
            this.errors.push(createIssue(code, line, column, enMessage(code, params), params));
        },
        warn(node, code, params) {
            if (this.warnings.length >= DEFAULTS.warnings) {
                if (!this.tooManyWarnings) {
                    this.tooManyWarnings = true;
                    this.warnings.push(createIssue("css-too-many-warnings", 1, 1, enMessage("css-too-many-warnings", { max: DEFAULTS.warnings }), { max: DEFAULTS.warnings }));
                }
                return;
            }
            const { line, column } = locOf(node);
            this.warnings.push(createIssue(code, line, column, enMessage(code, params), params));
        },
    };
    if (spec.css.allowedPositions)
        s.positions = new Set(spec.css.allowedPositions.map((p) => p.toLowerCase()));
    else if (s.hooks)
        s.positions = HOOKS_POSITIONS;
    return s;
}
function validateUrl(urlStr, node, s) {
    const trimmed = urlStr.trim();
    if (!trimmed) {
        s.err(node, "url-not-allowed", { url: trimmed, reason: "empty URL" });
        return null;
    }
    if (PAGE_REFERENCE_RE.test(trimmed))
        return trimmed;
    const address = readAddress(trimmed);
    if (address && isUnsafeScheme(address.url)) {
        s.err(node, "url-not-allowed", { url: trimmed.slice(0, 40), reason: "unsafe scheme" });
        return null;
    }
    const res = judgeMedia(s.spec.media.images, trimmed, s.ctx, { use: "css" });
    if (!res.ok) {
        s.err(node, "url-not-allowed", { url: trimmed.slice(0, 80), reason: res.reason ?? "not an allowed media URL" });
        return null;
    }
    if (!s.mediaSeen.has(res.resolvedSrc)) {
        s.mediaSeen.add(res.resolvedSrc);
        s.media.push(res.resolvedSrc);
    }
    return res.resolvedSrc;
}
function checkFontFamily(node, tokens, s) {
    // Split comma-separated font-family entries
    const groups = [[]];
    for (const t of tokens) {
        if (t.type === "Operator" && String(t.value) === ",") {
            groups.push([]);
        }
        else if (t.type !== "WhiteSpace") {
            groups[groups.length - 1].push(t);
        }
    }
    for (const g of groups) {
        if (g.length === 0)
            continue;
        if (g.length === 1 && g[0]?.type === "Function" && String(g[0].name).toLowerCase() === "var")
            continue;
        let family = "";
        if (g.length === 1 && g[0]?.type === "String") {
            family = String(g[0].value ?? "");
        }
        else if (g.every((t) => t.type === "Identifier")) {
            family = g.map((t) => String(t.name ?? "")).join(" ");
        }
        else {
            continue;
        }
        const lower = family.toLowerCase().trim();
        if (!lower || GENERIC_FONT_FAMILIES.has(lower))
            continue;
        if (!isFontAllowed(s.spec, family)) {
            if (SYSTEM_FONT_FAMILIES.has(lower))
                continue;
            s.err(node, "font-not-allowed", { family });
            return false;
        }
        if (!s.fontsSeen.has(lower)) {
            if (s.fontsSeen.size < s.spec.fonts.maxFonts) {
                s.fontsSeen.add(lower);
                s.usedFonts.push(family);
            }
        }
    }
    return true;
}
/** Record catalogue families named in a custom property value (only with a font catalogue). */
function recordFontFamilies(tokens, s) {
    if (!s.spec.fonts.allowedFamilies && !s.spec.fonts.resolveFamily)
        return;
    const groups = [[]];
    for (const t of tokens) {
        if (t.type === "Operator" && String(t.value) === ",")
            groups.push([]);
        else if (t.type !== "WhiteSpace")
            groups[groups.length - 1].push(t);
    }
    for (const g of groups) {
        const family = g.length === 1 && g[0]?.type === "String"
            ? String(g[0].value ?? "")
            : g.length > 0 && g.every((t) => t.type === "Identifier")
                ? g.map((t) => String(t.name ?? "")).join(" ")
                : "";
        const lower = family.toLowerCase().trim();
        if (!lower || GENERIC_FONT_FAMILIES.has(lower) || s.fontsSeen.has(lower) || !isFontAllowed(s.spec, family))
            continue;
        if (s.fontsSeen.size < s.spec.fonts.maxFonts) {
            s.fontsSeen.add(lower);
            s.usedFonts.push(family);
        }
    }
}
function checkContentValue(decl, tokens, s) {
    const strict = s.spec.css.contentStrings !== true;
    let functions = 0;
    for (const t of tokens) {
        if (t.type === "WhiteSpace")
            continue;
        if (t.type === "Identifier" && CONTENT_KEYWORDS.has(String(t.name ?? "").toLowerCase()))
            continue;
        if (t.type === "String") {
            const val = String(t.value ?? "");
            if (strict && val !== "") {
                s.err(decl, "content-text-not-allowed");
                return false;
            }
            if (val.length > DEFAULTS.stringLength) {
                s.err(decl, "string-too-long", { max: DEFAULTS.stringLength });
                return false;
            }
            continue;
        }
        if (t.type === "Function") {
            const fn = String(t.name ?? "").toLowerCase();
            if (s.refusedFunctions.has(fn)) {
                s.err(t, "function-not-allowed", { name: fn });
                return false;
            }
            if (!strict && (fn === "attr" || fn === "counter" || fn === "counters"))
                continue;
            if (strict && (fn === "counter" || fn === "counters") && ++functions === 1 && checkStrictCounter(t, fn))
                continue;
        }
        s.err(decl, strict ? "content-text-not-allowed" : "content-not-allowed");
        return false;
    }
    return true;
}
/** counter(name[, style]) or counters(name, ""[, style]) with a digit or bullet style. */
function checkStrictCounter(fn, name) {
    const args = listChildren(fn).filter((c) => c.type !== "WhiteSpace" && !(c.type === "Operator" && String(c.value) === ","));
    const [counter, ...rest] = args;
    if (counter?.type !== "Identifier" || !PLAIN_NAME_RE.test(String(counter.name ?? "")))
        return false;
    if (name === "counters") {
        const sep = rest.shift();
        if (sep?.type !== "String" || String(sep.value ?? "").length > 3 || /[\p{L}\p{N}]/u.test(String(sep.value ?? "")))
            return false;
    }
    if (rest.length > 1)
        return false;
    const style = rest[0];
    return !style || (style.type === "Identifier" && COUNTER_STYLES.has(String(style.name ?? "").toLowerCase()));
}
function checkValueNodes(decl, prop, nodes, opts, s) {
    for (const n of nodes) {
        if (n.type === "Raw") {
            s.err(n, "css-invalid-value", { prop });
            return false;
        }
        // Nobody needs one in a word, and it hides from a reader what the word says.
        if (hasEscape(n.type === "Dimension" ? n.unit : n.type === "Hash" ? n.value : n.name)) {
            s.err(n, "css-escape-not-allowed", { where: "values, except between quotes" });
            return false;
        }
        if (n.type === "String") {
            if (!opts.allowString) {
                s.err(n, "string-not-allowed", { prop });
                return false;
            }
            const v = String(n.value ?? "");
            if (v.length > DEFAULTS.stringLength) {
                s.err(n, "string-too-long", { max: DEFAULTS.stringLength });
                return false;
            }
            continue;
        }
        if (n.type === "Url") {
            if (!opts.allowUrl && !(SVG_REFERENCE_PROPERTIES.has(prop) && PAGE_REFERENCE_RE.test(String(n.value ?? "").trim()))) {
                s.err(n, "url-not-allowed", { url: String(n.value ?? ""), reason: "urls are not allowed here" });
                return false;
            }
            const resolved = validateUrl(String(n.value ?? ""), n, s);
            if (resolved === null)
                return false;
            n.value = resolved;
            continue;
        }
        if (n.type === "Dimension") {
            const val = Number.parseFloat(String(n.value ?? "0"));
            const unit = String(n.unit ?? "").toLowerCase();
            if ((unit in ABSOLUTE_UNITS && Math.abs(val * ABSOLUTE_UNITS[unit]) > DEFAULTS.px) ||
                ((unit === "vw" || unit === "vh" || unit === "dvh" || unit === "svh" || unit === "lvh" || unit === "vmin" || unit === "vmax") && Math.abs(val) > DEFAULTS.viewport) ||
                ((unit === "em" || unit === "rem") && Math.abs(val) > DEFAULTS.fontRelative)) {
                s.err(n, "number-range", { prop });
                return false;
            }
            continue;
        }
        if (n.type === "Function") {
            const fn = String(n.name ?? "").toLowerCase();
            if (!ALLOWED_FUNCTIONS.has(fn) || s.refusedFunctions.has(fn)) {
                s.err(n, "function-not-allowed", { name: fn });
                return false;
            }
            if (fn === "env") {
                const ref = listChildren(n).find((c) => c.type !== "WhiteSpace");
                if (ref?.type !== "Identifier" || !SAFE_ENV_VARS.has(String(ref.name ?? "").toLowerCase())) {
                    s.err(n, "function-not-allowed", { name: fn });
                    return false;
                }
                const rest = listChildren(n).slice(listChildren(n).indexOf(ref) + 1);
                const comma = rest.findIndex((c) => c.type === "Operator" && String(c.value) === ",");
                if (comma !== -1 && !checkValueNodes(decl, prop, rest.slice(comma + 1), opts, s))
                    return false;
                continue;
            }
            if (IMAGE_SET_FUNCTIONS.has(fn)) {
                if (!opts.allowUrl) {
                    s.err(n, "url-not-allowed", { url: "", reason: "urls are not allowed here" });
                    return false;
                }
                // image-set("a.png" 1x, url(b.png) 2x): a string here is an address, so it goes through the same check. var() and
                // the like could bring one in from a place where it was only text.
                for (const c of listChildren(n)) {
                    if (c.type === "String") {
                        const resolved = validateUrl(String(c.value ?? ""), c, s);
                        if (resolved === null)
                            return false;
                        c.value = resolved;
                    }
                    else if (c.type === "Function" && !IMAGE_SET_PARTS.test(String(c.name))) {
                        s.err(c, "url-not-allowed", { url: `${String(c.name)}()`, reason: `write the address itself in ${fn}()` });
                        return false;
                    }
                    else if (!checkValueNodes(decl, prop, [c], { ...opts, allowString: false }, s))
                        return false;
                }
                continue;
            }
            if (fn === "var") {
                if (!opts.allowVar) {
                    s.err(n, opts.targetsProtectedSlot ? "protected-slot-var" : "var-not-allowed", { prop });
                    return false;
                }
                const args = listChildren(n).filter((c) => c.type !== "WhiteSpace");
                const first = args[0];
                if (!first || first.type !== "Identifier" || !CUSTOM_PROP_RE.test(String(first.name ?? ""))) {
                    s.err(n, "css-invalid-value", { prop });
                    return false;
                }
                // Validate any fallback tokens inside var(--x, fallback)
                const commaIdx = args.findIndex((c) => c.type === "Operator" && String(c.value) === ",");
                if (commaIdx !== -1 && !checkValueNodes(decl, prop, args.slice(commaIdx + 1), opts, s))
                    return false;
                continue;
            }
            if (fn === "url") {
                if (!opts.allowUrl) {
                    s.err(n, "url-not-allowed", { url: "", reason: "urls are not allowed here" });
                    return false;
                }
                const arg = listChildren(n).find((c) => c.type === "String" || c.type === "Raw");
                const rawUrl = arg ? String(arg.value ?? "") : "";
                const resolved = validateUrl(rawUrl, n, s);
                if (resolved === null)
                    return false;
                if (arg)
                    arg.value = resolved;
                continue;
            }
            if (!checkValueNodes(decl, prop, listChildren(n), opts, s))
                return false;
        }
    }
    return true;
}
/** Those that move something. The site turns them off for visitors who asked for less motion, and that has to win. */
const MOTION_RE = /^(?:-webkit-)?(?:animation|transition)(?:-|$)|^scroll-behavior$/;
/**
 * Whether `!important` can stay on this declaration. A `:host` rule would undo the site's containment with it, browsers
 * drop a declaration in @keyframes that has it, and the first layer, where it wins from everything, is the package's own.
 * `revert-layer` goes back past the other rules then, to a layer that the checks do not follow.
 */
function keepsImportant(prop, value, opts, s) {
    if (opts.hostOnly || opts.inFrame || s.inOwnLayer || MOTION_RE.test(prop))
        return false;
    return !/revert-layer|\\/i.test(value ? valueText(value) : "");
}
function cleanDeclaration(decl, opts, s) {
    if (decl.type !== "Declaration") {
        s.err(decl, "css-parse-error");
        return false;
    }
    s.declarations++;
    if (s.declarations > s.spec.css.maxDeclarations) {
        s.err(decl, "css-too-many-declarations", { max: s.spec.css.maxDeclarations });
        return false;
    }
    const rawProp = String(decl.property ?? "");
    if (hasEscape(rawProp)) {
        s.err(decl, "css-escape-not-allowed", { where: "property names" });
        return false;
    }
    const isCustomProp = rawProp.startsWith("--");
    const prop = isCustomProp ? rawProp : rawProp.toLowerCase();
    if (opts.hostOnly && (!isCustomProp || !CUSTOM_PROP_RE.test(prop))) {
        s.err(decl, "host-custom-prop-only");
        return false;
    }
    if (isCustomProp) {
        if (!CUSTOM_PROP_RE.test(prop)) {
            s.err(decl, "property-not-allowed", { prop });
            return false;
        }
        // Unknown host variables are refused wherever they are set, :host included.
        if (s.spec.css.strictHostVariables &&
            s.spec.css.hostVariablePrefix &&
            prop.startsWith(s.spec.css.hostVariablePrefix) &&
            s.spec.css.allowedVariables &&
            !s.spec.css.allowedVariables.includes(prop)) {
            s.err(decl, "property-not-allowed", { prop });
            return false;
        }
    }
    else if (!ALLOWED_PROPERTIES.has(prop)) {
        s.err(decl, "property-not-allowed", { prop });
        return false;
    }
    if (opts.rootOnly && !isCustomProp && (ROOT_REFUSED_RE.test(prop) || s.spec.css.rootRefusedProperties?.test(prop))) {
        s.err(decl, "root-property", { prop });
        return false;
    }
    if (decl.important) {
        // Browsers read `!IMPORTANT` and `!\69mportant` too. They drop a declaration with another word there.
        if (decl.important !== true && ident.decode(String(decl.important)).toLowerCase() !== "important") {
            s.err(decl, "css-invalid-value", { prop });
            return false;
        }
        s.importantCount++;
        const allowed = s.spec.css.allowImportant === true;
        decl.important = allowed && keepsImportant(prop, decl.value, opts, s);
        if (!decl.important)
            s.warn(decl, allowed ? "css-important-not-here" : "css-important-stripped", { prop });
    }
    const valueNode = decl.value;
    if (!valueNode || valueNode.type !== "Value") {
        s.err(decl, "css-invalid-value", { prop });
        return false;
    }
    const tokens = listChildren(valueNode);
    const allowVar = !NO_VAR_PROPERTIES.has(prop) && !(opts.targetsProtectedSlot && PROTECTED_NO_VAR_PROPERTIES.has(prop));
    if (prop === "content") {
        return checkContentValue(decl, tokens, s);
    }
    if (!checkValueNodes(decl, prop, tokens, {
        allowUrl: s.spec.css.urlsOnlyInImageProperties === false || isCustomProp || IMAGE_PROPERTIES.has(prop),
        allowString: isCustomProp || STRING_PROPERTIES.has(prop),
        allowVar,
        targetsProtectedSlot: opts.targetsProtectedSlot,
    }, s)) {
        return false;
    }
    const firstToken = tokens.find((c) => c.type !== "WhiteSpace");
    const firstIdent = firstToken?.type === "Identifier" ? String(firstToken.name ?? "").toLowerCase() : "";
    // A counter may count, but not draw an amount or a phone number that is not in the page's text.
    const counts = (t) => t.type === "WhiteSpace" || t.type === "Identifier" || (t.type === "Number" && Number.isInteger(Number(t.value)) && Math.abs(Number(t.value)) <= DEFAULTS.counterValue);
    if (COUNTER_PROPERTIES.has(prop) && !tokens.every(counts)) {
        s.err(decl, "counter-value", { prop, max: DEFAULTS.counterValue });
        return false;
    }
    if (opts.rootOnly && prop === "display" && tokens.some((t) => t.type !== "WhiteSpace" && (t.type !== "Identifier" || /^(?:none|contents)$/i.test(String(t.name ?? ""))))) {
        s.err(decl, "root-property", { prop: "display: none, contents or var()" });
        return false;
    }
    if (prop === "position" && !s.positions.has(firstIdent)) {
        s.err(decl, "position-not-allowed", { value: firstIdent || "unknown" });
        return false;
    }
    if (prop === "z-index") {
        if (firstToken?.type === "Number") {
            const z = Number.parseFloat(String(firstToken.value ?? "0"));
            if (Math.abs(z) > s.spec.css.zIndexLimit) {
                s.err(decl, "z-index-range", { max: s.spec.css.zIndexLimit });
                return false;
            }
        }
        else if (firstIdent !== "auto" && firstIdent !== "inherit" && firstIdent !== "initial" && firstIdent !== "unset") {
            s.err(decl, "z-index-invalid");
            return false;
        }
    }
    if (prop === "font-family" && !checkFontFamily(decl, tokens, s)) {
        return false;
    }
    // A theme variable (`--x-font-heading: "Bebas Neue", sans-serif`) names its fonts too: record the
    // catalogue families in it so their @font-face is loaded. Never an error: a custom property may
    // hold any string.
    if (isCustomProp)
        recordFontFamilies(tokens, s);
    if (prop === "font") {
        // Check any quoted or trailing family identifiers that aren't CSS font shorthand keywords
        const nonKeywords = tokens.filter((t) => t.type === "String" ||
            (t.type === "Identifier" && !FONT_SHORTHAND_KEYWORDS.has(String(t.name ?? "").toLowerCase())));
        if (nonKeywords.length > 0 && !checkFontFamily(decl, nonKeywords, s))
            return false;
    }
    if (prop === "text-indent" && firstToken?.type === "Dimension") {
        const val = Number.parseFloat(String(firstToken.value ?? "0"));
        if (val < MIN_TEXT_INDENT) {
            s.err(decl, "hidden-text");
            return false;
        }
    }
    // Protected slot anti-hiding enforcement
    if (opts.targetsProtectedSlot) {
        if (prop === "display" && firstIdent === "none") {
            s.err(decl, "protected-slot-hidden", { reason: "display: none" });
            return false;
        }
        if (prop === "visibility" && (firstIdent === "hidden" || firstIdent === "collapse")) {
            s.err(decl, "protected-slot-hidden", { reason: `visibility: ${firstIdent}` });
            return false;
        }
        if (prop === "pointer-events" && firstIdent === "none") {
            s.err(decl, "protected-slot-disabled");
            return false;
        }
        if (prop === "opacity" && (firstToken?.type === "Number" || firstToken?.type === "Percentage")) {
            const raw = Number.parseFloat(String(firstToken.value ?? "1"));
            const op = firstToken.type === "Percentage" ? raw / 100 : raw;
            if (op < 0.5) {
                s.err(decl, "protected-slot-hidden", { reason: "opacity below 0.5" });
                return false;
            }
        }
        if (prop === "clip-path" && firstIdent !== "none") {
            s.err(decl, "protected-slot-hidden", { reason: "clip-path" });
            return false;
        }
        if (prop === "transform" && hasZeroScaleTransform(tokens)) {
            s.err(decl, "protected-slot-hidden", { reason: "scale transform below 0.25" });
            return false;
        }
        if (prop === "scale" && firstToken && (firstToken.type === "Number" || firstToken.type === "Percentage")) {
            const raw = Number.parseFloat(String(firstToken.value ?? "1"));
            const val = firstToken.type === "Percentage" ? raw / 100 : raw;
            if (Math.abs(val) < 0.25) {
                s.err(decl, "protected-slot-hidden", { reason: "scale below 0.25" });
                return false;
            }
        }
        if (/^(?:max-)?(?:width|height|inline-size|block-size)$/.test(prop) && isTinySize(firstToken)) {
            s.err(decl, "protected-slot-hidden", { reason: `${prop} collapsed to zero` });
            return false;
        }
        if (prop === "font-size" && isTinyFontSize(firstToken)) {
            s.err(decl, "protected-slot-hidden", { reason: "font-size too small" });
            return false;
        }
    }
    decl.property = prop;
    return true;
}
function cleanBlock(block, opts, s) {
    const kept = [];
    for (const child of listChildren(block)) {
        if (cleanDeclaration(child, opts, s))
            kept.push(child);
    }
    block.children = kept;
    return kept;
}
/** An attribute test's value is a plain string or name of at most 100 characters, without escapes. */
function attrValueOk(n) {
    const v = n.value;
    if (!v)
        return true;
    const raw = String(v.type === "String" ? v.value ?? "" : v.name ?? "");
    return (v.type === "String" || v.type === "Identifier") && !hasEscape(raw) && raw.length <= 100;
}
function checkSimpleSelector(n, opts, s) {
    switch (n.type) {
        case "TypeSelector": {
            const rawName = String(n.name ?? "");
            if (rawName === "*") {
                if (opts.inNot) {
                    s.err(n, "selector-universal");
                    return { ok: false, protectedHit: false };
                }
                return { ok: true, protectedHit: false };
            }
            if (hasEscape(rawName)) {
                s.err(n, "css-escape-not-allowed", { where: "selectors" });
                return { ok: false, protectedHit: false };
            }
            const el = rawName.toLowerCase();
            if (!s.allowedElements.has(el)) {
                s.err(n, "selector-element", { tag: el });
                return { ok: false, protectedHit: false };
            }
            return { ok: true, protectedHit: s.spec.protectedSlotTags.has(el) };
        }
        case "ClassSelector": {
            const rawName = String(n.name ?? "");
            if (hasEscape(rawName)) {
                s.err(n, "css-escape-not-allowed", { where: "selectors" });
                return { ok: false, protectedHit: false };
            }
            if (!PLAIN_NAME_RE.test(rawName)) {
                s.err(n, "selector-class", { name: rawName });
                return { ok: false, protectedHit: false };
            }
            if (s.hooks && !s.hooks.has(rawName)) {
                s.err(n, "selector-hook-class", { name: rawName });
                return { ok: false, protectedHit: false };
            }
            return { ok: true, protectedHit: s.spec.protectedSlotClasses.has(rawName.toLowerCase()) };
        }
        case "IdSelector": {
            const rawName = String(n.name ?? "");
            if (s.hooks || hasEscape(rawName) || !PLAIN_NAME_RE.test(rawName)) {
                s.err(n, "selector-id", { name: rawName });
                return { ok: false, protectedHit: false };
            }
            return { ok: true, protectedHit: false };
        }
        case "AttributeSelector": {
            const attrNode = n.name;
            const attrName = String(attrNode?.name ?? "").toLowerCase();
            const allowedAttr = s.hooks ? attrName === "open" && !n.matcher && !n.flags : s.attrNameOk(attrName) && !n.flags && attrValueOk(n);
            if (hasEscape(attrName) || !allowedAttr) {
                s.err(n, "selector-attr", { name: attrName });
                return { ok: false, protectedHit: false };
            }
            let protectedHit = false;
            if (attrName === "name" && n.value) {
                const val = String(n.value.value ?? n.value.name ?? "").replace(/^["']|["']$/g, "");
                if (s.spec.protectedSlotNames.has(val))
                    protectedHit = true;
            }
            return { ok: true, protectedHit };
        }
        case "PseudoClassSelector": {
            const name = String(n.name ?? "").toLowerCase();
            if (hasEscape(name)) {
                s.err(n, "css-escape-not-allowed", { where: "selectors" });
                return { ok: false, protectedHit: false };
            }
            if (LEGACY_PSEUDO_ELEMENTS.has(name)) {
                if (!opts.last) {
                    s.err(n, "selector-pseudo", { name: `:${name}` });
                    return { ok: false, protectedHit: false };
                }
                return { ok: true, protectedHit: false };
            }
            if (NTH_PSEUDO_CLASSES.has(name))
                return { ok: true, protectedHit: false };
            if (name === "has" && s.spec.css.allowHas !== true) {
                s.err(n, "selector-has");
                return { ok: false, protectedHit: false };
            }
            if (name === "not" || name === "is" || name === "where" || name === "has") {
                let protectedHit = false;
                const innerChildren = listChildren(n);
                for (const arg of innerChildren) {
                    const list = arg.type === "SelectorList" ? listChildren(arg) : [arg];
                    for (const sub of list) {
                        const subNodes = sub.type === "Selector" ? listChildren(sub) : [sub];
                        for (const sn of subNodes) {
                            if (sn.type === "Combinator")
                                continue;
                            const res = checkSimpleSelector(sn, { inNot: name === "not", last: false }, s);
                            if (!res.ok)
                                return { ok: false, protectedHit: false };
                            if (res.protectedHit)
                                protectedHit = true;
                        }
                    }
                }
                return { ok: true, protectedHit };
            }
            if (!PSEUDO_CLASSES.has(name)) {
                s.err(n, "selector-pseudo", { name: `:${name}` });
                return { ok: false, protectedHit: false };
            }
            return { ok: true, protectedHit: false };
        }
        case "PseudoElementSelector": {
            const name = String(n.name ?? "").toLowerCase();
            if (!opts.last || hasEscape(name) || !PSEUDO_ELEMENTS.has(name)) {
                s.err(n, "selector-pseudo", { name: `::${name}` });
                return { ok: false, protectedHit: false };
            }
            return { ok: true, protectedHit: false };
        }
        default:
            s.err(n, "selector-not-scoped");
            return { ok: false, protectedHit: false };
    }
}
function sparePrimaryButton(sel, s) {
    const cls = s.spec.spareLinkSelectorClass;
    if (!cls)
        return;
    const nodes = listChildren(sel);
    let start = nodes.length;
    while (start > 0 && nodes[start - 1]?.type !== "Combinator")
        start--;
    const subject = nodes.slice(start);
    const isLink = subject.some((n) => n.type === "TypeSelector" && String(n.name ?? "").toLowerCase() === "a");
    const named = subject.some((n) => n.type === "ClassSelector" || n.type === "IdSelector" || n.type === "AttributeSelector");
    if (!isLink || named)
        return;
    const at = subject.findIndex((n) => n.type === "PseudoElementSelector");
    nodes.splice(at === -1 ? nodes.length : start + at, 0, spareButtonNode(cls));
    sel.children = nodes;
}
function checkAndRewriteSelector(sel, s) {
    if (sel.type !== "Selector") {
        s.err(sel, "css-parse-error");
        return { ok: false, hostOnly: false, targetsProtectedSlot: false };
    }
    const nodes = listChildren(sel);
    if (nodes.length === 0) {
        s.err(sel, "selector-not-scoped");
        return { ok: false, hostOnly: false, targetsProtectedSlot: false };
    }
    if (nodes.filter((n) => n.type !== "Combinator").length > DEFAULTS.simpleSelectorsPerSelector) {
        s.err(sel, "selector-too-complex", { compounds: DEFAULTS.compoundsPerSelector, simples: DEFAULTS.simpleSelectorsPerSelector });
        return { ok: false, hostOnly: false, targetsProtectedSlot: false };
    }
    // Rewrite leading `html`, `body`, or `:root` to `.${rootClass}` in both modes.
    const first = nodes[0];
    const isDocRoot = (first.type === "TypeSelector" && ["html", "body"].includes(String(first.name ?? "").toLowerCase())) ||
        (first.type === "PseudoClassSelector" && String(first.name ?? "").toLowerCase() === "root");
    if (isDocRoot) {
        if (s.hooks) {
            s.err(first, "selector-not-hooked", { hooks: [...s.hooks].slice(0, 3).map((c) => `.${c}`).join(", ") });
            return { ok: false, hostOnly: false, targetsProtectedSlot: false };
        }
        nodes[0] = { type: "ClassSelector", name: s.scopeClass };
    }
    const compounds = [[]];
    for (const n of nodes) {
        if (n.type === "Combinator") {
            if (![" ", ">", "+", "~"].includes(String(n.name ?? ""))) {
                s.err(n, "selector-combinator", { combinator: String(n.name ?? "") });
                return { ok: false, hostOnly: false, targetsProtectedSlot: false };
            }
            compounds.push([]);
        }
        else {
            compounds[compounds.length - 1].push(n);
        }
    }
    if (compounds.some((c) => c.length === 0)) {
        s.err(sel, "selector-not-scoped");
        return { ok: false, hostOnly: false, targetsProtectedSlot: false };
    }
    if (compounds.length > DEFAULTS.compoundsPerSelector || specificityOf(sel).some((n) => n >= COLUMN)) {
        s.err(sel, "selector-too-complex", { compounds: DEFAULTS.compoundsPerSelector, simples: DEFAULTS.simpleSelectorsPerSelector });
        return { ok: false, hostOnly: false, targetsProtectedSlot: false };
    }
    const firstCompound = compounds[0];
    const isHostOrScope = (n) => n.type === "PseudoClassSelector" && ["host", "scope"].includes(String(n.name ?? "").toLowerCase());
    if (s.hooks && !firstCompound.some(isHostOrScope) && !firstCompound.some((n) => n.type === "ClassSelector" && s.hooks.has(String(n.name ?? "")))) {
        s.err(firstCompound[0], "selector-not-hooked", { hooks: [...s.hooks].slice(0, 3).map((c) => `.${c}`).join(", ") });
        return { ok: false, hostOnly: false, targetsProtectedSlot: false };
    }
    let hostOnly = false;
    if (firstCompound.some(isHostOrScope)) {
        if (firstCompound.length !== 1 || firstCompound[0]?.children) {
            s.err(firstCompound[0], "selector-host", { reason: "Use :host / :scope on its own, without parentheses or attached selectors." });
            return { ok: false, hostOnly: false, targetsProtectedSlot: false };
        }
        const kind = String(firstCompound[0]?.name ?? "").toLowerCase();
        if (s.spec.isolation === "shadow-dom" && kind === "host" && compounds.length === 1) {
            hostOnly = true;
        }
    }
    let targetsProtectedSlot = false;
    for (let i = 0; i < compounds.length; i++) {
        const compound = compounds[i];
        for (let j = 0; j < compound.length; j++) {
            const n = compound[j];
            if (i === 0 && j === 0 && isHostOrScope(n))
                continue;
            if (isHostOrScope(n)) {
                s.err(n, "selector-host", { reason: "Only use :host / :scope at the start of a selector." });
                return { ok: false, hostOnly: false, targetsProtectedSlot: false };
            }
            const last = i === compounds.length - 1 && j === compound.length - 1;
            const res = checkSimpleSelector(n, { inNot: false, last }, s);
            if (!res.ok)
                return { ok: false, hostOnly: false, targetsProtectedSlot: false };
            if (res.protectedHit)
                targetsProtectedSlot = true;
        }
    }
    let rootOnly = false;
    if (s.spec.isolation === "scoped-css") {
        const startsAtRoot = isHostOrScope(firstCompound[0]) || firstCompound.some((n) => n.type === "ClassSelector" && String(n.name ?? "") === s.scopeClass);
        if (startsAtRoot) {
            // Siblings of the root are the host's own elements.
            const next = nodes.find((n) => n.type === "Combinator");
            if (next && ["+", "~"].includes(String(next.name ?? ""))) {
                s.err(next, "selector-host", { reason: "The page's root has no siblings you can style." });
                return { ok: false, hostOnly: false, targetsProtectedSlot: false };
            }
            rootOnly = compounds.length === 1;
        }
        sparePrimaryButton(sel, s);
        const scopeNode = { type: "ClassSelector", name: s.scopeClass };
        const head = nodes[0];
        if (isHostOrScope(head)) {
            nodes[0] = scopeNode;
        }
        else if (!startsAtRoot) {
            nodes.unshift(scopeNode, { type: "Combinator", name: " " });
        }
    }
    else {
        // Shadow DOM mode: rewrite leading `:scope` to `.${rootClass}` while keeping `:host` intact.
        if (isHostOrScope(nodes[0]) && String(nodes[0].name ?? "").toLowerCase() === "scope") {
            nodes[0] = { type: "ClassSelector", name: s.scopeClass };
        }
        // On its own `body` keeps the weight of the class, so it goes before what the host's base styles give the root.
        if (first.type === "TypeSelector" && isDocRoot && compounds.length > 1)
            nodes.splice(0, 1, ...lightRootNodes(s.scopeClass));
    }
    sel.children = nodes;
    return { ok: true, hostOnly, rootOnly, targetsProtectedSlot };
}
function cleanRule(rule, s) {
    s.rules++;
    if (s.rules > s.spec.css.maxRules) {
        s.err(rule, "css-too-many-rules", { max: s.spec.css.maxRules });
        return null;
    }
    const prelude = rule.prelude;
    if (!prelude || prelude.type !== "SelectorList") {
        s.err(prelude ?? rule, "css-parse-error");
        return null;
    }
    const kept = [];
    let hostOnly = false;
    let rootOnly = false;
    let targetsProtectedSlot = false;
    for (const sel of listChildren(prelude)) {
        if (kept.length >= DEFAULTS.selectorsPerRule) {
            s.err(sel, "too-many-selectors", { max: DEFAULTS.selectorsPerRule });
            break;
        }
        const res = checkAndRewriteSelector(sel, s);
        if (!res.ok)
            continue;
        hostOnly = hostOnly || res.hostOnly;
        rootOnly = rootOnly || res.rootOnly === true;
        targetsProtectedSlot = targetsProtectedSlot || res.targetsProtectedSlot;
        kept.push(sel);
    }
    if (kept.length === 0)
        return null;
    prelude.children = kept;
    const block = rule.block;
    if (!block || !Array.isArray(block.children))
        return null;
    // What the page draws itself in `::before` or `::after` can come and go. What it does to the text on it is looked at later.
    const draws = targetsProtectedSlot && listChildren(block).some((d) => String(d.property ?? "").toLowerCase() === "content") && kept.every((sel) => { const last = listChildren(sel).at(-1); return last?.type === "PseudoElementSelector" && /^(?:before|after)$/i.test(String(last.name)); });
    const keptDecls = cleanBlock(block, { hostOnly, rootOnly, targetsProtectedSlot: targetsProtectedSlot && !draws }, s);
    return keptDecls.length > 0 ? rule : null;
}
function checkMediaCondition(cond, allowedFeatures, allowedRangeFeatures) {
    if (cond.type !== "Condition" || !Array.isArray(cond.children))
        return false;
    const simpleVal = (v) => !v || v.type === "Number" || v.type === "Dimension" || v.type === "Ratio" || v.type === "Identifier";
    for (const c of listChildren(cond)) {
        if (c.type === "Identifier") {
            if (!["and", "or", "not"].includes(String(c.name ?? "").toLowerCase()))
                return false;
        }
        else if (c.type === "Condition") {
            if (!checkMediaCondition(c, allowedFeatures, allowedRangeFeatures))
                return false;
        }
        else if (c.type === "Feature") {
            if (!allowedFeatures.has(String(c.name ?? "").toLowerCase()))
                return false;
            if (!simpleVal(c.value))
                return false;
        }
        else if (c.type === "FeatureRange") {
            const parts = [c.left, c.middle, c.right].filter(Boolean);
            const idents = parts.filter((p) => p.type === "Identifier");
            if (idents.length !== 1 || !allowedRangeFeatures.has(String(idents[0]?.name ?? "").toLowerCase()))
                return false;
            if (!parts.every((p) => p.type === "Identifier" || p.type === "Number" || p.type === "Dimension" || p.type === "Ratio"))
                return false;
        }
        else {
            return false;
        }
    }
    return true;
}
function checkMediaPrelude(prelude) {
    const children = listChildren(prelude);
    const list = children[0];
    if (children.length !== 1 || list?.type !== "MediaQueryList" || !Array.isArray(list.children))
        return false;
    for (const q of listChildren(list)) {
        if (q.type !== "MediaQuery")
            return false;
        const mod = q.modifier;
        if (mod !== null && mod !== undefined && !["not", "only"].includes(String(mod).toLowerCase()))
            return false;
        const mediaType = q.mediaType;
        if (mediaType !== null && mediaType !== undefined && !MEDIA_TYPES.has(String(mediaType).toLowerCase()))
            return false;
        const cond = q.condition;
        if (cond && !checkMediaCondition(cond, MEDIA_FEATURES, RANGE_FEATURES))
            return false;
    }
    return true;
}
function checkContainerPrelude(prelude) {
    const parts = listChildren(prelude);
    if (!prelude || parts.length === 0 || parts.length > 2)
        return false;
    let cond = parts[0];
    if (parts.length === 2) {
        const id = parts[0];
        if (id.type !== "Identifier" || hasEscape(id.name) || !PLAIN_NAME_RE.test(String(id.name ?? "")) || RESERVED_CONTAINER_NAMES.has(String(id.name ?? "").toLowerCase())) {
            return false;
        }
        cond = parts[1];
    }
    return checkMediaCondition(cond, CONTAINER_FEATURES, CONTAINER_RANGE_FEATURES);
}
function checkSupportsPrelude(prelude, s) {
    const children = listChildren(prelude);
    if (children.length !== 1)
        return false;
    const walkCond = (cond) => {
        if (cond.type !== "Condition" || !Array.isArray(cond.children))
            return false;
        for (const c of listChildren(cond)) {
            if (c.type === "Identifier") {
                if (!["and", "or", "not"].includes(String(c.name ?? "").toLowerCase()))
                    return false;
            }
            else if (c.type === "Condition") {
                if (!walkCond(c))
                    return false;
            }
            else if (c.type === "SupportsDeclaration") {
                const d = c.declaration;
                const prop = String(d?.property ?? "").toLowerCase();
                const val = d?.value;
                if (!d || d.type !== "Declaration" || d.important || !/^-?[a-z][a-z0-9-]*$/.test(prop) || val?.type !== "Value") {
                    return false;
                }
                if (!checkValueNodes(d, prop, listChildren(val), { allowUrl: false, allowString: false, allowVar: true, targetsProtectedSlot: false }, s)) {
                    return false;
                }
            }
            else {
                return false;
            }
        }
        return true;
    };
    return walkCond(children[0]);
}
function cleanKeyframes(node, s) {
    const parts = listChildren(node.prelude);
    const id = parts[0];
    const name = id?.type === "Identifier" ? String(id.name ?? "") : id?.type === "String" ? "" : "";
    if (parts.length !== 1 || !id || hasEscape(name) || !KEYFRAME_NAME_RE.test(name) || RESERVED_ANIMATION_NAMES.has(name.toLowerCase())) {
        s.err(id ?? node, "keyframes-name");
        return null;
    }
    const block = node.block;
    if (!block || !Array.isArray(block.children))
        return null;
    const kept = [];
    for (const frame of listChildren(block)) {
        if (frame.type !== "Rule") {
            s.err(frame, "keyframes-invalid");
            continue;
        }
        const selList = frame.prelude;
        if (!selList || selList.type !== "SelectorList") {
            s.err(frame, "keyframes-invalid");
            continue;
        }
        let validFrame = true;
        for (const sel of listChildren(selList)) {
            const selParts = listChildren(sel);
            if (selParts.length !== 1)
                validFrame = false;
            const p = selParts[0];
            if (!p) {
                validFrame = false;
                continue;
            }
            if (p.type === "TypeSelector" && ["from", "to"].includes(String(p.name ?? "").toLowerCase()))
                continue;
            if (p.type === "Percentage")
                continue;
            validFrame = false;
        }
        if (!validFrame) {
            s.err(frame, "keyframes-invalid");
            continue;
        }
        const frameBlock = frame.block;
        if (!frameBlock || !Array.isArray(frameBlock.children))
            continue;
        const decls = cleanBlock(frameBlock, { hostOnly: false, inFrame: true, targetsProtectedSlot: false }, s);
        if (decls.length > 0)
            kept.push(frame);
    }
    if (kept.length === 0)
        return null;
    block.children = kept;
    return node;
}
const LAYER_RE = /^[a-zA-Z][a-zA-Z0-9_-]{0,47}(?:\.[a-zA-Z][a-zA-Z0-9_-]{0,47}){0,3}$/;
/** Names of the package's own layers, such as the one that lifts protected parts. */
const OWN_LAYER_RE = /^ap-/i;
/** `@layer a, b;`, `@layer a { … }` and `@layer { … }`. */
function cleanLayer(node, depth, s) {
    const names = listChildren(node.prelude).flatMap((list) => listChildren(list));
    const block = node.block;
    if (names.some((n) => n.type !== "Layer" || hasEscape(n.name) || !LAYER_RE.test(String(n.name)) || RESERVED_ANIMATION_NAMES.has(String(n.name).toLowerCase())) || (block ? names.length > 1 : names.length === 0)) {
        s.err(node, "layer-name");
        return null;
    }
    // Without a shadow root the site's own layers are in the same list, so the page's get names of their own.
    if (s.spec.isolation === "scoped-css")
        for (const n of names)
            n.name = `${s.scopeClass}-${String(n.name)}`;
    if (!block)
        return node;
    const around = s.inOwnLayer;
    s.inOwnLayer ||= names.some((n) => OWN_LAYER_RE.test(String(n.name)));
    const kept = cleanNodeList(listChildren(block), depth + 1, s);
    s.inOwnLayer = around;
    // An empty named layer still sets the order.
    if (kept.length === 0 && names.length === 0)
        return null;
    block.children = kept;
    return node;
}
function cleanAtRule(atrule, depth, s) {
    const name = String(atrule.name ?? "").toLowerCase();
    if (name === "property") {
        s.err(atrule, "at-rule-property");
        return null;
    }
    const plain = name === "layer" || name === "starting-style";
    const allowContainer = s.spec.css.allowContainerQueries && name === "container";
    if (name !== "media" && name !== "supports" && name !== "keyframes" && !plain && !allowContainer) {
        s.err(atrule, "at-rule-not-allowed", { name });
        return null;
    }
    if (name === "keyframes") {
        if (depth > 0) {
            s.err(atrule, "keyframes-nested");
            return null;
        }
        return cleanKeyframes(atrule, s);
    }
    if (depth >= DEFAULTS.atRuleDepth) {
        s.err(atrule, "at-rule-too-deep", { max: DEFAULTS.atRuleDepth });
        return null;
    }
    if (name === "layer")
        return cleanLayer(atrule, depth, s);
    const prelude = atrule.prelude;
    const ok = name === "starting-style"
        ? !prelude
        : name === "media"
            ? checkMediaPrelude(prelude)
            : name === "container"
                ? checkContainerPrelude(prelude)
                : checkSupportsPrelude(prelude, s);
    if (!ok) {
        s.err(prelude ?? atrule, name === "media" ? "media-query-not-allowed" : name === "container" ? "container-query-not-allowed" : "supports-not-allowed", { reason: "disallowed syntax or feature" });
        return null;
    }
    const block = atrule.block;
    if (!block || !Array.isArray(block.children))
        return null;
    const kept = cleanNodeList(listChildren(block), depth + 1, s);
    if (kept.length === 0)
        return null;
    block.children = kept;
    return atrule;
}
function cleanNodeList(nodes, depth, s) {
    const out = [];
    for (const node of nodes) {
        if (node.type === "Rule") {
            const cleaned = cleanRule(node, s);
            if (cleaned)
                out.push(cleaned);
        }
        else if (node.type === "Atrule") {
            const cleaned = cleanAtRule(node, depth, s);
            if (cleaned)
                out.push(cleaned);
        }
        else if (node.type === "Raw") {
            s.err(node, "css-parse-error");
        }
    }
    return out;
}
/** What `findHidden`, `findUnseen`, `findCovered` and `findHardToRead` look at. */
const OUTLINE_PROPERTIES = new Set([...HIDING_PROPERTIES, ...COVERING_PROPERTIES, ...SHOWING_PROPERTIES, ...READING_PROPERTIES, ...PAINTING_PROPERTIES]);
/** Pseudo-classes that follow from the HTML alone. */
const STRUCTURAL_RE = /^(?:not|is|where|empty|(?:first|last|only)-(?:child|of-type)|nth-.+)$/;
/** Whether this tests the theme on the page's root, itself or in a `:not()`. */
function themeTest(n) {
    if (n.type === "PseudoClassSelector" && String(n.name ?? "").toLowerCase() === "not") {
        const written = listChildren(n).flatMap((arg) => (arg.type === "SelectorList" ? listChildren(arg) : [arg]));
        const [only, ...more] = written.length === 1 ? listChildren(written[0]) : [];
        const inner = only && only.type === "AttributeSelector" && more.length === 0 ? themeTest(only) : null;
        return inner && { ...inner, not: true };
    }
    if (n.type !== "AttributeSelector" || String(n.name?.name ?? "").toLowerCase() !== "data-theme" || n.flags)
        return null;
    if (!n.matcher)
        return { not: false };
    const value = n.value;
    return n.matcher === "=" ? { is: String(value?.value ?? value?.name ?? ""), not: false } : null;
}
/** What this asks of an element besides its names. */
function asksOf(n) {
    const name = String(n.name ?? "").toLowerCase();
    if (n.type === "AttributeSelector" && !n.flags) {
        const value = n.value;
        return [{ attribute: String(n.name?.name ?? "").toLowerCase(), ...(n.matcher ? { matcher: String(n.matcher) } : {}), value: String(value?.value ?? value?.name ?? "") }];
    }
    const place = /^(?:(first|last|only)|nth(-last)?)-(child|of-type)$/.exec(name);
    if (place) {
        const [, end, last, kind] = place;
        const ofType = kind === "of-type";
        if (end)
            return (end === "only" ? [false, true] : [end === "last"]).map((fromEnd) => ({ step: 0, offset: 1, fromEnd, ofType }));
        const nth = listChildren(n)[0];
        const word = String(nth?.nth?.name ?? "").toLowerCase();
        if (nth?.nth && !nth.selector)
            return [{ step: word ? 2 : Number(nth.nth.a ?? 0), offset: word ? (word === "odd" ? 1 : 0) : Number(nth.nth.b ?? 0), fromEnd: Boolean(last), ofType }];
    }
    return [{ state: n.type === "PseudoClassSelector" && listChildren(n).length === 0 ? name : valueText(n) }];
}
/** `:host` is the element around the root: what the root itself has always wins from it, whatever the weights. */
const AROUND_ROOT = 1e-20;
/** What one column of a specificity can hold. A page's selector with more in one is refused, so no column runs over into the next. */
const COLUMN = 100;
const HOLDS_SELECTORS = /^(?:is|not|has|matches|-webkit-any|-moz-any|host|host-context|nth-child|nth-last-child)$/;
/** Ids; classes, attributes and states; names of elements. Of the selectors in one such as `:is()` the strongest counts, wherever it stands. */
function specificityOf(sel) {
    const sum = [0, 0, 0];
    for (const n of listChildren(sel)) {
        const name = ident.decode(String(n.name ?? "")).toLowerCase();
        if (n.type === "IdSelector")
            sum[0]++;
        else if (n.type === "ClassSelector" || n.type === "AttributeSelector")
            sum[1]++;
        else if (n.type === "TypeSelector")
            sum[2] += name === "*" ? 0 : 1;
        else if (n.type === "PseudoElementSelector" || (n.type === "PseudoClassSelector" && LEGACY_PSEUDO_ELEMENTS.has(name)))
            sum[2]++;
        else if (n.type === "PseudoClassSelector" && name !== "where") {
            if (!/^(?:is|not|has|matches|-webkit-any|-moz-any)$/.test(name))
                sum[1]++;
            if (!HOLDS_SELECTORS.test(name))
                continue;
            const within = (arg) => (arg.type === "Selector" ? [arg] : arg.type === "SelectorList" ? listChildren(arg) : arg.type === "Nth" && arg.selector ? within(arg.selector) : []);
            const most = listChildren(n).flatMap(within).map(specificityOf).reduce((a, b) => (weigh(b) > weigh(a) ? b : a), [0, 0, 0]);
            most.forEach((x, i) => { sum[i] += x; });
        }
    }
    return sum;
}
const weigh = (columns) => columns.reduce((sum, n) => sum * COLUMN + Math.min(n, COLUMN - 1), 0);
function selectorOutline(sel) {
    const parts = [{ combinator: " ", ids: [], classes: [] }];
    let state = false;
    let dynamic = false;
    let host = false;
    const states = [];
    const themes = [];
    let pseudo;
    let theme;
    let link = false;
    for (const n of listChildren(sel)) {
        const part = parts[parts.length - 1];
        const name = ident.decode(String(n.name ?? ""));
        const test = n.type === "PseudoClassSelector" ? selectorTest(n) : null;
        const ask = () => (part.asks ??= []).push(...(test ? [{ not: test.not, any: test.any }] : asksOf(n)));
        if (n.type === "Combinator")
            parts.push({ combinator: name, ids: [], classes: [] });
        else if (n.type === "PseudoElementSelector" || (n.type === "PseudoClassSelector" && LEGACY_PSEUDO_ELEMENTS.has(name.toLowerCase()))) {
            const which = name.toLowerCase();
            if (which !== "before" && which !== "after" && which !== "first-line" && which !== "first-letter")
                return null;
            pseudo = which;
        }
        else if (n.type === "TypeSelector") {
            if (name !== "*")
                part.tag = name.toLowerCase();
        }
        else if (n.type === "IdSelector") {
            part.ids.push(name);
        }
        else if (n.type === "ClassSelector") {
            part.classes.push(name);
        }
        else if ((theme = themeTest(n))) {
            themes.push({ part: parts.length - 1, ...theme });
            ask();
            state = true;
            states.push(THEME_STATE);
            dynamic ||= !theme.not;
        }
        else if (test?.plain) {
            (part.tests ??= []).push({ not: test.not, any: test.any });
            link ||= name.toLowerCase() === "link";
        }
        else {
            // `:host` stands around the root, so anything inside it is a match. The rest depends on more than names.
            if (n.type !== "PseudoClassSelector" || name.toLowerCase() !== "host") {
                ask();
                state = true;
                states.push(n.type === "PseudoClassSelector" ? name.toLowerCase() : "[");
                if (n.type !== "PseudoClassSelector" || !STRUCTURAL_RE.test(name.toLowerCase()))
                    dynamic = true;
            }
            else {
                host = part.host = true;
                // `:host(…)`: only when that element also matches what is in it.
                for (const inner of listChildren(n).flatMap((arg) => (arg.type === "Selector" ? listChildren(arg) : [arg]))) {
                    const on = themeTest(inner);
                    (part.asks ??= []).push(...(on ? asksOf(inner) : [{ state: valueText(inner) }]));
                    if (on)
                        themes.push({ part: -1, ...on });
                    states.push(on ? THEME_STATE : "host");
                    state = dynamic = true;
                }
            }
        }
    }
    return { parts, state, dynamic, states, ...(themes.length ? { themes } : {}), ...(link ? { link } : {}), host: host && parts.length === 1, ...(pseudo ? { pseudo } : {}), specificity: weigh(specificityOf(sel)) };
}
/** More alternatives than this in one :is() or :not(), or parts in one of them, are a question of their own for the checks that only read names. */
const MAX_ALTERNATIVES = 20;
/** `:is()`, `:where()`, `:not()` and `:link`; `plain` with only names inside. Null when one of them is for another place. */
function selectorTest(n) {
    const name = String(n.name ?? "").toLowerCase();
    if (name === "link")
        return { not: false, any: [[{ combinator: " ", tag: "a", ids: [], classes: [] }]], plain: true };
    if (name !== "is" && name !== "where" && name !== "not")
        return null;
    const inner = listChildren(n).flatMap((arg) => (arg.type === "SelectorList" ? listChildren(arg) : [arg])).map(selectorOutline);
    if (inner.length === 0 || !inner.every((s) => s !== null && !s.pseudo))
        return null;
    return {
        not: name === "not", any: inner.map((s) => s.parts), plain: inner.length <= MAX_ALTERNATIVES && inner.every((s) => !s.state && s.parts.length <= MAX_ALTERNATIVES),
    };
}
/** A selector as it was written, before it was rewritten; the start of a long one. */
function writtenAt(sel, source) {
    const loc = sel.loc;
    const text = source.slice(loc?.start?.offset ?? 0, loc?.end?.offset ?? 0).replace(/\s+/g, " ").trim();
    return text.length > 80 ? `${text.slice(0, 79)}…` : text;
}
/** The checked rules that can hide something, with the place they were written. */
function styleOutline(nodes, source, out = noOutline(), at = { screen: false, print: false, dark: false, when: true }) {
    // What never holds for anybody on a screen is not there, and a layer that is only named in it has no place either.
    if (at.when === false)
        return out;
    for (const node of nodes) {
        const block = node.block;
        if (node.type === "Rule") {
            for (const important of [false, true]) {
                const { known, recent } = declarations(listChildren(block).filter((d) => Boolean(d.important) === important), OUTLINE_PROPERTIES);
                if (known.size + recent.size === 0)
                    continue;
                for (const sel of listChildren(node.prelude)) {
                    const parsed = selectorOutline(sel);
                    if (!parsed)
                        continue;
                    const rule = { ...parsed, ...at, line: locOf(sel).line, selector: writtenAt(sel, source), specificity: (parsed.specificity + (important ? IMPORTANT : 0)) * (parsed.host ? AROUND_ROOT : 1) };
                    if (known.size)
                        out.rules.push({ ...rule, declarations: known });
                    if (recent.size)
                        out.rules.push({ ...rule, declarations: recent, recent: true });
                }
            }
        }
        else if (node.type === "Atrule") {
            const name = String(node.name ?? "").toLowerCase();
            if (name === "keyframes") {
                const name = String(listChildren(node.prelude)[0]?.name ?? "");
                if (at.print)
                    continue;
                const set = newSet();
                const frames = listChildren(block).map((frame) => {
                    const { known, recent } = declarations(listChildren(frame.block), OUTLINE_PROPERTIES);
                    return {
                        // Outside 0% to 100% a browser drops it.
                        at: listChildren(frame.prelude).map((sel) => { const [one] = listChildren(sel); const word = String(one?.name ?? "").toLowerCase(); return word === "from" ? 0 : word === "to" ? 1 : Number.parseFloat(String(one?.value ?? "")) / 100; }).filter((n) => n >= 0 && n <= 1),
                        set,
                        sure: at.when === true && !at.layer,
                        declarations: known,
                        ...(recent.size ? { unsure: new Map([...known, ...recent]) } : {}),
                    };
                });
                out.keyframes.set(name, new Set([...(out.keyframes.get(name) ?? []), ...frames.flatMap((f) => [...f.declarations.keys()])]));
                addFrames(out.frames, name, frames);
                continue;
            }
            if (name === "layer") {
                const names = listChildren(node.prelude).flatMap((list) => listChildren(list)).map((n) => String(n.name));
                // One without a name stands apart from every other.
                const paths = (names.length ? names : [`?${out.layers.length}`]).map((n) => (at.layer ? `${at.layer}.${n}` : n));
                for (const path of paths)
                    path.split(".").forEach((_, i, all) => out.layers.push(all.slice(0, i + 1).join(".")));
                for (const path of new Set(paths.flatMap((p) => p.split(".").map((_, i, all) => all.slice(0, i + 1).join(".")))))
                    out.naming.push({ path, when: at.when, line: locOf(node).line });
                if (block)
                    styleOutline(listChildren(block), source, out, { ...at, layer: paths[0] });
                continue;
            }
            if (name === "starting-style") {
                styleOutline(listChildren(block), source, out, { ...at, starting: true });
                continue;
            }
            const prelude = node.prelude;
            const query = name === "media" ? generate(convertor.fromPlainObject(structuredClone(prelude))) : "";
            const print = /^\s*(?:only\s+)?print\b[^,]*$/i.test(query);
            const dark = /^\s*(?:screen\s+and\s+)?\(\s*prefers-color-scheme\s*:\s*dark\s*\)\s*$/i.test(query);
            const asked = name === "media" ? mediaCondition(prelude) : name === "supports" ? supportsCondition(prelude) : true;
            const when = all(at.when, asked);
            const boxes = name === "container" ? { boxes: [...(at.boxes ?? []), containerCondition(prelude)] } : {};
            styleOutline(listChildren(block), source, out, { ...at, ...boxes, when, screen: at.screen || name === "media" || name === "container" || asked !== true, print: at.print || print, dark: (at.dark || !at.screen) && dark });
        }
    }
    return out;
}
/**
 * The host's own styles, as written, for the checks on what it draws. An `!important` counts, also from the page's CSS.
 * Without a shadow root the site's rules for `html` and `body` say what lies behind the page, and what
 * they stand in front of can be in it. In a shadow root there is no `html`, `body` or `:root` to match.
 */
export function hostOutline(css, isolation) {
    let ast;
    try {
        ast = convertor.toPlainObject(parse(css, { positions: true, parseCustomProperty: true }));
    }
    catch {
        return noOutline();
    }
    const out = styleOutline(listChildren(ast), css);
    const place = (r) => {
        const [head, next] = r.parts;
        const byState = r.states[0] === "root" || (r.themes?.[0]?.part === 0 && r.states[1] === "root");
        const outside = byState || head.tag === "html" || head.tag === "body";
        if (!outside)
            return [r];
        if (isolation !== "scoped-css")
            return [];
        if (head.classes.length || head.ids.length || head.tests || (next && next.combinator !== " "))
            return [r];
        const states = r.states.filter((s) => s !== "root");
        const asked = (head.asks ?? []).filter((a) => !("state" in a && a.state === "root")).map((a) => maybe(`html ${JSON.stringify(a)}`));
        const known = { states, state: states.length > 0, dynamic: states.length > 0 && r.dynamic, when: all(r.when, ...asked) };
        if (!next)
            return [{ ...r, ...known, host: true, specificity: r.specificity * AROUND_ROOT - (head.tag === "body" ? 0 : 1) }];
        return place({ ...r, ...known, parts: r.parts.slice(1), ...(r.themes ? { themes: r.themes.map((t) => ({ ...t, part: Math.max(-1, t.part - 1) })) } : {}) });
    };
    return { ...out, siteFrames: out.frames, rules: out.rules.flatMap(place).map((r) => ({ ...r, origin: "host" })), naming: out.naming.map((n) => ({ ...n, origin: "host" })) };
}
/** What a checked `style` attribute sets, for the same checks (`ReadStyle`). */
export function inlineOutline(style, recent = false, important = false) {
    const written = listChildren(convertor.toPlainObject(parse(style, { context: "declarationList" })));
    const set = declarations(written.filter((d) => Boolean(d.important) === important), OUTLINE_PROPERTIES);
    return recent ? set.recent : set.known;
}
/** The fixed rules above, for the design guide: what it documents is what is checked. */
export const CSS_RULES = {
    limits: DEFAULTS,
    properties: ALLOWED_PROPERTIES,
    functions: ALLOWED_FUNCTIONS,
    pseudoClasses: new Set([...PSEUDO_CLASSES, ...NTH_PSEUDO_CLASSES]),
    mediaFeatures: MEDIA_FEATURES,
    containerFeatures: CONTAINER_FEATURES,
    noVarProperties: NO_VAR_PROPERTIES,
    stringProperties: STRING_PROPERTIES,
    textIndent: MIN_TEXT_INDENT,
};
/** Whether a rule without a name in it finds every element, also those with the site's and the page's CSS. */
const findsStyles = ({ parts, pseudo }) => {
    const { tag, ids, classes } = parts.at(-1);
    return !pseudo && !tag && ids.length + classes.length === 0;
};
/** In a shadow root those elements stand beside the page. An important `display` would win from the rule that keeps them hidden, so it is not for them. */
function spareStyles(nodes) {
    for (const node of nodes) {
        if (node.type !== "Rule") {
            if (String(node.name ?? "").toLowerCase() !== "keyframes")
                spareStyles(listChildren(node.block));
            continue;
        }
        const shows = listChildren(node.block).some((d) => d.important && d.property === "display" && valueText(d.value).toLowerCase() !== "none");
        if (!shows)
            continue;
        for (const sel of listChildren(node.prelude)) {
            const found = selectorOutline(sel);
            // It adds nothing to the weight of the selector.
            if (found && findsStyles(found))
                sel.children = [...listChildren(sel), ...listChildren(convertor.toPlainObject(parse(":where(:not(link,script,style))", { context: "selector" })))];
        }
    }
}
/** Sanitize a stylesheet according to the given `PageSpec`. */
export function sanitizeCss(input, spec, options = {}) {
    const raw = input ?? "";
    const ctx = (options.context ?? {});
    const scopeClass = options.scopeClass ?? spec.rootClass;
    const s = makeCtx(spec, ctx, scopeClass);
    if (!raw.trim()) {
        return { css: "", errors: [], warnings: [], media: [], usedFonts: [], outline: noOutline() };
    }
    if (isOverBytes(raw, spec.css.maxBytes)) {
        s.err(null, "css-too-large", { max: spec.css.maxBytes });
        return {
            css: "",
            errors: formatIssues(s.errors, options.formatter),
            warnings: [],
            media: [],
            usedFonts: [],
            outline: noOutline(),
        };
    }
    let ast;
    try {
        const parsed = parse(raw, {
            positions: true,
            parseAtrulePrelude: true,
            parseRulePrelude: true,
            parseValue: true,
            parseCustomProperty: true,
            onParseError(error) {
                s.err({ type: "Raw", loc: { start: { line: error.line ?? 1, column: error.column ?? 1 } } }, "css-parse-error");
            },
        });
        ast = convertor.toPlainObject(parsed);
    }
    catch {
        s.err(null, "css-parse-error");
        return {
            css: "",
            errors: formatIssues(s.errors, options.formatter),
            warnings: [],
            media: [],
            usedFonts: [],
            outline: noOutline(),
        };
    }
    if (ast.type === "StyleSheet") {
        ast.children = cleanNodeList(listChildren(ast), 0, s);
    }
    if (s.importantCount >= DEFAULTS.importantWarning) {
        s.warn(null, "css-important-many", { count: s.importantCount });
    }
    const outline = ast.type === "StyleSheet" ? styleOutline(listChildren(ast), raw) : noOutline();
    if (s.spec.css.allowImportant)
        spareStyles(listChildren(ast));
    let out = "";
    try {
        out = generate(convertor.fromPlainObject(ast));
    }
    catch {
        s.err(null, "css-parse-error");
        out = "";
    }
    // In a shadow root the elements with the site's and the page's CSS stand beside the page: a rule without a name in it
    // can find them, and would draw their text, or a layer over the page.
    const showsStyles = spec.isolation === "shadow-dom" && outline.rules.some((rule) => findsStyles(rule) && rule.declarations.has("display") && rule.declarations.get("display").words[0] !== "none");
    return {
        css: escStyleText(out) + (showsStyles ? "link,script,style{display:none!important}" : ""),
        errors: formatIssues(s.errors, options.formatter),
        warnings: formatIssues(s.warnings, options.formatter),
        media: s.media,
        usedFonts: s.usedFonts,
        outline,
    };
}
/** Sanitize an inline `style="..."` declaration list using the same CSS allowlists. */
export function sanitizeInlineStyle(rawStyle, spec, options = {}) {
    const raw = rawStyle ?? "";
    const ctx = (options.context ?? {});
    const s = makeCtx(spec, ctx, options.scopeClass ?? spec.rootClass);
    if (!raw.trim()) {
        return { css: "", errors: [], warnings: [], media: [], usedFonts: [] };
    }
    let ast;
    try {
        const parsed = parse(raw, { context: "declarationList", positions: true, parseValue: true, parseCustomProperty: true });
        ast = convertor.toPlainObject(parsed);
    }
    catch {
        s.err(null, "css-parse-error");
        return { css: "", errors: formatIssues(s.errors, options.formatter), warnings: [], media: [], usedFonts: [] };
    }
    const kept = cleanBlock(ast, { hostOnly: false, targetsProtectedSlot: false }, s);
    let out = "";
    if (kept.length > 0) {
        try {
            out = generate(convertor.fromPlainObject(ast));
        }
        catch {
            out = "";
        }
    }
    return {
        css: escStyleText(out),
        errors: formatIssues(s.errors, options.formatter),
        warnings: formatIssues(s.warnings, options.formatter),
        media: s.media,
        usedFonts: s.usedFonts,
    };
}
/**
 * The value of an SVG attribute that browsers read as CSS, such as `mask="url(#m)"` or `fill="var(--ink)"`: checked and
 * written like CSS, with only parts of the page itself behind url(). Null when it is not allowed.
 */
export function sanitizeSvgValue(name, value, spec, context) {
    // A word, a number or a hex colour.
    if (/^[\w\s#.,%+-]*$/.test(value))
        return value;
    if (hasEscape(value))
        return null;
    const s = makeCtx(spec, context, spec.rootClass);
    try {
        const ast = convertor.toPlainObject(parse(value, { context: "value" }));
        if (!checkValueNodes(ast, name, listChildren(ast), { allowUrl: false, allowString: false, allowVar: true, targetsProtectedSlot: false }, s))
            return null;
        return escStyleText(generate(convertor.fromPlainObject(ast)));
    }
    catch {
        return null;
    }
}
//# sourceMappingURL=css.js.map