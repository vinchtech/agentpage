// The page as a browser nests it. That is not always how it was written: a browser ends a <p> at the next block and an <li>
// at the next <li>, puts a <tbody> around rows, leaves out a <td> that is in no table, and so on. Two things depend on it:
//
// - The checks. A rule such as `li + li` is about what the browser made of the page, so that is what they have to look at.
// - Everything around the page. An element that a browser ended early still has its own end tag to come, and that one ends
//   the next element with its name: the page's root, or one of the site. What comes after it then lands somewhere else.
import { defaultTreeAdapter, html as names, parseFragment, serialize, type DefaultTreeAdapterTypes as Tree } from "parse5";
import type { OutlineElement } from "./hidden.js";

/** What a site can have around a page, from the outside in. */
const AROUND = "table tbody tr td ul li ol li main article section aside header footer nav figure figcaption blockquote address details summary div".split(" ");
/** What rows and cells need around them; a browser leaves them out anywhere else. */
const TABLE: Readonly<Record<string, readonly string[]>> = { table: ["table"], thead: ["table", "thead"], tbody: ["table", "tbody"], tfoot: ["table", "tfoot"], tr: ["table", "tbody", "tr"] };
/** Where in a table this HTML belongs, by the tag that it starts with. */
const placeOf = (html: string): string => {
  const tag = /^\s*<([a-z]+)/i.exec(html)?.[1]?.toLowerCase() ?? "";
  return tag === "tr" ? "tbody" : /^t[dh]$/.test(tag) ? "tr" : /^(?:tbody|thead|tfoot|caption|colgroup)$/.test(tag) ? "table" : "div";
};
/** Two or three do for nearly any page: writing what a browser made of it can put a <li> right in another one, and that ends it. */
const MAX_ROUNDS = 20;
/** A browser copies a <b> or an <a> that is still open into every block after it, so a small page can become a huge one. */
export const isOverCopied = (nodes: readonly PageNode[], tags: number, spare = 1_000): boolean => nodes.length > 2 * tags + spare;
/** So many copies are written out for a page that is live already, though it can no longer be saved. */
const MOST_COPIES = 20_000;

const start = (tags: readonly string[]) => tags.map((tag) => `<${tag}>`).join("");
const end = (tags: readonly string[]) => tags.map((tag) => `</${tag}>`).reverse().join("");
const parse = (html: string, inside = "div"): Tree.DocumentFragment => parseFragment(defaultTreeAdapter.createElement(inside, names.NS.HTML, []), html, { sourceCodeLocationInfo: true });

/** A browser leaves out a line break at the start of a <pre>, so one that is still there needs another in front of it. */
const WRITER = {
  ...defaultTreeAdapter,
  getTextNodeContent: (node: Tree.TextNode) =>
    node.value.startsWith("\n") && /^(?:pre|listing|textarea)$/.test(node.parentNode?.nodeName ?? "") && node.parentNode!.childNodes[0] === node ? `\n${node.value}` : node.value,
};

const contentOf = (node: Tree.Element): Tree.ParentNode => ("content" in node ? (node as Tree.Template).content : node);

function staysWithin(around: readonly string[], html: string, inside: string): boolean {
  const table = TABLE[inside] ?? [];
  let at: Tree.ParentNode = parseFragment(`${start(around)}<div>${start(table)}${html}${end(table)}</div>x`);
  for (const _ of around) {
    if (at.childNodes.length !== 1) return false;
    at = contentOf(at.childNodes[0] as Tree.Element);
  }
  const [root, after] = at.childNodes;
  return at.childNodes.length === 2 && root!.nodeName === "div" && after!.nodeName === "#text" && (after as Tree.TextNode).value === "x";
}

/** Whether everything around this HTML stays as it is, with the HTML in a <div> of its own or in that part of a table. */
export const isOnePiece = (html: string, inside = "div"): boolean =>
  // A shadow root is a <template> in the HTML, and in one a browser ends these two in another way.
  staysWithin(AROUND, html, inside) && (!/<\/(?:form|template)/i.test(html) || staysWithin(["template", ...AROUND], html, inside));

export interface PageNode {
  /** `#comment` for a comment. */
  tag: string;
  attrs: Tree.Element["attrs"];
  /** Index of the element around it; -1 for none. */
  parent: number;
  /** Where its tag starts in the HTML; undefined for an element that the browser added. */
  at: number | undefined;
  /** Has words of its own, directly in it. */
  text: boolean;
}

function nodesOf(tree: Tree.ParentNode): PageNode[] {
  const nodes: PageNode[] = [];
  // A browser copies a <b> or an <a> that is still open into the blocks after it. A copy has the same list of attributes.
  const written = new Map<Tree.Element["attrs"], number>();
  const visit = (around: Tree.ParentNode, parent: number) => {
    for (const node of around.childNodes) {
      if (defaultTreeAdapter.isTextNode(node)) {
        if (parent >= 0 && node.value.trim()) nodes[parent]!.text = true;
        continue;
      }
      const at = node.sourceCodeLocation?.startOffset;
      if (!defaultTreeAdapter.isElementNode(node)) {
        nodes.push({ tag: node.nodeName, attrs: [], parent, at, text: false });
        continue;
      }
      if (at !== undefined) written.set(node.attrs, at);
      const place = nodes.push({ tag: node.tagName, attrs: node.attrs, parent, at, text: false }) - 1;
      // What is in a <template> is written out too, so it counts.
      visit(contentOf(node), place);
    }
  };
  visit(tree, -1);
  for (const node of nodes) node.at ??= written.get(node.attrs);
  return nodes;
}

