import { type PageSpec } from "../spec/index.js";
import { type OutlineElement, type StyleOutline, type StyleValue } from "./hidden.js";
/** What this check reads, on top of the properties that hide. */
export declare const COVERING_PROPERTIES: readonly ["z-index", "pointer-events", "background", "background-color", "background-image", "min-width", "min-height", "min-inline-size", "min-block-size", "writing-mode", "grid-area", "grid-row", "grid-column", "isolation", "filter", "backdrop-filter", "mix-blend-mode", "will-change", "perspective", "clip-path"];
export interface CoveredFinding {
    /** The layer, as the author wrote it. */
    layer: string;
    screens: boolean;
    line: number;
    column: number;
}
export declare function findCovered<TContext>(outline: readonly OutlineElement[], css: StyleOutline, spec: PageSpec<TContext>, scopeClass: string, inline: (style: string) => Map<string, StyleValue>): CoveredFinding[];
//# sourceMappingURL=covered.d.ts.map