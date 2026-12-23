// Programmatic asset copier used by the `pagebyagent copy-assets` CLI and consumer build scripts.
import { BEHAVIOUR_BUNDLES, type BehaviourBundle } from "../behaviours/manifest.js";
import { CURATED_FONTS, lookupCuratedFont, buildFontFaceCss, type CuratedFont } from "./fonts.js";
import { CURATED_ICON_SETS, iconChunkOf, isSafeIconBody, isValidIconName } from "./icons.js";

export interface CopyAssetsOptions {
  /** Output public directory (receives `js/`, `fonts/`, `css/`, `icons/`). */
  out: string;
  /** Behaviour bundles to copy: `"all"` or list of bundle names. */
  behaviours?: "all" | readonly BehaviourBundle[];
  /** Copy what 3D scenes need (`scenes` in the page spec) to `js/`: the scene runtime, and three.js with its addons in `js/scene/`. */
  three?: boolean;
  /** Curated fonts to copy from `@fontsource*`: `"all"` or list of family/slug names. */
  fonts?: "all" | readonly string[];
  /** Iconify sets to chunk from `@iconify-json/<set>`. */
  icons?: readonly string[];
  /** Directory containing installed `@fontsource*` and `@iconify-json/*` packages (default: `<cwd>/node_modules`). */
  nodeModulesDir?: string;
  /** Base URL prefix for generated `@font-face` rules (default: `"/fonts"`). */
  fontBasePath?: string;
  /**
   * Also write every built icon name, per set, as JSON `{ "<set>": "name name …" }` to this file, so a
   * server can refuse an unknown icon (`icons.hasIcon`) without fetching a chunk.
   */
  iconNamesOut?: string;
}

export interface CopyAssetsResult {
  copiedBundles: string[];
  /** Files in `js/scene/`, when asked for. */
  copiedSceneFiles: number;
  copiedFonts: number;
  fontCssPath?: string;
  builtIconSets: Record<string, { icons: number; chunks: number; skipped: number }>;
  iconNamesPath?: string;
  missing: string[];
}

/**
 * Node's own modules, asked for only when files are copied. An import would stop `pagebyagent/assets` from loading on
 * Cloudflare Workers and in browsers, where its fonts and icons are used too.
 */
function node() {
  const load = globalThis.process?.getBuiltinModule;
  if (!load) throw new Error("copyAssets needs Node 20.16, 22.3 or newer. Run it in your build, not in your app.");
  return { ...load("node:fs"), ...load("node:path"), fileURLToPath: load("node:url").fileURLToPath };
}

function defaultBundlesDir(): string {
  const { dirname, existsSync, fileURLToPath, resolve } = node();
  const here = dirname(fileURLToPath(import.meta.url));
  // Works from both dist/assets/ and src/assets/
  const fromDist = resolve(here, "..", "bundles");
  if (existsSync(fromDist)) return fromDist;
  return resolve(here, "..", "..", "dist", "bundles");
}

/** Leaves an unchanged file alone, so a dev server watching the folder does not lose it mid-copy. */
function writeIfChanged(path: string, content: string | Buffer): void {
  const { existsSync, readFileSync, writeFileSync } = node();
  const next = typeof content === "string" ? Buffer.from(content) : content;
  if (existsSync(path) && readFileSync(path).equals(next)) return;
  writeFileSync(path, next);
}

