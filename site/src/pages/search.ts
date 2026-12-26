import { button, empty, head, rows } from "../components.ts";
import { html } from "../html.ts";
import { layout } from "../layout.ts";

/** One page in the search, made by the build. */
export interface Entry {
  path: string;
  title: string;
  /** Where it is, such as "Standard". */
  where: string;
  description: string;
  text: string;
}

const words = (text: string): string[] => text.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f’']/g, "").match(/[\p{L}\p{N}]+(?:\.\d+)?/gu) ?? [];

/** Pages with every word in them, best first. The number of a requirement always comes first. */
export function find(entries: readonly Entry[], query: string): Entry[] {
  const asked = [...new Set(words(query))].slice(0, 8);
  if (!asked.length) return [];
  const found: [Entry, number][] = [];
  for (const entry of entries) {
    const id = /^([A-Z]\d+|7\.\d)\. /.exec(entry.title)?.[1]?.toLowerCase();
    if (id && asked.length === 1 && asked[0] === id) return [entry];
    const head = words(entry.title), about = words(entry.description).join(" "), text = words(entry.text).join(" ");
    let score = 0;
    for (const word of asked) {
      const here = (head.includes(word) ? 12 : head.some((w) => w.startsWith(word)) ? 7 : 0) + (about.includes(word) ? 3 : 0) + (` ${text}`.includes(` ${word}`) ? 1 + Math.min(2, text.split(` ${word}`).length / 4) : 0);
      if (!here) {
        score = 0;
        break;
      }
      score += here;
    }
    if (score) found.push([entry, score]);
  }
  return found.sort((a, b) => b[1] - a[1]).slice(0, 30).map(([entry]) => entry);
}

export function searchPage(query: string, found: readonly Entry[], listed: readonly { title: string; path: string; site: string }[]): string {
  const total = found.length + listed.length;
  return layout({
    title: query ? `Search: ${query}` : "Search",
    description: "Search the Agent Page Standard and everything around it.",
    path: "/search",
    hidden: true,
    search: query,
    body: total
      ? html`${head({ title: `${total} ${total === 1 ? "page" : "pages"} for “${query}”`, size: "page" })}
${rows([...found.map((e) => ({ key: e.where, title: e.title, href: e.path, body: e.description, level: "h2" as const })), ...listed.map((p) => ({ key: "Directory", title: p.title, href: p.path, body: p.site, level: "h2" as const }))], "long", { edge: true, ordered: true })}`
      : html`${head({ title: "Search", size: "page" })}
${query ? empty(`Nothing for “${query}”`, "Try fewer or other words, or the number of a requirement, such as H16.") : empty("What are you looking for?", "Fill in a word at the top, or the number of a requirement, such as H16.")}`,
  });
}

export const notFound = (): string =>
  layout({
    title: "Nothing here",
    description: "This page doesn’t exist.",
    path: "/404",
    hidden: true,
    body: html`${head({ title: "Nothing here", size: "page" })}
${empty("This page doesn’t exist, or not any more.", "Search at the top, or go to one of these.", html`${button("/", "Home", true)}${button("/standard/0.1", "The standard")}${button("/directory", "Directory")}`)}`,
  });
