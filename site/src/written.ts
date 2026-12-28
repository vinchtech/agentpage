// The blog, and pages such as /blog/p/agents: written and kept at cmsfor.app. This site reads them there and shows them as
// pages of its own.

import { html, raw, type Html } from "./html.ts";
import { reading } from "./layout.ts";

interface Written {
  title: string;
  description: string;
  body_html: string;
}

interface Entry {
  slug: string;
  title: string;
  description: string;
  canonical_url: string;
  is_canonical: boolean;
  published_at: string;
  reading_minutes: number;
  disclosure: string | null;
  cover: { url: string; alt: string | null; width: number; height: number } | null;
}
export interface Posts { posts: Entry[]; page: number; total_pages: number }
export interface Post extends Entry { body_html: string; body_css: string | null }

/** What comes after `sites/` is this site at cmsfor.app. */
const HERE = "https://cmsfor.app/api/v1/sites/site_3f3a9062c969c997161b/";
const FRESH = 5 * 60_000;
const PATIENCE = 4000;
const kept = new Map<string, { until: number; found: unknown }>();

const isText = (value: unknown): value is string => typeof value === "string" && value.trim() !== "";
type Loose = Record<string, unknown>;

function readPage(answer: Loose): Written {
  const { title, description, body_html } = (answer.page ?? {}) as Loose;
  if (!isText(title) || typeof description !== "string" || !isText(body_html)) throw new Error("This is no page.");
  return { title, description, body_html };
}
function readEntry(entry: unknown): Entry {
  const e = (entry ?? {}) as Entry;
  if (!isText(e.slug) || !isText(e.title) || typeof e.description !== "string" || !isText(e.canonical_url) || !isText(e.published_at)) throw new Error("This is no post.");
  return e;
}
function readPosts(answer: Loose): Posts {
  if (!Array.isArray(answer.posts)) throw new Error("This is no list of posts.");
  return { posts: answer.posts.map(readEntry), page: Number(answer.page) || 1, total_pages: Number(answer.total_pages) || 1 };
}
function readPost(answer: Loose): Post {
  const post = readEntry(answer.post) as Post;
  if (typeof post.body_html !== "string") throw new Error("This post has no text.");
  return post;
}

/** What cmsfor.app has there, null when it has nothing, or "silent" when it doesn’t answer and nothing earlier is kept. */
async function ask<T>(path: string, read: (answer: Loose) => T): Promise<T | null | "silent"> {
  const last = kept.get(path) as { until: number; found: T } | undefined;
  if (last && last.until > Date.now()) return last.found;
  try {
    const answer = await fetch(HERE + path, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(PATIENCE) });
    if (answer.status === 404) {
      kept.delete(path);
      return null;
    }
    if (!answer.ok) throw new Error(`cmsfor.app answered ${answer.status}.`);
    const found = read(((await answer.json()) ?? {}) as Loose);
    kept.set(path, { until: Date.now() + FRESH, found });
    return found;
  } catch (error) {
    console.error("Nothing from cmsfor.app", path, error);
    return last?.found ?? "silent";
  }
}
export const written = (slug: string) => ask(`pages/${slug}`, readPage);
export const blogPosts = (page: number) => ask(`posts?page=${page}`, readPosts);
export const blogPost = (slug: string) => ask(`posts/${slug}`, readPost);

export const writtenPage = (slug: string, page: Written): string =>
  reading({ title: page.title, description: page.description, path: `/blog/p/${slug}`, text: raw(page.body_html) });

const day = (date: string): string => new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const when = (post: Entry): Html => html`<p><time datetime="${post.published_at}">${day(post.published_at)}</time>, ${String(post.reading_minutes)} min read</p>`;

export const blogPage = ({ posts, page, total_pages }: Posts): string =>
  reading({
    title: "Blog",
    description: "Stories about pages made by agents: how sites let agents design, and what keeps those pages safe.",
    path: page > 1 ? `/blog?page=${page}` : "/blog",
    text: html`${posts.length === 0 && html`<p>No posts yet.</p>`}${posts.map(
      (post) => html`<h2><a href="${post.is_canonical ? `/blog/${post.slug}` : post.canonical_url}">${post.title}</a></h2>${when(post)}<p>${post.description}</p>`,
    )}${total_pages > 1 && html`<p>${page > 1 && html`<a href="/blog?page=${String(page - 1)}">Newer posts</a> `}${page < total_pages && html`<a href="/blog?page=${String(page + 1)}">Older posts</a>`}</p>`}`,
  });

export const postPage = (post: Post): string =>
  reading({
    title: post.title,
    description: post.description,
    path: `/blog/${post.slug}`,
    text: html`${post.body_css && html`<style>${raw(post.body_css.replaceAll("</", "<\\/"))}</style>`}${when(post)}${post.disclosure && html`<p>${post.disclosure}</p>`}${post.cover && html`<img class="cover" src="${post.cover.url}" width="${String(post.cover.width)}" height="${String(post.cover.height)}" alt="${post.cover.alt ?? ""}">`}<div class="c-post">${raw(post.body_html)}</div><p><a href="/blog">All posts</a></p>`,
  });
