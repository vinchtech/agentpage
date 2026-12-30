import type { PageSpec } from "../spec/index.js";
import { type FadedFinding } from "./faded.js";
import { type OutlineElement, type ReadStyle, type StyleOutline } from "./hidden.js";
import { Work } from "./work.js";
/** What this check reads of colours, besides variables. */
export declare const PAINTING_PROPERTIES: ReadonlySet<string>;
/**
 * What the CSS does to the colours of protected parts at each moment, or an animation in the end. Not what the site's own
 * styles (`host`) do at the same one: that is up to the site.
 */
export declare function fadedAtTimes<TContext>(outline: readonly OutlineElement[], css: StyleOutline, spec: PageSpec<TContext>, scopeClass: string, inline: ReadStyle, work?: Work): FadedFinding[];
//# sourceMappingURL=moments.d.ts.map