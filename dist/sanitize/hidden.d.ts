import type { PageSpec } from "../spec/index.js";
import type { Condition } from "./conditions.js";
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
    /** Its other attributes, as far as a selector can ask for them. */
    attributes?: ReadonlyMap<string, string>;
    /** Name of the slot, when it is one. */
    slot?: string;
    /** Something the host draws in a protected part, that visitors have to see or use. See `drawn`. */
    part?: DrawnPart;
    /** Drawn by the host, not written by the author. */
    byHost?: boolean;
    /** Name of the slot that the host drew it in. */
    within?: string;
    /** The host draws no element here now, but it can another time. What comes after it is next to what comes before it. */
    absent?: boolean;
    line: number;
    column: number;
}
/** Marks the outermost elements of every protected part, with the name of its slot. An author cannot write it. */
export declare const PART = "data-ap-part";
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
    /** Its :is(), :where() and :not(), as far as they only name things. */
    tests?: SelectorTest[];
    /** Whatever else it asks. */
    asks?: Ask[];
    /** Only the page's root. */
    root?: boolean;
    /** `:host`, the element around the page's root. */
    host?: boolean;
}
/** A state, an attribute, a place among the elements next to it (`2n+1`), or one of several selectors. */
export type Ask = {
    state: string;
} | {
    attribute: string;
    matcher?: string;
    value: string;
} | {
    step: number;
    offset: number;
    fromEnd: boolean;
    ofType: boolean;
} | SelectorTest;
/** A test on the theme that stands on the page's root: `[data-theme="dark"]`, `[data-theme]` or `:not()` with one of them. */
export interface ThemeTest {
    /** Which part of the selector has it; -1 for one outside the page. */
    part: number;
    /** Any theme when it is left out. */
    is?: string;
    not: boolean;
}
/** How `states` lists a theme test. */
export declare const THEME_STATE = "[data-theme]";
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
    /** In lower case, as browsers compare them. */
    words: string[];
    /** Those with capitals as they were written: names of animations and variables keep them. */
    names?: string[];
    /** Arguments of the scale functions in it. */
    scales: number[];
    /** As written. */
    text?: string;
}
/** One selector of a rule with the declarations that can hide something. */
export interface StyleRule {
    parts: SelectorPart[];
    /** Has a pseudo-class, attribute test or anything else that depends on more than names. */
    state: boolean;
    /** That state can come and go, such as :hover. False for one that follows from the HTML, such as :first-child. */
    dynamic: boolean;
    /** The states it asks for: pseudo-class names, `THEME_STATE`, and "[" for any other attribute test. */
    states: readonly string[];
    themes?: readonly ThemeTest[];
    /** Only :host, the element around the page's root. */
    host: boolean;
    /** Only when the visitor asked for dark colours; such a rule also has `screen`. */
    dark: boolean;
    /** Only the moment the element appears, as the start of a transition (@starting-style). */
    starting?: boolean;
    /** Its @layer, as `outer.inner`. */
    layer?: string;
    /** Styles this part of the element instead of the element itself. */
    pseudo?: "before" | "after" | "first-line" | "first-letter";
    /** Inside @media or @container: holds on some screens. */
    screen: boolean;
    /** Which ones, and which browsers, from the @media and @supports around it. */
    when: Condition;
    /** The same for each @container around it, asked of the box that the element stands in. */
    boxes?: readonly {
        name?: string;
        when: Condition;
    }[];
    /** Holds values that some browsers still drop. Only the check on protected parts looks at those. */
    recent?: boolean;
    /** Only for printing. */
    print: boolean;
    specificity: number;
    declarations: Map<string, StyleValue>;
    line: number;
    /** As the author wrote it. */
    selector: string;
    /** Whose CSS it is, when it is not the page's own. */
    origin?: "host" | "shared";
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
/** What one step between layers adds to the specificity of a rule. */
export declare const LAYER = 1000000000;
/** One outline of several stylesheets, in this order. The specificity of a rule then counts its layer first. */
export declare function mergeOutlines(...sheets: readonly StyleOutline[]): StyleOutline;
export declare const HIDING_PROPERTIES: ReadonlySet<string>;
/** Whether a filter leaves too little to recognise, counted for the whole of it. */
export declare function filtersAway(text: string): boolean;
/** By its names alone, without its `tests` and `asks`. */
export declare const partMatches: (p: SelectorPart, el: OutlineElement) => boolean;
/**
 * What a selector may find around the page's root: per part whether something `above` the root, or `before` it, can match
 * the selector up to there. All of that is the site's own, so it can be anything, or not be there. Only what a shadow root
 * has above it is known: the host, for `:host` alone.
 */
export declare function outside(parts: readonly SelectorPart[], root: OutlineElement, shadow: boolean): {
    above: boolean[];
    before: boolean[];
};
/** The page's elements behind its root, which goes first: a rule for the root applies to everything. */
export interface PageElements {
    elements: readonly OutlineElement[];
    /** Per element 1 for a rule that is for it, and 2 when that depends on what the site has around the page. */
    matches: (rule: StyleRule) => Uint8Array;
}
/** Shared by the checks of one page, because matching all its selectors is most of their work. */
export declare function pageElements(outline: readonly OutlineElement[], scopeClass: string, isolation: PageSpec["isolation"]): PageElements;
export interface HiddenFinding {
    reason: string;
    line: number;
    column: number;
    /** Which element of the outline, behind its root. */
    element: number;
}
/** Whether a rule is for a protected part or something in it, by the classes the host named. */
export declare function aimsAtPart<TContext>(rule: StyleRule, spec: PageSpec<TContext>): boolean;
/** Text visitors cannot see. */
export declare function findHidden(outline: readonly OutlineElement[], css: StyleOutline, scopeClass: string, isolation: PageSpec["isolation"], inline: (style: string) => Map<string, StyleValue>): HiddenFinding[];
//# sourceMappingURL=hidden.d.ts.map