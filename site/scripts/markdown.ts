// Markdown to the site's HTML. Everything on a page is plain Markdown; one comment above a block, such as
// <!-- .steps -->, says which component it is.

import { Marked, type Token, type Tokens } from "marked";
import { code, rows, terms, type Row } from "../src/components.ts";
import { escape, raw, slug } from "../src/html.ts";

const plain = (html: string) => html.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");

const marked = new Marked({
  renderer: {
    heading({ tokens, depth }: Tokens.Heading) {
      const text = this.parser.parseInline(tokens);
      return `<h${depth} id="${slug(plain(text))}">${text}</h${depth}>\n`;
    },
    // ```js profile.js shows the name of the file.
    code({ text, lang }: Tokens.Code) {
      const [language, name] = lang?.split(" ") ?? [];
      return `${code(text, { ...(language ? { language } : {}), ...(name ? { name } : {}) })}\n`;
    },
    // Two columns are names with what they mean. Only more than two are a table. The names of two columns don't show, so
    // the sentence above has to say what they are.
    table({ header, rows }: Tokens.Table) {
      const inline = (c: Tokens.TableCell) => this.parser.parseInline(c.tokens);
      if (header.length === 2) return `${terms(rows.map(([name, meaning]) => [raw(inline(name!)), raw(inline(meaning!))]))}\n`;
      // In a narrow place every row is a block, and each cell says which column it is from. The CSS for that takes away what a
      // table is for a screen reader, so the roles are written out.
      const names = header.map((c) => plain(inline(c)).trim());
      const top = header.map((c, i) => (names[i] ? `<th scope="col" role="columnheader">${inline(c)}</th>` : `<td role="cell"></td>`)).join("");
      const body = rows.map((r) => `<tr role="row">${r.map((c, i) => (i ? `<td role="cell"${names[i] ? ` data-column="${escape(names[i])}"` : ""}>${inline(c)}</td>` : `<th scope="row" role="rowheader">${inline(c)}</th>`)).join("")}</tr>`).join("\n");
      return `<div class="table"><table role="table"><thead role="rowgroup"><tr role="row">${top}</tr></thead><tbody role="rowgroup">\n${body}\n</tbody></table></div>\n`;
    },
    // Attributes for a link: [Quick start](/build "button first")
    link({ href, title, tokens }: Tokens.Link) {
      return `<a href="${escape(href)}"${title ? ` class="${escape(title)}"` : ""}>${this.parser.parseInline(tokens)}</a>`;
    },
  },
});

/** MUST and the others stand out a little, so a rule can be scanned. Not inside tags and code. */
export const strict = (text: string): string => {
  let off = 0;
  return text.split(/(<[^>]+>)/).map((piece) => {
    if (/^<(code|pre)\b/.test(piece)) off++;
    if (/^<\/(code|pre)>/.test(piece)) off--;
    return off || piece.startsWith("<") ? piece : piece.replace(/\b(?:(?:MUST|SHOULD)(?: NOT)?|MAY)\b/g, (word) => `<b class="must">${word}</b>`);
  }).join("");
};

/** What a rule asks: one MUST makes it a must. A rule without these words has no mark. */
export const need = (text: string): string => (/\bMUST\b/.test(text) ? "must" : /\bSHOULD\b/.test(text) ? "should" : "");

/** Markdown without comments. A paragraph that starts with a number, such as **R1. It says who made it.**, is a rule,
 *  together with the lists and tables right under it. Rules in a row are one list. */
