import type { PageSpec } from "../spec/index.js";
import { type OutlineElement, type ReadStyle, type StyleOutline, type StyleValue } from "./hidden.js";
import { Work } from "./work.js";
/** What this check reads. */
export declare const SHOWING_PROPERTIES: ReadonlySet<string>;
/** A declaration as the longer ones that it sets. */
export declare function longhands(prop: string, text: string, upright: boolean): (readonly [string, string])[];
/** Which ones those are, whatever its value is. */
export declare function setsOf(prop: string, upright: boolean): readonly string[];
/** The variables that one of these properties uses, also through another variable. */
export declare function variablesFor(properties: ReadonlySet<string>, sets: readonly ReadonlyMap<string, StyleValue>[], work: Work): ReadonlySet<string>;
/** The variables of an element with its own on top of the ones around it. */
export declare function variables(around: ReadonlyMap<string, string>, own: ReadonlyMap<string, string>, work: Work): ReadonlyMap<string, string>;
export interface ShownFinding {
    code: "protected-slot-hidden" | "protected-slot-disabled" | "protected-slot-conditions" | "protected-slot-unsure" | "protected-slot-hover";
    /** The slot, or the class of a protected part in another one. */
    slot: string;
    reason: string;
    line: number;
    column: number;
    /** Line of the page's own CSS that does it. */
    cssLine?: number;
}
/** Protected parts, as the site draws them (`outline`), that `css` keeps out of sight; `css` has the site's own styles too. */
export declare function findUnseen<TContext>(outline: readonly OutlineElement[], css: StyleOutline, spec: PageSpec<TContext>, scopeClass: string, inline: ReadStyle, work?: Work): ShownFinding[];
/** Rules for the classes of a protected part that take it out of sight, also when nothing of it is drawn here. */
export declare function findPartRules<TContext>(css: StyleOutline, spec: PageSpec<TContext>, scopeClass: string, work?: Work): {
    reason: string;
    line: number;
}[];
//# sourceMappingURL=shown.d.ts.map