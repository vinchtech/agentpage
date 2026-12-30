import type { MediaAssetRule, MediaUse, MediaValidationResult } from "../spec/index.js";
/** A site that cannot exist: an address that still leads here has not left the page's own site. */
export declare const OWN_SITE = "https://this-site.invalid";
export interface Address {
    url: URL;
    /** Leads away from the page's own site: to another one, or to another program. */
    outside: boolean;
    /** Names where it goes itself, instead of leaning on the page it stands on. */
    full: boolean;
}
/** Null when a browser can do nothing with it. */
export declare function readAddress(written: string): Address | null;
export declare const isWeb: (url: URL) => boolean;
export declare const isUnsafeScheme: (url: URL) => boolean;
/**
 * The address to put to the site's own rule: as the author wrote it, or as the browser reads it when the two differ. A
 * rule that only looks for `/` or `https://` at the start then never takes another site for a path of its own.
 */
export declare function addressForRule(written: string): string;
/** Ask the site's rule for a kind of file about one address. */
export declare function judgeMedia<TContext>(rule: Pick<MediaAssetRule<TContext>, "validateSrc">, written: string, ctx: TContext, use: MediaUse): MediaValidationResult;
//# sourceMappingURL=address.d.ts.map