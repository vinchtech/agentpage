// The page as a browser nests it. That is not always how it was written: a browser ends a <p> at the next block and an <li>
// at the next <li>, puts a <tbody> around rows, leaves out a <td> that is in no table, and so on. Two things depend on it:
//
// - The checks. A rule such as `li + li` is about what the browser made of the page, so that is what they have to look at.
// - Everything around the page. An element that a browser ended early still has its own end tag to come, and that one ends
//   the next element with its name: the page's root, or one of the site. What comes after it then lands somewhere else.
import { defaultTreeAdapter, html as names, parseFragment, serialize } from "parse5";
/** What a site can have around a page, from the outside in. */
const AROUND = "table tbody tr td ul li ol li main article section aside header footer nav figure figcaption blockquote address details summary div".split(" ");
/** What rows and cells need around them; a browser leaves them out anywhere else. */
const TABLE = { table: ["table"], thead: ["table", "thead"], tbody: ["table", "tbody"], tfoot: ["table", "tfoot"], tr: ["table", "tbody", "tr"] };
/** Where in a table this HTML belongs, by the tag that it starts with. */
const placeOf = (html) => {
    const tag = /^\s*<([a-z]+)/i.exec(html)?.[1]?.toLowerCase() ?? "";
    return tag === "tr" ? "tbody" : /^t[dh]$/.test(tag) ? "tr" : /^(?:tbody|thead|tfoot|caption|colgroup)$/.test(tag) ? "table" : "div";
};
/** Two or three do for nearly any page: writing what a browser made of it can put a <li> right in another one, and that ends it. */
const MAX_ROUNDS = 20;
/** A browser copies a <b> or an <a> that is still open into every block after it, so a small page can become a huge one. */
export const isOverCopied = (nodes, tags, spare = 1_000) => nodes.length > 2 * tags + spare;
/** So many copies are written out for a page that is live already, though it can no longer be saved. */
const MOST_COPIES = 20_000;
const start = (tags) => tags.map((tag) => `<${tag}>`).join("");
const end = (tags) => tags.map((tag) => `</${tag}>`).reverse().join("");
const parse = (html, inside = "div") => parseFragment(defaultTreeAdapter.createElement(inside, names.NS.HTML, []), html, { sourceCodeLocationInfo: true });
/** A browser leaves out a line break at the start of a <pre>, so one that is still there needs another in front of it. */
const WRITER = {
    ...defaultTreeAdapter,
    getTextNodeContent: (node) => node.value.startsWith("\n") && /^(?:pre|listing|textarea)$/.test(node.parentNode?.nodeName ?? "") && node.parentNode.childNodes[0] === node ? `\n${node.value}` : node.value,
};
const contentOf = (node) => ("content" in node ? node.content : node);
function staysWithin(around, html, inside) {
    const table = TABLE[inside] ?? [];
    let at = parseFragment(`${start(around)}<div>${start(table)}${html}${end(table)}</div>x`);
    for (const _ of around) {
        if (at.childNodes.length !== 1)
            return false;
        at = contentOf(at.childNodes[0]);
    }
    const [root, after] = at.childNodes;
    return at.childNodes.length === 2 && root.nodeName === "div" && after.nodeName === "#text" && after.value === "x";
}
/** Whether everything around this HTML stays as it is, with the HTML in a <div> of its own or in that part of a table. */
export const isOnePiece = (html, inside = "div") => 
// A shadow root is a <template> in the HTML, and in one a browser ends these two in another way.
staysWithin(AROUND, html, inside) && (!/<\/(?:form|template)/i.test(html) || staysWithin(["template", ...AROUND], html, inside));
function nodesOf(tree) {
    const nodes = [];
    // A browser copies a <b> or an <a> that is still open into the blocks after it. A copy has the same list of attributes.
    const written = new Map();
    const visit = (around, parent) => {
        for (const node of around.childNodes) {
            if (defaultTreeAdapter.isTextNode(node)) {
                if (parent >= 0 && node.value.trim())
                    nodes[parent].text = true;
                continue;
            }
            const at = node.sourceCodeLocation?.startOffset;
            if (!defaultTreeAdapter.isElementNode(node)) {
                nodes.push({ tag: node.nodeName, attrs: [], parent, at, text: false });
                continue;
            }
            if (at !== undefined)
                written.set(node.attrs, at);
            const place = nodes.push({ tag: node.tagName, attrs: node.attrs, parent, at, text: false }) - 1;
            // What is in a <template> is written out too, so it counts.
            visit(contentOf(node), place);
        }
    };
    visit(tree, -1);
    for (const node of nodes)
        node.at ??= written.get(node.attrs);
    return nodes;
}
const TAG_OR_COMMENT = /<(?:!--.*?-->|(script|style|xmp|iframe|noembed|noframes|noscript)\b[^>]*>.*?<\/\1|(?=[a-z]))/gis;
/** Where the start tags and the comments are in HTML that has no bare `<` in its attributes, such as everything written here. */
export const tagsAndComments = (html) => Array.from(html.matchAll(TAG_OR_COMMENT), (m) => m.index);
export const startTags = (html) => tagsAndComments(html).filter((at) => html[at + 1] !== "!");
/** Whether this HTML has words that are in none of its elements. */
export const hasWords = (html) => parseFragment(html).childNodes.some((n) => defaultTreeAdapter.isTextNode(n) && n.value.trim());
/** Adds elements to an outline one by one, each with its place: the element around it and the `last` one before it there. */
export function adder(outline, last = new Map()) {
    return (el, parent) => {
        const at = outline.push({ ...el, parent, previous: last.get(parent) ?? -1 }) - 1;
        if (!el.absent)
            last.set(parent, at);
        return at;
    };
}
/** One that the browser added. It is reported where the first one in it was written, or else the one around it. */
export function addedElement(nodes, i, known) {
    const { tag, text, parent } = nodes[i];
    const near = [i + 1, i + 2].map((n) => ((nodes[n]?.parent ?? -1) >= i ? known(n) : undefined)).find(Boolean) ?? known(parent);
    return { tag, classes: [], text, hidden: false, behaviour: false, line: near?.line ?? 1, column: near?.column ?? 1 };
}
/**
 * HTML as one closed piece: the same elements, nested and ended the way a browser does it. Undefined when it is one already,
 * as nearly every page is.
 */
