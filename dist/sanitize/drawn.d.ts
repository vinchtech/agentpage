import type { PageSpec } from "../spec/index.js";
import { type OutlineElement, type StyleOutline, type StyleValue } from "./hidden.js";
export interface DrawnSlots {
    /** HTML of the slots of the page itself, in their order; undefined for one that was not drawn. */
    placed: readonly (string | undefined)[];
    /** What the host puts above and below the page for slots it leaves out. */
    above: readonly {
        name: string;
        html: string;
    }[];
    below: readonly {
        name: string;
        html: string;
    }[];
}
/** The page's elements with what the host draws in place of the slots, as far as that is or holds a protected part. */
export declare function drawnOutline<TContext>(outline: readonly OutlineElement[], slots: DrawnSlots, spec: PageSpec<TContext>): OutlineElement[];
export interface DrawnFinding {
    code: "protected-slot-hidden" | "protected-slot-disabled";
    reason: string;
    line: number;
    column: number;
    cssLine?: number;
}
/** What the page's CSS (`css`) does to the protected parts as the host draws and styles (`host`) them. */
export declare function findDrawn<TContext>(drawn: readonly OutlineElement[], host: StyleOutline, css: readonly StyleOutline[], spec: PageSpec<TContext>, scopeClass: string, inline: (style: string) => Map<string, StyleValue>): DrawnFinding[];
//# sourceMappingURL=drawn.d.ts.map