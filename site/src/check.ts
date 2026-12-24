// What can be seen of the standard from outside. Every finding names its requirement.

import type { Get, Got } from "./fetch.ts";
import { readList, readManifest, readMarks, type Manifest, type Marks } from "./read.ts";

export interface Finding {
  /** fix: a MUST that isn't met. note: allowed, and good to know. ok: fine. */
  kind: "fix" | "note" | "ok";
  id: string;
  title: string;
  text: string;
}
export interface Result {
  address: string;
  host: string;
  kind: "site" | "page";
  findings: Finding[];
  manifest?: Manifest;
  /** How many pages are on the list. */
  listed?: number;
  /** The two made-up sites that show what a result looks like. */
  example?: boolean;
}

/** How many pages of a list are opened. The rest is checked when the site is in the directory. */
export const SAMPLE = 20;
const WELL_KNOWN = "/.well-known/agent-pages.json";

const fix = (id: string, title: string, text: string): Finding => ({ kind: "fix", id, title, text });
const note = (id: string, title: string, text: string): Finding => ({ kind: "note", id, title, text });
const ok = (id: string, title: string, text = ""): Finding => ({ kind: "ok", id, title, text });
const plural = (n: number, one: string, more = `${one}s`) => (n === 1 ? one : more);

function trouble(got: Got): string {
  if (!got.ok) return { address: "It leads to an address we don’t open.", slow: "It didn’t answer within eight seconds.", unreachable: "We couldn’t connect to it.", redirects: "It sends us on more than four times.", large: "It’s larger than we read." }[got.why];
  return `It answers with ${got.status}${got.status === 404 ? ", not found" : got.status === 401 || got.status === 403 ? ", not allowed" : ""}.`;
}
const opens = (got: Got): got is Got & { ok: true } => got.ok && got.status >= 200 && got.status < 300;
const signIn = (got: Got & { ok: true }) => [...got.text.matchAll(/<input\s[^<>]*>/gi)].some(([tag]) => /\stype\s*=\s*["']?\s*password/i.test(tag));

export async function each<T, R>(items: readonly T[], atOnce: number, work: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(atOnce, items.length) }, async () => {
    for (let i = next++; i < items.length; i = next++) out[i] = await work(items[i]!);
  }));
  return out;
}

