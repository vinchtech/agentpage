// The part of the site that differs per visitor or per day. Everything else is a file made by scripts/build.ts, and is
// served without running this. The home page is such a file, and gets its sponsors here.

import { canJoin, checkPage, checkSite, EXAMPLES, type Result } from "./check.ts";
import { add, findListed, list, one, refresh, site } from "./directory.ts";
import { get, isOwn, readAddress, type Get } from "./fetch.ts";
import films from "./generated/films.json";
import entries from "./generated/search.json";
import { HEADERS, POST_POLICY } from "./headers.ts";
import { added, checkForm, checkResult, checkText } from "./pages/check.ts";
import { directoryPage, listedPage, sitePage } from "./pages/directory.ts";
import { find, notFound, searchPage } from "./pages/search.ts";
import { picture } from "./picture.ts";
import { ranged } from "./range.ts";
import { isWords } from "./read.ts";
import { SITE } from "./menu.ts";
import { sponsors, withSponsors, type Later } from "./sponsors.ts";
import { blogPage, blogPost, blogPosts, postPage, written, writtenPage } from "./written.ts";

const answer = (body: string, status = 200, type = "text/html", more: Record<string, string> = {}) =>
  new Response(body, { status, headers: { "content-type": `${type}; charset=utf-8`, ...HEADERS, "cache-control": "no-store", ...more } });
const cached = { "cache-control": "public, max-age=300" };
const missing = () => answer(notFound(), 404);
const go = (to: string, status: 302 | 303 | 308) => new Response(null, { status, headers: { location: to, ...HEADERS } });
/** Who is asking. Someone with IPv6 has the whole /64 to themselves. */
const visitor = (request: Request): string => {
  const ip = request.headers.get("cf-connecting-ip") ?? "";
  if (!ip.includes(":")) return ip;
  const [start, end] = ip.split("::").map((part) => part.split(":").filter(Boolean));
  // "::" stands for as many zeros as there is room for.
  const groups = end ? [...start!, ...Array.from({ length: 8 - start!.length - end.length }, () => "0"), ...end] : start!;
  return groups.slice(0, 4).map((g) => parseInt(g, 16).toString(16)).join(":");
};
/** The home page is a file too, but its sponsors change during the day. */
async function home(url: URL, env: Env, later?: Later): Promise<Response> {
  // Without what the visitor's browser still has: the file can be the same while the sponsors aren't.
  const [file, all] = await Promise.all([env.ASSETS.fetch(url), sponsors(later)]);
  if (!file.ok) return file;
  const headers = new Headers(file.headers);
  for (const name of ["etag", "last-modified", "content-length"]) headers.delete(name);
  for (const [name, value] of Object.entries(HEADERS)) headers.set(name, value);
  return new Response(withSponsors(await file.text(), all), { headers });
}
const pageOf = (url: URL) => Math.min(1000, Math.max(1, Math.trunc(Number(url.searchParams.get("page"))) || 1));

