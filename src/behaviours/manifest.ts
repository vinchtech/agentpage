// Single source of truth for pagebyagent's 35 canonical behaviours across 4 lazy-loaded bundles.
// Shared by spec validation, HTML sanitization, SSR bundle detection, the Phase 2 client runtime,
// and the Phase 3 auto-generated MCP design guide.

export const BEHAVIOUR_BUNDLES = ["core", "media", "motion", "showcase"] as const;
export type BehaviourBundle = (typeof BEHAVIOUR_BUNDLES)[number];

/** A browser bundle a page may need: one of the behaviour bundles, or `scene` for 3D scenes. */
export type PageBundle = BehaviourBundle | "scene";

/** What a value is when it is more than an option: words a visitor gets to see (`phrases` has `|` between them), or an address. */
export type BehaviourValueKind = "text" | "phrases" | "link" | "image" | "audio" | "video";

/** What a behaviour can put on a page or send a visitor to. The checks go by this, for built-in and custom behaviours alike. */
export interface BehaviourContract {
  /**
   * The values that hold words or an address, by child attribute. `""` is the value of the behaviour itself, and a name
   * with a colon is one setting in that value (`"currency:"`). Words are part of the text for review; an address follows
   * the site's rule for a link, or for a file of that kind. `labelAttrs` are words already. A value that is not named
   * here may not hold an address.
   */
  readonly holds?: Readonly<Record<string, BehaviourValueKind>>;
  /**
   * Where the behaviour puts something else than the page wrote, by child attribute. `""` is its own element and `"<p>"`
   * a paragraph in it. A protected slot in such a place would disappear, so it is refused.
   */
  readonly replaces?: readonly string[];
  /**
   * What the behaviour's value may say, each with what it does, for the guide: `"loop"` is a word, `"speed:"` a setting
   * that takes a value, and `""` a value without a name. With `{}` it has no options. Anything else in the value gets a
   * warning. Leave it out, and the value is not checked for this.
   */
  readonly options?: Readonly<Record<string, string>>;
}

export interface BehaviourDefinition extends BehaviourContract {
  readonly name: string;
  readonly bundle: BehaviourBundle;
  /** For the design guide, which writes `data-b-` with the site's own prefix. */
  readonly description: string;
  readonly childAttrs?: readonly string[];
  readonly labelAttrs?: readonly string[];
  /** Plain `data-<name>` attributes the runtime writes while it runs, for the page's CSS to react to. */
  readonly stateAttrs?: readonly string[];
}

