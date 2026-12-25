import type { CssNodePlain } from "css-tree";
import type { StyleValue } from "./hidden.js";
type PlainNode = CssNodePlain & Record<string, unknown>;
/** px per unit for absolute lengths. */
export declare const ABSOLUTE_UNITS: Record<string, number>;
/**
 * Whether every browser takes this value; undefined for a property that is not in the table. One with var() only turns
 * out later, and then nothing before it holds either.
 */
export declare function isKnown(property: string, text: string): boolean | undefined;
/** The value of a property as it is written, without its comments. */
export declare const valueText: (value: PlainNode) => string;
export interface Declarations {
    /** What holds in every browser, in the order it was written. */
    known: Map<string, StyleValue>;
    /** Values that only some browsers take, written after the known one. */
    recent: Map<string, StyleValue>;
}
/** What these declarations set together. A later one for the same property wins, when browsers take it. */
export declare function declarations(written: readonly PlainNode[], wanted: ReadonlySet<string>): Declarations;
/** The parts of a value that stand side by side: two in `0 100%`, one in `min(1px, 2px)`. A comma or slash is one too. */
export declare function pieces(text: string): string[];
/** The parts of a list, each without the commas around it. */
export declare function listed(text: string): string[];
/** What is between the brackets of a function. */
export declare const inBrackets: (call: string) => string;
/** What a length is counted from. */
export interface Scale {
    /** The size of the text, in px. */
    font: number;
    /** The screen, in px. */
    width: number;
    height: number;
    /** The container that cqw and the like are counted from; the screen when there is none. */
    box?: {
        width: number;
        height: number;
    };
    /** What 100% stands for; null when the page does not tell, such as the height of a box that grows with its text. */
    whole: number | null;
}
/** A value of one number, worked out: a length in px, an angle in degrees or a time in ms. Null for a word, and for what is not known. */
export declare function measure(text: string, scale: Scale): number | null;
/** The text with its variables filled in; null when one of them has no value, and then the declaration does not count. */
export declare function filledIn(text: string, valueOf: (name: string) => string | null): string | null;
export {};
//# sourceMappingURL=values.d.ts.map