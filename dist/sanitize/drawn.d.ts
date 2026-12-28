import type { PageSpec } from "../spec/index.js";
import { type OutlineElement, type StyleOutline, type StyleValue } from "./hidden.js";
import type { DesignPart } from "./html.js";
import { Work } from "./work.js";
export interface DrawnPage {
    /** What the sanitizer kept of the author's HTML, and its elements. */
    parts: readonly DesignPart[];
    outline: readonly OutlineElement[];
    /** HTML of the slots of the page itself, in their order; undefined for one that was not drawn. */
    placed: readonly (string | undefined)[];
    /** Whether the host drew it, per icon of the page itself, in their order. */
    icons: readonly boolean[];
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
/**
 * The page's elements, nested as the browser does it. Of what the host draws they have, with
 * - `slots`: one element per slot of the author, for the checks on the page itself;
 * - `parts`: each protected part whole, and around it only what a selector can reach it by;
 * - `all`: everything with its text, for the check on readable text.
 *
 * `read` can keep what it read: these three often have the same HTML.
 *
 * Null when a browser makes far more elements of the page than were written: it copies a <b> or an <a> that is still open
 * into every block after it.
 */
export declare function pageOutline<TContext>(page: DrawnPage, spec: PageSpec<TContext>, show: "slots" | "parts" | "all", read?: (html: string) => import("./parsed.js").PageNode[]): OutlineElement[] | null;
export interface DrawnFinding {
    code: "protected-slot-hidden" | "protected-slot-disabled" | "protected-slot-conditions";
    reason: string;
    line: number;
    column: number;
    cssLine?: number;
}
/** What the page's CSS (`css`) does to the protected parts as the host draws and styles (`host`) them. */
export declare function findDrawn<TContext>(drawn: readonly OutlineElement[], host: StyleOutline, css: readonly StyleOutline[], spec: PageSpec<TContext>, scopeClass: string, inline: (style: string, recent?: boolean) => Map<string, StyleValue>, work?: Work): DrawnFinding[];
//# sourceMappingURL=drawn.d.ts.map