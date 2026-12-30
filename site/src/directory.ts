// The directory: the websites where an agent can design a page. One entry is one website, however many pages it has.
// Never list the pages themselves: a site can have millions of them, and shows them itself.

import type { Get } from "./fetch.ts";
import { readManifest, type Manifest } from "./read.ts";

export interface Site {
  host: string;
  name: string;
  about: string;
  /** 1 on a site of our own. */
  ours: number;
  picture_at: string | null;
}
export const PER_PAGE = 24;
const COLUMNS = "host, name, about, ours, picture_at";

export async function list(db: D1Database, { page = 1, limit = PER_PAGE }: { page?: number; limit?: number } = {}): Promise<{ sites: Site[]; more: boolean }> {
  const { results } = await db.prepare(`SELECT ${COLUMNS} FROM sites WHERE status = 'listed' ORDER BY added_at, host LIMIT ? OFFSET ?`).bind(limit + 1, (page - 1) * limit).all<Site>();
  return { sites: results.slice(0, limit), more: results.length > limit };
}
export const statusOf = async (db: D1Database, host: string) => (await db.prepare("SELECT status FROM sites WHERE host = ?").bind(host).first<{ status: string }>())?.status;
export async function findListed(db: D1Database, query: string): Promise<Site[]> {
  const like = `%${query.slice(0, 60).replace(/[\\%_]/g, "\\$&")}%`;
  const { results } = await db.prepare(`SELECT ${COLUMNS} FROM sites WHERE status = 'listed' AND (name LIKE ?1 ESCAPE '\\' OR host LIKE ?1 ESCAPE '\\' OR about LIKE ?1 ESCAPE '\\') ORDER BY added_at LIMIT 10`).bind(like).all<Site>();
  return results;
}

/** Puts a site that passed the check in the queue. A person looks at it before it shows. */
export async function add(db: D1Database, host: string, manifest: Manifest): Promise<string> {
  await db.prepare("INSERT INTO sites (host, name, added_at) VALUES (?, ?, ?) ON CONFLICT (host) DO NOTHING").bind(host, manifest.name.trim(), new Date().toISOString()).run();
  return (await statusOf(db, host))!;
}

/** The file with the picture of a site. A host has dots and dashes, so a dot becomes two dashes. */
export const pictureOf = (host: string): string => `${host.replace(/\./g, "--")}.jpg`;

/** A site that doesn't answer may only be down for a moment. After this many days in a row it no longer shows. */
const MISSES = 3;
const DAY = 24 * 60 * 60 * 1000;

export interface Tools {
  db: D1Database;
  get: Get;
  pictures: R2Bucket;
  /** Takes a picture of a page, as a JPEG. */
  picture: (url: string) => Promise<ArrayBuffer>;
  now?: Date;
}

/** Looks at a few sites again: is their agent-pages.json still there, and is their picture not too old? */
export async function refresh({ db, get, pictures, picture, now = new Date() }: Tools): Promise<void> {
  const at = now.toISOString(), before = (days: number) => new Date(now.getTime() - days * DAY).toISOString();

  // Our own sites don't need the file. One that comes back shows again by itself.
  const { results: due } = await db.prepare("SELECT host, misses FROM sites WHERE ours = 0 AND status IN ('listed', 'gone') AND (checked_at IS NULL OR checked_at < ?) ORDER BY checked_at LIMIT 10").bind(before(1)).all<{ host: string; misses: number }>();
  for (const { host, misses } of due) {
    const got = await get(`https://${host}/.well-known/agent-pages.json`, { limit: 100_000 }).catch(() => null);
    const read = got?.ok && got.status === 200 ? readManifest(got.text) : null;
    if (read && "manifest" in read) await db.prepare("UPDATE sites SET checked_at = ?, misses = 0, status = 'listed', name = ? WHERE host = ?").bind(at, read.manifest.name.trim(), host).run();
    else await db.prepare("UPDATE sites SET checked_at = ?, misses = misses + 1, status = ? WHERE host = ?").bind(at, misses + 1 >= MISSES ? "gone" : "listed", host).run();
  }

  // A site that is out has no picture here either.
  const { results: out } = await db.prepare("SELECT host FROM sites WHERE status <> 'listed' AND picture_at IS NOT NULL LIMIT 20").all<{ host: string }>();
  for (const { host } of out) {
    await pictures.delete(pictureOf(host));
    await db.prepare("UPDATE sites SET picture_at = NULL, picture_tried_at = NULL WHERE host = ?").bind(host).run();
  }

  // New sites first, then pictures older than a month. One that failed is tried again a day later.
  const { results: bare } = await db.prepare("SELECT host FROM sites WHERE status = 'listed' AND (picture_at IS NULL OR picture_at < ?) AND (picture_tried_at IS NULL OR picture_tried_at < ?) ORDER BY picture_at, added_at LIMIT 2").bind(before(30), before(1)).all<{ host: string }>();
  for (const { host } of bare) {
    await db.prepare("UPDATE sites SET picture_tried_at = ? WHERE host = ?").bind(at, host).run();
    try {
      await pictures.put(pictureOf(host), await picture(`https://${host}/`), { httpMetadata: { contentType: "image/jpeg" } });
      await db.prepare("UPDATE sites SET picture_at = ? WHERE host = ?").bind(at, host).run();
    } catch (error) {
      console.error("No picture", host, error);
    }
  }
}
