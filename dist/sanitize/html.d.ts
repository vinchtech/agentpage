import { type PageBundle } from "../behaviours/manifest.js";
import { type Issue, type IssueFormatter } from "../i18n/index.js";
import { type PageSpec } from "../spec/index.js";
import { type OutlineElement } from "./hidden.js";
import { type VideoEmbed } from "./video.js";
export interface IconUse {
    set: string;
    name: string;
    /** Optional size: a pixel number (`20`) or a length (`1.5em`, `24px`, `50%`). */
    size?: string;
    label?: string;
    classes?: string;
    line: number;
    column: number;
}
export interface SlotUse {
    name: string;
    id?: string;
    classes?: string;
    attrs: Record<string, string>;
    innerText?: string;
    /** For a template slot (`SlotDef.template`): the author's sanitised HTML, to repeat per item. Absent when empty. */
    template?: DesignPart[];
    /** For a template slot: its own behaviour attributes, checked and escaped (` data-b-carousel="loop"`), to write on the host's list element. */
    behaviours?: string;
    /** The page may not hide it (`SlotDef.protected`). */
    protected?: true;
    line: number;
    column: number;
}
/** A 3D scene of the page (`<ap-scene>`). */
export interface SceneUse {
    /** The author's code as written, for a host that wants to read or review it. */
    code: string;
    label: string;
    id?: string;
    /** three.js modules it imports. */
    modules: string[];
    /** Addresses of the files it loads. */
    files: string[];
    line: number;
    column: number;
}
/** The one placeholder an author may write as a whole `href` where `links.itemHref` allows it. */
export declare const ITEM_HREF = "{url}";
export type DesignPart = {
    kind: "html";
    html: string;
} | {
    kind: "icon";
    icon: IconUse;
} | {
    kind: "slot";
    slot: SlotUse;
};
export interface TocEntry {
    level: 1 | 2 | 3 | 4 | 5 | 6;
    id?: string;
    text: string;
}
export interface SanitizeHtmlOptions<TContext = Record<string, unknown>> {
    context?: TContext;
    /** Optional text redaction/transform applied to text nodes, alt/title/aria-label, toc, and extracted text. */
    transformText?: (text: string) => string;
    /** Optional issue message formatter (e.g. `nlFormatter`). */
    formatter?: IssueFormatter;
    /** Skip slot cardinality checks (e.g. during render-time defense-in-depth re-sanitization). */
    skipCardinalityChecks?: boolean;
}
export interface SanitizeHtmlResult {
    parts: DesignPart[];
    /** Concatenated HTML of `html` parts only (useful for previews and tests without slots). */
    html: string;
    errors: Issue[];
    warnings: Issue[];
    /** The slots of the page itself; slots inside a template are in that slot's `template`. */
    slots: SlotUse[];
    icons: IconUse[];
    links: string[];
    videos: VideoEmbed[];
    media: string[];
    usedBehaviours: string[];
    scenes: SceneUse[];
    /** Font families named in inline `style` attributes. */
    usedFonts: string[];
    usedBundles: PageBundle[];
    h1Count: number;
    /** All text a visitor can see, hear or take along, for review. It is never cut: only `html.maxBytes` limits it. */
    text: string;
    /** The first `html.maxText` characters of it, for a search index. */
    searchText: string;
    toc: TocEntry[];
    /** The page's elements in order, for the check on hidden text and parts. @internal */
    outline: OutlineElement[];
    /** Links to a place that nothing in the HTML has; a slot may still draw it. Empty with `skipCardinalityChecks`. */
    missingAnchors: {
        id: string;
        line: number;
        column: number;
    }[];
}
/** Characters of a label, unless its behaviour says how many (`maxLabel`), and of what a scene shows. */
export declare const MAX_LABEL = 120;
export declare const ALLOWED_HTML_ELEMENTS: readonly string[];
export declare const ALLOWED_SVG_ELEMENTS: readonly string[];
export declare const GLOBAL_ATTRS: Set<string>;
export declare const ELEMENT_ATTRS: Record<string, Set<string>>;
export declare const SVG_ATTRS: Set<string>;
export declare const ID_RE: RegExp;
export declare const BEHAVIOUR_VALUE_RE: RegExp;
/** As a browser reads them. In an attribute a name without its semicolon only counts when no =, letter or digit follows. */
export declare function decodeEntities(s: string, inAttribute?: boolean): string;
export declare const escText: (s: string) => string;
export declare const escAttr: (s: string) => string;
/** Strip classes, data-*, icons, and slot markers for RSS / llms.txt portable output. */
export declare function toPortableHtml(parts: readonly DesignPart[]): string;
/** Sanitize author HTML according to the given `PageSpec`. */
export declare function sanitizeHtml<TContext = Record<string, unknown>>(input: string | null | undefined, spec: PageSpec<TContext>, options?: SanitizeHtmlOptions<TContext>): SanitizeHtmlResult;
//# sourceMappingURL=html.d.ts.map