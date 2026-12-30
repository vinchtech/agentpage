// The directory: which sites and pages are in it, and looking at them again. Follows 7.4 of the standard: only pages on a
// site's own list, only with the mark, and out as soon as either is gone. The one exception is a page of our own sites that
// we put in by hand (`pnpm directory ours`): it only has to be there.

import type { Get } from "./fetch.ts";
import { each } from "./check.ts";
import { slug } from "./html.ts";
import { readList, readManifest, readMarks, type Manifest, type Words } from "./read.ts";

export interface Listed {
  url: string;
  host: string;
  slug: string;
  title: string;
  words: Words | null;
  version: string | null;
  first_seen: string;
  last_seen: string;
  picture_at: string | null;
  site: string;
  report: string;
  /** 1 on a site of our own. */
  ours: number;
}
export const PER_PAGE = 24;
const COLUMNS = "p.url, p.host, p.slug, p.title, p.words, p.version, p.first_seen, p.last_seen, p.picture_at, s.name AS site, s.report, s.ours";
const FROM = "FROM pages p JOIN sites s ON s.host = p.host WHERE p.shown = 1 AND s.status = 'listed'";

export async function list(db: D1Database, { words, host, page = 1, limit = PER_PAGE, except }: { words?: Words | undefined; host?: string; page?: number; limit?: number; except?: string }): Promise<{ pages: Listed[]; more: boolean }> {
  const where = `${words ? " AND p.words = ?" : ""}${host ? " AND p.host = ?" : ""}${except ? " AND p.slug <> ?" : ""}`;
  const values = [words, host, except].filter((v) => v !== undefined);
  const { results } = await db.prepare(`SELECT ${COLUMNS} ${FROM}${where} ORDER BY p.first_seen DESC, p.slug LIMIT ? OFFSET ?`).bind(...values, limit + 1, (page - 1) * limit).all<Listed>();
  return { pages: results.slice(0, limit), more: results.length > limit };
}
export const one = (db: D1Database, name: string) => db.prepare(`SELECT ${COLUMNS} ${FROM} AND p.slug = ?`).bind(name).first<Listed>();
export const site = (db: D1Database, host: string) => db.prepare("SELECT host, name, status, report, ours FROM sites WHERE host = ?").bind(host).first<{ host: string; name: string; status: string; report: string; ours: number }>();
export async function findListed(db: D1Database, query: string): Promise<Listed[]> {
  const like = `%${query.slice(0, 60).replace(/[\\%_]/g, "\\$&")}%`;
  const { results } = await db.prepare(`SELECT ${COLUMNS} ${FROM} AND (p.title LIKE ?1 ESCAPE '\\' OR s.name LIKE ?1 ESCAPE '\\') ORDER BY p.first_seen DESC LIMIT 10`).bind(like).all<Listed>();
  return results;
}

/** Puts a site that passed the check in the queue. A person looks at it before its pages show. */
export async function add(db: D1Database, host: string, manifest: Manifest): Promise<string> {
  await db.prepare("INSERT INTO sites (host, name, report, added_at) VALUES (?, ?, ?, ?) ON CONFLICT (host) DO NOTHING").bind(host, manifest.name.trim(), manifest.report, new Date().toISOString()).run();
  return (await site(db, host))!.status;
}

/** The address of a page here: readable, and different for each page. */
export async function slugOf(url: string): Promise<string> {
  const { hostname, pathname, search } = new URL(url);
  const hash = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(url)))].slice(0, 4).map((b) => b.toString(16).padStart(2, "0")).join("");
  return `${slug(`${hostname} ${decodeSafe(pathname + search)}`).slice(0, 60).replace(/-$/, "")}-${hash}`;
}
const decodeSafe = (text: string) => {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
};

/** A site or page that doesn't answer may only be down for a moment. After this many times in a row it leaves. */
const MISSES = 3;
const DAY = 24 * 60 * 60 * 1000;
export interface Work {
  sites: number;
  pages: number;
  pictures: number;
}
// Together this stays under the 50 addresses a free Worker may open each time.
export const HOURLY: Work = { sites: 2, pages: 30, pictures: 2 };

export interface Tools {
  db: D1Database;
  get: Get;
  pictures: R2Bucket;
  /** Takes a picture of a page, as a JPEG. */
  picture: (url: string) => Promise<ArrayBuffer>;
  now?: Date;
}

