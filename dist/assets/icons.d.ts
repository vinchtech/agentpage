import type { IconUse } from "../sanitize/html.js";
export interface CuratedIconSet {
    readonly prefix: string;
    readonly name: string;
    readonly license: string;
    readonly chunks: number;
    readonly style: string;
}
export declare const CURATED_ICON_SETS: readonly CuratedIconSet[];
export declare const CURATED_ICON_PREFIXES: ReadonlySet<string>;
/** FNV-1a 32-bit hash used to split Iconify sets into deterministic small chunks. */
export declare function hashIconName(s: string): number;
export declare function iconChunkOf(name: string, chunkCount: number): number;
export declare function isValidIconName(name: string): boolean;
/** Reject any SVG icon body containing active elements, handlers, hrefs, external URLs, or a \\ that could hide one. */
export declare function isSafeIconBody(body: string): boolean;
export type IconChunkEntry = readonly [body: string] | readonly [body: string, width: number, height: number];
/** Render a validated icon chunk entry as a safe inline `<svg>` string, sized by `size` (default 1em). */
export declare function renderSvgIcon(icon: Pick<IconUse, "set" | "name" | "label" | "classes" | "size">, entry: IconChunkEntry, defaultWidth?: number, defaultHeight?: number): string;
/** Icons keyed "set:name", ready for `renderSvgIcon`. */
export type IconMap = ReadonlyMap<string, IconChunkEntry>;
/**
 * `icons.hasIcon` for a page spec, from the names `copyAssets` wrote (`iconNamesOut`, or `--icon-names` on the command
 * line), so a page with an unknown icon is refused with a reason.
 */
export declare function createIconCheck(names: Readonly<Record<string, string>>): (set: string, name: string) => boolean;
/**
 * Loads the icons a page uses from the chunks `copyAssets` built (`/icons/<set>/<chunk>.json`), before it renders.
 * `fetchAsset` gets such a path (on Cloudflare Workers: `(path) => env.ASSETS.fetch(new Request(origin + path))`).
 * Give the result to `renderPage` as `loadIcons`. Chunks stay in memory; a chunk that failed to load is tried again for the next page. Unknown icons are left out.
 */
export declare function createIconLoader<TEnv = void>(fetchAsset: (path: string, env: TEnv) => Promise<{
    ok: boolean;
    json(): Promise<unknown>;
} | null | undefined>, options?: {
    maxChunks?: number;
    onError?: (err: unknown, path: string) => void;
}): (refs: readonly Pick<IconUse, "set" | "name">[], env: TEnv) => Promise<IconMap>;
//# sourceMappingURL=icons.d.ts.map