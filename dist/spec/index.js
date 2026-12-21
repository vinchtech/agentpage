import { BEHAVIOUR_CATALOG, DEFAULT_BEHAVIOUR_PREFIX, behavioursInBundles, } from "../behaviours/manifest.js";
/** Resolve a slot's cardinality for the given render/validation context. */
export function resolveSlotCardinality(slot, ctx) {
    if (!slot.cardinality)
        return {};
    return typeof slot.cardinality === "function" ? slot.cardinality(ctx) : slot.cardinality;
}
/** Whether this slot may only stand inside a template slot, for the given page. */
export function slotNeedsItem(slot, ctx) {
    return typeof slot.needsItem === "function" ? slot.needsItem(ctx) : slot.needsItem === true;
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
    const legacyBehaviourPrefixes = (input.legacyAliases?.behaviourPrefixes ?? []).map((p) => p.toLowerCase());
    const allBehaviourPrefixes = Array.from(new Set([behaviourPrefix, ...legacyBehaviourPrefixes]));
    const enabledBundles = input.enabledBundles ?? ["core", "media", "motion"];
    const enabledBehaviours = new Set(input.enabledBehaviours
        ? input.enabledBehaviours.map((b) => b.toLowerCase())
        : behavioursInBundles(enabledBundles));
    const customBehaviours = new Map();
    // Child/label attributes are allowed only for behaviours this spec enables (filled in below).
    const allowedChildAttrs = new Set();
    const allowedLabelAttrs = new Set();
    for (const cb of input.customBehaviours ?? []) {
        const key = cb.name.toLowerCase();
        customBehaviours.set(key, { ...cb, name: key });
        enabledBehaviours.add(key);
        for (const a of cb.childAttrs ?? [])
            allowedChildAttrs.add(a.toLowerCase());
        for (const a of cb.labelAttrs ?? [])
            allowedLabelAttrs.add(a.toLowerCase());
    }
    // Ensure any canonical behaviour listed explicitly in enabledBehaviours exposes its child/label attrs.
    for (const name of enabledBehaviours) {
        const def = BEHAVIOUR_CATALOG[name];
        if (def?.childAttrs)
            for (const a of def.childAttrs)
                allowedChildAttrs.add(a);
        if (def?.labelAttrs)
            for (const a of def.labelAttrs)
                allowedLabelAttrs.add(a);
    }
    const slotTag = (input.slotTag ?? "ap-slot").toLowerCase();
    const legacySlotTags = (input.legacyAliases?.slotTags ?? []).map((t) => t.toLowerCase());
    const allSlotTags = new Set([slotTag, ...legacySlotTags]);
    const iconTag = (input.iconTag ?? "ap-icon").toLowerCase();
    const legacyIconTags = (input.legacyAliases?.iconTags ?? []).map((t) => t.toLowerCase());
    const allIconTags = new Set([iconTag, ...legacyIconTags]);
    const slots = input.slots ?? {};
    const slotTagToName = new Map();
    const slotAttrToName = new Map();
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
        if (def.legacyAttr) {
            slotAttrToName.set(def.legacyAttr.toLowerCase(), name);
        }
        if (def.protected) {
            protectedSlotNames.add(name);
            for (const cls of def.protectedClasses ?? []) {
                protectedSlotClasses.add(cls.replace(/^\./, "").toLowerCase());
            }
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
        allBehaviourPrefixes,
        enabledBundles,
        enabledBehaviours,
        customBehaviours,
        allowedChildAttrs,
        allowedLabelAttrs,
        slotTag,
        allSlotTags,
        iconTag,
        allIconTags,
        slots,
        slotTagToName,
        slotAttrToName,
        protectedSlotNames,
        protectedSlotTags,
        protectedSlotClasses,
        legacyAliases: {
            behaviourPrefixes: legacyBehaviourPrefixes,
            slotTags: legacySlotTags,
            iconTags: legacyIconTags,
            plainDataAttributes: input.legacyAliases?.plainDataAttributes === true,
        },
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