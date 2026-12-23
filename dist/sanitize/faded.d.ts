import type { PageSpec } from "../spec/index.js";
import { type OutlineElement, type StyleOutline, type StyleValue } from "./hidden.js";
export interface FadedFinding {
    reason: string;
    /** Line of the CSS, or of the HTML when `inHtml`. */
    line: number;
    column: number;
    inHtml?: boolean;
}
export declare function findFaded<TContext>(outline: readonly OutlineElement[], css: StyleOutline, spec: PageSpec<TContext>, scopeClass: string, inline: (style: string) => Map<string, StyleValue>): FadedFinding[];
//# sourceMappingURL=faded.d.ts.map