export async function refresh(tools: Tools, work: Work = HOURLY): Promise<void> {
  const now = tools.now ?? new Date();
  const old = new Date(now.getTime() - DAY).toISOString();
  const { db } = tools;
  // Sites that a person took out again: their pages and pictures go too.
  const { results: left } = await db.prepare("SELECT p.url, p.slug, p.picture_at FROM pages p JOIN sites s ON s.host = p.host WHERE s.status <> 'listed' LIMIT 200").all<{ url: string; slug: string; picture_at: string | null }>();
  await drop(tools, left);

  const { results: sites } = await db.prepare("SELECT host, misses FROM sites WHERE status = 'listed' AND (checked_at IS NULL OR checked_at < ?) ORDER BY checked_at LIMIT ?").bind(old, work.sites).all<{ host: string; misses: number }>();
  for (const s of sites) await readSite(tools, s, now).catch(missed(db, "sites", "host", s.host, now));

  const { results: pages } = await db.prepare("SELECT p.url, p.slug, p.shown, p.misses, p.picture_at, p.by_hand FROM pages p JOIN sites s ON s.host = p.host WHERE s.status = 'listed' AND (p.checked_at IS NULL OR p.checked_at < ?) ORDER BY p.checked_at LIMIT ?").bind(old, work.pages).all<Row>();
  await each(pages, 5, (p) => readPage(tools, p, now).catch(missed(db, "pages", "url", p.url, now)));

  // New pages first, then pictures older than a month. One that failed is tried again a day later.
  const month = new Date(now.getTime() - 30 * DAY).toISOString();
  const { results: bare } = await db.prepare("SELECT p.url, p.slug FROM pages p JOIN sites s ON s.host = p.host WHERE s.status = 'listed' AND p.shown = 1 AND (p.picture_at IS NULL OR p.picture_at < ?) AND (p.picture_tried_at IS NULL OR p.picture_tried_at < ?) ORDER BY p.picture_at, p.first_seen LIMIT ?").bind(month, old, work.pictures).all<{ url: string; slug: string }>();
  for (const p of bare) {
    await db.prepare("UPDATE pages SET picture_tried_at = ? WHERE url = ?").bind(now.toISOString(), p.url).run();
    try {
      await tools.pictures.put(`${p.slug}.jpg`, await tools.picture(p.url), { httpMetadata: { contentType: "image/jpeg" } });
      await db.prepare("UPDATE pages SET picture_at = ? WHERE url = ?").bind(now.toISOString(), p.url).run();
    } catch (error) {
      console.error("No picture", p.url, error);
    }
  }
}

interface Row {
  url: string;
  slug: string;
  shown: number;
  misses: number;
  picture_at: string | null;
  by_hand: number;
}

/** Takes pages out, with their pictures. */
async function drop({ db, pictures }: Tools, pages: readonly { url: string; slug: string; picture_at: string | null }[]): Promise<void> {
  const files = pages.filter((p) => p.picture_at).map((p) => `${p.slug}.jpg`);
  if (files.length) await pictures.delete(files);
  for (let i = 0; i < pages.length; i += 50) await db.batch(pages.slice(i, i + 50).map((p) => db.prepare("DELETE FROM pages WHERE url = ?").bind(p.url)));
}

/** One that fails goes to the back of the line, so the next ones get their turn. */
const missed = (db: D1Database, table: "sites" | "pages", key: "host" | "url", name: string, now: Date) => async (error: unknown) => {
  console.error("Not read", name, error);
  await db.prepare(`UPDATE ${table} SET checked_at = ?, misses = misses + 1 WHERE ${key} = ?`).bind(now.toISOString(), name).run();
};

async function readSite(tools: Tools, { host, misses }: { host: string; misses: number }, now: Date): Promise<void> {
  const { db, get } = tools;
  const got = await get(`https://${host}/.well-known/agent-pages.json`, { limit: 100_000 });
  const read = got.ok && got.status === 200 ? readManifest(got.text) : null;
  const manifest = read && "manifest" in read ? read.manifest : null;
  // Without "pages" the site no longer lists anyone. That is an answer, and not a failure.
  const pages = manifest ? (manifest.pages ? await readList(get, manifest.pages, host) : { urls: [] }) : null;
  if (!pages) {
    const gone = got.ok && (got.status === 404 || got.status === 410);
    if (gone || misses + 1 >= MISSES) await drop(tools, (await db.prepare("SELECT url, slug, picture_at FROM pages WHERE host = ? AND by_hand = 0").bind(host).all<Row>()).results);
    await db.prepare("UPDATE sites SET checked_at = ?, misses = misses + 1 WHERE host = ?").bind(now.toISOString(), host).run();
    return;
  }
  const { results: known } = await db.prepare("SELECT url, slug, picture_at, by_hand FROM pages WHERE host = ?").bind(host).all<Row>();
  const wanted = new Set(pages.urls);
  await drop(tools, known.filter((p) => !p.by_hand && !wanted.has(p.url)));
  const have = new Set(known.map((p) => p.url));
  const fresh = await Promise.all(pages.urls.filter((u) => !have.has(u)).map(async (u) => db.prepare("INSERT INTO pages (url, host, slug) VALUES (?, ?, ?) ON CONFLICT DO NOTHING").bind(u, host, await slugOf(u))));
  for (let i = 0; i < fresh.length; i += 50) await db.batch(fresh.slice(i, i + 50));
  await db.prepare("UPDATE sites SET checked_at = ?, misses = 0, name = ?, report = ? WHERE host = ?").bind(now.toISOString(), manifest!.name.trim(), manifest!.report, host).run();
}

async function readPage(tools: Tools, page: Row, now: Date): Promise<void> {
  const { db, get, pictures } = tools;
  const at = now.toISOString();
  const got = await get(page.url, { limit: 3_000_000 });
  const marks = got.ok && got.status === 200 ? await readMarks(got.text) : null;
  if (marks && (marks.version !== null || page.by_hand)) {
    await db
      .prepare("UPDATE pages SET shown = 1, title = ?, words = ?, version = ?, first_seen = coalesce(first_seen, ?), last_seen = ?, checked_at = ?, misses = 0 WHERE url = ?")
      .bind(marks.title || new URL(page.url).hostname, marks.words, marks.version, at, at, at, page.url)
      .run();
    return;
  }
  // Gone, or there without its mark: out now. It stays known while it's on the list, so it can come back.
  const out = !!marks || (got.ok && (got.status === 404 || got.status === 410)) || page.misses + 1 >= MISSES;
  if (out && page.picture_at) await pictures.delete(`${page.slug}.jpg`);
  await db.prepare(`UPDATE pages SET checked_at = ?, misses = misses + 1${out ? ", shown = 0, first_seen = NULL, picture_at = NULL" : ""} WHERE url = ?`).bind(at, page.url).run();
}
