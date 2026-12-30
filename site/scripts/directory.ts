// Who may be in the directory. A new site waits here until a person has looked at it.
//
//   pnpm directory                     the sites that wait, and the ones that are listed
//   pnpm directory approve <site> <about>   it shows, with one line about it, and gets its picture within minutes
//   pnpm directory refuse <site>       it stays out, also when it is added again
//   pnpm directory ours <site> <name> <about>   a site of our own, with one line about it
//
// Add --local to use the database of `pnpm dev`.

import { execFileSync } from "node:child_process";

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
  const rows = run("UPDATE sites SET status = ?, about = coalesce(nullif(?, ''), about), misses = 0, checked_at = NULL WHERE host = ? RETURNING host", [action === "approve" ? "listed" : "refused", args.filter((a) => a !== "--local")[2] ?? "", host]);
  console.log(rows.length ? `${host}: ${action === "approve" ? "listed." : "refused."}` : `${host} was never added.`);
  process.exitCode = rows.length ? 0 : 1;
} else if (action === "ours") {
  const [, , name, about] = args.filter((a) => a !== "--local");
  if (!/^[a-z0-9.-]+$/.test(host) || !name?.trim() || !about?.trim()) throw new Error('Use: pnpm directory ours games.example "Example Games" "One line about it."');
  run("INSERT INTO sites (host, name, about, status, added_at, ours) VALUES (?, ?, ?, 'listed', ?, 1) ON CONFLICT (host) DO UPDATE SET name = excluded.name, about = excluded.about, status = 'listed', ours = 1", [host, name.trim(), about.trim(), new Date().toISOString()]);
  console.log(`${host}: listed as one of ours.`);
} else if (action === "list") {
  const rows = run("SELECT status, host, name, added_at FROM sites ORDER BY status = 'waiting' DESC, added_at DESC LIMIT 200");
  if (!rows.length) console.log("No sites yet.");
  for (const [status, site, name, at] of rows) console.log(`${String(status).padEnd(8)} ${site}  “${name}”, added ${String(at).slice(0, 10)}  https://madebyagent.page/check/${site}`);
} else throw new Error(`Unknown: ${action}. Use approve, refuse or ours.`);
