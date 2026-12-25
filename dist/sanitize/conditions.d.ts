import type { CssNodePlain } from "css-tree";
type PlainNode = CssNodePlain & Record<string, unknown>;
export type Answer = string | number;
export interface Question {
    about: string;
    /** The answers that make a difference to this one. */
    answers: readonly Answer[];
    yes: (answer: Answer) => boolean;
    /** For what a visitor or a script can change: how it is in the page as it is written. */
    now?: Answer;
}
/** The answers to a question that make a difference, and the one that goes for the page as it is written. */
export interface Choice {
    answers: readonly Answer[];
    now?: Answer;
}
export type Condition = boolean | Question | {
    not: Condition;
} | {
    all: readonly Condition[];
} | {
    any: readonly Condition[];
};
export type Situation = ReadonlyMap<string, Answer>;
export declare const not: (c: Condition) => Condition;
export declare function all(...list: readonly Condition[]): Condition;
export declare function any(...list: readonly Condition[]): Condition;
/** Something that can be so and not so, and that the page alone does not tell. */
export declare const maybe: (about: string, now?: "yes" | "no") => Question;
export declare function holds(c: Condition, s: Situation): boolean;
/** What is left of a condition while nobody does anything to the page. */
export declare const atRest: (c: Condition) => Condition;
export declare function questionsIn(c: Condition, into?: Question[]): Question[];
export declare function idOf(c: Condition): string;
/** Every question in these conditions, with the answers that make a difference to them. How wide the screen is comes first. */
export declare function answersTo(conditions: Iterable<Condition>): Map<string, Choice>;
/** The widths to look at for something that has to hold: a phone's and a laptop's where it can, and where it starts and ends. */
export declare const widthsWith: (c: Condition) => number[];
/** A situation with every answer to one more question. A box is not wider than the screen it is on. */
export declare const answered: (s: Situation, about: string, answers: readonly Answer[]) => Situation[];
/** The questions of a condition under another name, for a box that is measured instead of the screen. */
export declare function renamed(c: Condition, name: (about: string) => string): Condition;
/** Whether a question is about the visitor's screen and what they set it to. */
export declare const ofScreen: (about: string) => boolean;
export declare function mediaCondition(prelude: PlainNode | undefined): Condition;
/** Asked of the nearest container with this name, or of the nearest one at all. */
export declare function containerCondition(prelude: PlainNode | undefined): {
    name?: string;
    when: Condition;
};
/** Whether the browser is one that takes the values which some browsers still drop. */
export declare const RECENT: Question;
export declare function supportsCondition(prelude: PlainNode | undefined): Condition;
export {};
//# sourceMappingURL=conditions.d.ts.map