export const BEHAVIOUR_CATALOG = {
  // ---------- Bundle 1: core (11) ----------
  tabs: {
    name: "tabs",
    bundle: "core",
    description: "Accessible tabbed interface with keyboard navigation. Use data-b-tab on the buttons and data-b-tab-panel on the panels.",
    childAttrs: ["tab", "tab-panel", "panel"],
  },
  accordion: {
    name: "accordion",
    bundle: "core",
    description: "Coordinated details/summary or button+panel folds (optionally one-open-at-a-time).",
    childAttrs: ["fold-panel", "accordion-item"],
  },
  expand: {
    name: "expand",
    bundle: "core",
    description: "Read-more / collapse-long-content toggle.",
    childAttrs: ["label-on", "label-off", "expanded"],
    labelAttrs: ["label-on", "label-off"],
    stateAttrs: ["expanded"],
  },
  switch: {
    name: "switch",
    bundle: "core",
    description: "Multi-state switcher (e.g. monthly/yearly pricing or mode toggles) with conditional visibility.",
    childAttrs: ["switch-to", "when", "toggle-target", "open"],
    stateAttrs: ["state", "when-active", "open"],
  },
  drawer: {
    name: "drawer",
    bundle: "core",
    description: "Accessible overlay dialog or slide-over sheet.",
    childAttrs: ["drawer-trigger", "drawer-close", "open"],
    stateAttrs: ["open"],
  },
  filter: {
    name: "filter",
    bundle: "core",
    description: "Client-side multi-tag item filtering with optional live match counter.",
    childAttrs: ["filter-by", "filter-item", "filter-count", "tags"],
    replaces: ["filter-count"],
  },
  sort: {
    name: "sort",
    bundle: "core",
    description: "Client-side sorting. On a table: click a column header. On cards: buttons with data-b-sort-by=\"price\" or \"price desc\" (empty: the page's own order) and data-b-sort-values=\"price: 12.50; title: Vase\" on each card.",
    childAttrs: ["sort-key", "sort-type", "direction", "sort-by", "sort-values"],
  },
  copy: {
    name: "copy",
    bundle: "core",
    description: "Click-to-copy text (its own value, data-b-copy-text on the same element, or the nearest <code>/<pre>) with copied feedback state.",
    childAttrs: ["copy-text", "copied"],
    stateAttrs: ["copied"],
    holds: { "": "text", "copy-text": "text" },
  },
  share: {
    name: "share",
    bundle: "core",
    description: "Native Web Share API trigger with copy-link fallback.",
    childAttrs: ["share-title", "share-text", "share-url"],
    labelAttrs: ["share-title", "share-text"],
    stateAttrs: ["copied"],
    holds: { "share-url": "link" },
  },
  theme: {
    name: "theme",
    bundle: "core",
    description: "Scoped light/dark theme toggle respecting prefers-color-scheme.",
    childAttrs: ["theme-toggle", "theme-active"],
    stateAttrs: ["theme-active"],
  },
  estimate: {
    name: "estimate",
    bundle: "core",
    description: "Declarative scope/price estimator summing toggled options into a readout. Name the currency yourself, as in currency: € (none by default).",
    childAttrs: ["option", "total", "selected"],
    stateAttrs: ["selected"],
    holds: { "currency:": "text" },
    replaces: ["total"],
  },

  // ---------- Bundle 2: media (8) ----------
  carousel: {
    name: "carousel",
    bundle: "media",
    description: "Swipeable horizontal carousel/gallery with prev/next controls, dots, optional thumbnails, and keyboard arrows.",
    childAttrs: ["slide"],
    stateAttrs: ["slide-index"],
  },
  lightbox: {
    name: "lightbox",
    bundle: "media",
    description: "Accessible full-screen image lightbox modal with prev/next keyboard navigation.",
    childAttrs: ["lightbox-group", "caption"],
    labelAttrs: ["caption"],
  },
  zoom: {
    name: "zoom",
    bundle: "media",
    description: "Inline click-to-zoom and pan on an image.",
  },
  "before-after": {
    name: "before-after",
    bundle: "media",
    description: "Draggable split-comparison slider between two layered images or panels.",
  },
  "hover-swap": {
    name: "hover-swap",
    bundle: "media",
    description: "On hover, touch or focus, shows another image, whose address is its value, or plays the silent video in it.",
    childAttrs: ["swapped"],
    stateAttrs: ["swapped"],
    holds: { "": "image" },
  },
  "video-facade": {
    name: "video-facade",
    bundle: "media",
    description: "Lightweight poster + play button that loads the video or embed in its value only on click.",
    childAttrs: ["video-fallback", "video-still", "video-sync"],
    holds: { "": "video" },
    replaces: [""],
  },
  hotspots: {
    name: "hotspots",
    bundle: "media",
    description: "Interactive numbered pins on an image or diagram with popover/readout.",
    childAttrs: ["pin", "pin-active", "spot", "spot-out"],
    labelAttrs: ["spot"],
    replaces: ["spot-out"],
  },
  audio: {
    name: "audio",
    bundle: "media",
    description: "Inline audio player or ambient sound toggle for the file in its value.",
    childAttrs: ["track-title", "label-on", "label-loading", "label-off", "title-on", "title-off", "audio-playing"],
    labelAttrs: ["track-title", "label-on", "label-loading", "label-off", "title-on", "title-off"],
    stateAttrs: ["audio-playing"],
    holds: { "": "audio" },
  },

  // ---------- Bundle 3: motion (9) ----------
  reveal: {
    name: "reveal",
    bundle: "motion",
    description: "Entrance animation when the element comes into view: up, down, left, right, fade or scale. Leave the value empty to write your own: it then only sets data-revealed=\"true\", so style the element and its [data-revealed] state with a transition. Respects reduced motion.",
    stateAttrs: ["revealed"],
  },
  "count-up": {
    name: "count-up",
    bundle: "motion",
    description: "Animates a numeric stat once when scrolled into view. The element holds only that number, with the text around it if you like.",
    replaces: [""],
  },
  marquee: {
    name: "marquee",
    bundle: "motion",
    description: "Infinite horizontal scrolling strip; pauses on hover and stops under reduced motion.",
  },
  parallax: {
    name: "parallax",
    bundle: "motion",
    description: "Multi-layer scroll parallax offset for backgrounds and depth layers.",
    childAttrs: ["depth-layer"],
  },
  "scroll-progress": {
    name: "scroll-progress",
    bundle: "motion",
    description: "Sets the CSS custom property --scroll-p on the element. Empty: how far the element itself is through the window, 0 when its top enters at the bottom and 1 when it has left at the top. page: how far the whole page is scrolled, 0 at the top and 1 at the end.",
  },
  typewriter: {
    name: "typewriter",
    bundle: "motion",
    description: "Terminal typing animation of the element's own text, or of the phrases in its value, one after another, with | between them. Under reduced motion it shows the text, or the first phrase, at once.",
    holds: { "": "phrases" },
    replaces: [""],
  },
  tilt: {
    name: "tilt",
    bundle: "motion",
    description: "Bounded subtle 3D pointer hover tilt for cards and frames.",
  },
  spotlight: {
    name: "spotlight",
    bundle: "motion",
    description: "Exposes pointer coordinates as CSS variables --mx and --my for radial glow effects.",
    childAttrs: ["pointer-active", "cursor"],
    stateAttrs: ["pointer-active"],
  },
  countdown: {
    name: "countdown",
    bundle: "motion",
    description: "Live countdown timer to an ISO timestamp or launch date.",
    childAttrs: ["date"],
    stateAttrs: ["ended"],
    replaces: [""],
  },

  // ---------- Bundle 4: showcase (7) ----------
  tour: {
    name: "tour",
    bundle: "showcase",
    description: "Steps through the parts marked data-b-scene, one at a time, with previous, play and next buttons, a counter and a progress line. Its value may name a sound that plays along, as in audio: <address>.",
    childAttrs: [
      "scene", "cue", "slot", "beat", "narrator", "at",
      "tour-controls", "tour-action", "tour-readout", "tour-progress",
      "tour-sector", "tour-timer", "tour-voice-label", "tour-stage", "tour-error",
      "keyframes", "video-fallback", "video-still", "video-sync",
    ],
    stateAttrs: ["active"],
    holds: { "audio:": "audio" },
  },
  sprite: {
    name: "sprite",
    bundle: "showcase",
    description: "Sprite-sheet animation and interactive 360° turntable scrubber.",
    childAttrs: ["track", "sprites", "cols", "keyframes"],
  },
  pan: {
    name: "pan",
    bundle: "showcase",
    description: "Interactive horizontal pan / look-around scrubber on wide images.",
  },
  gaze: {
    name: "gaze",
    bundle: "showcase",
    description: "Pointer-tracking pupils / elements that smoothly look toward the cursor.",
    childAttrs: ["pupil", "look-target"],
  },
  dialogue: {
    name: "dialogue",
    bundle: "showcase",
    description: "Interactive branching character/NPC Q&A readout.",
    childAttrs: ["said", "answer"],
    labelAttrs: ["answer"],
    replaces: ["said", "<p>"],
  },
  keys: {
    name: "keys",
    bundle: "showcase",
    description: "Live <kbd> keyboard press visualizer highlighting pressed keys.",
    stateAttrs: ["down"],
  },
  weather: {
    name: "weather",
    bundle: "showcase",
    description: "Lightweight capped-particle ambient overlay (snow, rain, leaves, sparks).",
  },
} as const satisfies Record<string, BehaviourDefinition>;

