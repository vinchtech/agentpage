import type { DesignDraft } from "../edits/index.js";
/** The revision when nothing is live. */
export declare const NO_REVISION = "none";
/** Fonts and fields are left out: hosts may store those elsewhere, and then give them back differently. */
export declare function designRevision(draft: Pick<DesignDraft, "html" | "css" | "head"> | null | undefined): Promise<string>;
/** The revisions a design builds on, as one string for the host to store. */
export declare function addToLineage(lineage: string | undefined, ...revisions: string[]): string;
export declare const buildsOn: (lineage: string, revision: string) => boolean;
//# sourceMappingURL=revision.d.ts.map