const TAG_OR_COMMENT = /<(?:!--.*?-->|(script|style|xmp|iframe|noembed|noframes|noscript)\b[^>]*>.*?<\/\1|(?=[a-z]))/gis;
/** Where the start tags and the comments are in HTML that has no bare `<` in its attributes, such as everything written here. */
export const tagsAndComments = (html: string): number[] => Array.from(html.matchAll(TAG_OR_COMMENT), (m) => m.index);
export const startTags = (html: string): number[] => tagsAndComments(html).filter((at) => html[at + 1] !== "!");

/** Whether this HTML has words that are in none of its elements. */
export const hasWords = (html: string): boolean => parseFragment(html).childNodes.some((n) => defaultTreeAdapter.isTextNode(n) && n.value.trim());

/** Adds elements to an outline one by one, each with its place: the element around it and the `last` one before it there. */
export function adder(outline: OutlineElement[], last = new Map<number, number>()): (el: Omit<OutlineElement, "parent" | "previous">, parent: number) => number {
  return (el, parent) => {
    const at = outline.push({ ...el, parent, previous: last.get(parent) ?? -1 }) - 1;
    if (!el.absent) last.set(parent, at);
    return at;
  };
}

/** One that the browser added. It is reported where the first one in it was written, or else the one around it. */
export function addedElement(nodes: readonly PageNode[], i: number, known: (node: number) => OutlineElement | undefined): Omit<OutlineElement, "parent" | "previous"> {
  const { tag, text, parent } = nodes[i]!;
  const near = [i + 1, i + 2].map((n) => ((nodes[n]?.parent ?? -1) >= i ? known(n) : undefined)).find(Boolean) ?? known(parent);
  return { tag, classes: [], text, hidden: false, behaviour: false, line: near?.line ?? 1, column: near?.column ?? 1 };
}

export interface Settled {
  html: string;
  /** Its elements and comments, each with the place that it had in the HTML that this was made of. */
  nodes: PageNode[];
  /** No way of writing this HTML down stays the same, so only its comments are left. */
  lost?: true;
}

/**
 * HTML as one closed piece: the same elements, nested and ended the way a browser does it. Undefined when it is one already,
 * as nearly every page is.
 */
export function settle(html: string, inside = "div"): Settled | undefined {
  if (isOnePiece(html, inside)) return undefined;
  const written = tagsAndComments(html);
  let text = html;
  let from: (number | undefined)[] = written;
  for (let round = 0; round < MAX_ROUNDS; round++) {
    const tree = parse(text, TABLE[inside] ? inside : "div");
    const before = new Map(tagsAndComments(text).map((at, i) => [at, from[i]]));
    const nodes = nodesOf(tree).map((n) => ({ ...n, at: n.at === undefined ? undefined : before.get(n.at) }));
    if (isOverCopied(nodes, written.length, MOST_COPIES)) break;
    const next = serialize(tree, { treeAdapter: WRITER });
    if (next === text && isOnePiece(text, inside)) return { html: text, nodes };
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
export function readPage(html: string, inShadowRoot: boolean): PageNode[] {
  const settled = settle(html);
  if (settled) {
    const was = new Map(tagsAndComments(settled.html).map((at, i) => [at, settled.nodes[i]?.at]));
    return readPage(settled.html, inShadowRoot).map((n) => ({ ...n, at: n.at === undefined ? undefined : was.get(n.at) }));
  }
  if (!inShadowRoot) return nodesOf(parse(html));
  // An element that no end tag in the page can end.
  const root = "<template><ap-root>";
  const [template] = parse(root + html).childNodes as Tree.Template[];
  return nodesOf(template!.content.childNodes[0] as Tree.Element).map((n) => ({ ...n, at: n.at === undefined ? undefined : n.at - root.length }));
}

/** The elements in what a host draws, which can be a part of a table. */
export const readPiece = (html: string): PageNode[] => nodesOf(parse(html, placeOf(html)));

/**
 * HTML that can go in a page as one closed piece: nothing in it ends an element around it, and what comes after it stays in
 * its place. HTML that already is one comes back as it was; any other is nested the way a browser does it. For a host that
 * draws a page itself: the parts from `sanitizeHtml()` are one piece, but what the host draws in a slot can break it, such
 * as a button for a slot that stands in a `<button>`.
 */
export const onePiece = (html: string): string => settle(html)?.html ?? html;

/** The same for HTML that may be a part of a table, such as the rows that a host draws in a list. */
export const ownPiece = (html: string): string => settle(html, placeOf(html))?.html ?? html;