export async function checkSite(get: Get, host: string): Promise<Result> {
  const result: Result = { address: `https://${host}`, host, kind: "site", findings: [] };
  const { findings } = result;
  const got = await get(`https://${host}${WELL_KNOWN}`, { limit: 100_000 });
  if (!opens(got)) {
    const there = got.ok || got.why === "redirects" || got.why === "large";
    findings.push(
      !there ? fix("7.3", "We couldn’t reach this site", `We looked at https://${host}${WELL_KNOWN}. ${trouble(got)} Check the address, and that everyone can open the site.`) :
      fix("7.3", "Your file isn’t there", `We looked at https://${host}${WELL_KNOWN}. ${trouble(got)} Serve this file, so others know your site has agent pages.`),
      note("7.3", "We couldn’t look further", "The file says where your guide, your report page and your list of pages are. With it, we check those too."),
    );
    return result;
  }
  const read = readManifest(got.text);
  if ("problems" in read) {
    findings.push(fix("7.3", "Your file has mistakes", read.problems.join(" ")));
    return result;
  }
  const manifest = (result.manifest = read.manifest);

  const [guide, report, list] = await Promise.all([get(manifest.guide), get(manifest.report), manifest.pages ? readList(get, manifest.pages, host) : undefined]);
  findings.push(ok("7.3", "Your file is in place", `Found at ${WELL_KNOWN}, for version ${manifest.standard}.`));
  if (!opens(guide)) findings.push(fix("H1", "Your guide can’t be read", `We looked at ${manifest.guide}. ${trouble(guide)}`));
  else if (signIn(guide)) findings.push(fix("H1", "Your guide asks to sign in", `${manifest.guide} shows a sign-in form. Agents must be able to read the guide without an account.`));
  else if (guide.text.trim().length < 200) findings.push(fix("H1", "Your guide is almost empty", `${manifest.guide} has fewer than 200 characters. It has to name every rule your site checks.`));
  else findings.push(ok("H1", "Your guide can be read", "It opens without signing in."));

  if (!opens(report)) findings.push(fix("H22", "Visitors can’t report a page", `We looked at ${manifest.report}. ${trouble(report)}`));
  else if (signIn(report)) findings.push(fix("H22", "Visitors must sign in to report a page", `${manifest.report} shows a sign-in form. Someone without an account must be able to report a page too.`));
  else findings.push(ok("H22", "Visitors can report a page", "The report address works."));

  if (list === undefined) findings.push(note("7.4", "You have no list of pages", "That’s allowed. Without it, we can’t look at your pages, and they can’t be in the directory. Add “pages” to your file once people can say yes to being listed."));
  else if (list === null) findings.push(fix("7.4", "Your list of pages can’t be read", `${manifest.pages} has to be an XML sitemap.`));
  else {
    result.listed = list.urls.length;
    if (list.elsewhere) findings.push(fix("7.4", `${list.elsewhere} ${plural(list.elsewhere, "address", "addresses")} on your list ${plural(list.elsewhere, "isn’t", "aren’t")} yours`, `Your list may only have https addresses on ${host}, or on names that end in .${host}.`));
    if (!list.urls.length) findings.push(note("7.4", "Your list is empty", "That’s fine when nobody said yes to being listed yet."));
    else findings.push(...(await checkPages(get, list.urls)));
  }
  const order = { fix: 0, note: 1, ok: 2 };
  findings.sort((a, b) => order[a.kind] - order[b.kind]);
  return result;
}

const pathOf = (url: string) => new URL(url).pathname + new URL(url).search;
const some = (urls: string[]) => `${urls.slice(0, 5).map(pathOf).join(", ")}${urls.length > 5 ? ` and ${urls.length - 5} more` : ""}`;

async function checkPages(get: Get, urls: string[]): Promise<Finding[]> {
  const step = Math.max(1, urls.length / SAMPLE);
  // Spread over the whole list, because the newest pages are often at one end.
  const sample = urls.length <= SAMPLE ? urls : Array.from({ length: SAMPLE }, (_, i) => urls[Math.floor(i * step)]!);
  const pages = await each(sample, 5, async (url) => {
    const got = await get(url, { limit: 3_000_000 });
    return { url, marks: opens(got) ? await readMarks(got.text) : null };
  });
  const gone = pages.filter((p) => !p.marks).map((p) => p.url);
  const there = pages.filter((p): p is { url: string; marks: Marks } => !!p.marks);
  const bare = there.filter((p) => p.marks.version === null).map((p) => p.url);
  const silent = there.filter((p) => !p.marks.words).length;
  const looked = sample.length === urls.length ? `We looked at every page on your list.` : `We looked at ${sample.length} of the ${urls.length} pages on your list.`;
  const findings: Finding[] = [];
  if (gone.length) findings.push(fix("7.4", `${gone.length} ${plural(gone.length, "page")} on your list ${plural(gone.length, "doesn’t", "don’t")} open`, `Take pages that are gone off the list: ${some(gone)}. ${looked}`));
  if (bare.length) findings.push(fix("7.1", `${bare.length} of ${there.length} ${plural(there.length, "page")} ${plural(bare.length, "has", "have")} no mark`, `Add <meta name="agent-page" content="0.1"> to the head of ${some(bare)}. ${looked}`));
  else if (there.length) findings.push(ok("7.1", sample.length === urls.length ? "Every page has the mark" : "The pages we opened have the mark", looked));
  if (there.length && silent === there.length) findings.push(note("7.2", "No page says who wrote the words", "That’s allowed, and it means “unknown”. Let the agent send it along with the page."));
  else if (silent) findings.push(note("7.2", `${silent} of ${there.length} pages ${plural(silent, "doesn’t", "don’t")} say who wrote the words`, "That’s allowed, and it means “unknown”."));
  else if (there.length) findings.push(ok("7.2", "The pages say who wrote the words"));
  return findings;
}

