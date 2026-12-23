// Markdown to the site's HTML. Everything on a page is plain Markdown; one comment above a block, such as
// <!-- .steps -->, puts the block in a <div> with that class.

import { Marked, type Tokens } from "marked";
import { escape, slug } from "../src/html.ts";

const plain = (html: string) => html.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");

export const code = (text: string, file = ""): string =>
  `<div class="code">${file ? `<span class="file">${escape(file)}</span>` : ""}<pre tabindex="0"${file ? ` aria-label="${escape(file)}"` : ""}><code>${escape(text)}</code></pre></div>\n`;

const marked = new Marked({
  renderer: {
    heading({ tokens, depth }: Tokens.Heading) {
      const text = this.parser.parseInline(tokens);
      return `<h${depth} id="${slug(plain(text))}">${text}</h${depth}>\n`;
    },
    // ```js profile.js shows the name of the file.
    code: ({ text, lang }: Tokens.Code) => code(text, lang?.split(" ")[1]),
    table(token: Tokens.Table) {
      const cell = (c: Tokens.TableCell, tag: string) => `<${tag}>${this.parser.parseInline(c.tokens)}</${tag}>`;
      const rows = token.rows.map((r) => `<tr>${r.map((c) => cell(c, "td")).join("")}</tr>`).join("\n");
      return `<div class="table" tabindex="0"><table><thead><tr>${token.header.map((c) => cell(c, c.text.trim() ? "th" : "td")).join("")}</tr></thead><tbody>\n${rows}\n</tbody></table></div>\n`;
    },
    // Attributes for a link: [Quick start](/build "button first")
    link({ href, title, tokens }: Tokens.Link) {
      return `<a href="${escape(href)}"${title ? ` class="${escape(title)}"` : ""}>${this.parser.parseInline(tokens)}</a>`;
    },
  },
});

export function toHtml(markdown: string): string {
  const parts = markdown.split(/^<!-- ((?:\.[\w-]+ ?)+)-->\n+/m);
  let out = marked.parse(parts[0]!, { async: false });
  for (let i = 1; i < parts.length; i += 2) {
    const names = parts[i]!.trim().replace(/\./g, "");
    // The block is everything up to the first empty line that is followed by something at the margin.
    const [block, ...rest] = parts[i + 1]!.split(/\n\n(?=\S)/);
    const inner = marked.parse(block!, { async: false }).trim();
    // A list keeps its own element: the class goes on it.
    out += /^(grid|todo)/.test(names) && /^<ul>/.test(inner) ? inner.replace(/^<ul>/, `<ul class="${names}">`) : `<div class="${names}">${inner}</div>`;
    out += "\n" + marked.parse(rest.join("\n\n"), { async: false });
  }
  return out;
}

export const inline = (markdown: string): string => marked.parseInline(markdown, { async: false });

/** The text of a page, for the search. */
export const toText = (html: string): string => plain(html.replace(/<\/(?:p|h\d|li|td|th|div|pre)>/g, " ")).replace(/\s+/g, " ").trim();

/** A page's Markdown as others get it: without our comments and link classes, and with full addresses. */
export const forReaders = (markdown: string, site: string): string =>
  markdown
    .replace(/^<!--.*?-->\n+/gm, "")
    .replace(/(\]\([^)\s]+) "[^"]*"\)/g, "$1)")
    .replace(/\]\((\/[^)]*)\)/g, (_, path: string) => `](${site}${path})`)
    .trim() + "\n";