export type BehaviourName = keyof typeof BEHAVIOUR_CATALOG;
export const BEHAVIOUR_NAMES = Object.keys(BEHAVIOUR_CATALOG) as BehaviourName[];

/** Default canonical HTML data attribute prefix (`data-b-*`). */
export const DEFAULT_BEHAVIOUR_PREFIX = "b";

/** Unprefixed child attribute names allowed across all built-in behaviours. */
export const BEHAVIOUR_CHILD_ATTRS: ReadonlySet<string> = new Set(
  Object.values(BEHAVIOUR_CATALOG).flatMap((b) => ("childAttrs" in b ? b.childAttrs : [])),
);

/** Unprefixed label attribute names whose short text is extracted for search/moderation. */
export const BEHAVIOUR_LABEL_ATTRS: ReadonlySet<string> = new Set(
  Object.values(BEHAVIOUR_CATALOG).flatMap((b) => ("labelAttrs" in b ? b.labelAttrs : [])),
);

/** Names of the plain `data-*` state attributes the given behaviours write (see `stateAttrs`), without `data-`. */
export function behaviourStateAttrs(behaviours: Iterable<string>): Set<string> {
  const catalog = BEHAVIOUR_CATALOG as Record<string, BehaviourDefinition>;
  return new Set([...behaviours].flatMap((name) => (Object.hasOwn(catalog, name) ? (catalog[name]!.stateAttrs ?? []) : [])));
}

