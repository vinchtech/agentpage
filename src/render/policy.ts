// The second lock of the standard (H18): a Content Security Policy that allows what this page needs and nothing else.
import { isWeb, readAddress } from "../sanitize/address.js";
import type { SceneUse, VideoEmbed } from "../sanitize/index.js";

/** Extra sources per directive, such as `{ "connect-src": ["'self'"] }`. */
export type PolicyAdditions = Readonly<Record<string, readonly string[]>>;

const DIRECTIVE_RE = /^[a-z]+(?:-[a-z]+)*$/;
/** What a web address starts with. A host name can hold more, such as `;`, which would start a new rule in the policy. */
const ORIGIN_RE = /^https?:\/\/[a-z0-9.:_[\]-]+$/;

/** Where an address loads from, as a source: `'self'` for a path, `data:` for inline data, else its origin. */
function sourceOf(address: string): string | null {
  const read = readAddress(address);
  if (!read) return null;
  if (!read.outside) return "'self'";
  if (read.url.protocol === "data:") return "data:";
  return isWeb(read.url) && ORIGIN_RE.test(read.url.origin) ? read.url.origin : null;
}

/**
 * The `Content-Security-Policy` header for a rendered page. It forbids inline script and every source the page doesn't
 * use. The page's own media, fonts, embeds and scenes are in it; add what the rest of your page loads with `more`.
 */
export function contentSecurityPolicy(
  page: { media: readonly string[]; videos: readonly VideoEmbed[]; fontCss: string; scenes: readonly SceneUse[] },
  more: PolicyAdditions = {},
): string {
  const sources = (addresses: readonly string[]) => addresses.map(sourceOf).filter((s) => s !== null);
  const fonts = Array.from(page.fontCss.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)\s]*))\s*\)/g), (m) => m[1] ?? m[2] ?? m[3] ?? "");
  const files = page.scenes.flatMap((s) => s.files);
  const media = ["'self'", ...sources(page.media)];
  const policy = new Map<string, Set<string>>(
    Object.entries({
      "default-src": [],
      "script-src": ["'self'"],
      // The page's CSS sits in <style> elements. It was checked, and cannot run anything.
      "style-src": ["'self'", "'unsafe-inline'"],
      "img-src": media,
      "media-src": media,
      "font-src": ["'self'", ...sources(fonts)],
      // The scene bundle fetches the files itself, and its frame comes from the site.
      "connect-src": sources(files),
      "frame-src": [...sources(page.videos.map((v) => v.embed)), ...(page.scenes.length ? ["'self'"] : [])],
      "form-action": ["'self'"],
      "base-uri": [],
    }).map(([name, list]) => [name, new Set(list)]),
  );
  for (const [name, list] of Object.entries(more)) {
    if (!DIRECTIVE_RE.test(name) || list.some((s) => !s || /[\s;,]/.test(s))) throw new TypeError(`contentSecurityPolicy: "${name}" or one of its sources can't be in a policy.`);
    const set = policy.get(name) ?? new Set();
    for (const s of list) set.add(s);
    policy.set(name, set);
  }
  return [...policy].map(([name, set]) => `${name} ${[...set].filter((s) => s !== "'none'").join(" ") || "'none'"}`).join("; ");
}
