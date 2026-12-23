import { readFileSync } from "node:fs";
import { build } from "esbuild";
import { describe, expect, it } from "vitest";

const { exports } = JSON.parse(readFileSync("package.json", "utf8")) as { exports: Record<string, { import?: string } | string> };
const modules = Object.entries(exports).flatMap(([name, to]) => (typeof to === "object" && to.import?.endsWith(".js") ? [[name, to.import.replace("./dist/", "./src/").replace(/\.js$/, ".ts")] as const] : []));

describe("without Node (Cloudflare Workers, browsers)", () => {
  it.each(modules)("%s needs nothing from Node", async (_name, file) => {
    // "neutral" fails on any import of a Node module.
    const { errors } = await build({ entryPoints: [file], bundle: true, write: false, platform: "neutral", mainFields: ["module", "main"], format: "esm", logLevel: "silent" });
    expect(errors).toEqual([]);
  });
});
