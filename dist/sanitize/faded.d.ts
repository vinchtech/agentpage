import { type PageSpec } from "../spec/index.js";
import { type Colour } from "./colours.js";
import { filterColours } from "./filter.js";
import { type OutlineElement, type ReadStyle, type StyleOutline, type StyleRule, type StyleValue } from "./hidden.js";
import { Work } from "./work.js";
/** Below this, two colours are the same to the eye. */
export declare const SAME = 1.15;
/** The browser gives these their own text colour, and all but links their own background. */
export declare const OWN_INK: Set<string>;
export declare const PREFIXED = "-webkit-backdrop-filter";
/** Everything that this check reads. */
export declare const READS: Set<string>;
/** What gives text and what is behind it another colour than was written. */
export declare const EFFECTS: Set<string>;
/** A colour that may be see-through; undefined for none, null when it is not known. */
export type Paint = Colour | null | undefined;
/** `top` on what lies under it. */
export declare function onto(top: Paint, under: Paint): Paint;
export declare const solid: (c: Paint) => c is Colour;
export interface FadedFinding {
    /** Left out, the part cannot be seen. */
    code?: "protected-slot-conditions" | "protected-slot-unsure" | "protected-slot-hover";
    reason: string;
    /** Line of the CSS, or of the HTML when `inHtml`. */
    line: number;
    column: number;
    inHtml?: boolean;
    /** Which element of the outline, when `inHtml`. */
    element?: number;
    /** Line of the CSS that does it. */
    cssLine: number;
}
export declare function findFaded<TContext>(outline: readonly OutlineElement[], css: StyleOutline, spec: PageSpec<TContext>, scopeClass: string, inline: ReadStyle, 
/** The host's own styles, to know which parts have a background of their own. Without them `css` has it all. */
host?: StyleOutline, work?: Work): FadedFinding[];
export declare function tooMany<TContext>(outline: readonly OutlineElement[], spec: PageSpec<TContext>): FadedFinding;
type Said = readonly (readonly [prop: string, value: StyleValue])[];
/** What an element, or a part, is set to: only what this check reads. */
export type Look = Map<string, {
    value: StyleValue;
    specificity: number;
    line: number;
    around?: boolean;
}>;
/** The colour of text in an element: what a rule set it to, or the browser's own where that is known. */
export type Ink = {
    prop: "color" | "-webkit-text-fill-color";
    value: StyleValue;
    line: number;
} | {
    prop: "color" | "-webkit-text-fill-color";
    browser: Colour | null;
};
/** One of the ways to look at the page. */
export interface Way {
    /** The selectors that find something of the site. */
    on: ReadonlySet<string>;
    /** Per element around a part, and per part. */
    looks: readonly Look[];
    dark: boolean | null;
    /** The name that counts for a backdrop-filter. */
    veil: string;
    /** The colours themselves, when they were worked out already. */
    known?: {
        ink: (e: number) => Ink | null;
        ground: (e: number) => Paint;
    };
}
/** What is the same in all of them. */
type Around = ReturnType<typeof around>;
declare function around<TContext>(outline: readonly OutlineElement[], css: StyleOutline, spec: PageSpec<TContext>, scopeClass: string, inline: ReadStyle, host: StyleOutline | undefined, work: Work): {
    elements: readonly OutlineElement[];
    spots: number[];
    near: Set<number>;
    setting: {
        rule: StyleRule;
        said: Said;
        sure: readonly number[];
        maybe: readonly number[];
        key: string;
    }[];
    styles: Map<number, (readonly [Said, weight: number])[]>;
    unsure: Map<string, boolean>;
    effects: Map<string, Set<string | true>>;
    parts: {
        rule: StyleRule;
        look: ReadonlyMap<string, StyleValue>;
        at: readonly number[];
        sometimes: boolean;
    }[];
    hostPaints: boolean;
};
type Written = ReturnType<typeof everyValue>;
/** What a value with variables can be, with every value they have anywhere: which one holds inside a part is not certain. */
export declare function everyValue(css: StyleOutline, work: Work, inStyles?: readonly ReadonlyMap<string, StyleValue>[]): {
    mode: (text: string) => string | null | undefined;
    colours: (text: string, dark: boolean | null) => readonly Colour[];
    unread: Set<string>;
    seesThrough: (list: readonly Colour[]) => boolean;
    tooMany: () => boolean;
};
export declare function fadedIn<TContext>({ on, looks, dark, veil: veiling, known }: Way, { elements, spots, effects: having, parts, hostPaints }: Around, spec: PageSpec<TContext>, host: StyleOutline | undefined, written: Written, filterColour: ReturnType<typeof filterColours>, work: Work): FadedFinding[];
export {};
//# sourceMappingURL=faded.d.ts.map