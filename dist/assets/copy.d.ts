import { type BehaviourBundle } from "../behaviours/manifest.js";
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
    builtIconSets: Record<string, {
        icons: number;
        chunks: number;
        skipped: number;
    }>;
    iconNamesPath?: string;
    missing: string[];
}
export declare function copyAssets(opts: CopyAssetsOptions): CopyAssetsResult;
//# sourceMappingURL=copy.d.ts.map