export declare const BEHAVIOUR_BUNDLES: readonly ["core", "media", "motion", "showcase"];
export type BehaviourBundle = (typeof BEHAVIOUR_BUNDLES)[number];
/** A browser bundle a page may need: one of the behaviour bundles, or `scene` for 3D scenes. */
export type PageBundle = BehaviourBundle | "scene";
export interface BehaviourDefinition {
    readonly name: string;
    readonly bundle: BehaviourBundle;
    readonly description: string;
    readonly childAttrs?: readonly string[];
    readonly labelAttrs?: readonly string[];
    /** Plain `data-<name>` attributes the runtime writes while it runs, for the page's CSS to react to. */
    readonly stateAttrs?: readonly string[];
}
export declare const BEHAVIOUR_CATALOG: {
    readonly tabs: {
        readonly name: "tabs";
        readonly bundle: "core";
        readonly description: "Accessible tabbed interface with keyboard navigation. Use data-tab and data-tab-panel on buttons and panels.";
        readonly childAttrs: readonly ["tab", "tab-panel", "panel"];
    };
    readonly accordion: {
        readonly name: "accordion";
        readonly bundle: "core";
        readonly description: "Coordinated details/summary or button+panel folds (optionally one-open-at-a-time).";
        readonly childAttrs: readonly ["fold-panel", "accordion-item"];
    };
    readonly expand: {
        readonly name: "expand";
        readonly bundle: "core";
        readonly description: "Read-more / collapse-long-content toggle.";
        readonly childAttrs: readonly ["label-on", "label-off", "expanded"];
        readonly labelAttrs: readonly ["label-on", "label-off"];
        readonly stateAttrs: readonly ["expanded"];
    };
    readonly switch: {
        readonly name: "switch";
        readonly bundle: "core";
        readonly description: "Multi-state switcher (e.g. monthly/yearly pricing or mode toggles) with conditional visibility.";
        readonly childAttrs: readonly ["switch-to", "when", "toggle-target", "open"];
        readonly stateAttrs: readonly ["state", "when-active", "open"];
    };
    readonly drawer: {
        readonly name: "drawer";
        readonly bundle: "core";
        readonly description: "Accessible overlay dialog or slide-over sheet.";
        readonly childAttrs: readonly ["drawer-trigger", "drawer-close", "open"];
        readonly stateAttrs: readonly ["open"];
    };
    readonly filter: {
        readonly name: "filter";
        readonly bundle: "core";
        readonly description: "Client-side multi-tag item filtering with optional live match counter.";
        readonly childAttrs: readonly ["filter-by", "filter-item", "filter-count", "tags"];
    };
    readonly sort: {
        readonly name: "sort";
        readonly bundle: "core";
        readonly description: "Client-side sorting. On a table: click a column header. On cards: buttons with sort-by=\"price\" or \"price desc\" (empty: the page's own order) and sort-values=\"price: 12.50; title: Vase\" on each card.";
        readonly childAttrs: readonly ["sort-key", "sort-type", "direction", "sort-by", "sort-values"];
    };
    readonly copy: {
        readonly name: "copy";
        readonly bundle: "core";
        readonly description: "Click-to-copy text (data-copy-text or nearest <code>/<pre>) with copied feedback state.";
        readonly childAttrs: readonly ["copy-text", "copied"];
        readonly stateAttrs: readonly ["copied"];
    };
    readonly share: {
        readonly name: "share";
        readonly bundle: "core";
        readonly description: "Native Web Share API trigger with copy-link fallback.";
        readonly childAttrs: readonly ["share-title", "share-text", "share-url"];
        readonly labelAttrs: readonly ["share-title", "share-text"];
        readonly stateAttrs: readonly ["copied"];
    };
    readonly theme: {
        readonly name: "theme";
        readonly bundle: "core";
        readonly description: "Scoped light/dark theme toggle respecting prefers-color-scheme.";
        readonly childAttrs: readonly ["theme-toggle", "theme-active"];
        readonly stateAttrs: readonly ["theme-active"];
    };
    readonly estimate: {
        readonly name: "estimate";
        readonly bundle: "core";
        readonly description: "Declarative scope/price estimator summing toggled options into a readout. Name the currency yourself, as in currency: € (none by default).";
        readonly childAttrs: readonly ["option", "total", "selected"];
        readonly stateAttrs: readonly ["selected"];
    };
    readonly carousel: {
        readonly name: "carousel";
        readonly bundle: "media";
        readonly description: "Swipeable horizontal carousel/gallery with prev/next controls, dots, optional thumbnails, and keyboard arrows.";
        readonly childAttrs: readonly ["slide"];
        readonly stateAttrs: readonly ["slide-index"];
    };
    readonly lightbox: {
        readonly name: "lightbox";
        readonly bundle: "media";
        readonly description: "Accessible full-screen image lightbox modal with prev/next keyboard navigation.";
        readonly childAttrs: readonly ["lightbox-group", "caption"];
        readonly labelAttrs: readonly ["caption"];
    };
    readonly zoom: {
        readonly name: "zoom";
        readonly bundle: "media";
        readonly description: "Inline click-to-zoom and pan on an image.";
    };
    readonly "before-after": {
        readonly name: "before-after";
        readonly bundle: "media";
        readonly description: "Draggable split-comparison slider between two layered images or panels.";
    };
    readonly "hover-swap": {
        readonly name: "hover-swap";
        readonly bundle: "media";
        readonly description: "Hover/touch cross-fade to an alternate image or silent muted preview clip.";
        readonly childAttrs: readonly ["swapped"];
        readonly stateAttrs: readonly ["swapped"];
    };
    readonly "video-facade": {
        readonly name: "video-facade";
        readonly bundle: "media";
        readonly description: "Lightweight poster + play button that loads the video or embed only on click.";
        readonly childAttrs: readonly ["video-fallback", "video-still", "video-sync"];
    };
    readonly hotspots: {
        readonly name: "hotspots";
        readonly bundle: "media";
        readonly description: "Interactive numbered pins on an image or diagram with popover/readout.";
        readonly childAttrs: readonly ["pin", "pin-active", "spot", "spot-out"];
        readonly labelAttrs: readonly ["spot"];
    };
    readonly audio: {
        readonly name: "audio";
        readonly bundle: "media";
        readonly description: "Audited inline audio player or ambient sound toggle using verified media URLs.";
        readonly childAttrs: readonly ["track-title", "label-on", "label-loading", "label-off", "title-on", "title-off", "audio-playing"];
        readonly labelAttrs: readonly ["track-title", "label-on", "label-loading", "label-off", "title-on", "title-off"];
        readonly stateAttrs: readonly ["audio-playing"];
    };
    readonly reveal: {
        readonly name: "reveal";
        readonly bundle: "motion";
        readonly description: "Entrance animation when the element comes into view: up, down, left, right, fade or scale. Leave the value empty to write your own: it then only sets data-revealed=\"true\", so style the element and its [data-revealed] state with a transition. Respects reduced motion.";
        readonly stateAttrs: readonly ["revealed"];
    };
    readonly "count-up": {
        readonly name: "count-up";
        readonly bundle: "motion";
        readonly description: "Animates a numeric stat once when scrolled into view.";
    };
    readonly marquee: {
        readonly name: "marquee";
        readonly bundle: "motion";
        readonly description: "Infinite horizontal scrolling strip; pauses on hover and stops under reduced motion.";
    };
    readonly parallax: {
        readonly name: "parallax";
        readonly bundle: "motion";
        readonly description: "Multi-layer scroll parallax offset for backgrounds and depth layers.";
        readonly childAttrs: readonly ["depth-layer"];
    };
    readonly "scroll-progress": {
        readonly name: "scroll-progress";
        readonly bundle: "motion";
        readonly description: "Sets the CSS custom property --scroll-p on the element. Empty: how far the element itself is through the window, 0 when its top enters at the bottom and 1 when it has left at the top. page: how far the whole page is scrolled, 0 at the top and 1 at the end.";
    };
    readonly typewriter: {
        readonly name: "typewriter";
        readonly bundle: "motion";
        readonly description: "Terminal typing animation / phrase cycle (shows full text under reduced motion).";
    };
    readonly tilt: {
        readonly name: "tilt";
        readonly bundle: "motion";
        readonly description: "Bounded subtle 3D pointer hover tilt for cards and frames.";
    };
    readonly spotlight: {
        readonly name: "spotlight";
        readonly bundle: "motion";
        readonly description: "Exposes pointer coordinates as CSS variables --mx and --my for radial glow effects.";
        readonly childAttrs: readonly ["pointer-active", "cursor"];
        readonly stateAttrs: readonly ["pointer-active"];
    };
    readonly countdown: {
        readonly name: "countdown";
        readonly bundle: "motion";
        readonly description: "Live countdown timer to an ISO timestamp or launch date.";
        readonly childAttrs: readonly ["date"];
        readonly stateAttrs: readonly ["ended"];
    };
    readonly tour: {
        readonly name: "tour";
        readonly bundle: "showcase";
        readonly description: "Multi-scene narrated/timed tour with Web Audio sync, cues, progress dial, captions, and video sync.";
        readonly childAttrs: readonly ["scene", "cue", "slot", "beat", "narrator", "at", "tour-controls", "tour-action", "tour-readout", "tour-progress", "tour-sector", "tour-timer", "tour-voice-label", "tour-stage", "tour-error", "keyframes", "video-fallback", "video-still", "video-sync"];
        readonly stateAttrs: readonly ["active"];
    };
    readonly sprite: {
        readonly name: "sprite";
        readonly bundle: "showcase";
        readonly description: "Sprite-sheet animation and interactive 360° turntable scrubber.";
        readonly childAttrs: readonly ["track", "sprites", "cols", "keyframes"];
    };
    readonly pan: {
        readonly name: "pan";
        readonly bundle: "showcase";
        readonly description: "Interactive horizontal pan / look-around scrubber on wide images.";
    };
    readonly gaze: {
        readonly name: "gaze";
        readonly bundle: "showcase";
        readonly description: "Pointer-tracking pupils / elements that smoothly look toward the cursor.";
        readonly childAttrs: readonly ["pupil", "look-target"];
    };
    readonly dialogue: {
        readonly name: "dialogue";
        readonly bundle: "showcase";
        readonly description: "Interactive branching character/NPC Q&A readout.";
        readonly childAttrs: readonly ["said", "answer"];
        readonly labelAttrs: readonly ["answer"];
    };
    readonly keys: {
        readonly name: "keys";
        readonly bundle: "showcase";
        readonly description: "Live <kbd> keyboard press visualizer highlighting pressed keys.";
        readonly stateAttrs: readonly ["down"];
    };
    readonly weather: {
        readonly name: "weather";
        readonly bundle: "showcase";
        readonly description: "Lightweight capped-particle ambient overlay (snow, rain, leaves, sparks).";
    };
};
export type BehaviourName = keyof typeof BEHAVIOUR_CATALOG;
export declare const BEHAVIOUR_NAMES: BehaviourName[];
/** Default canonical HTML data attribute prefix (`data-b-*`). */
export declare const DEFAULT_BEHAVIOUR_PREFIX = "b";
/** Unprefixed child attribute names allowed across all built-in behaviours. */
export declare const BEHAVIOUR_CHILD_ATTRS: ReadonlySet<string>;
/** Unprefixed label attribute names whose short text is extracted for search/moderation. */
export declare const BEHAVIOUR_LABEL_ATTRS: ReadonlySet<string>;
/** Names of the plain `data-*` state attributes the given behaviours write (see `stateAttrs`), without `data-`. */
export declare function behaviourStateAttrs(behaviours: Iterable<string>): Set<string>;
/** A built-in behaviour's name in lower case, or null when there is no such behaviour. */
export declare function resolveBehaviourName(rawName: string): BehaviourName | null;
/** Return the set of lazy bundles required for a set of canonical behaviour names. */
export declare function detectUsedBundles(usedBehaviours: ReadonlySet<string>): Set<BehaviourBundle>;
/** Return all canonical behaviour names belonging to the given bundles. */
export declare function behavioursInBundles(bundles: readonly BehaviourBundle[]): Set<BehaviourName>;
/** Suggest the closest valid behaviour name for a typo ("did you mean ...?"). */
export declare function suggestBehaviour(unknown: string, candidates: Iterable<string>): string | null;
//# sourceMappingURL=manifest.d.ts.map