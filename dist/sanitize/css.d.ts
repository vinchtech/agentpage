import { type Issue, type IssueFormatter } from "../i18n/index.js";
import { type PageSpec } from "../spec/index.js";
import { type StyleOutline, type StyleValue } from "./hidden.js";
export interface SanitizeCssOptions<TContext = Record<string, unknown>> {
    context?: TContext;
    /** Override the spec's rootClass (e.g. one class for a whole site's CSS, another for a single post's). */
    scopeClass?: string;
    /** Optional issue message formatter (e.g. `nlFormatter`). */
    formatter?: IssueFormatter;
}
export interface SanitizeCssResult {
    css: string;
    errors: Issue[];
    warnings: Issue[];
    /** Validated media references found in `url(...)` declarations. */
    media: string[];
    /** Referenced font family names (lowercased deduplicated preserving first casing). */
    usedFonts: string[];
    /** The rules that can hide something, for the check on hidden text and parts. @internal */
    outline: StyleOutline;
}
/**
 * The host's own styles, as written, for the checks on what it draws. An `!important` counts, because the page's CSS
 * cannot have one. Without a shadow root the site's rules for `html` and `body` say what lies behind the page.
 */
export declare function hostOutline(css: string, isolation: PageSpec["isolation"]): StyleOutline;
/** What a checked `style` attribute sets, for `findHidden`. */
export declare function inlineOutline(style: string): Map<string, StyleValue>;
/** The fixed rules above, for the design guide: what it documents is what is checked. */
export declare const CSS_RULES: {
    readonly limits: {
        readonly selectorsPerRule: 20;
        readonly compoundsPerSelector: 5;
        readonly simpleSelectorsPerSelector: 16;
        readonly atRuleDepth: 2;
        readonly counterValue: 100;
        readonly px: 20000;
        readonly viewport: 2000;
        readonly fontRelative: 1000;
        readonly number: 1000;
        readonly mathFactor: 100;
        readonly stringLength: 200;
        readonly errors: 50;
        readonly warnings: 30;
        readonly importantWarning: 15;
    };
    readonly properties: Set<string>;
    readonly functions: Set<string>;
    readonly pseudoClasses: Set<string>;
    readonly mediaFeatures: Set<string>;
    readonly containerFeatures: Set<string>;
    readonly noVarProperties: Set<string>;
    readonly stringProperties: Set<string>;
    readonly textIndent: -200;
};
/** Sanitize a stylesheet according to the given `PageSpec`. */
export declare function sanitizeCss<TContext = Record<string, unknown>>(input: string | null | undefined, spec: PageSpec<TContext>, options?: SanitizeCssOptions<TContext>): SanitizeCssResult;
/** Sanitize an inline `style="..."` declaration list using the same CSS allowlists. */
export declare function sanitizeInlineStyle<TContext = Record<string, unknown>>(rawStyle: string | null | undefined, spec: PageSpec<TContext>, options?: SanitizeCssOptions<TContext>): Omit<SanitizeCssResult, "outline">;
//# sourceMappingURL=css.d.ts.map