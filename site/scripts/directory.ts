// Who may be in the directory. A new site waits here until a person has looked at it.
//
//   pnpm directory                     the sites that wait, and the ones that are listed
//   pnpm directory approve <site>      its pages may show; they appear within an hour or so
//   pnpm directory refuse <site>       it stays out, also when it is added again; pages it had go within the hour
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
  const rows = run(`UPDATE sites SET status = ?, checked_at = NULL WHERE host = ? RETURNING host`, [action === "approve" ? "listed" : "refused", host]);
  console.log(rows.length ? `${host}: ${action === "approve" ? "listed. Its pages appear after the next look, within an hour or so." : "refused. Its pages go within the hour."}` : `${host} was never added.`);
  process.exitCode = rows.length ? 0 : 1;
} else if (action === "list") {
  const rows = run("SELECT s.status, s.host, s.name, s.added_at, (SELECT count(*) FROM pages p WHERE p.host = s.host AND p.shown = 1) FROM sites s ORDER BY s.status = 'waiting' DESC, s.added_at DESC LIMIT 200");
  if (!rows.length) console.log("No sites yet.");
  for (const [status, site, name, at, pages] of rows) console.log(`${String(status).padEnd(8)} ${site}  “${name}”, added ${String(at).slice(0, 10)}, ${pages} pages shown  https://madebyagent.page/check/${site}`);
} else throw new Error(`Unknown: ${action}. Use approve or refuse.`);
