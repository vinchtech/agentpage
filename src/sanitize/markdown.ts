// A page's markdown version (for llms.txt, feeds or AI readers) must not link where the page itself doesn't:
// otherwise it is a side door for spam links the page's own link rules would refuse.
import { decodeHTMLStrict } from "entities/decode";
import { createIssue, enMessage, formatIssues, type Issue, type IssueFormatter } from "../i18n/index.js";
import { readAddress } from "./address.js";
import { decodeEntities } from "./html.js";
import { parseVideoUrl, type VideoEmbed } from "./video.js";

export interface MarkdownLinkCheckOptions {
  /** The page's external links (SanitizeHtmlResult.links). */
  pageLinks: readonly string[];
  /** The page's video embeds (SanitizeHtmlResult.videos): their watch URLs count as on the page. */
  videos?: readonly VideoEmbed[];
  /** Hosts the markdown may always link to (and their subdomains), e.g. the host app's own domain. */
  allowHosts?: readonly string[];
  /** Refuse mailto: and tel: links (default true). */
  refuseContact?: boolean;
  /** Added to the contact error, e.g. 'Contact goes through the contact form.' */
  contactHint?: string;
  formatter?: IssueFormatter;
}

/** What stands in <>, or up to the first blank or closing bracket. A \\ takes away the meaning of the character after it. */
const TARGET = String.raw`(?:<([^<>\n]*)>|((?:\\.|\([^\s()]*\)|[^\s()\\])+))`;
const unescaped = (t: string): string => decodeHTMLStrict(t.replace(/\\([!-/:-@[-`{-~])/g, "$1"));

/** The ways to write an address in markdown, and how to read what was found. */
const LINK_FORMS: readonly { re: RegExp; read: (found: string) => string | readonly string[] }[] = [
  // [text](address) and [name]: address
  { re: new RegExp(String.raw`\]\(\s*${TARGET}`, "dg"), read: unescaped },
  { re: new RegExp(String.raw`\]:\s*${TARGET}`, "dg"), read: unescaped },
  // <address> and <name@host>
  { re: /<([a-z][a-z0-9+.-]*:[^<>\s]*)>/dgi, read: decodeHTMLStrict },
  { re: /<([^\s<>@"'=]+@[^\s<>"'=]+)>/dg, read: (t) => `mailto:${t}` },
  // HTML in the text
  { re: /\b(?:href|src|action|formaction|poster|data|cite)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/dgi, read: (t) => decodeEntities(t, true) },
  { re: /\bsrcset\s*=\s*(?:"([^"]*)"|'([^']*)')/dgi, read: (t) => decodeEntities(t, true).split(/[\s,]+/) },
  // An address by itself
  { re: /\b((?:https?:\/\/|www\.|mailto:|tel:)[^\s)<>\]"]+)/dgi, read: (t) => t.replace(/[.,;:!?'"]+$/, "") },
];

/** Every link in a markdown text with its line, in all the ways to write one: also as a reference, and in HTML. */
export function markdownLinks(md: string): { url: string; line: number }[] {
  const found = new Map<number, string | readonly string[]>();
  for (const { re, read } of LINK_FORMS) {
    for (const m of md.matchAll(re)) {
      const group = m.findIndex((t, i) => i > 0 && t !== undefined);
      const at = m.indices![group]![0];
      if (!found.has(at)) found.set(at, read(m[group]!));
    }
  }
  let [line, seen] = [1, 0];
  return [...found].sort(([a], [b]) => a - b).flatMap(([at, urls]) => {
    for (; seen < at; seen++) if (md[seen] === "\n") line++;
    return [urls].flat().map((url) => url.trim()).filter(Boolean).map((url) => ({ url, line }));
  });
}

/** A link as compared between page and markdown: scheme and host lower case, no trailing slash, no fragment. */
function sameLink(u: string): string {
  try {
    const x = new URL(u.startsWith("www.") ? `https://${u}` : u);
    return `${x.protocol}//${x.host}${x.pathname.replace(/\/$/, "")}${x.search}`;
  } catch {
    return u;
  }
}

/** Errors for markdown links that the page doesn't have. Anchors and site-relative paths are always fine. */
export function checkMarkdownLinks(markdown: string | null | undefined, options: MarkdownLinkCheckOptions): Issue[] {
  const issues: Issue[] = [];
  if (!markdown) return issues;
  const onPage = new Set([...options.pageLinks, ...(options.videos ?? []).map((v) => v.watch)].map(sameLink));
  const allowHosts = (options.allowHosts ?? []).map((h) => h.toLowerCase());
  const seen = new Set<string>();
  const push = (code: string, params: Record<string, string | number>) => issues.push(createIssue(code, 0, 0, enMessage(code, params), params));
  for (const { url: written, line } of markdownLinks(markdown)) {
    const url = /^www\./i.test(written) ? `https://${written}` : written;
    const address = readAddress(url);
    if (!address?.outside || seen.has(address.url.href)) continue;
    seen.add(address.url.href);
    if (/^(?:mailto|tel):$/.test(address.url.protocol)) {
      if (options.refuseContact !== false) push("markdown-contact", { line, hint: options.contactHint ?? "" });
      continue;
    }
    const host = address.url.hostname;
    if (host && allowHosts.some((h) => host === h || host.endsWith(`.${h}`))) continue;
    const video = parseVideoUrl(address.url.href);
    if (onPage.has(sameLink(address.url.href)) || (video && onPage.has(sameLink(video.watch)))) continue;
    push("markdown-link", { line, url: written.slice(0, 80) });
  }
  return formatIssues(issues, options.formatter);
}
