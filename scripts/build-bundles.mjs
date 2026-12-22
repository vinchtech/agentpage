// Builds 5 lean, self-registering browser IIFE bundles into dist/bundles/.
// Zero Node, css-tree, or zod dependencies are pulled into any browser bundle.
import { mkdirSync, statSync } from "node:fs";
import { join } from "node:path";
import esbuild from "esbuild";

const outDir = join(process.cwd(), "dist", "bundles");
mkdirSync(outDir, { recursive: true });

const bundles = [
  { name: "agentpage-core.js", entry: "src/behaviours/entries/core-entry.ts" },
  { name: "agentpage-media.js", entry: "src/behaviours/entries/media-entry.ts" },
  { name: "agentpage-motion.js", entry: "src/behaviours/entries/motion-entry.ts" },
  { name: "agentpage-showcase.js", entry: "src/behaviours/entries/showcase-entry.ts" },
  { name: "agentpage-scene.js", entry: "src/behaviours/entries/scene-entry.ts" },
];

for (const b of bundles) {
  const outfile = join(outDir, b.name);
  const res = await esbuild.build({
    entryPoints: [b.entry],
    outfile,
    bundle: true,
    minify: true,
    sourcemap: false,
    format: "iife",
    target: ["es2020"],
    platform: "browser",
    metafile: true,
  });

  // Guard: never let heavy server dependencies slip into client bundles.
  const inputs = Object.keys(res.metafile.inputs);
  const forbidden = inputs.filter((p) => p.includes("css-tree") || p.includes("/zod/") || p.includes("/acorn/") || p.includes("/three/") || p.includes("node:"));
  if (forbidden.length > 0) {
    throw new Error(`Bundle ${b.name} unexpectedly pulled in forbidden deps: ${forbidden.join(", ")}`);
  }

  const bytes = statSync(outfile).size;
  console.log(`built dist/bundles/${b.name}: ${(bytes / 1024).toFixed(1)} KB (${bytes} B)`);
}
