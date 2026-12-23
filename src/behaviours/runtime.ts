// Core behaviour runtime for pagebyagent.
// Features:
// - Mounts `data-b-*` attributes on every `[data-agentpage]` element, and those of the page's own prefix when that
//   element names one with `data-agentpage-prefix="shop"`.
// - Idempotent per-(root, element, behaviour) WeakMap tracking so lazy bundles can load in any order.
// - Prototype-safe `parseOpts()`, per-behaviour DoS CAPS, cleanup registry, and reduced-motion signal.
// - Strictly scoped HTMX bridge: `window.htmx.process()` runs ONLY inside `[data-slot-live="true"]`
//   containers (never on author DOM inside a Shadow Root).
// - Plugin API via `registerBehaviour()` and global coordinator on `window.__agentpage`.
import { DEFAULT_BEHAVIOUR_PREFIX, resolveBehaviourName } from "./manifest.js";
import { LIMITS } from "./limits.js";
import { createSecurityBoundary, type SecurityBoundary, type SecurityBoundaryConfig } from "./security.js";
import { BASE_CSS, getBehaviourStrings, type BehaviourStrings } from "./styles.js";

export { LIMITS };

export const CAPS: Readonly<Record<string, number>> = Object.freeze(
  Object.assign(Object.create(null), {
    tabs: 8,
    accordion: 12,
    expand: 12,
    switch: 8,
    drawer: 8,
    filter: 6,
    sort: 8,
    copy: 24,
    share: 8,
    theme: 4,
    estimate: 3,
    carousel: 6,
    lightbox: 8,
    zoom: 12,
    "before-after": 6,
    "hover-swap": 12,
    "video-facade": 12,
    hotspots: 6,
    audio: 12,
    reveal: 80,
    "count-up": 20,
    marquee: 4,
    parallax: 12,
    "scroll-progress": 24,
    typewriter: 6,
    tilt: 24,
    spotlight: 24,
    countdown: 12,
    tour: 2,
    sprite: 4,
    pan: 6,
    gaze: 6,
    dialogue: 6,
    keys: 4,
    weather: 1,
    three: 8,
  }),
);

const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

export interface ParsedOpts {
  get(key: string): string | undefined;
  has(flag: string): boolean;
  flags(): string[];
  raw: string;
}

/** Prototype-safe parser for `flag; key: value` option strings. */
export function parseOptsString(raw: string): ParsedOpts {
  const values: Record<string, string> = Object.create(null);
  const flagMap: Record<string, true> = Object.create(null);
  const parts = raw.split(";");
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i]!;
    const colon = part.indexOf(":");
    if (colon >= 0) {
      const k = part.slice(0, colon).trim().toLowerCase();
      if (!k || FORBIDDEN_KEYS.has(k)) continue;
      values[k] = part.slice(colon + 1).trim();
    } else {
      const k = part.trim().toLowerCase();
      if (!k || FORBIDDEN_KEYS.has(k)) continue;
      flagMap[k] = true;
    }
  }
  return {
    raw,
    get: (key: string) => (FORBIDDEN_KEYS.has(key) ? undefined : values[key]),
    has: (flag: string) => !FORBIDDEN_KEYS.has(flag) && flagMap[flag] === true,
    flags: () => Object.keys(flagMap),
  };
}

export type RootNode = Document | ShadowRoot | Element;

export interface BehaviourContext {
  readonly root: RootNode;
  readonly hostElement: HTMLElement | null;
  readonly prefix: string;
  readonly prefixes: readonly string[];
  readonly security: SecurityBoundary;
  readonly strings: BehaviourStrings;
  readonly reducedMotion: () => boolean;
  readonly onReducedMotion: (fn: (reduced: boolean) => void) => () => void;
  readonly registerMediaPlayer: (pause: () => void) => () => void;
  readonly notifyMediaPlay: (except?: () => void) => void;
  readonly addCleanup: (fn: () => void) => void;
  readonly getAttr: (el: Element, canonicalName: string) => string | null;
  readonly getChildAttr: (el: Element, name: string) => string | null;
  readonly queryChild: <T extends Element = HTMLElement>(scope: ParentNode, name: string) => T | null;
  readonly queryAllChild: <T extends Element = HTMLElement>(scope: ParentNode, name: string) => T[];
  readonly parseOpts: (raw: string | null | undefined) => ParsedOpts;
}

export type BehaviourFn = (el: HTMLElement, rawValue: string, ctx: BehaviourContext) => void;

export interface RuntimeConfig {
  prefix?: string;
  security?: SecurityBoundaryConfig;
  lang?: string;
  injectBaseCss?: boolean;
  /** Override reduced motion detection (useful for tests). */
  reducedMotion?: boolean;
}

