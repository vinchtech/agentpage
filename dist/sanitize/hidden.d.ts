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
    /** Its checked style attribute. */
    style?: string;
    /** Name of the slot, when it is one. */
    slot?: string;
    line: number;
    column: number;
}
/** A part of a selector between combinators, without its states. */
export interface SelectorPart {
    /** How it relates to the part before it. */
    combinator: " " | ">" | "+" | "~";
    tag?: string;
    ids: string[];
    classes: string[];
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
}
/** One selector of a rule with the declarations that can hide something. */
export interface StyleRule {
    parts: SelectorPart[];
    /** Has a pseudo-class, attribute test or anything else that depends on more than names. */
    state: boolean;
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
}
export declare const HIDING_PROPERTIES: ReadonlySet<string>;
export interface HiddenFinding {
    /** `text`: a warning. `slot`: a protected part, an error. */
    kind: "text" | "slot";
    reason: string;
    line: number;
    column: number;
}
/** Text visitors cannot see, and protected parts that styles or the elements around them hide. */
export declare function findHidden<TContext>(outline: readonly OutlineElement[], css: StyleOutline, spec: PageSpec<TContext>, scopeClass: string, inline: (style: string) => Map<string, StyleValue>): HiddenFinding[];
//# sourceMappingURL=hidden.d.ts.map