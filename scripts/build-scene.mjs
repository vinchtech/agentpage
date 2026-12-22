// Packages three.js and its addons for 3D scenes: dist/scene/ gets one small script per module (the sandboxed frame has
// no origin, so it cannot load ES modules), and src/scene/modules.ts the names scene code may import, which the
// sanitizer checks against. Runs before tsc. After updating three, commit the new modules.ts.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, relative, resolve } from "node:path";
import { parse } from "acorn";
import esbuild from "esbuild";

const root = process.cwd();
const three = resolve(dirname(createRequire(import.meta.url).resolve("three")), "..");
const version = JSON.parse(readFileSync(join(three, "package.json"), "utf8")).version;
const jsm = join(three, "examples", "jsm");
const out = join(root, "dist", "scene");

const BUILDS = { three: "three.module.js", "three/webgpu": "three.webgpu.js", "three/tsl": "three.tsl.js" };
/** Files the loaders ask for by address, whatever folder the code names. */
const FILES = {
  "draco_decoder.js": join(jsm, "libs/draco/draco_decoder.js"),
  "draco_wasm_wrapper.js": join(jsm, "libs/draco/draco_wasm_wrapper.js"),
  "draco_decoder.wasm": join(jsm, "libs/draco/draco_decoder.wasm"),
  "basis_transcoder.js": join(jsm, "libs/basis/basis_transcoder.js"),
  "basis_transcoder.wasm": join(jsm, "libs/basis/basis_transcoder.wasm"),
  "helvetiker_regular.typeface.json": join(root, "src/scene/fonts/helvetiker_regular.typeface.json"),
  "helvetiker_bold.typeface.json": join(root, "src/scene/fonts/helvetiker_bold.typeface.json"),
};

/** Path of a module file -> the name it is imported by. */
const idOf = (path) => {
  const build = relative(join(three, "build"), path);
  if (!build.startsWith("..")) return Object.keys(BUILDS).find((id) => BUILDS[id] === build) ?? `three/build/${build}`;
  return `three/addons/${relative(jsm, path).replaceAll("\\", "/")}`;
};
const pathOf = (spec, from) => {
  if (spec.startsWith(".")) return resolve(dirname(from), spec);
  if (BUILDS[spec]) return join(three, "build", BUILDS[spec]);
  if (spec.startsWith("three/addons/")) return join(jsm, spec.slice(13));
  return null;
};

const modules = new Map(); // path -> { deps, names, stars, missing, source }
function scan(path) {
  if (modules.has(path)) return;
  const source = readFileSync(path, "utf8");
  const mod = { deps: new Set(), names: new Set(), stars: [], missing: null };
  modules.set(path, mod);
  const dep = (spec, optional) => {
    const to = pathOf(spec, path);
    if (to && existsSync(to)) {
      mod.deps.add(to);
      return to;
    }
    if (!optional) mod.missing = spec;
    return null;
  };
  const ast = parse(source, { ecmaVersion: "latest", sourceType: "module" });
  for (const node of ast.body) {
    if (node.source) {
      const to = dep(node.source.value, false);
      if (node.type === "ExportAllDeclaration") {
        if (node.exported) mod.names.add(node.exported.name);
        else if (to) mod.stars.push(to);
      }
    }
    if (node.type === "ExportDefaultDeclaration") mod.names.add("default");
    if (node.type === "ExportNamedDeclaration") {
      for (const s of node.specifiers) mod.names.add(s.exported.name ?? s.exported.value);
      const d = node.declaration;
      if (d?.id) mod.names.add(d.id.name);
      for (const v of d?.declarations ?? []) mod.names.add(v.id.name);
    }
  }
  for (const m of source.matchAll(/\bimport\(\s*['"]([^'"]+)['"]\s*\)/g)) dep(m[1], true);
  for (const d of mod.deps) scan(d);
}

