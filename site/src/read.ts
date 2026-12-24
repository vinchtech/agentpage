// Reading what a site and a page say about themselves: agent-pages.json, the list of pages, and the marks in a page.

import { publicUrl, type Get } from "./fetch.ts";

export const WORDS = { "human-only": "Written by a person", "ai-assisted": "Written with AI, read by a person", "ai-autonomous": "Written by AI, not read first" } as const;
export type Words = keyof typeof WORDS;
export const isWords = (value: unknown): value is Words => typeof value === "string" && Object.hasOwn(WORDS, value);

export interface Manifest {
  standard: string;
  name: string;
  guide: string;
  report: string;
  mcp?: string;
  pages?: string;
  implementation?: string;
}

/** The manifest, or what is wrong with it in plain words. The rules are those of standard/schema/manifest.schema.json. */
export function readManifest(text: string): { manifest: Manifest } | { problems: string[] } {
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(text);
  } catch {
    return { problems: ["It isn’t valid JSON."] };
  }
  if (typeof data !== "object" || data === null || Array.isArray(data)) return { problems: ["It has to be one JSON object."] };
  const problems: string[] = [];
  const say = (field: string, wrong: string) => problems.push(data[field] === undefined ? `"${field}" is missing.` : `"${field}" ${wrong}`);
  if (typeof data.standard !== "string" || !/^\d+\.\d+$/.test(data.standard)) say("standard", 'must be a version in quotes, such as "0.1".');
  for (const field of ["name", "implementation"]) {
    const value = data[field];
    if (field === "implementation" && value === undefined) continue;
    if (typeof value !== "string" || !value.trim() || value.length > 200) say(field, "must be text of 1 to 200 characters.");
  }
  for (const field of ["guide", "report", "mcp", "pages"]) {
    if (data[field] === undefined && (field === "mcp" || field === "pages")) continue;
    if (typeof data[field] !== "string" || !publicUrl(data[field])) say(field, "must be a full https address.");
  }
  return problems.length ? { problems } : { manifest: data as unknown as Manifest };
}

const unescape = (text: string) => text.replace(/^\s*<!\[CDATA\[([\s\S]*)\]\]>\s*$/, "$1").replace(/&(amp|lt|gt|quot|apos);/g, (_, n: string) => ({ amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" })[n]!).trim();
const LISTS = 5;
/** A sitemap may not have more addresses than this. */
const MAX_LOCS = 50_000;
function locs(xml: string): string[] {
  const out: string[] = [];
  let from = -1;
  // One time over all tags: a list that never ends a <loc> is read once, and not again from each of them.
  for (const { 0: tag, 1: end, index } of xml.matchAll(/<(\/?)(?:\w+:)?loc>/g)) {
    if (!end) from = from < 0 ? index + tag.length : from;
    else if (from >= 0) {
      if (out.push(unescape(xml.slice(from, index))) === MAX_LOCS) break;
      from = -1;
    }
  }
  return out;
}
export const MAX_PAGES = 1000;

/** Is `url` on this site, or on a name below it, such as anna.shops.example? */
export const onSite = (url: URL, host: string): boolean => url.hostname === host || url.hostname.endsWith(`.${host}`);

/** The pages on a site's list. `elsewhere` counts addresses that are on another site. Null when the list can't be read. */
export async function readList(get: Get, address: string, host: string): Promise<{ urls: string[]; elsewhere: number } | null> {
  const read = async (from: string) => {
    const got = await get(from, { limit: 5_000_000 });
    return got.ok && got.status === 200 && /<(?:\w+:)?(?:urlset|sitemapindex)[\s>]/.test(got.text) ? got.text : null;
  };
  const first = await read(address);
  if (first === null) return null;
  let found: string[];
  if (/<(?:\w+:)?sitemapindex[\s>]/.test(first)) {
    const lists = await Promise.all(locs(first).slice(0, LISTS).map(read));
    if (lists.some((l) => l === null)) return null;
    found = lists.flatMap((l) => locs(l!));
  } else found = locs(first);
  const urls = new Set<string>();
  let elsewhere = 0;
  for (const text of found) {
    const url = publicUrl(text);
    if (!url || !onSite(url, host)) {
      elsewhere++;
      continue;
    }
    url.hash = "";
    if (urls.size < MAX_PAGES) urls.add(url.href);
  }
  return { urls: [...urls], elsewhere };
}

export interface Marks {
  /** Version in the agent-page tag, or null without the tag. */
  version: string | null;
  words: Words | null;
  title: string;
  h1: number;
  lang: boolean;
}

/** What a page says about itself, as far as it can be read. */
export async function readMarks(text: string): Promise<Marks> {
  const marks: Marks = { version: null, words: null, title: "", h1: 0, lang: false };
  let title = "", first = true;
  await new HTMLRewriter()
    .on("html[lang]", { element: (e) => void (marks.lang = !!e.getAttribute("lang")?.trim()) })
    .on("meta[name]", {
      element(e) {
        if (e.getAttribute("name")!.trim().toLowerCase() === "agent-page") marks.version ??= e.getAttribute("content")?.trim().slice(0, 20) ?? "";
      },
    })
    .on("title", {
      element(e) {
        if (!first) return;
        try {
          e.onEndTag(() => void (marks.title ||= title));
          first = false;
        } catch {
          // A <title/> in an SVG icon has no end, and no text either.
        }
      },
      text: (t) => void (marks.title || (title += t.text)),
    })
    .on("h1", { element: () => void marks.h1++ })
    .on("[ai-disclosure]", {
      element(e) {
        const value = e.getAttribute("ai-disclosure")!.trim().toLowerCase();
        if (isWords(value)) marks.words ??= value;
      },
    })
    .transform(new Response(text, { headers: { "content-type": "text/html" } }))
    .text()
    .catch((error: unknown) => console.warn("A page could only be read in part", error));
  marks.title = decode(marks.title || title).replace(/\s+/g, " ").trim().slice(0, 120);
  return marks;
}

const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", middot: "·", ndash: "–", mdash: "—", rsquo: "’", lsquo: "‘", hellip: "…", eacute: "é", euro: "€" };
const decode = (text: string) =>
  text.replace(/&(?:#(\d{1,7})|#x([\da-f]{1,6})|(\w+));/gi, (all, dec?: string, hex?: string, name?: string) => {
    if (name) return NAMED[name] ?? all;
    const n = dec ? Number(dec) : parseInt(hex!, 16);
    return n > 31 && n <= 0x10ffff && !(n >= 0xd800 && n < 0xe000) ? String.fromCodePoint(n) : "";
  });
