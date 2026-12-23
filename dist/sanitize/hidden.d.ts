import type { PageSpec } from "../spec/index.js";
/** One element or slot of the page, in document order. */
export interface OutlineElement {
    tag: string;
    id?: string;
    classes: string[];
    /** Index of the element around it and of the one before it there; -1 for none. */
    parent: number;
    previous: number;
    /** Has text of its own, directly inside it. */
    text: boolean;
    hidden: boolean;
    /** Carries a behaviour attribute, so the runtime may show it. */
    behaviour: boolean;
    /** Its width attribute, for an element that is drawn that wide. */
    width?: number;
    /** How long the text directly inside it is on one line, in em; about, because the font decides. */
    textLength?: number;
    /** For <pre>: characters in its longest line. */
    longestLine?: number;
    /** Its checked style attribute. */
    style?: string;
    /** Name of the slot, when it is one. */
    slot?: string;
    /** Something the host draws in a protected part, that visitors have to see or use. See `drawn`. */
    part?: DrawnPart;
    /** Drawn by the host, not written by the author. */
    byHost?: boolean;
    line: number;
    column: number;
}
export interface DrawnPart {
    slot: string;
    /** Which placement of the slot. */
    at: number;
    /** Has text of its own. */
    text: boolean;
    /** Something to click or fill in. */
    control: boolean;
}
/** A part of a selector between combinators, without its states. */
export interface SelectorPart {
    /** How it relates to the part before it. */
    combinator: " " | ">" | "+" | "~";
    tag?: string;
    ids: string[];
    classes: string[];
    /** Its :is(), :where() and :not(). */
    tests?: SelectorTest[];
}
/** Whether an element matches one of these selectors, or none of them. */
export interface SelectorTest {
    not: boolean;
    any: SelectorPart[][];
}
export interface StyleValue {
    /** px (absolute units and unitless zero), or the unit as written. */
    numbers: {
        value: number;
        unit: string;
    }[];
    words: string[];
    /** Arguments of the scale functions in it. */
    scales: number[];
    /** As written, for the properties that need more than its numbers and words. */
    text?: string;
}
/** One selector of a rule with the declarations that can hide something. */
export interface StyleRule {
    parts: SelectorPart[];
    /** Has a pseudo-class, attribute test or anything else that depends on more than names. */
    state: boolean;
    /** That state can come and go, such as :hover. False for one that follows from the HTML, such as :first-child. */
    dynamic: boolean;
    /** The states it asks for: pseudo-class names, and "[" for an attribute test. */
    states: readonly string[];
    /** Only :host, the element around the page's root. */
    host: boolean;
    /** Only when the visitor asked for dark colours; such a rule also has `screen`. */
    dark: boolean;
    /** Only the moment the element appears, as the start of a transition (@starting-style). */
    starting?: boolean;
    /** Its @layer, as `outer.inner`. */
    layer?: string;
    /** Styles this part of the element instead of the element itself. */
    pseudo?: "before" | "after";
    /** Inside @media or @container: holds on some screens. */
    screen: boolean;
    /** Only for printing. */
    print: boolean;
    specificity: number;
    declarations: Map<string, StyleValue>;
    line: number;
}
export interface StyleOutline {
    rules: StyleRule[];
    /** Per @keyframes name: the properties it sets. */
    keyframes: Map<string, Set<string>>;
    /** Per @keyframes name: what each frame sets, and whether it is the last one. */
    frames: Map<string, {
        last: boolean;
        declarations: Map<string, StyleValue>;
    }[]>;
    /** Every @layer in the order it was first named. */
    layers: string[];
}
/** One outline of several stylesheets, in this order. The specificity of a rule then counts its layer first. */
export declare function mergeOutlines(...sheets: readonly StyleOutline[]): StyleOutline;
export declare const HIDING_PROPERTIES: ReadonlySet<string>;
/** For each element, whether the selector matches it. One pass over the page: bit i means "matches the first i+1 parts". */
export declare function matchAll(parts: readonly SelectorPart[], elements: readonly OutlineElement[]): Uint8Array;
/** The page's elements behind its root, which goes first: a rule for the root applies to everything. */
export interface PageElements {
    elements: readonly OutlineElement[];
    matches: (rule: StyleRule) => Uint8Array;
}
/** Shared by the checks of one page, because matching all its selectors is most of their work. */
export declare function pageElements(outline: readonly OutlineElement[], scopeClass: string): PageElements;
export interface HiddenFinding {
    /** `text`: a warning. `slot`: a protected part, an error. */
    kind: "text" | "slot";
    reason: string;
    line: number;
    column: number;
    /** Which element of the outline. */
    element: number;
    /** Line of the CSS that does it, when it is one. */
    cssLine?: number;
}
/** Whether a rule is for a protected part or something in it, by the classes the host named. */
export declare function aimsAtPart<TContext>(rule: StyleRule, spec: PageSpec<TContext>): boolean;
/** Rules for the classes of a protected part that take it out of sight, also when nothing of it is drawn here. */
export declare function findPartRules<TContext>(css: StyleOutline, spec: PageSpec<TContext>): {
    reason: string;
    line: number;
}[];
/** Text visitors cannot see, and protected parts that styles or the elements around them hide. */
export declare function findHidden<TContext>(outline: readonly OutlineElement[], css: StyleOutline, spec: PageSpec<TContext>, scopeClass: string, inline: (style: string) => Map<string, StyleValue>): HiddenFinding[];
//# sourceMappingURL=hidden.d.ts.map