export async function handle(request: Request, env: Env, open: Get = get, later?: Later): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, "") || "/" : url.pathname;
  const allowed = async () => (await env.CHECKS.limit({ key: visitor(request) })).success;
  const busy = (address: string) => answer(checkForm(address, "That was a lot of checks. Wait a minute, and try again."), 429, "text/html", { "retry-after": "60" });

  const own = () => answer(checkForm("", "This site has no agent pages of its own to check. The examples are made up."), 400);

  if (path === "/directory/add" && request.method === "POST") {
    const form = await request.formData().catch(() => null);
    const address = readAddress(String(form?.get("site") ?? ""));
    if (!address) return answer(checkForm("", "That isn’t the address of a public site."), 400);
    if (!(await allowed())) return busy(address.hostname);
    const result = await checkSite(open, address.hostname);
    if (!canJoin(result)) return answer(checkResult(result), 422);
    return answer(added(address.hostname, await add(env.DB, address.hostname, result.manifest!)));
  }
  if (request.method !== "GET" && request.method !== "HEAD") return answer("Only GET works here.", 405, "text/plain", { allow: "GET, HEAD" });

  if (url.pathname === "/") return home(url, env, later);
  if (Object.hasOwn(films, path)) return ranged(request, await env.ASSETS.fetch(new Request(url, { method: request.method })), films[path as keyof typeof films]);
  if (path === "/check" || path === "/check.md") {
    const input = url.searchParams.get("address") ?? "";
    if (!input.trim()) return answer(checkForm(), 200, "text/html", cached);
    const made = EXAMPLES[input.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/$/, "")];
    if (made) return go(`/check/${made.host}`, 303);
    if (isOwn(input)) return own();
    const address = readAddress(input);
    if (!address) return answer(checkForm(input.slice(0, 2000), "That isn’t the address of a public site. It should look like shops.example, or https://shops.example/p/anna."), 400);
    const md = path.endsWith(".md");
    if (address.pathname === "/" && !address.search) return go(`/check/${address.hostname}${md ? ".md" : ""}`, 303);
    if (!(await allowed())) return busy(address.href);
    const result = await checkPage(open, address);
    return md ? answer(checkText(result), 200, "text/markdown") : answer(checkResult(result));
  }
  if (path.startsWith("/check/")) {
    const md = path.endsWith(".md");
    const name = path.slice("/check/".length, md ? -3 : undefined).toLowerCase();
    const show = (r: Result, status?: string) => (md ? answer(checkText(r), 200, "text/markdown") : answer(checkResult(r, status)));
    if (Object.hasOwn(EXAMPLES, name)) return show(EXAMPLES[name]!);
    if (isOwn(name)) return own();
    const address = readAddress(name);
    if (!address || address.hostname !== name) return missing();
    if (!(await allowed())) return busy(name);
    const result = await checkSite(open, name);
    return show(result, canJoin(result) ? (await site(env.DB, name))?.status : undefined);
  }

  if (path === "/directory") {
    const words = url.searchParams.get("words");
    const chosen = isWords(words) ? words : undefined;
    const page = pageOf(url);
    const { pages, more } = await list(env.DB, { words: chosen, page });
    return answer(directoryPage(pages, { words: chosen, page, more }), 200, "text/html", cached);
  }
  if (path === "/directory.json") {
    const page = pageOf(url);
    const { pages, more } = await list(env.DB, { page, limit: 500 });
    const data = {
      about: "Agent pages whose owners asked to be listed. A mark is a claim by the site, and no sign of trust.",
      pages: pages.map((p) => ({ url: p.url, title: p.title, site: { host: p.host, name: p.site, report: p.report }, words: p.words, standard: p.version, first_seen: p.first_seen, last_seen: p.last_seen, here: `${SITE}/directory/${p.slug}` })),
      ...(more ? { next: `${SITE}/directory.json?page=${page + 1}` } : {}),
    };
    return answer(JSON.stringify(data, null, 1), 200, "application/json", { ...cached, "access-control-allow-origin": "*" });
  }
  if (path.startsWith("/directory/pictures/")) {
    const file = path.slice("/directory/pictures/".length);
    const found = /^[a-z0-9-]+\.jpg$/.test(file) ? await env.PICTURES.get(file) : null;
    return found ? new Response(found.body, { headers: { ...HEADERS, "content-type": "image/jpeg", "cache-control": "public, max-age=86400" } }) : missing();
  }
  if (path.startsWith("/directory/sites/")) {
    const found = await site(env.DB, path.slice("/directory/sites/".length).toLowerCase());
    const page = pageOf(url);
    const { pages, more } = found?.status === "listed" ? await list(env.DB, { host: found.host, page }) : { pages: [], more: false };
    return found && pages.length ? answer(sitePage(found, pages, page, more), 200, "text/html", cached) : missing();
  }
  if (path.startsWith("/directory/")) {
    const found = await one(env.DB, path.slice("/directory/".length));
    return found ? answer(listedPage(found, (await list(env.DB, { host: found.host, limit: 4, except: found.slug })).pages), 200, "text/html", cached) : missing();
  }

  if (path === "/search") {
    const query = (url.searchParams.get("q") ?? "").trim().slice(0, 200);
    return answer(searchPage(query, find(entries, query), query.length > 1 ? (await findListed(env.DB, query)).map((p) => ({ title: p.title, path: `/directory/${p.slug}`, site: p.host })) : []));
  }
  const silent = () => answer("This page can’t be shown right now. Try again in a minute.", 503, "text/plain", { "retry-after": "60" });
  if (path === "/blog") {
    const posts = await blogPosts(pageOf(url));
    if (posts === "silent") return silent();
    return posts ? answer(blogPage(posts), 200, "text/html", cached) : missing();
  }
  const name = /^\/blog\/([a-z0-9-]+)$/.exec(path)?.[1];
  if (name) {
    const post = await blogPost(name);
    if (post === "silent") return silent();
    if (!post) return missing();
    // A post that belongs to another site is read there.
    return post.is_canonical ? answer(postPage(post), 200, "text/html", { ...cached, "content-security-policy": POST_POLICY }) : go(post.canonical_url, 302);
  }
  const slug = /^\/blog\/p\/([a-z0-9-]+)$/.exec(path)?.[1];
  if (slug) {
    const page = await written(slug);
    if (page === "silent") return silent();
    return page ? answer(writtenPage(slug, page), 200, "text/html", cached) : missing();
  }
  if (path === "/standard") return go("/standard/0.1", 302);
  // Someone who writes h16 means H16.
  const id = /^\/standard\/0\.1\/([phai]\d+)(\.md)?$/.exec(path);
  if (id) return go(`/standard/0.1/${id[1]!.toUpperCase()}${id[2] ?? ""}`, 308);
  return missing();
}

export default {
  fetch: (request, env, context) => handle(request, env, get, context),
  scheduled: (_event, env) => refresh({ db: env.DB, get, pictures: env.PICTURES, picture: (url) => picture(env.BROWSER, url) }),
} satisfies ExportedHandler<Env>;
