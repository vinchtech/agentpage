// Runs the example pages of every site, or of the ones you name, through the real check and renderer (`pnpm build` first).
// Writes pages/<site>/built.js, which the film loads.
import { writeFileSync } from "node:fs";
import { SITES, build } from "./spec.mjs";

const only = process.argv.slice(2);
for (const site of only.length ? only : SITES) {
  const { problems, ...built } = await build(site);
  for (const p of problems) console.log(`${p.bad ? "REFUSED" : "warning"} ${site}/${p.page} ${p.code} line ${p.line}: ${p.message}`);
  if (problems.some((p) => p.bad)) { process.exitCode = 1; continue; }
  writeFileSync(new URL(`pages/${site}/built.js`, import.meta.url), `// Made by pages.mjs. Do not edit.\nexport default ${JSON.stringify(built, null, 1)};\n`);
  console.log(`${site}: ${Object.keys(built.pages).length} pages pass`);
}
