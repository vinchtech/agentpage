// Pages whose text is written and kept at cmsfor.app, such as /blog/p/agents. This site reads it there and shows it as a
// page of its own.

import { raw } from "./html.ts";
import { reading } from "./layout.ts";

interface Written {
  title: string;
  description: string;
  body_html: string;
}

/** What comes after `sites/` is this site at cmsfor.app. */
const PAGES = "https://cmsfor.app/api/v1/sites/site_3f3a9062c969c997161b/pages/";
const FRESH = 5 * 60_000;
const PATIENCE = 4000;
const kept = new Map<string, { until: number; page: Written }>();

const isText = (value: unknown): value is string => typeof value === "string" && value.trim() !== "";

function read(answer: unknown): Written {
  const { title, description, body_html } = ((answer ?? {}) as { page?: Record<string, unknown> }).page ?? {};
  if (!isText(title) || typeof description !== "string" || !isText(body_html)) throw new Error("This is no page.");
  return { title, description, body_html };
}

/** The page, null when cmsfor.app has none by this name, or "silent" when it doesn’t answer and no earlier text is kept. */
export async function written(slug: string): Promise<Written | null | "silent"> {
  const last = kept.get(slug);
  if (last && last.until > Date.now()) return last.page;
  try {
    const answer = await fetch(PAGES + slug, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(PATIENCE) });
    if (answer.status === 404) {
      kept.delete(slug);
      return null;
    }
    if (!answer.ok) throw new Error(`cmsfor.app answered ${answer.status}.`);
    const page = read(await answer.json());
    kept.set(slug, { until: Date.now() + FRESH, page });
    return page;
  } catch (error) {
    console.error("No page from cmsfor.app", slug, error);
    return last?.page ?? "silent";
  }
}

export const writtenPage = (slug: string, page: Written): string =>
  reading({ title: page.title, description: page.description, path: `/blog/p/${slug}`, text: raw(page.body_html) });
