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
/** No character takes less than a byte, so text that is far too long is not encoded first. */
export declare const isOverBytes: (text: string, max: number) => boolean;
/** CSS for inside a `<style>` element: what could end the element there is escaped. */
export declare const escStyleText: (css: string) => string;
/**
 * The host's own styles, as written, for the checks on what it draws. An `!important` counts, because the page's CSS
 * cannot have one. Without a shadow root the site's rules for `html` and `body` say what lies behind the page, and what
 * they stand in front of can be in it. In a shadow root there is no `html`, `body` or `:root` to match.
 */
export declare function hostOutline(css: string, isolation: PageSpec["isolation"]): StyleOutline;
/** What a checked `style` attribute sets, for the same checks; with `recent` the values that only some browsers take. */
export declare function inlineOutline(style: string, recent?: boolean): Map<string, StyleValue>;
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
/**
 * The value of an SVG attribute that browsers read as CSS, such as `mask="url(#m)"` or `fill="var(--ink)"`: checked and
 * written like CSS, with only parts of the page itself behind url(). Null when it is not allowed.
 */
export declare function sanitizeSvgValue<TContext = Record<string, unknown>>(name: string, value: string, spec: PageSpec<TContext>, context: TContext): string | null;
//# sourceMappingURL=css.d.ts.map