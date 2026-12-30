import { BEHAVIOUR_CATALOG, DEFAULT_BEHAVIOUR_PREFIX, behavioursInBundles, } from "../behaviours/manifest.js";
import { BUILT_IN_OPTIONS } from "../behaviours/options.js";
/** Resolve a slot's cardinality for the given render/validation context. */
export function resolveSlotCardinality(slot, ctx) {
    if (!slot.cardinality)
        return {};
    return typeof slot.cardinality === "function" ? slot.cardinality(ctx) : slot.cardinality;
}
/** The classes the host draws in this slot, as named in `protectedClasses` and `styleHooks`. */
export function slotClasses(slot) {
    const named = [...(slot.protectedClasses ?? []), ...(slot.styleHooks ?? [])].flatMap((written) => /^[\w-]+$/.test(written.trim()) ? [written.trim()] : Array.from(written.matchAll(/\.([\w-]+)/g), (m) => m[1]));
    return [...new Set(named)];
}
/** Whether this slot may only stand inside a template slot, for the given page. */
export function slotNeedsItem(slot, ctx) {
    return typeof slot.needsItem === "function" ? slot.needsItem(ctx) : slot.needsItem === true;
}
const CATALOG = BEHAVIOUR_CATALOG;
/** What a behaviour holds and replaces, whether it is built in or the site's own. */
export function behaviourContract(spec, name) {
    return spec.customBehaviours.get(name) ?? { ...CATALOG[name], ...(Object.hasOwn(BUILT_IN_OPTIONS, name) ? BUILT_IN_OPTIONS[name] : {}) };
}
/** Whether the site takes files of this kind at all. */
export function takesKind({ audio, video }, kind) {
    if (kind === "audio")
        return !!audio;
    if (kind === "video")
        return !!(video?.validateSrc || video?.embeds?.youtube || video?.embeds?.vimeo);
    return true;
}
/** Check whether a font family is allowed by the spec's font configuration. */
export function isFontAllowed(spec, rawFamily) {
    const family = rawFamily.trim().replace(/^["']|["']$/g, "");
    if (!family)
        return false;
    if (spec.fonts.resolveFamily) {
        return spec.fonts.resolveFamily(family) !== null;
    }
    if (spec.fonts.allowedFamilies) {
        return spec.fonts.allowedFamilies.has(family.toLowerCase()) || spec.fonts.allowedFamilies.has(family);
    }
    return true;
}
/** What `media.video.attributes: "silent-loop"` writes on every `<video>`. */
export const SILENT_LOOP = ["muted", "loop", "playsinline"];
/** Build a normalized, immutable `PageSpec` shared by sanitization, rendering, behaviours, and MCP guides. */
export function definePageSpec(input) {
    // The types require these, but untyped callers (plain JS, `as any`) would otherwise crash later in the sanitizer.
    if (typeof input.media?.images?.validateSrc !== "function") {
        throw new TypeError(`definePageSpec("${input.name}"): media.images.validateSrc is required (a function that accepts or rejects an image src).`);
    }
    if (!input.links || typeof input.links !== "object") {
        throw new TypeError(`definePageSpec("${input.name}"): links is required (e.g. { policy: "https-and-anchors" }).`);
    }
    const rootClass = input.rootClass ?? "ap-page";
    const behaviourPrefix = (input.behaviourPrefix ?? DEFAULT_BEHAVIOUR_PREFIX).toLowerCase();
    const enabledBundles = input.enabledBundles ?? ["core", "media", "motion"];
    const enabledBehaviours = new Set(input.enabledBehaviours
        ? input.enabledBehaviours.map((b) => b.toLowerCase())
        : behavioursInBundles(enabledBundles));
    const customBehaviours = new Map();
    // What parts may carry is known once the enabled behaviours are (filled in below).
    const allowedChildAttrs = new Set();
    const allowedLabelAttrs = new Set();
    const labelLimits = new Map();
    const childValues = new Map();
    const replacedParts = new Set();
    for (const cb of input.customBehaviours ?? []) {
        const key = cb.name.toLowerCase();
        if (cb.maxLabel !== undefined && !(Number.isInteger(cb.maxLabel) && cb.maxLabel > 0)) {
            throw new TypeError(`definePageSpec("${input.name}"): maxLabel of the behaviour "${cb.name}" has to be a whole number above 0.`);
        }
        // One that takes the place of a built-in behaviour keeps that one's contract, unless it brings its own.
        customBehaviours.set(key, { holds: CATALOG[key]?.holds, replaces: CATALOG[key]?.replaces, ...cb, name: key });
        enabledBehaviours.add(key);
    }
    for (const name of enabledBehaviours) {
        const { holds = {}, replaces = [] } = behaviourContract({ customBehaviours }, name);
        // A player for files that this site does not take has nothing to play.
        if (holds[""] && !takesKind(input.media, holds[""])) {
            enabledBehaviours.delete(name);
            continue;
        }
        for (const def of [customBehaviours.get(name), CATALOG[name]]) {
            for (const a of def?.childAttrs ?? [])
                allowedChildAttrs.add(a.toLowerCase());
            for (const a of def?.labelAttrs ?? [])
                allowedLabelAttrs.add(a.toLowerCase());
        }
        const { labelAttrs = [], maxLabel } = customBehaviours.get(name) ?? {};
        // Two behaviours can have the same label: the one with the most room decides.
        if (maxLabel)
            for (const a of labelAttrs)
                labelLimits.set(a.toLowerCase(), Math.max(maxLabel, labelLimits.get(a.toLowerCase()) ?? 0));
        for (const [part, kind] of Object.entries(holds))
            if (part && !part.endsWith(":"))
                childValues.set(part.toLowerCase(), kind);
        for (const part of replaces)
            if (/^[a-z]/i.test(part))
                replacedParts.add(part.toLowerCase());
    }
    const slotTag = (input.slotTag ?? "ap-slot").toLowerCase();
    const iconTag = (input.iconTag ?? "ap-icon").toLowerCase();
    const sceneTag = (input.sceneTag ?? "ap-scene").toLowerCase();
    const sceneInput = input.scenes === true ? {} : input.scenes || null;
    if (sceneInput) {
        allowedChildAttrs.add("scene-send");
        // What a button sends, a scene can draw.
        childValues.set("scene-send", "text");
    }
    if (input.css?.allowImportant && input.isolation !== "shadow-dom") {
        throw new TypeError(`definePageSpec("${input.name}"): css.allowImportant needs isolation: "shadow-dom". In "scoped-css" an !important could go before the rules of your own site.`);
    }
    const slots = input.slots ?? {};
    const slotTagToName = new Map();
    const protectedSlotNames = new Set();
    const protectedSlotTags = new Set();
    const protectedSlotClasses = new Set();
    for (const [name, def] of Object.entries(slots)) {
        if (def.tag) {
            const t = def.tag.toLowerCase();
            slotTagToName.set(t, name);
            if (def.protected)
                protectedSlotTags.add(t);
        }
        if (def.protected) {
            protectedSlotNames.add(name);
            for (const cls of slotClasses(def))
                protectedSlotClasses.add(cls.toLowerCase());
        }
    }
    const normalizedAllowedFamilies = input.fonts?.allowedFamilies
        ? new Set(Array.from(input.fonts.allowedFamilies, (f) => f.toLowerCase()))
        : undefined;
    return {
        name: input.name,
        isolation: input.isolation,
        rootClass,
        ...(input.spareLinkSelectorClass ? { spareLinkSelectorClass: input.spareLinkSelectorClass } : {}),
        behaviourPrefix,
        enabledBundles,
        enabledBehaviours,
        customBehaviours,
        allowedChildAttrs,
        allowedLabelAttrs,
        labelLimits,
        childValues,
        replacedParts,
        head: input.head ?? false,
        slotTag,
        iconTag,
        sceneTag,
        scenes: sceneInput && { max: sceneInput.max ?? 3, maxCode: sceneInput.maxCode ?? 60_000, maxFiles: sceneInput.maxFiles ?? 40, files: sceneInput.files },
        slots,
        slotTagToName,
        protectedSlotNames,
        protectedSlotTags,
        protectedSlotClasses,
        links: input.links,
        media: input.media,
        fonts: {
            ...input.fonts,
            allowedFamilies: normalizedAllowedFamilies,
            maxFonts: input.fonts?.maxFonts ?? 8,
        },
        icons: {
            ...input.icons,
            maxIcons: input.icons?.maxIcons ?? 300,
        },
        css: {
            ...input.css,
            allowContainerQueries: input.css?.allowContainerQueries ?? true,
            allowInlineStyles: input.css?.allowInlineStyles ?? false,
            maxBytes: input.css?.maxBytes ?? 60_000,
            maxRules: input.css?.maxRules ?? 800,
            maxDeclarations: input.css?.maxDeclarations ?? 3_000,
            zIndexLimit: input.css?.zIndexLimit ?? 100,
        },
        html: {
            maxBytes: input.html?.maxBytes ?? 100_000,
            maxElements: input.html?.maxElements ?? 3_000,
            maxDepth: input.html?.maxDepth ?? 40,
            maxText: input.html?.maxText ?? 20_000,
            maxAttributeLength: input.html?.maxAttributeLength ?? 1_000,
            maxPathLength: input.html?.maxPathLength ?? 20_000,
            maxBehaviours: input.html?.maxBehaviours ?? Number.POSITIVE_INFINITY,
            warnMissingH1: input.html?.warnMissingH1 ?? false,
            ...(input.html?.reservedIds ? { reservedIds: input.html.reservedIds } : {}),
        },
    };
}
//# sourceMappingURL=index.js.map