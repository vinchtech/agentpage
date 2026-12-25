/**
 * The rule that lifts the marked parts. `renderPage()` adds it, and the checks count on it. Do you draw pages without that?
 * Put it before all other CSS of the page. It is in a layer of its own: a site's rule for its own button wins from it, also
 * one in a layer, which is where Tailwind puts them. `scope` is the class around the page with `scoped-css`, without the dot.
 */
export declare const liftCss: (scope?: string) => string;
/**
 * Marks what the site draws in a protected slot, for `liftCss()` and `lookAtParts()`. `renderPage()` and `renderTemplate()` do
 * this. Words that are in no element get one, because only that can be marked.
 */
export declare const markPart: (html: string, slot: string) => string;
/** What the site draws in another slot: only the elements with the class of a protected part. */
export declare function markClasses(html: string, protectedClasses: ReadonlySet<string>): string;
//# sourceMappingURL=parts.d.ts.map