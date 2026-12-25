import type { PageSpec } from "../spec/index.js";
import { type Condition } from "./conditions.js";
import { type OutlineElement, type StyleRule } from "./hidden.js";
/** How a question about what the site has around the page starts. */
export declare const SITE = "around the page:";
/**
 * For a page's elements (its root first): when a selector matches one of them. `prefix` is that of the site's
 * behaviours, `around` are the elements around the parts to look at.
 */
export declare function selectorStates(elements: readonly OutlineElement[], prefix: string, around: ReadonlySet<number>, isolation: PageSpec["isolation"]): (rule: Pick<StyleRule, "parts" | "host" | "origin">) => (element: number) => Condition;
//# sourceMappingURL=states.d.ts.map