export interface AgentPageRuntime {
  register(name: string, fn: BehaviourFn): void;
  registerMany(entries: Readonly<Record<string, BehaviourFn>>): void;
  mountRoot(root: RootNode, hostElement?: HTMLElement | null): void;
  mountAll(doc?: Document): void;
  unmountRoot(root: RootNode): void;
  getRegistered(): string[];
}

interface HtmxGlobal {
  process?: (el: Element) => void;
}

declare global {
  interface Window {
    __agentpage?: AgentPageRuntime;
    __agentpageQueue?: Array<Readonly<Record<string, BehaviourFn>>>;
    htmx?: HtmxGlobal;
  }
}

function readAttrAcrossPrefixes(el: Element, prefixes: readonly string[], names: readonly string[]): string | null {
  for (const n of names) {
    const bare = el.getAttribute(`data-${n}`);
    if (bare !== null) return bare;
    for (const p of prefixes) {
      const val = el.getAttribute(`data-${p}-${n}`);
      if (val !== null) return val;
    }
  }
  return null;
}

function queryChildSelector(prefixes: readonly string[], name: string): string {
  const parts = [`[data-${name}]`];
  for (const p of prefixes) parts.push(`[data-${p}-${name}]`);
  return parts.join(",");
}

function injectBaseStyles(root: RootNode): void {
  const inShadow = typeof ShadowRoot !== "undefined" && root instanceof ShadowRoot;
  const doc = root.ownerDocument ?? document;
  // A page without a shadow root gets them once, first in the head, so the host's and the page's own CSS win.
  const target = inShadow ? root : doc.head;
  if (!target || target.querySelector("style[data-ap-behaviours-base]")) return;
  const style = doc.createElement("style");
  style.setAttribute("data-ap-behaviours-base", "");
  // Only the page's own hidden parts, never the host's.
  style.textContent = inShadow ? BASE_CSS : BASE_CSS.replace("[hidden]{", "[data-agentpage] [hidden]{");
  target.prepend(style);
}

/**
 * In-page links (`<a href="#dates">`) inside a shadow root: a browser only looks for `#dates` in the document around it,
 * so the page finds its own. An id the page does not have (`#contact` in the host's layout) is left to the browser.
 */
function initPageLinks(root: ShadowRoot, addCleanup: (fn: () => void) => void): void {
  const doc = root.ownerDocument;
  const find = (hash: string): HTMLElement | null => {
    let id = hash.slice(1);
    try {
      id = decodeURIComponent(id);
    } catch {
      /* use it as written */
    }
    return id ? root.getElementById(id) : null;
  };
  const goTo = (target: HTMLElement) => {
    for (let d = target.closest("details"); d; d = d.parentElement?.closest("details") ?? null) d.open = true;
    target.scrollIntoView();
    // Keyboard and screen reader users go on from there, as with any in-page link.
    target.focus({ preventScroll: true });
    if (root.activeElement !== target) {
      target.setAttribute("tabindex", "-1");
      target.addEventListener("blur", () => target.removeAttribute("tabindex"), { once: true });
      target.focus({ preventScroll: true });
    }
  };

  const onClick = (ev: Event) => {
    const me = ev as MouseEvent;
    if (me.defaultPrevented || me.button || me.metaKey || me.ctrlKey || me.shiftKey || me.altKey) return;
    const href = (me.target as Element | null)?.closest?.("a[href^='#']")?.getAttribute("href");
    const target = href ? find(href) : null;
    if (!href || !target) return;
    me.preventDefault();
    // Keep the address and the back button working, except in a frame whose links resolve against another page.
    if (location.href.split("#")[0] === doc.baseURI.split("#")[0] && location.hash !== href) location.hash = href;
    goTo(target);
  };
  // Back, forward and a shared address. The host's own element with that id goes first, as it does in the browser.
  const followAddress = () => {
    const target = location.hash ? find(location.hash) : null;
    if (target && !doc.getElementById(target.id)) goTo(target);
  };

  root.addEventListener("click", onClick);
  window.addEventListener("hashchange", followAddress);
  addCleanup(() => {
    root.removeEventListener("click", onClick);
    window.removeEventListener("hashchange", followAddress);
  });
  // Only when the page is first opened: after a reload or "back" the browser restores the scroll position itself.
  const visit = performance.getEntriesByType?.("navigation")[0] as PerformanceNavigationTiming | undefined;
  if (doc.readyState !== "complete" && (visit?.type ?? "navigate") === "navigate") followAddress();
}

/**
 * Strictly scoped HTMX activation: processes ONLY library-stamped `[data-slot-live="true"]`
 * wrappers, never the outer ShadowRoot or author-controlled HTML.
 */
