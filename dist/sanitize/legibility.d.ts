import type { IssueParams } from "../i18n/index.js";
import type { PageSpec } from "../spec/index.js";
import { type OutlineElement, type StyleOutline, type StyleValue } from "./hidden.js";
import { Work } from "./work.js";
/** Read as written, because their numbers and words alone do not say enough. */
export declare const TEXT_PROPERTIES: ReadonlySet<string>;
/** What this check reads, on top of the properties of the other checks. */
export declare const READING_PROPERTIES: readonly [...string[], "outline-color", "box-shadow", "border", "border-color", "border-width", "border-style", "border-bottom", "border-bottom-color", "text-decoration", "text-decoration-line", "text-decoration-color", "text-decoration-thickness", "text-underline-offset", "contain", "rotate"];
/** The variables that the text and the background of a page depend on. The other ones make no difference here. */
export declare const readingVariables: (sets: readonly ReadonlyMap<string, StyleValue>[], work: Work) => ReadonlySet<string>;
export interface ReadingFinding {
    code: "contrast-low" | "contrast-unreadable" | "text-tiny" | "focus-invisible" | "wider-than-phone";
    params: IssueParams;
    line: number;
    column: number;
}
type Theme = "light" | "dark";
/**
 * Text in the slots, as the host draws it, that the page's colours make hard to read. What is no better with the host's
 * own styles alone is the host's to change. `drawn` is the outline with everything in the slots, and `hidden` says which
 * elements nobody sees.
 */
export declare function findHardToReadInSlots<TContext>(drawn: readonly OutlineElement[], host: StyleOutline, css: StyleOutline, spec: PageSpec<TContext>, scopeClass: string, inline: (style: string) => Map<string, StyleValue>, options: {
    theme?: Theme | undefined;
    hidden: ReadonlySet<number>;
    work?: Work;
}): ReadingFinding[];
export declare function findHardToRead<TContext>(outline: readonly OutlineElement[], css: StyleOutline, spec: PageSpec<TContext>, scopeClass: string, inline: (style: string) => Map<string, StyleValue>, options?: {
    theme?: Theme | undefined;
    hidden?: ReadonlySet<number>;
    work?: Work;
}): ReadingFinding[];
export {};
//# sourceMappingURL=legibility.d.ts.map