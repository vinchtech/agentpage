import type { CssNodePlain } from "css-tree";
import type { StyleValue } from "./hidden.js";
import { TooMuchWork, type Work } from "./work.js";
type PlainNode = CssNodePlain & Record<string, unknown>;
/** px per unit for absolute lengths. */
export declare const ABSOLUTE_UNITS: Record<string, number>;
/** A longer value counts as one that some browsers drop. */
export declare const LONGEST = 2000;
export declare const longestFor: (property: string) => number;
/** A value that is longer than that once its variables are filled in. The check stops, and says which property it is. */
export declare class TooLong extends TooMuchWork {
    readonly property: string;
    constructor(property: string);
}
/** Whether a colour is longer, or deeper in brackets, than what is read here. Nobody writes one like that for a reason. */
export declare function isTooMuchToRead(text?: string): boolean;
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
/**
 * Reads the values of one page. The same value is on many elements and in many situations, so whatever a check wants to
 * know about one is worked out once, and that counts for as long as the value is. No check looks through a value itself
 * for each element, each pair of elements or each situation.
 */
export declare class Reader {
    private readonly work;
    private readonly lists;
    private readonly numbers;
    /** Per question what the answer was, by the text or by the value that it is about. */
    private readonly texts;
    private readonly values;
    constructor(work: Work);
    /** `question` names what `look` works out: a word, or the object that it looks things up in. `cost` is for each stretch that `toRead` counts. */
    text<T>(question: unknown, text: string, look: (text: string) => T, cost?: number): T;
    /** The same about the numbers and words of a value. */
    value<T>(question: unknown, value: StyleValue, look: (value: StyleValue) => T): T;
    /** A long text as a short one that stands for it, to put in the name of something that is kept. */
    mark(text: string | undefined): string | undefined;
    private marks;
    lower(text: string): string;
    pieces(text: string): readonly string[];
    measure(text: string, scale: Scale): number | null;
}
/** The checks of one page count their work together, and share what they read. */
export declare const readerFor: (work: Work) => Reader;
/** The text with its variables filled in; null when one of them has no value, and then the declaration does not count. */
export declare function filledIn(property: string, text: string, valueOf: (name: string) => string | null, work: Work): string | null;
/** Whether `transform`, `translate`, `scale`, `rotate`, `clip-path` or `mask` with this value leaves everything where it is. */
export declare function movesNothing(property: string, text: string): boolean;
export {};
//# sourceMappingURL=values.d.ts.map