function initLiveSlots(root: RootNode, addCleanup: (fn: () => void) => void): void {
  const htmx = typeof window !== "undefined" ? window.htmx : undefined;
  if (!htmx || typeof htmx.process !== "function") return;

  const liveSlots = Array.from(root.querySelectorAll<HTMLElement>('[data-slot-live="true"]'));
  for (const slotEl of liveSlots) {
    try {
      htmx.process(slotEl);
    } catch {
      /* isolate HTMX errors */
    }
    if (typeof MutationObserver !== "undefined") {
      const observer = new MutationObserver((mutations) => {
        for (const m of mutations) {
          m.addedNodes.forEach((node) => {
            if (node.nodeType === 1) {
              try {
                window.htmx?.process?.(node as Element);
              } catch {
                /* isolate HTMX errors */
              }
            }
          });
        }
      });
      observer.observe(slotEl, { childList: true, subtree: true });
      addCleanup(() => observer.disconnect());
    }
  }
}

export function createBehaviourRuntime(config: RuntimeConfig = {}): AgentPageRuntime {
  const primaryPrefix = (config.prefix ?? DEFAULT_BEHAVIOUR_PREFIX).toLowerCase();
  const globalPrefixes = [primaryPrefix];
  const baseSecurity = createSecurityBoundary(config.security);
  const shouldInjectBaseCss = config.injectBaseCss ?? true;

  const registry = new Map<string, BehaviourFn>();
  const mountedRoots = new Map<RootNode, HTMLElement | null>();
  const rootInitialized = new WeakMap<RootNode, WeakMap<Element, Set<string>>>();
  const rootCleanups = new WeakMap<RootNode, Array<() => void>>();
  const liveSlotsBound = new WeakSet<RootNode>();
  const mediaPlayers = new Set<() => void>();

  const mqReduced =
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;
  let reduced = config.reducedMotion ?? Boolean(mqReduced && mqReduced.matches);
  const reducedListeners = new Set<(r: boolean) => void>();

  if (config.reducedMotion === undefined && mqReduced && typeof mqReduced.addEventListener === "function") {
    mqReduced.addEventListener("change", (ev: MediaQueryListEvent) => {
      reduced = Boolean(ev.matches);
      reducedListeners.forEach((fn) => {
        try {
          fn(reduced);
        } catch {
          /* isolate listeners */
        }
      });
    });
  }

  const registerMediaPlayer = (pause: () => void): (() => void) => {
    mediaPlayers.add(pause);
    return () => {
      mediaPlayers.delete(pause);
    };
  };

  const notifyMediaPlay = (except?: () => void): void => {
    mediaPlayers.forEach((fn) => {
      if (fn === except) return;
      try {
        fn();
      } catch {
        /* isolate players */
      }
    });
  };

  function getContext(root: RootNode, hostElement: HTMLElement | null): BehaviourContext {
    let cleanups = rootCleanups.get(root);
    if (!cleanups) {
      cleanups = [];
      rootCleanups.set(root, cleanups);
    }
    const langAttr = hostElement?.getAttribute("lang") ?? root.querySelector?.("[lang]")?.getAttribute("lang") ?? config.lang;
    const strings = getBehaviourStrings(langAttr);
    // A host names its page's own prefix on the host element: <div data-agentpage data-agentpage-prefix="shop">.
    const hostPrefix = hostElement?.getAttribute("data-agentpage-prefix")?.toLowerCase() ?? "";
    // A host whose media lives on another domain names it: data-agentpage-media="https://media.example.com".
    const mediaOrigins = (hostElement?.getAttribute("data-agentpage-media") ?? "").split(/\s+/).filter((origin) => /^https:\/\/[a-z0-9.-]+(?::\d{1,5})?$/i.test(origin));
    const security = mediaOrigins.length ? createSecurityBoundary({ ...config.security, allowedOrigins: [...(config.security?.allowedOrigins ?? []), ...mediaOrigins] }) : baseSecurity;
    const prefixes = /^[a-z]{1,8}$/.test(hostPrefix) ? [...new Set([hostPrefix, ...globalPrefixes])] : globalPrefixes;

    return {
      root,
      hostElement,
      prefix: prefixes[0]!,
      prefixes,
      security,
      strings,
      reducedMotion: () => reduced,
      onReducedMotion(fn) {
        reducedListeners.add(fn);
        return () => reducedListeners.delete(fn);
      },
      registerMediaPlayer,
      notifyMediaPlay,
      addCleanup(fn) {
        cleanups!.push(fn);
      },
      getAttr(el, canonicalName) {
        return readAttrAcrossPrefixes(el, prefixes, [canonicalName]);
      },
      getChildAttr(el, name) {
        return readAttrAcrossPrefixes(el, prefixes, [name]);
      },
      queryChild(scope, name) {
        return scope.querySelector(queryChildSelector(prefixes, name));
      },
      queryAllChild(scope, name) {
        return Array.from(scope.querySelectorAll(queryChildSelector(prefixes, name)));
      },
      parseOpts(raw) {
        return parseOptsString(raw ?? "");
      },
    };
  }

  function scanAndMount(root: RootNode, hostElement: HTMLElement | null): void {
    if (shouldInjectBaseCss) injectBaseStyles(root);
    const ctx = getContext(root, hostElement);

    let initMap = rootInitialized.get(root);
    if (!initMap) {
      initMap = new WeakMap();
      rootInitialized.set(root, initMap);
    }

    if (!liveSlotsBound.has(root)) {
      liveSlotsBound.add(root);
      initLiveSlots(root, ctx.addCleanup);
      if (typeof ShadowRoot !== "undefined" && root instanceof ShadowRoot) initPageLinks(root, ctx.addCleanup);
    }

    const counts: Record<string, number> = Object.create(null);
    const allEls = Array.from(root.querySelectorAll<HTMLElement>("*"));
    if (typeof Element !== "undefined" && root instanceof Element) {
      allEls.unshift(root as HTMLElement);
    }

    for (const el of allEls) {
      const attrs = el.attributes;
      for (let i = 0; i < attrs.length; i++) {
        const attr = attrs[i]!;
        const attrName = attr.name.toLowerCase();
        if (!attrName.startsWith("data-")) continue;

        let matchedRest: string | null = null;
        for (const p of ctx.prefixes) {
          const full = `data-${p}-`;
          if (attrName.startsWith(full)) {
            matchedRest = attrName.slice(full.length);
            break;
          }
        }
        if (!matchedRest) continue;

        const canonical = registry.has(matchedRest) ? matchedRest : resolveBehaviourName(matchedRest);
        if (!canonical) continue;
        const fn = registry.get(canonical);
        if (!fn) continue;

        let seenOnEl = initMap.get(el);
        if (!seenOnEl) {
          seenOnEl = new Set();
          initMap.set(el, seenOnEl);
        }
        if (seenOnEl.has(canonical)) continue;

        const cap = CAPS[canonical] ?? 24;
        const used = counts[canonical] ?? 0;
        if (used >= cap) continue;
        counts[canonical] = used + 1;
        seenOnEl.add(canonical);

        try {
          fn(el, attr.value, ctx);
        } catch {
          /* a single failing behaviour must never break the rest of the page */
        }
      }
    }
  }

  const runtime: AgentPageRuntime = {
    register(name, fn) {
      const key = name.toLowerCase();
      registry.set(key, fn);
      // Immediately mount newly registered behaviours onto any already-mounted roots.
      for (const [root, host] of mountedRoots.entries()) {
        scanAndMount(root, host);
      }
    },
    registerMany(entries) {
      for (const [name, fn] of Object.entries(entries)) {
        registry.set(name.toLowerCase(), fn);
      }
      for (const [root, host] of mountedRoots.entries()) {
        scanAndMount(root, host);
      }
    },
    mountRoot(root, hostElement = null) {
      mountedRoots.set(root, hostElement);
      scanAndMount(root, hostElement);
    },
    mountAll(doc = document) {
      const hosts = Array.from(doc.querySelectorAll<HTMLElement>("[data-agentpage]"));
      for (const host of hosts) {
        const root: RootNode = host.shadowRoot ?? host;
        runtime.mountRoot(root, host);
      }
    },
    unmountRoot(root) {
      const cleanups = rootCleanups.get(root);
      if (cleanups) {
        for (const fn of cleanups) {
          try {
            fn();
          } catch {
            /* isolate cleanup errors */
          }
        }
        rootCleanups.delete(root);
      }
      mountedRoots.delete(root);
      rootInitialized.delete(root);
      liveSlotsBound.delete(root);
    },
    getRegistered() {
      return Array.from(registry.keys());
    },
  };

  return runtime;
}

/** Returns the shared global runtime on `window.__agentpage` (creating it if needed). */
export function getGlobalRuntime(config?: RuntimeConfig): AgentPageRuntime {
  if (typeof window === "undefined") {
    return createBehaviourRuntime(config);
  }
  if (!window.__agentpage) {
    window.__agentpage = createBehaviourRuntime(config);
  }
  return window.__agentpage;
}

/** Register a custom app-specific behaviour plugin (e.g. `auction`, `add-to-cart`, `chart-hover`). */
export function registerBehaviour(name: string, fn: BehaviourFn): void {
  getGlobalRuntime().register(name, fn);
}
