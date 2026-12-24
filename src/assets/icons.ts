// Curated Iconify icon sets, FNV-1a chunk hashing, safety validation, and inline SVG rendering.
import type { IconUse } from "../sanitize/html.js";

export interface CuratedIconSet {
  readonly prefix: string;
  readonly name: string;
  readonly license: string;
  readonly chunks: number;
  readonly style: string;
}

export const CURATED_ICON_SETS: readonly CuratedIconSet[] = [
  { prefix: "lucide", name: "Lucide", license: "ISC", chunks: 8, style: "Outline, 24 px grid, 2 px stroke. Example: lucide:camera, lucide:arrow-right" },
  { prefix: "tabler", name: "Tabler Icons", license: "MIT", chunks: 24, style: "Outline (tabler:camera) and filled (tabler:camera-filled), 24 px grid" },
  { prefix: "ph", name: "Phosphor", license: "MIT", chunks: 40, style: "Six weights as suffix: ph:camera (regular), ph:camera-thin, -light, -bold, -fill, -duotone" },
  { prefix: "heroicons", name: "Heroicons", license: "MIT", chunks: 6, style: "Outline (heroicons:camera), solid (heroicons:camera-solid), mini 20 px (-20-solid), micro 16 px (-16-solid)" },
  { prefix: "ri", name: "Remix Icon", license: "Apache-2.0", chunks: 16, style: "Line and fill as suffix: ri:camera-line, ri:camera-fill" },
  { prefix: "material-symbols", name: "Material Symbols", license: "Apache-2.0", chunks: 64, style: "Google's icons: material-symbols:photo-camera (filled), -outline, -rounded, -sharp" },
  { prefix: "bi", name: "Bootstrap Icons", license: "MIT", chunks: 8, style: "16 px grid, outline and -fill: bi:camera, bi:camera-fill" },
  { prefix: "simple-icons", name: "Simple Icons", license: "CC0-1.0", chunks: 40, style: "Brand logos in one colour: simple-icons:instagram, simple-icons:linkedin. Logos stay their owners' trademarks: use them only to link to that brand" },
] as const;

export const CURATED_ICON_PREFIXES: ReadonlySet<string> = new Set(CURATED_ICON_SETS.map((s) => s.prefix));

/** FNV-1a 32-bit hash used to split Iconify sets into deterministic small chunks. */
export function hashIconName(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

export function iconChunkOf(name: string, chunkCount: number): number {
  return hashIconName(name) % chunkCount;
}

const UNSAFE_ICON_BODY_RE = /<\s*(script|foreignObject|image|use|iframe|style|a)\b|\son\w+\s*=|(?:xlink:)?href\s*=|javascript:|url\(\s*['"]?(?!#)|\\/i;
const VALID_ICON_NAME_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isValidIconName(name: string): boolean {
  return VALID_ICON_NAME_RE.test(name);
}

/** Reject any SVG icon body containing active elements, handlers, hrefs, external URLs, or a \\ that could hide one. */
export function isSafeIconBody(body: string): boolean {
  return typeof body === "string" && body.length > 0 && !UNSAFE_ICON_BODY_RE.test(body);
}

export type IconChunkEntry = readonly [body: string] | readonly [body: string, width: number, height: number];

const escAttr = (s: string): string => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Render a validated icon chunk entry as a safe inline `<svg>` string, sized by `size` (default 1em). */
export function renderSvgIcon(
  icon: Pick<IconUse, "set" | "name" | "label" | "classes" | "size">,
  entry: IconChunkEntry,
  defaultWidth = 24,
  defaultHeight = 24,
): string {
  const [body, w = defaultWidth, h = defaultHeight] = entry;
  if (!isSafeIconBody(body)) return "";
  const cls = icon.classes ? `ap-icon ${icon.classes}` : "ap-icon";
  const dim = icon.size ? escAttr(icon.size) : "1em";
  const a11y = icon.label ? `role="img" aria-label="${escAttr(icon.label)}"` : `aria-hidden="true"`;
  return `<svg class="${escAttr(cls)}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${dim}" height="${dim}" focusable="false" data-icon="${escAttr(`${icon.set}:${icon.name}`)}" ${a11y}>${body}</svg>`;
}

type IconChunk = { w: number; h: number; icons: Record<string, [string] | [string, number, number]> };

/** Icons keyed "set:name", ready for `renderSvgIcon`. */
export type IconMap = ReadonlyMap<string, IconChunkEntry>;

/**
 * `icons.hasIcon` for a page spec, from the names `copyAssets` wrote (`iconNamesOut`, or `--icon-names` on the command
 * line), so a page with an unknown icon is refused with a reason.
 */
export function createIconCheck(names: Readonly<Record<string, string>>): (set: string, name: string) => boolean {
  const sets = new Map<string, Set<string>>();
  return (set, name) => {
    if (!Object.hasOwn(names, set)) return false;
    let known = sets.get(set);
    if (!known) sets.set(set, (known = new Set(names[set]!.split(" "))));
    return known.has(name);
  };
}

/**
 * Loads the icons a page uses from the chunks `copyAssets` built (`/icons/<set>/<chunk>.json`), before it renders.
 * `fetchAsset` gets such a path (on Cloudflare Workers: `(path) => env.ASSETS.fetch(new Request(origin + path))`).
 * Give the result to `renderPage` as `loadIcons`. Chunks stay in memory; a chunk that failed to load is tried again for the next page. Unknown icons are left out.
 */
export function createIconLoader<TEnv = void>(
  fetchAsset: (path: string, env: TEnv) => Promise<{ ok: boolean; json(): Promise<unknown> } | null | undefined>,
  options: { maxChunks?: number; onError?: (err: unknown, path: string) => void } = {},
): (refs: readonly Pick<IconUse, "set" | "name">[], env: TEnv) => Promise<IconMap> {
  const counts = new Map(CURATED_ICON_SETS.map((s) => [s.prefix, s.chunks]));
  // Finished chunks only: a Worker may not wait for a fetch another request started.
  const cache = new Map<string, IconChunk>();
  const load = async (path: string, env: TEnv): Promise<IconChunk | null> => {
    const hit = cache.get(path);
    if (hit) return hit;
    try {
      const res = await fetchAsset(path, env);
      if (!res?.ok) return null;
      const chunk = (await res.json()) as IconChunk;
      if (cache.size >= (options.maxChunks ?? 120)) cache.clear();
      cache.set(path, chunk);
      return chunk;
    } catch (err) {
      options.onError?.(err, path);
      return null;
    }
  };
  return async (refs, env) => {
    const map = new Map<string, IconChunkEntry>();
    const wanted = new Map(refs.map((r) => [`${r.set}:${r.name}`, r]));
    await Promise.all(
      [...wanted].map(async ([key, r]) => {
        const chunks = counts.get(r.set);
        if (!chunks) return;
        const c = await load(`/icons/${r.set}/${iconChunkOf(r.name, chunks)}.json`, env);
        const icon = c && Object.hasOwn(c.icons, r.name) ? c.icons[r.name] : undefined;
        if (c && icon) map.set(key, [icon[0], icon[1] ?? c.w, icon[2] ?? c.h]);
      }),
    );
    return map;
  };
}
