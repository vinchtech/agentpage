import { type Issue, type IssueFormatter } from "../i18n/index.js";
import { type VideoEmbed } from "./video.js";
export interface MarkdownLinkCheckOptions {
    /** The page's external links (SanitizeHtmlResult.links). */
    pageLinks: readonly string[];
    /** The page's video embeds (SanitizeHtmlResult.videos): their watch URLs count as on the page. */
    videos?: readonly VideoEmbed[];
    /** Hosts the markdown may always link to (and their subdomains), e.g. the host app's own domain. */
    allowHosts?: readonly string[];
    /** Refuse mailto: and tel: links (default true). */
    refuseContact?: boolean;
    /** Added to the contact error, e.g. 'Contact goes through the contact form.' */
    contactHint?: string;
    formatter?: IssueFormatter;
}
/** Every link in a markdown text with its line: [text](url), <url>, and bare https://, www., mailto: and tel: addresses. */
export declare function markdownLinks(md: string): {
    url: string;
    line: number;
}[];
/** Errors for markdown links that the page doesn't have. Anchors and site-relative paths are always fine. */
export declare function checkMarkdownLinks(markdown: string | null | undefined, options: MarkdownLinkCheckOptions): Issue[];
//# sourceMappingURL=markdown.d.ts.map