/** A built-in behaviour's name in lower case, or null when there is no such behaviour. */
export function resolveBehaviourName(rawName: string): BehaviourName | null {
  const name = rawName.toLowerCase();
  return Object.hasOwn(BEHAVIOUR_CATALOG, name) ? (name as BehaviourName) : null;
}

/** Return the set of lazy bundles required for a set of canonical behaviour names. */
export function detectUsedBundles(usedBehaviours: ReadonlySet<string>): Set<BehaviourBundle> {
  const bundles = new Set<BehaviourBundle>();
  for (const name of usedBehaviours) {
    const def = (BEHAVIOUR_CATALOG as Record<string, BehaviourDefinition>)[name];
    if (def) bundles.add(def.bundle);
  }
  return bundles;
}

/** Return all canonical behaviour names belonging to the given bundles. */
export function behavioursInBundles(bundles: readonly BehaviourBundle[]): Set<BehaviourName> {
  const allowed = new Set(bundles);
  const out = new Set<BehaviourName>();
  for (const def of Object.values(BEHAVIOUR_CATALOG)) {
    if (allowed.has(def.bundle)) out.add(def.name as BehaviourName);
  }
  return out;
}

/** Suggest the closest valid behaviour name for a typo ("did you mean ...?"). */
export function suggestBehaviour(unknown: string, candidates: Iterable<string>): string | null {
  const target = unknown.toLowerCase();
  let best: string | null = null;
  let bestDist = Infinity;
  for (const cand of candidates) {
    const d = levenshtein(target, cand.toLowerCase());
    if (d < bestDist) {
      bestDist = d;
      best = cand;
    }
  }
  const threshold = Math.max(2, Math.floor(target.length / 2));
  return best !== null && bestDist <= threshold ? best : null;
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[] = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0]!;
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const tmp = dp[j]!;
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j]! + 1, dp[j - 1]! + 1, prev + cost);
      prev = tmp;
    }
  }
  return dp[n]!;
}
