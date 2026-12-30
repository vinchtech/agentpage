// What a page says about itself outside the page: its title, description, sharing image and language. The agent writes
// them, the check cleans them, and the host puts them in <head> with `renderHead()` or in its framework's own way.
import type { PageHead } from "../edits/index.js";
import { createIssue, enMessage, type Issue } from "../i18n/index.js";
import { judgeMedia } from "../sanitize/address.js";
import { withoutTrickCharacters } from "../sanitize/deceptive.js";
import { escAttr } from "../sanitize/index.js";
import type { PageSpec } from "../spec/index.js";
import { agentPageMeta } from "../standard/index.js";

/** What fits. Search engines and apps show less: about 60 and 160 characters. */
export const HEAD_LIMITS = { title: 120, description: 320, imageAlt: 420 } as const;
const LANG_RE = /^[a-z]{2,3}(?:-[a-z0-9]{2,8}){0,3}$/i;

/** Plain text on one line, without characters that change the reading order or cannot be seen. */
const plain = (s: string, transform?: (text: string) => string): string => {
  // eslint-disable-next-line no-control-regex
  const text = withoutTrickCharacters(s).replace(/[\s\u0000-\u001F\u007F]+/g, " ").trim();
  return transform ? transform(text) : text;
};

export function cleanHead<TContext>(
  input: PageHead | undefined,
  spec: PageSpec<TContext>,
  ctx: TContext,
  { checking, transformText }: { checking: boolean; transformText?: (text: string) => string },
): { head: PageHead; errors: Issue[]; warnings: Issue[] } {
  const head: PageHead = {};
  const errors: Issue[] = [];
  const warnings: Issue[] = [];
  if (!spec.head) return { head, errors, warnings };
  const issue = (list: Issue[], code: string, params: Record<string, string | number>) => list.push(createIssue(code, 0, 0, enMessage(code, params), params));

  for (const field of ["title", "description", "imageAlt"] as const) {
    const text = typeof input?.[field] === "string" ? plain(input[field], transformText) : "";
    if (!text) continue;
    if (text.length > HEAD_LIMITS[field]) issue(errors, "head-too-long", { field, max: HEAD_LIMITS[field], length: text.length });
    else head[field] = text;
  }
  if (typeof input?.image === "string" && input.image.trim()) {
    const res = judgeMedia(spec.media.images, input.image.trim(), ctx, { use: "head" });
    if (res.ok) head.image = res.resolvedSrc;
    else issue(errors, "head-image", { reason: res.reason ?? "this address is not allowed" });
  }
  if (typeof input?.lang === "string" && input.lang.trim()) {
    if (LANG_RE.test(input.lang.trim())) head.lang = input.lang.trim();
    else issue(errors, "head-lang", { lang: input.lang.trim().slice(0, 40) });
  }
  if (!head.image) delete head.imageAlt;
  if (checking) {
    for (const field of ["title", "description"] as const) {
      if (!head[field] && !errors.some((e) => e.params?.field === field)) issue(warnings, "head-missing", { field });
    }
  }
  return { head, errors, warnings };
}

export interface RenderHeadOptions {
  /** Title when the agent gave none, such as the name of the shop. */
  title: string;
  /** False for a preview: search engines then leave it alone, and it doesn't get the agent page mark. */
  live: boolean;
  /** Full address of the live page, for search engines and sharing. */
  url?: string;
  siteName?: string;
  /** Description and sharing image when the agent gave none. The image is a full address, or a path when `url` is set. */
  description?: string;
  image?: string;
}

/** The tags for the `<head>` of a page, everything escaped: title, description, sharing, and the agent page mark. */
export function renderHead(page: { head: PageHead }, options: RenderHeadOptions): string {
  const own = page.head;
  const title = own.title ?? options.title;
  const description = own.description ?? options.description;
  let image: string | undefined;
  const written = own.image ?? options.image;
  try {
    // Apps that show a shared link need the full address.
    const url = written ? new URL(written, options.url) : undefined;
    if (url && (url.protocol === "https:" || url.protocol === "http:")) image = url.href;
  } catch {
    // A path without `url` to complete it.
  }
  const meta = (key: "name" | "property", name: string, content: string | undefined) => (content ? `<meta ${key}="${name}" content="${escAttr(content)}">` : "");
  return [
    `<title>${escAttr(title)}</title>`,
    meta("name", "description", description),
    options.live ? agentPageMeta() : meta("name", "robots", "noindex"),
    options.live && options.url ? `<link rel="canonical" href="${escAttr(options.url)}">` : "",
    meta("property", "og:type", "website"),
    meta("property", "og:title", title),
    meta("property", "og:description", description),
    options.live ? meta("property", "og:url", options.url) : "",
    meta("property", "og:site_name", options.siteName),
    meta("property", "og:image", image),
    image && own.image ? meta("property", "og:image:alt", own.imageAlt) : "",
    meta("name", "twitter:card", image ? "summary_large_image" : "summary"),
  ]
    .filter(Boolean)
    .join("\n");
}