export function settle(html, inside = "div") {
    if (isOnePiece(html, inside))
        return undefined;
    const written = tagsAndComments(html);
    let text = html;
    let from = written;
    for (let round = 0; round < MAX_ROUNDS; round++) {
        const tree = parse(text, TABLE[inside] ? inside : "div");
        const before = new Map(tagsAndComments(text).map((at, i) => [at, from[i]]));
        const nodes = nodesOf(tree).map((n) => ({ ...n, at: n.at === undefined ? undefined : before.get(n.at) }));
        if (isOverCopied(nodes, written.length, MOST_COPIES))
            break;
        const next = serialize(tree, { treeAdapter: WRITER });
        if (next === text && isOnePiece(text, inside))
            return { html: text, nodes };
        text = next;
        from = nodes.map((n) => n.at);
    }
    const comments = [...html.matchAll(/<!--.*?-->/gs)];
    return { html: comments.map((m) => m[0]).join(""), nodes: comments.map((m) => ({ tag: "#comment", attrs: [], parent: -1, at: m.index, text: false })), lost: true };
}
/**
 * The elements that a browser makes of a page with this HTML, once it is one closed piece, and the comments in it, in their
 * order. In a shadow root the page stands in a <template>, where a browser treats a <form> in another way.
 */
export function readPage(html, inShadowRoot) {
    const settled = settle(html);
    if (settled) {
        const was = new Map(tagsAndComments(settled.html).map((at, i) => [at, settled.nodes[i]?.at]));
        return readPage(settled.html, inShadowRoot).map((n) => ({ ...n, at: n.at === undefined ? undefined : was.get(n.at) }));
    }
    if (!inShadowRoot)
        return nodesOf(parse(html));
    // An element that no end tag in the page can end.
    const root = "<template><ap-root>";
    const [template] = parse(root + html).childNodes;
    return nodesOf(template.content.childNodes[0]).map((n) => ({ ...n, at: n.at === undefined ? undefined : n.at - root.length }));
}
/** The elements in what a host draws, which can be a part of a table. */
export const readPiece = (html) => nodesOf(parse(html, placeOf(html)));
/**
 * HTML that can go in a page as one closed piece: nothing in it ends an element around it, and what comes after it stays in
 * its place. HTML that already is one comes back as it was; any other is nested the way a browser does it. For a host that
 * draws a page itself: the parts from `sanitizeHtml()` are one piece, but what the host draws in a slot can break it, such
 * as a button for a slot that stands in a `<button>`.
 */
export const onePiece = (html) => settle(html)?.html ?? html;
/** The same for HTML that may be a part of a table, such as the rows that a host draws in a list. */
export const ownPiece = (html) => settle(html, placeOf(html))?.html ?? html;
//# sourceMappingURL=parsed.js.map