export async function checkPage(get: Get, address: URL): Promise<Result> {
  const result: Result = { address: address.href, host: address.hostname, kind: "page", findings: [] };
  const { findings } = result;
  const got = await get(address.href, { limit: 3_000_000 });
  if (!opens(got) || !/html/i.test(got.type)) {
    findings.push(fix("7.1", "We can’t open this page", opens(got) ? "It isn’t an HTML page." : trouble(got)));
    return result;
  }
  const marks = await readMarks(got.text);
  if (marks.version === null) findings.push(fix("7.1", "The page has no mark", 'Add <meta name="agent-page" content="0.1"> to its head, when an agent designed it and your site checked it.'));
  else if (!/^\d+\.\d+$/.test(marks.version)) findings.push(fix("7.1", "The mark has no version", 'Its content must be the version of the standard: <meta name="agent-page" content="0.1">.'));
  if (!marks.lang) findings.push(fix("P2", "The page doesn’t say its language", 'Add lang to the html element, such as <html lang="en">. Screen readers need it to read the words well.'));
  if (marks.h1 !== 1) findings.push(note("P6", marks.h1 ? `The page has ${marks.h1} main titles` : "The page has no main title", "One <h1> is best. We read the HTML as it’s sent, before any script runs."));
  if (!marks.words) findings.push(note("7.2", "The page doesn’t say who wrote the words", "That’s allowed, and it means “unknown”."));
  if (marks.version !== null && /^\d+\.\d+$/.test(marks.version)) findings.push(ok("7.1", "The page has the mark", `For version ${marks.version} of the standard.`));
  if (marks.words) findings.push(ok("7.2", "The page says who wrote the words", { "human-only": "A person did, without AI.", "ai-assisted": "AI was involved, and a person read it first.", "ai-autonomous": "AI was involved, and nobody read it first." }[marks.words]));
  if (marks.h1 === 1) findings.push(ok("P6", "The page has one main title"));
  return result;
}

/** A site can be in the directory when nothing has to be fixed and it has a list with pages. */
export const canJoin = (r: Result): boolean => r.kind === "site" && !!r.listed && !r.findings.some((f) => f.kind === "fix");

const EXAMPLE_FILE = ok("7.3", "Your file is in place", "Found at /.well-known/agent-pages.json, for version 0.1.");
const EXAMPLE_GUIDE = ok("H1", "Your guide can be read", "It opens without signing in.");
export const EXAMPLES: Record<string, Result> = {
  "shops.example": {
    address: "https://shops.example", host: "shops.example", kind: "site", example: true, listed: 48,
    findings: [
      fix("H22", "Visitors can’t report a page", "We looked at https://shops.example/report. It answers with 404, not found."),
      fix("7.1", "3 of 20 pages have no mark", 'Add <meta name="agent-page" content="0.1"> to the head of /p/anna, /p/baker-lou, /p/yard-sale. We looked at 20 of the 48 pages on your list.'),
      note("7.2", "No page says who wrote the words", "That’s allowed, and it means “unknown”. Let the agent send it along with the page."),
      EXAMPLE_FILE, EXAMPLE_GUIDE,
    ],
  },
  "tables.example": {
    address: "https://tables.example", host: "tables.example", kind: "site", example: true, listed: 12,
    findings: [EXAMPLE_FILE, EXAMPLE_GUIDE, ok("H22", "Visitors can report a page", "The report address works."), ok("7.1", "Every page has the mark", "We looked at every page on your list."), ok("7.2", "The pages say who wrote the words")],
  },
};
