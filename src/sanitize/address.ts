// Reads an address the way a browser does, so that the rules judge what the browser opens. `https:\\x.nl`, `/\x.nl` and
// `ht<tab>tps://x.nl` all lead to x.nl, whatever they look like.
import type { MediaAssetRule, MediaUse, MediaValidationResult } from "../spec/index.js";

/** A site that cannot exist: an address that still leads here has not left the page's own site. */
export const OWN_SITE = "https://this-site.invalid";

export interface Address {
  url: URL;
  /** Leads away from the page's own site: to another one, or to another program. */
  outside: boolean;
  /** Names where it goes itself, instead of leaning on the page it stands on. */
  full: boolean;
}

/** Null when a browser can do nothing with it. */
export function readAddress(written: string): Address | null {
  const full = URL.canParse(written);
  if (!full && !URL.canParse(written, OWN_SITE)) return null;
  const url = full ? new URL(written) : new URL(written, OWN_SITE);
  return { url, full, outside: full || url.origin !== OWN_SITE };
}

export const isWeb = (url: URL): boolean => url.protocol === "https:" || url.protocol === "http:";
export const isUnsafeScheme = (url: URL): boolean => /^(?:javascript|vbscript|data):$/.test(url.protocol);

/** Reads the same for a person, a browser and a simple rule: no backslash, and no character that a browser skips. */
// eslint-disable-next-line no-control-regex
const PLAIN = /^https?:\/\/[^/\\\s][^\\\u0000-\u001f]*$/i;

/**
 * The address to put to the site's own rule: as the author wrote it, or as the browser reads it when the two differ. A
 * rule that only looks for `/` or `https://` at the start then never takes another site for a path of its own.
 */
export function addressForRule(written: string): string {
  const read = readAddress(written);
  return read?.outside && isWeb(read.url) && !PLAIN.test(written.trim()) ? read.url.href : written;
}

/** Ask the site's rule for a kind of file about one address. */
export function judgeMedia<TContext>(rule: Pick<MediaAssetRule<TContext>, "validateSrc">, written: string, ctx: TContext, use: MediaUse): MediaValidationResult {
  return rule.validateSrc(addressForRule(written), ctx, use);
}
