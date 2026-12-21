import { LIMITS } from "./limits.js";
import { type SecurityBoundary, type SecurityBoundaryConfig } from "./security.js";
import { type BehaviourStrings } from "./styles.js";
export { LIMITS };
export declare const DEFAULT_LEGACY_PREFIXES: readonly string[];
export declare const CAPS: Readonly<Record<string, number>>;
export interface ParsedOpts {
    get(key: string): string | undefined;
    has(flag: string): boolean;
    flags(): string[];
    raw: string;
}
/** Prototype-safe parser for `flag; key: value` option strings. */
export declare function parseOptsString(raw: string): ParsedOpts;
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
    legacyPrefixes?: readonly string[];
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
export declare function createBehaviourRuntime(config?: RuntimeConfig): AgentPageRuntime;
/** Returns the shared global runtime on `window.__agentpage` (creating it if needed). */
export declare function getGlobalRuntime(config?: RuntimeConfig): AgentPageRuntime;
/** Register a custom app-specific behaviour plugin (e.g. `auction`, `add-to-cart`, `chart-hover`). */
export declare function registerBehaviour(name: string, fn: BehaviourFn): void;
//# sourceMappingURL=runtime.d.ts.map