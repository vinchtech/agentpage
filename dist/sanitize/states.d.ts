import type { PageSpec } from "../spec/index.js";
import { Conditions, type Condition } from "./conditions.js";
import { type OutlineElement, type SelectorPart, type StyleRule } from "./hidden.js";
import { Work } from "./work.js";
/** Whether the visitor was at the page of a link before. */
export declare const VISITED = "was there before";
/** How a question about what the site has around the page starts. */
export declare const SITE = "around the page:";
export interface SelectorStates {
    /** When the selector of a rule matches an element. */
    when: (rule: Pick<StyleRule, "parts" | "host" | "origin">) => (element: number) => Condition;
    /** The elements that a part of a selector can be for, by its names and its places: for all others it never holds. */
    near: (part: SelectorPart) => readonly number[];
    /** Puts these together with others. */
    conditions: Conditions;
}
/**
 * For a page's elements (its root first): when a selector matches one of them. `prefix` is that of the site's
 * behaviours, `around` are the elements around the parts to look at. With `visited` it is a question whether a link was
 * followed before. What the page's own selectors ask counts in `work`.
 */
export declare function selectorStates(elements: readonly OutlineElement[], prefix: string, around: ReadonlySet<number>, isolation: PageSpec["isolation"], work?: Work, visited?: boolean): SelectorStates;
//# sourceMappingURL=states.d.ts.map