function parse(markdown: string): string {
  const tokens = marked.lexer(markdown);
  const html = (some: Token[]) => marked.parser(some);
  let out = "";
  let rules: Row[] = [];
  let plainOnes: Token[] = [];
  const close = () => {
    if (rules.length) out += `${rows(rules, { big: true })}\n`;
    if (plainOnes.length) out += html(plainOnes);
    rules = [];
    plainOnes = [];
  };
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i]!;
    const [, id, title, text] = (token.type === "paragraph" && /^\*\*([A-Z]\d+)\. ?(.*?)\.?\*\* ([\s\S]+)$/.exec(token.raw.trim())) || [];
    if (id && text) {
      if (plainOnes.length) close();
      const under: Token[] = [];
      while (["space", "list", "table"].includes(tokens[i + 1]?.type ?? "")) under.push(tokens[++i]!);
      rules.push({ id, key: raw(`<a href="#${id}">${id}</a>`), title: title && raw(inline(title)), marks: need(token.raw + under.map((t) => t.raw).join("")), body: raw(strict(marked.parse(text, { async: false }) + html(under))) });
    } else if (token.type !== "space" || plainOnes.length) {
      if (rules.length) close();
      plainOnes.push(token);
    }
  }
  close();
  return out;
}

/** The parts of a list item get their own element, so the CSS can put them in columns. */
const put = (inner: string, tag: string, name: string): string => {
  if (!inner.includes(`<${tag}>`)) throw new Error(`“${name}” is for a block with <${tag}>, and this has none: ${inner.slice(0, 80)}`);
  return inner.replace(`<${tag}>`, `<${tag} class="${name}">`);
};
const COMPONENTS: Record<string, (inner: string) => string> = {
  steps: (inner) => put(inner, "ol", "steps").replace(/<li><strong>(.*?)<\/strong>\s*([\s\S]*?)<\/li>/g, "<li><b>$1</b><div>$2</div></li>"),
  columns: (inner) => put(inner, "ul", "columns").replace(/<li><strong>(.*?)<\/strong>\s*([\s\S]*?)<\/li>/g, "<li><b>$1</b><div>$2</div></li>"),
  pictures: (inner) => put(inner, "ul", "cells three").replace(/<img /g, '<img class="picture" width="1200" height="750" loading="lazy" '),
  checklist: (inner) =>
    put(inner, "ul", "checklist")
      .replace(/<li>(?:<input( checked="")? disabled="" type="checkbox"> ?)?([\s\S]*?)(?: (<a [^>]*>[^<]*<\/a>))?<\/li>/g, (_, done?: string, text?: string, link?: string) => `<li${done ? ' class="done"' : ""}><div>${done ? "Done: " : ""}${text}</div>${link ?? ""}</li>`),
  buttons: (inner) => put(inner, "p", "buttons"),
  lead: (inner) => put(inner, "p", "lead"),
};

export function toHtml(markdown: string): string {
  const parts = markdown.split(/^<!-- ?(\..*?) ?-->\n+/m);
  let out = parse(parts[0]!);
  for (let i = 1; i < parts.length; i += 2) {
    const make = COMPONENTS[parts[i]!.slice(1)];
    if (!make) throw new Error(`There is no component “${parts[i]}” for Markdown.`);
    // The block is everything up to the first empty line that is followed by something at the margin.
    const [block, ...rest] = parts[i + 1]!.split(/\n\n(?=\S)/);
    out += `${make(marked.parse(block!, { async: false }).trim())}\n${parse(rest.join("\n\n"))}`;
  }
  return out;
}

export const inline = (markdown: string): string => marked.parseInline(markdown, { async: false });

/** The text of a page, for the search. */
export const toText = (html: string): string => plain(html.replace(/<figcaption>.*?<\/figcaption>|<button.*?<\/button>/g, "").replace(/<\/(?:p|h\d|li|td|th|dt|dd|div|pre)>/g, " ")).replace(/\s+/g, " ").trim();

/** A page's Markdown as others get it: without our comments and link classes, and with full addresses. */
export const forReaders = (markdown: string, site: string): string =>
  markdown
    .replace(/^<!--.*?-->\n+/gm, "")
    .replace(/(\]\([^)\s]+) "[^"]*"\)/g, "$1)")
    .replace(/\]\((\/[^)]*)\)/g, (_, path: string) => `](${site}${path})`)
    .trim() + "\n";
