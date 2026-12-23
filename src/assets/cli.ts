#!/usr/bin/env node
// CLI: pagebyagent copy-assets --out=<dir> [--behaviours=all|core,media] [--three] [--fonts=all|inter,dm-sans] [--icons=all|lucide,tabler] [--icon-names=<file.json>] [--font-base-path=/fonts] [--node-modules=<dir>]
import { BEHAVIOUR_BUNDLES, type BehaviourBundle } from "../behaviours/manifest.js";
import { copyAssets } from "./copy.js";
import { CURATED_ICON_SETS } from "./icons.js";

function parseArgs(argv: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const arg of argv) {
    if (!arg.startsWith("--")) continue;
    const eq = arg.indexOf("=");
    if (eq >= 0) out[arg.slice(2, eq)] = arg.slice(eq + 1);
    else out[arg.slice(2)] = "true";
  }
  return out;
}

const [command, ...rest] = process.argv.slice(2);
if (command !== "copy-assets") {
  console.error("Usage: pagebyagent copy-assets --out=<dir> [--behaviours=all|core,media,motion,showcase] [--three] [--fonts=all|inter,dm-sans] [--icons=all|lucide,tabler] [--icon-names=<file.json>] [--font-base-path=/fonts] [--node-modules=<dir>]");
  process.exit(1);
}

const flags = parseArgs(rest);
const outDir = flags.out;
if (!outDir) {
  console.error("Missing required flag: --out=<dir>");
  process.exit(1);
}

const parseBehaviours = (raw?: string): "all" | BehaviourBundle[] | undefined => {
  if (!raw) return undefined;
  if (raw === "all") return "all";
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter((s): s is BehaviourBundle => (BEHAVIOUR_BUNDLES as readonly string[]).includes(s));
};

const parseList = (raw?: string): string[] | undefined =>
  raw ? raw.split(",").map((s) => s.trim()).filter(Boolean) : undefined;

const result = copyAssets({
  out: outDir,
  behaviours: parseBehaviours(flags.behaviours),
  three: flags.three !== undefined && flags.three !== "false",
  fonts: flags.fonts === "all" ? "all" : parseList(flags.fonts),
  icons: flags.icons === "all" ? CURATED_ICON_SETS.map((s) => s.prefix) : parseList(flags.icons),
  nodeModulesDir: flags["node-modules"],
  fontBasePath: flags["font-base-path"],
  iconNamesOut: flags["icon-names"],
});

if (result.copiedBundles.length) console.log(`copied bundles: ${result.copiedBundles.join(", ")}`);
if (result.copiedSceneFiles) console.log(`copied three.js for 3D scenes: ${result.copiedSceneFiles} files -> js/scene/`);
if (result.copiedFonts) console.log(`copied ${result.copiedFonts} font file(s) -> ${result.fontCssPath ?? ""}`);
for (const [set, info] of Object.entries(result.builtIconSets)) {
  console.log(`built icon set ${set}: ${info.icons} icons in ${info.chunks} chunks (skipped ${info.skipped})`);
}
if (result.missing.length) {
  console.error(`missing assets:\n- ${result.missing.join("\n- ")}`);
  process.exit(1);
}