const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
// Decoders are files, not modules. Addons.js is every addon at once.
const addonFiles = walk(jsm).filter((f) => f.endsWith(".js") && !/\/libs\/(draco|basis)\//.test(f) && !f.endsWith("/Addons.js"));
for (const file of Object.values(BUILDS)) scan(join(three, "build", file));
for (const file of addonFiles) scan(file);
// Its engines come from a CDN while it runs, which a scene cannot reach.
for (const [path, mod] of modules) if (/\/physics\//.test(path)) mod.missing ??= "a physics engine from a CDN";

// As scripts they cannot await while they load.
const compiled = new Map();
await Promise.all(
  [...modules].map(async ([path, mod]) => {
    const options = { format: "cjs", minify: true, target: "es2022", legalComments: "none", define: { "import.meta.url": '"https://three.invalid/"' }, logLevel: "silent" };
    try {
      compiled.set(path, (await esbuild.transform(readFileSync(path, "utf8"), options)).code);
    } catch (err) {
      if (!String(err).includes("Top-level await")) throw err;
      mod.missing ??= "await at the top level";
    }
  }),
);

/** What a module needs that is not in the package (a CDN address, another package), or null when it can be used. */
const lacks = (path, seen = new Set()) => {
  if (seen.has(path)) return null;
  seen.add(path);
  const mod = modules.get(path);
  if (mod.missing) return mod.missing;
  for (const d of mod.deps) {
    const found = lacks(d, seen);
    if (found) return found;
  }
  return null;
};
const namesOf = (path, seen = new Set()) => {
  if (seen.has(path)) return new Set();
  seen.add(path);
  const mod = modules.get(path);
  const names = new Set(mod.names);
  for (const s of mod.stars) for (const n of namesOf(s, seen)) if (n !== "default") names.add(n);
  return names;
};

rmSync(out, { recursive: true, force: true });
const fileFor = (id) => join(out, "m", `${id.replace(/\.js$/, "")}.js`);
const names = {};
const left = [];
let bytes = 0;
const write = (path, text) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
  bytes += Buffer.byteLength(text);
};

for (const [path, mod] of modules) {
    const id = idOf(path);
    const missing = lacks(path);
    if (missing) {
      left.push(`${id} (needs ${missing})`);
      continue;
    }
    const deps = [...mod.deps].map(idOf);
    // `require` is given the name as written; the loader looks it up by the name it is imported by.
    const written = {};
    for (const m of readFileSync(path, "utf8").matchAll(/(?:from\s*|import\s*\(?\s*)['"]([^'"\n]+)['"]/g)) {
      const to = pathOf(m[1], path);
      if (to && mod.deps.has(to) && idOf(to) !== m[1]) written[m[1]] = idOf(to);
    }
    write(fileFor(id), `__scene.define(${JSON.stringify(id)},${JSON.stringify(deps)},${JSON.stringify(written)},function(require,module,exports){${compiled.get(path)}});\n`);
    if (!id.startsWith("three/build/")) names[id] = [...namesOf(path)].sort().join(" ");
}

for (const [name, path] of Object.entries(FILES)) {
  const text = /\.(js|json)$/.test(name);
  const data = readFileSync(path);
  const type = name.endsWith(".wasm") ? "application/wasm" : name.endsWith(".json") ? "application/json" : "text/javascript";
  write(join(out, "f", `${name}.js`), `__scene.file(${JSON.stringify(name)},${JSON.stringify(type)},${JSON.stringify(text ? data.toString("utf8") : data.toString("base64"))},${!text});\n`);
}

for (const name of ["frame", "inner"]) {
  await esbuild.build({ entryPoints: [`src/scene/frame/${name}.ts`], outfile: join(out, `${name}.js`), bundle: true, minify: true, format: "iife", target: ["es2022"], platform: "browser" });
}
write(join(out, "frame.html"), readFileSync("src/scene/frame/frame.html", "utf8"));
write(join(out, "LICENSE.txt"), `three.js ${version}\n${readFileSync(join(three, "LICENSE"), "utf8")}\nHelvetiker typeface: see original_font_information in f/helvetiker_*.typeface.json.js\n`);

const sorted = Object.fromEntries(Object.entries(names).sort(([a], [b]) => (a < b ? -1 : 1)));
const generated = `// Generated by scripts/build-scene.mjs from three ${version}. Do not edit.
export const THREE_VERSION = ${JSON.stringify(version)};
/** Every module scene code may import, with the names it exports. */
export const SCENE_MODULES: Readonly<Record<string, string>> = ${JSON.stringify(sorted, null, 1)};
/** Decoders and fonts that come along: any address ending in one of these names works. */
export const SCENE_FILES: readonly string[] = ${JSON.stringify(Object.keys(FILES))};
`;
const target = join(root, "src/scene/modules.ts");
if (!existsSync(target) || readFileSync(target, "utf8") !== generated) writeFileSync(target, generated);
console.log(`built dist/scene: three ${version}, ${Object.keys(sorted).length} modules, ${(bytes / 1048576).toFixed(1)} MB`);
if (left.length) console.log(`left out: ${left.sort().join(", ")}`);
