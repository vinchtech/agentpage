// Who may be in the directory. A new site waits here until a person has looked at it.
//
//   pnpm directory                     the sites that wait, and the ones that are listed
//   pnpm directory approve <site>      its pages may show; they appear within an hour or so
//   pnpm directory refuse <site>       it stays out, also when it is added again; pages it had go within the hour
//   pnpm directory ours <site> <name> <report> <file>   a site of our own, with the addresses in the file, one on each line
//   pnpm directory remove <address>    one page that we put in goes
//
// Add --local to use the database of `pnpm dev`.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { slugOf } from "../src/directory.ts";

const args = process.argv.slice(2);
const local = args.includes("--local");
const [action = "list", host = ""] = args.filter((a) => a !== "--local");
const NAME = "madebyagent";
// As in cloudflare.config.ts.
const LOCAL = "00000000-0000-4000-8000-000000000000";

const cf = (...command: string[]) => JSON.parse(execFileSync("cf", command, { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"], cwd: `${import.meta.dirname}/..` })) as unknown;
const id = () => {
  if (local) return LOCAL;
  const found = (cf("d1", "list", "--name", NAME) as { name: string; uuid: string }[]).find((d) => d.name === NAME);
  if (!found) throw new Error("The database doesn't exist yet. Deploy the site first.");
  return found.uuid;
};
const run = (sql: string, params: string[] = []) => {
  const [result] = cf("d1", "raw", id(), "--sql", sql, ...params.flatMap((p) => ["--params", p]), ...(local ? ["--local"] : [])) as { results: { columns: string[]; rows: (string | number | null)[][] } }[];
  return result!.results.rows;
};

if (action === "approve" || action === "refuse") {
  if (!/^[a-z0-9.-]+$/.test(host)) throw new Error(`Name the site: pnpm directory ${action} shops.example`);
  const rows = run(`UPDATE sites SET status = ?, checked_at = NULL WHERE host = ? RETURNING host`, [action === "approve" ? "listed" : "refused", host]);
  console.log(rows.length ? `${host}: ${action === "approve" ? "listed. Its pages appear after the next look, within an hour or so." : "refused. Its pages go within the hour."}` : `${host} was never added.`);
  process.exitCode = rows.length ? 0 : 1;
} else if (action === "ours") {
  const [, , name, report, file] = args.filter((a) => a !== "--local");
  if (!/^[a-z0-9.-]+$/.test(host) || !name?.trim() || !report?.startsWith("https://") || !file) throw new Error('Use: pnpm directory ours games.example "Example Games" https://games.example/report pages.txt');
  const urls = [...new Set(readFileSync(file, "utf8").split("\n").map((line) => line.trim()).filter(Boolean).map((line) => new URL(line).href))];
  const wrong = urls.filter((url) => new URL(url).protocol !== "https:" || new URL(url).hostname !== host);
  if (!urls.length || wrong.length) throw new Error(urls.length ? `Not on https://${host}: ${wrong.join(", ")}` : "The file has no addresses.");
  run("INSERT INTO sites (host, name, status, report, added_at, ours) VALUES (?, ?, 'listed', ?, ?, 1) ON CONFLICT (host) DO UPDATE SET name = excluded.name, status = 'listed', report = excluded.report, ours = 1, checked_at = NULL", [host, name.trim(), report, new Date().toISOString()]);
  const rows = await Promise.all(urls.map(async (url) => ({ url, slug: await slugOf(url) })));
  run("INSERT INTO pages (url, host, slug, by_hand) SELECT value ->> 'url', ?, value ->> 'slug', 1 FROM json_each(?) WHERE true ON CONFLICT (url) DO UPDATE SET by_hand = 1, checked_at = NULL", [host, JSON.stringify(rows)]);
  console.log(`${host}: ${urls.length} pages of our own. They appear within the hour.`);
} else if (action === "remove") {
  const rows = run("DELETE FROM pages WHERE url = ? RETURNING url", [new URL(host).href]);
  console.log(rows.length ? `${host}: gone. A page on its site's own list comes back the next day.` : `${host} isn't in the directory.`);
  process.exitCode = rows.length ? 0 : 1;
} else if (action === "list") {
  const rows = run("SELECT s.status, s.host, s.name, s.added_at, (SELECT count(*) FROM pages p WHERE p.host = s.host AND p.shown = 1) FROM sites s ORDER BY s.status = 'waiting' DESC, s.added_at DESC LIMIT 200");
  if (!rows.length) console.log("No sites yet.");
  for (const [status, site, name, at, pages] of rows) console.log(`${String(status).padEnd(8)} ${site}  “${name}”, added ${String(at).slice(0, 10)}, ${pages} pages shown  https://madebyagent.page/check/${site}`);
} else throw new Error(`Unknown: ${action}. Use approve, refuse, ours or remove.`);
