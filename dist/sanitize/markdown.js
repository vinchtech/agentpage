// A page's markdown version (for llms.txt, feeds or AI readers) must not link where the page itself doesn't:
// otherwise it is a side door for spam links the page's own link rules would refuse.
import { createIssue, enMessage, formatIssues } from "../i18n/index.js";
import { parseVideoUrl } from "./video.js";
/** Every link in a markdown text with its line: [text](url), <url>, and bare https://, www., mailto: and tel: addresses. */
export function markdownLinks(md) {
    const out = [];
    md.split("\n").forEach((text, i) => {
        for (const m of text.matchAll(/\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)|<((?:https?|mailto|tel):[^>\s]+)>|\b((?:https?:\/\/|www\.)[^\s)<>\]]+)|\b((?:mailto|tel):[^\s)<>\]]+)/gi)) {
            out.push({ url: (m[1] ?? m[2] ?? m[3] ?? m[4]).replace(/[.,;:!?'"]+$/, ""), line: i + 1 });
        }
    });
    return out;
}
/** A link as compared between page and markdown: scheme and host lower case, no trailing slash, no fragment. */
function sameLink(u) {
    try {
        const x = new URL(u.startsWith("www.") ? `https://${u}` : u);
        return `${x.protocol}//${x.host}${x.pathname.replace(/\/$/, "")}${x.search}`;
    }
    catch {
        return u;
    }
}
/** Errors for markdown links that the page doesn't have. Anchors and site-relative paths are always fine. */
export function checkMarkdownLinks(markdown, options) {
    const issues = [];
    if (!markdown)
        return issues;
    const onPage = new Set([...options.pageLinks, ...(options.videos ?? []).map((v) => v.watch)].map(sameLink));
    const allowHosts = (options.allowHosts ?? []).map((h) => h.toLowerCase());
    const seen = new Set();
    const push = (code, params) => issues.push(createIssue(code, 0, 0, enMessage(code, params), params));
    for (const { url, line } of markdownLinks(markdown)) {
        if (url.startsWith("#") || (url.startsWith("/") && !url.startsWith("//")) || seen.has(url))
            continue;
        seen.add(url);
        if (/^(?:mailto|tel):/i.test(url)) {
            if (options.refuseContact !== false)
                push("markdown-contact", { line, hint: options.contactHint ?? "" });
            continue;
        }
        let host = "";
        try {
            host = new URL(url.startsWith("www.") ? `https://${url}` : url).hostname.toLowerCase();
        }
        catch {
            /* not a URL: compared as written */
        }
        if (host && allowHosts.some((h) => host === h || host.endsWith(`.${h}`)))
            continue;
        const video = parseVideoUrl(url.startsWith("www.") ? `https://${url}` : url);
        if (onPage.has(sameLink(url)) || (video && onPage.has(sameLink(video.watch))))
            continue;
        push("markdown-link", { line, url: url.slice(0, 80) });
    }
    return formatIssues(issues, options.formatter);
}
//# sourceMappingURL=markdown.js.map