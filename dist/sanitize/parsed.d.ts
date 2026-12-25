import { type DefaultTreeAdapterTypes as Tree } from "parse5";
import type { OutlineElement } from "./hidden.js";
/** A browser copies a <b> or an <a> that is still open into every block after it, so a small page can become a huge one. */
export declare const isOverCopied: (nodes: readonly PageNode[], tags: number, spare?: number) => boolean;
/** Whether everything around this HTML stays as it is, with the HTML in a <div> of its own or in that part of a table. */
export declare const isOnePiece: (html: string, inside?: string) => boolean;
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
/** Where the start tags and the comments are in HTML that has no bare `<` in its attributes, such as everything written here. */
export declare const tagsAndComments: (html: string) => number[];
export declare const startTags: (html: string) => number[];
/** Whether this HTML has words that are in none of its elements. */
export declare const hasWords: (html: string) => boolean;
/** Adds elements to an outline one by one, each with its place: the element around it and the `last` one before it there. */
export declare function adder(outline: OutlineElement[], last?: Map<number, number>): (el: Omit<OutlineElement, "parent" | "previous">, parent: number) => number;
/** One that the browser added. It is reported where the first one in it was written, or else the one around it. */
export declare function addedElement(nodes: readonly PageNode[], i: number, known: (node: number) => OutlineElement | undefined): Omit<OutlineElement, "parent" | "previous">;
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
export declare function settle(html: string, inside?: string): Settled | undefined;
/**
 * The elements that a browser makes of a page with this HTML, once it is one closed piece, and the comments in it, in their
 * order. In a shadow root the page stands in a <template>, where a browser treats a <form> in another way.
 */
export declare function readPage(html: string, inShadowRoot: boolean): PageNode[];
/** The elements in what a host draws, which can be a part of a table. */
export declare const readPiece: (html: string) => PageNode[];
/**
 * HTML that can go in a page as one closed piece: nothing in it ends an element around it, and what comes after it stays in
 * its place. HTML that already is one comes back as it was; any other is nested the way a browser does it. For a host that
 * draws a page itself: the parts from `sanitizeHtml()` are one piece, but what the host draws in a slot can break it, such
 * as a button for a slot that stands in a `<button>`.
 */
export declare const onePiece: (html: string) => string;
/** The same for HTML that may be a part of a table, such as the rows that a host draws in a list. */
export declare const ownPiece: (html: string) => string;
//# sourceMappingURL=parsed.d.ts.map