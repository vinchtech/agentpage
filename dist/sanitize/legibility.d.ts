import type { IssueParams } from "../i18n/index.js";
import type { PageSpec } from "../spec/index.js";
import { type OutlineElement, type StyleOutline, type StyleValue } from "./hidden.js";
/** Read as written, because their numbers and words alone do not say enough. */
export declare const TEXT_PROPERTIES: ReadonlySet<string>;
/** What this check reads, on top of the properties of the other checks. */
export declare const READING_PROPERTIES: readonly [...string[], "outline-color", "box-shadow", "border", "border-color", "border-width", "border-style", "border-bottom", "border-bottom-color", "text-decoration", "text-decoration-line", "text-decoration-color", "text-decoration-thickness", "text-underline-offset"];
export interface ReadingFinding {
    code: "contrast-low" | "text-tiny" | "focus-invisible" | "wider-than-phone";
    params: IssueParams;
    line: number;
    column: number;
}
export declare function findHardToRead<TContext>(outline: readonly OutlineElement[], css: StyleOutline, spec: PageSpec<TContext>, scopeClass: string, inline: (style: string) => Map<string, StyleValue>): ReadingFinding[];
//# sourceMappingURL=legibility.d.ts.map