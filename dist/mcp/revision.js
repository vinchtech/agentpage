/** The revision when nothing is live. */
export const NO_REVISION = "none";
/** Enough for a long session of small edits, and short enough for one text column. */
const MAX_LINEAGE = 40;
const HEAD_FIELDS = ["title", "description", "image", "imageAlt", "lang"];
/** Fonts and fields are left out: hosts may store those elsewhere, and then give them back differently. */
export async function designRevision(draft) {
    if (!draft)
        return NO_REVISION;
    const head = HEAD_FIELDS.some((f) => draft.head?.[f]) ? HEAD_FIELDS.map((f) => draft.head?.[f]) : [];
    const text = JSON.stringify([draft.html, draft.css, ...head].map((s) => (s ?? "").replace(/\r\n?/g, "\n").trim()));
    const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
    return [...hash.slice(0, 8)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
/**
 * The revisions a design builds on, as one string for the host to store. The first one is the version that was live when
 * the work started, so it always stays.
 */
export function addToLineage(lineage, ...revisions) {
    const [first, ...later] = new Set([...(lineage?.split(" ") ?? []), ...revisions].filter(Boolean));
    return [first, ...later.slice(1 - MAX_LINEAGE)].join(" ");
}
export const buildsOn = (lineage, revision) => lineage.split(" ").includes(revision);
//# sourceMappingURL=revision.js.map