export function copyAssets(opts: CopyAssetsOptions): CopyAssetsResult {
  const { dirname, existsSync, join, mkdirSync, readdirSync, readFileSync, relative, resolve, rmSync } = node();
  const out = resolve(opts.out);
  const nodeModules = resolve(opts.nodeModulesDir ?? join(process.cwd(), "node_modules"));
  const result: CopyAssetsResult = {
    copiedBundles: [],
    copiedSceneFiles: 0,
    copiedFonts: 0,
    builtIconSets: {},
    missing: [],
  };

  // 1. Copy pre-built browser behaviour IIFE bundles.
  if (opts.behaviours) {
    const wanted = opts.behaviours === "all" ? BEHAVIOUR_BUNDLES : opts.behaviours;
    const bundlesDir = defaultBundlesDir();
    const jsOut = join(out, "js");
    mkdirSync(jsOut, { recursive: true });
    for (const bundle of wanted) {
      const file = `agentpage-${bundle}.js`;
      const src = join(bundlesDir, file);
      if (!existsSync(src)) {
        result.missing.push(src);
        continue;
      }
      writeIfChanged(join(jsOut, file), readFileSync(src));
      result.copiedBundles.push(file);
    }
  }

  if (opts.three) {
    const dist = resolve(defaultBundlesDir(), "..");
    const from = join(dist, "scene");
    const to = join(out, "js", "scene");
    const runtime = join(dist, "bundles", "agentpage-scene.js");
    if (!existsSync(join(from, "frame.html")) || !existsSync(runtime)) result.missing.push(from);
    else {
      mkdirSync(to, { recursive: true });
      writeIfChanged(join(out, "js", "agentpage-scene.js"), readFileSync(runtime));
      result.copiedBundles.push("agentpage-scene.js");
      const files = (readdirSync(from, { recursive: true, withFileTypes: true })).filter((e) => e.isFile()).map((e) => relative(from, join(e.parentPath, e.name)));
      for (const file of files) {
        mkdirSync(dirname(join(to, file)), { recursive: true });
        writeIfChanged(join(to, file), readFileSync(join(from, file)));
      }
      result.copiedSceneFiles = files.length;
      // Modules an older three.js had.
      const current = new Set(files);
      for (const e of readdirSync(to, { recursive: true, withFileTypes: true })) {
        const file = relative(to, join(e.parentPath, e.name));
        if (e.isFile() && /^(?:m|f)[\\/]/.test(file) && !current.has(file)) rmSync(join(to, file));
      }
    }
  }

  // 2. Copy curated @fontsource* woff2 files + generate CSS.
  if (opts.fonts) {
    const selectedFonts: CuratedFont[] =
      opts.fonts === "all"
        ? [...CURATED_FONTS]
        : opts.fonts
            .map((name) => {
              const found = lookupCuratedFont(name);
              if (!found) result.missing.push(`font:${name}`);
              return found;
            })
            .filter((f): f is CuratedFont => f !== null);

    const fontsOut = join(out, "fonts");
    mkdirSync(fontsOut, { recursive: true });
    const copiedFamilies: string[] = [];

    for (const font of selectedFonts) {
      let ok = true;
      for (const face of font.faces) {
        const src = join(nodeModules, font.pkg, "files", face.file);
        if (!existsSync(src)) {
          result.missing.push(src);
          ok = false;
          continue;
        }
        writeIfChanged(join(fontsOut, face.file), readFileSync(src));
        result.copiedFonts++;
      }
      if (ok) copiedFamilies.push(font.family);
    }

    if (copiedFamilies.length > 0) {
      const cssOut = join(out, "css");
      mkdirSync(cssOut, { recursive: true });
      const cssPath = join(cssOut, "agentpage-fonts.css");
      const css = `/* Generated by pagebyagent copy-assets. Do not edit. */\n${buildFontFaceCss(copiedFamilies, { basePath: opts.fontBasePath })}\n`;
      writeIfChanged(cssPath, css);
      result.fontCssPath = cssPath;
    }
  }

  // 3. Build safety-filtered hashed Iconify chunks.
  if (opts.icons && opts.icons.length > 0) {
    const iconsOut = join(out, "icons");
    const iconNames: Record<string, string> = {};
    mkdirSync(iconsOut, { recursive: true });
    for (const prefix of opts.icons) {
      const setDef = CURATED_ICON_SETS.find((s) => s.prefix === prefix);
      if (!setDef) {
        result.missing.push(`icon-set:${prefix}`);
        continue;
      }
      const iconsJsonPath = join(nodeModules, "@iconify-json", prefix, "icons.json");
      if (!existsSync(iconsJsonPath)) {
        result.missing.push(iconsJsonPath);
        continue;
      }
      const j = JSON.parse(readFileSync(iconsJsonPath, "utf8")) as {
        width?: number;
        height?: number;
        icons: Record<string, { body: string; width?: number; height?: number }>;
        aliases?: Record<string, { parent: string; rotate?: number; hFlip?: boolean; vFlip?: boolean; width?: number; height?: number }>;
      };
      const W = j.width ?? 16;
      const H = j.height ?? 16;
      const icons: Record<string, [string] | [string, number, number]> = {};
      let skipped = 0;

      const add = (name: string, icon: { body: string; width?: number; height?: number }) => {
        if (!isValidIconName(name) || !isSafeIconBody(icon.body)) {
          skipped++;
          return;
        }
        const w = icon.width ?? W;
        const h = icon.height ?? H;
        icons[name] = w === W && h === H ? [icon.body] : [icon.body, w, h];
      };

      for (const [name, icon] of Object.entries(j.icons)) add(name, icon);
      for (const [name, alias] of Object.entries(j.aliases ?? {})) {
        const parent = j.icons[alias.parent];
        if (parent && !alias.rotate && !alias.hFlip && !alias.vFlip && !icons[name]) {
          add(name, {
            ...parent,
            ...(alias.width ? { width: alias.width } : {}),
            ...(alias.height ? { height: alias.height } : {}),
          });
        }
      }

      const chunks = Array.from({ length: setDef.chunks }, () => ({ w: W, h: H, icons: {} as Record<string, unknown> }));
      for (const [name, val] of Object.entries(icons)) {
        chunks[iconChunkOf(name, setDef.chunks)]!.icons[name] = val;
      }

      const setDir = join(iconsOut, prefix);
      mkdirSync(setDir, { recursive: true });
      // Files an older build left, when a set had more chunks.
      for (const file of readdirSync(setDir)) {
        const chunk = /^(\d+)\.json$/.exec(file);
        if (!chunk || Number(chunk[1]) >= setDef.chunks) rmSync(join(setDir, file), { recursive: true, force: true });
      }
      chunks.forEach((chunk, i) => {
        writeIfChanged(join(setDir, `${i}.json`), JSON.stringify(chunk));
      });
      result.builtIconSets[prefix] = { icons: Object.keys(icons).length, chunks: setDef.chunks, skipped };
      iconNames[prefix] = Object.keys(icons).sort().join(" ");
    }
    if (opts.iconNamesOut) {
      const namesPath = resolve(opts.iconNamesOut);
      mkdirSync(dirname(namesPath), { recursive: true });
      writeIfChanged(namesPath, JSON.stringify(iconNames));
      result.iconNamesPath = namesPath;
    }
  }

  return result;
}
