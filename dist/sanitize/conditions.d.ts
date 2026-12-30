import type { CssNodePlain } from "css-tree";
import { Work } from "./work.js";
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
export declare function questionsIn(c: Condition, into?: Question[]): Question[];
/** How many questions and conditions there are in this one, also inside each other: what going through all of it costs. */
export declare function sizeOf(c: Condition): number;
/** How many questionsIn() finds. */
export declare function countQuestions(c: Condition): number;
/** What a visitor does to a protected part, as a question. */
export declare const VISITOR = "what the visitor does";
export declare function idOf(c: Condition): string;
/**
 * Every question in these conditions, with the answers that make a difference to them. How wide the screen is comes first.
 * `alone`: of the sizes that make the same rules hold, which one stands for all of them, where the size itself says nothing more.
 */
export declare function answersTo(conditions: Iterable<Condition>, alone?: (about: string) => "smallest" | "largest" | undefined): Map<string, Choice>;
/** How many steps `answersTo` takes: every answer is tried on every question about the same thing. */
export declare function toAnswer(conditions: Iterable<Condition>): number;
/** The widths to look at for something that has to hold: a phone's and a laptop's where it can, and where it starts and ends. */
export declare const widthsWith: (c: Condition) => number[];
/** A situation with every answer to one more question. */
export declare const answered: (s: Situation, about: string, answers: readonly Answer[]) => Situation[];
/** How many situations these questions make of one. Look at it before making them: the numbers multiply. */
export declare const countAnswered: (s: Situation, asked: Iterable<readonly [about: string, choice: Choice]>) => number;
/**
 * Goes through every combination of answers to these questions, the last question first, without keeping them. `now` is
 * called with each new answer, and says which question that is about. `s` changes while this goes on.
 */
export declare function eachSituation(asked: readonly (readonly [about: string, choice: Choice])[], now: (s: Situation, question: number) => void, done: () => void): void;
/**
 * Puts the conditions of one page together. A page has many elements that a selector finds in the same way, so the same
 * conditions together are one object: it is made once, and takes the memory of one.
 */
export declare class Conditions {
    private readonly work;
    private readonly made;
    private readonly numbers;
    private last;
    constructor(work: Work);
    private numberOf;
    /** `cost` is what making it takes, on top of what it takes to keep it, and `size` how many conditions there are in it. */
    private once;
    private together;
    /** As all() and any(). */
    all(...list: readonly Condition[]): Condition;
    any(...list: readonly Condition[]): Condition;
    not(c: Condition): Condition;
    /** What is left of a condition while nobody does anything to the page but go to a protected part. */
    atRest(c: Condition): Condition;
    /** The questions of a condition asked of a box instead of the screen. */
    askedOf(box: string, c: Condition): Condition;
}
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
export declare const ofBrowser: (about: string) => boolean;
export declare function supportsCondition(prelude: PlainNode | undefined): Condition;
export {};
//# sourceMappingURL=conditions.d.ts.map