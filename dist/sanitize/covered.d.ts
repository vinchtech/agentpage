import { type PageSpec } from "../spec/index.js";
import { type OutlineElement, type StyleOutline, type StyleValue } from "./hidden.js";
import { Work } from "./work.js";
/** What this check reads, on top of the properties that hide. */
export declare const COVERING_PROPERTIES: readonly ["z-index", "background", "background-color", "background-image", "isolation", "backdrop-filter", "-webkit-backdrop-filter", "mix-blend-mode", "will-change", "order", "place-self", "align-self", "justify-self", "place-items", "align-items", "justify-items"];
export interface CoveredFinding {
    /** Left out, something lies over the part. */
    code?: "protected-slot-conditions";
    /** The layer, as the author wrote it. */
    layer: string;
    /** Left out, it always does. */
    when?: "on some screens" | "in some situations";
    line: number;
    column: number;
}
/** `outline` has the protected parts as the host draws them, or their placeholders; `css` has all rules, the host's with `liftCss` first. */
export declare function findCovered<TContext>(outline: readonly OutlineElement[], css: StyleOutline, spec: PageSpec<TContext>, scopeClass: string, inline: (style: string) => Map<string, StyleValue>, budget?: Work): CoveredFinding[];
//# sourceMappingURL=covered.d.ts.map