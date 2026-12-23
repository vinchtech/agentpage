import type { SceneUse, VideoEmbed } from "../sanitize/index.js";
/** Extra sources per directive, such as `{ "connect-src": ["'self'"] }`. */
export type PolicyAdditions = Readonly<Record<string, readonly string[]>>;
/**
 * The `Content-Security-Policy` header for a rendered page. It forbids inline script and every source the page doesn't
 * use. The page's own media, fonts, embeds and scenes are in it; add what the rest of your page loads with `more`.
 */
export declare function contentSecurityPolicy(page: {
    media: readonly string[];
    videos: readonly VideoEmbed[];
    fontCss: string;
    scenes: readonly SceneUse[];
}, more?: PolicyAdditions): string;
//# sourceMappingURL=policy.d.ts.map