import { type Condition, type Situation } from "./conditions.js";
import type { OutlineElement, StyleRule, StyleValue } from "./hidden.js";
import type { Work } from "./work.js";
export interface FlowSheet {
    declarations: ReadonlyMap<string, StyleValue>;
    when: Condition;
    rule: StyleRule | null;
}
interface Flow {
    elements: readonly OutlineElement[];
    sheets: (e: number) => {
        always: readonly FlowSheet[];
    };
    split: (prop: string, text: string, upright: boolean) => readonly (readonly [string, string])[];
}
/** What is in the flow next to an element: in px, or null for more than nothing. `all` is with what comes before it. */
export interface Room {
    after: number | null;
    all: number | null;
}
export interface Low {
    /** What has a say in it. */
    sheets: readonly FlowSheet[];
    room: (s: Situation, counts: (sheet: FlowSheet, el: OutlineElement) => boolean) => Room;
    /** So much is around it that the page is high enough. */
    enough: boolean;
}
/** The elements of these that the page can take out of the flow or make lower. */
export declare const lowered: (at: Iterable<number>, { elements, sheets }: Flow) => number[];
/** What stands next to these elements and next to what is around them, as far as it is looked at. */
export declare function besides(at: readonly number[], elements: readonly OutlineElement[], work: Work): {
    inside: number[][];
    seen: Set<number>;
    found: Map<number, {
        readonly levels: {
            around: number;
            after: number[];
            before: number[];
        }[];
        readonly cut: boolean[];
    }>;
};
export declare function lowPlaces({ inside, seen, found }: ReturnType<typeof besides>, flow: Flow, work: Work): Map<number, Low>;
export {};
//# sourceMappingURL=flow.d.ts.map