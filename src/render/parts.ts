// Marks the protected parts in the page that visitors get, and lifts them above what the page puts around them.
//
// Without that, any block that a page moves can end up on top of a button. With it a layer has to be lifted on purpose, with
// a higher `z-index`, and the checks know when a page does so or takes the lift away. The mark also tells a browser that
// looks at the page where those parts are (`lookAtParts`).
import { PART } from "../sanitize/hidden.js";
import { escAttr } from "../sanitize/html.js";
import { hasWords, readPiece } from "../sanitize/parsed.js";

/**
 * The rule that lifts the marked parts. `renderPage()` adds it, and the checks count on it. Do you draw pages without that?
 * Put it before all other CSS of the page. It is in a layer of its own: a site's rule for its own button wins from it, also
 * one in a layer, which is where Tailwind puts them. `scope` is the class around the page with `scoped-css`, without the dot.
 */
export const liftCss = (scope?: string): string => `@layer ap-part{:where(${scope ? `.${scope} ` : ""}[${PART}]){position:relative;z-index:1}}`;

/** Nothing of these shows, or only once somebody opens it, in a place that the browser gives it. */
const NOT_THERE = /^(?:#comment|script|style|template|link|meta|noscript|title|datalist|dialog)$/;

/** Marks the outermost elements that `nameOf` has a name for. */
function mark(html: string, nameOf: (classes: readonly string[], parent: number) => string | undefined): string {
  const marks = new Map<number, string>();
  const marked: boolean[] = [];
  readPiece(html).forEach(({ tag, attrs, parent, at }) => {
    const attribute = (name: string) => attrs.find((a) => a.name === name)?.value;
    const inPart = marked[parent] || attribute(PART) !== undefined;
    const name = inPart || NOT_THERE.test(tag) || attribute("popover") !== undefined ? undefined : nameOf((attribute("class") ?? "").toLowerCase().split(/\s+/), parent);
    marked.push(inPart || name !== undefined);
    if (name !== undefined && at !== undefined) marks.set(at + html.slice(at).search(/[\s/>]/), name);
  });
  let [out, from] = ["", 0];
  for (const [at, name] of [...marks].sort(([a], [b]) => a - b)) {
    out += `${html.slice(from, at)} ${PART}="${escAttr(name)}"`;
    from = at;
  }
  return out + html.slice(from);
}

/**
 * Marks what the site draws in a protected slot, for `liftCss()` and `lookAtParts()`. `renderPage()` and `renderTemplate()` do
 * this. Words that are in no element get one, because only that can be marked.
 */
export const markPart = (html: string, slot: string): string =>
  !html.trim() ? html : hasWords(html) ? `<span ${PART}="${escAttr(slot)}">${html}</span>` : mark(html, (_, parent) => (parent < 0 ? slot : undefined));

/** What the site draws in another slot: only the elements with the class of a protected part. */
export function markClasses(html: string, protectedClasses: ReadonlySet<string>): string {
  const written = html.toLowerCase();
  if (![...protectedClasses].some((name) => written.includes(name))) return html;
  return mark(html, (classes) => {
    const name = classes.find((c) => protectedClasses.has(c));
    return name && `.${name}`;
  });
}
