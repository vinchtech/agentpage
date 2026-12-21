import { type Issue, type IssueFormatter } from "../i18n/index.js";
import { type PageSpec } from "../spec/index.js";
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
}
/** Sanitize a stylesheet according to the given `PageSpec`. */
export declare function sanitizeCss<TContext = Record<string, unknown>>(input: string | null | undefined, spec: PageSpec<TContext>, options?: SanitizeCssOptions<TContext>): SanitizeCssResult;
/** Sanitize an inline `style="..."` declaration list using the same CSS allowlists. */
export declare function sanitizeInlineStyle<TContext = Record<string, unknown>>(rawStyle: string | null | undefined, spec: PageSpec<TContext>, options?: SanitizeCssOptions<TContext>): SanitizeCssResult;
//# sourceMappingURL=css.d.ts.map