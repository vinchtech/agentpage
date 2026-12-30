import { applyD1Migrations, env } from "cloudflare:test";
import { beforeEach, describe, expect, inject, test } from "vitest";
import { list as listed, refresh, slugOf, type Tools } from "../src/directory.ts";
import { handle } from "../src/index.ts";
import { FILE, from, good, HOST, list, manifest, page, type Web } from "./web.ts";

const DAY = 86_400_000;
let web: Web, now: number, taken: string[];
const tools = (): Tools => ({ db: env.DB, get: from(web), pictures: env.PICTURES, picture: async (url) => (taken.push(url), new TextEncoder().encode("jpeg").buffer as ArrayBuffer), now: new Date(now) });
const nextDay = async () => {
  now += DAY + 1000;
  await refresh(tools());
};
const names = async () => (await listed(env.DB, {})).pages.map((p) => p.title).sort();
const ask = (path: string, init?: RequestInit) => handle(new Request(`https://madebyagent.page${path}`, { ...init, headers: { "cf-connecting-ip": crypto.randomUUID() } }), env, from(web));
const join = () => ask("/directory/add", { method: "POST", body: new URLSearchParams({ site: "shops.dev" }) });
const approve = () => env.DB.prepare("UPDATE sites SET status = 'listed'").run();

beforeEach(async () => {
  await applyD1Migrations(env.DB, inject("migrations"));
  await env.DB.batch([env.DB.prepare("DELETE FROM pages"), env.DB.prepare("DELETE FROM sites")]);
  web = good();
  now = Date.parse("2027-01-01T00:00:00Z");
  taken = [];
});

describe("joining", () => {
  test("a site waits for a person, and only then shows its pages", async () => {
    expect(await (await join()).text()).toContain("we’ll look at it");
    await refresh(tools());
    expect(await names()).toEqual([]);
    expect(await (await ask("/directory")).text()).toContain("Nobody is listed yet");
    await approve();
    await refresh(tools());
    expect(await names()).toEqual(["Anna", "Lou"]);
    const html = await (await ask("/directory")).text();
    expect(html).toContain("Anna");
    expect(html).not.toContain("Nobody is listed yet");
  });
  test("a site with something to fix doesn't get in", async () => {
    web[manifest.report] = 404;
    expect((await join()).status).toBe(422);
    expect((await env.DB.prepare("SELECT count(*) AS n FROM sites").first<{ n: number }>())!.n).toBe(0);
  });
  test("a refused site stays refused when it's added again", async () => {
    await join();
    await env.DB.prepare("UPDATE sites SET status = 'refused'").run();
    expect(await (await join()).text()).toContain("decided not to list it");
  });
});

describe("looking again", () => {
  beforeEach(async () => {
    await join();
    await approve();
    await refresh(tools());
  });
  test("a page that lost its mark, is gone or left the list goes at once, with its picture", async () => {
    const { pages } = await listed(env.DB, {});
    const anna = pages.find((p) => p.title === "Anna")!;
    expect(await env.PICTURES.head(`${anna.slug}.jpg`)).not.toBeNull();
    web[`${HOST}/p/anna`] = page("Anna", { mark: null });
    await nextDay();
    expect(await names()).toEqual(["Lou"]);
    expect(await env.PICTURES.head(`${anna.slug}.jpg`)).toBeNull();
    web[`${HOST}/p/anna`] = page("Anna is back");
    await nextDay();
    expect(await names()).toEqual(["Anna is back", "Lou"]);
    web[`${HOST}/p/lou`] = 410;
    web[manifest.pages] = list(`${HOST}/p/lou`);
    await nextDay();
    expect(await names()).toEqual([]);
  });
  test("a site that is down for a moment keeps its pages, and loses them after three days", async () => {
    web = Object.fromEntries(Object.keys(web).map((u) => [u, "down"]));
    await nextDay();
    await nextDay();
    expect(await names()).toEqual(["Anna", "Lou"]);
    await nextDay();
    expect(await names()).toEqual([]);
  });
  test("one page that fails doesn't take the turn of the others", async () => {
    const failing: Tools = { ...tools(), get: async (url) => { if (url.endsWith("/p/anna")) throw new Error("odd page"); return from(web)(url); }, now: new Date((now += DAY + 1000)) };
    await refresh(failing);
    const { results } = await env.DB.prepare("SELECT url, misses, checked_at FROM pages ORDER BY url").all<{ url: string; misses: number; checked_at: string }>();
    expect(results.map((p) => [p.url.slice(HOST.length), p.misses, Date.parse(p.checked_at) === now])).toEqual([["/p/anna", 1, true], ["/p/lou", 0, true]]);
  });
  test("a site that takes its list or its file away loses its pages at once", async () => {
    const { pages: _, ...rest } = manifest;
    web[FILE] = JSON.stringify(rest);
    await nextDay();
    expect(await names()).toEqual([]);
  });
  test("a site a person takes out loses its pages the same hour", async () => {
    await env.DB.prepare("UPDATE sites SET status = 'refused'").run();
    expect(await names()).toEqual([]);
    await refresh(tools());
    expect((await env.DB.prepare("SELECT count(*) AS n FROM pages").first<{ n: number }>())!.n).toBe(0);
    expect((await env.PICTURES.list()).objects).toHaveLength(0);
  });
  test("opens less than fifty addresses per hour, however many pages there are", async () => {
    const urls = Array.from({ length: 1500 }, (_, i) => `${HOST}/p/${i}`);
    web = { ...web, [manifest.pages]: list(...urls), ...Object.fromEntries(urls.map((u) => [u, page(u)])) };
    now += DAY + 1000;
    const t = tools(), get = t.get as ReturnType<typeof from>;
    taken = [];
    await refresh(t);
    expect(get.asked.length + taken.length).toBeLessThan(50);
    expect((await env.DB.prepare("SELECT count(*) AS n FROM pages").first<{ n: number }>())!.n).toBe(1000);
  });
});

describe("our own sites", () => {
  const ours = async (url: string) => {
    await env.DB.prepare("INSERT INTO sites (host, name, status, report, added_at, ours) VALUES ('shops.dev', 'Shops', 'listed', ?, '2027-01-01', 1) ON CONFLICT DO UPDATE SET ours = 1").bind(manifest.report).run();
    await env.DB.prepare("INSERT INTO pages (url, host, slug, by_hand) VALUES (?, 'shops.dev', ?, 1)").bind(url, await slugOf(url)).run();
  };
  test("a page we put in shows without a file, a list or a mark, says whose it is, and goes when it's gone", async () => {
    const url = `${HOST}/p/ours`;
    web = { [url]: page("Ours", { mark: null }) };
    await ours(url);
    for (let i = 0; i < 5; i++) await nextDay();
    expect(await names()).toEqual(["Ours"]);
    const html = await (await ask(`/directory/${await slugOf(url)}`)).text();
    expect(html).toContain("one of our own sites");
    expect(html).not.toContain("Says it follows");
    expect(await (await ask("/directory/sites/shops.dev")).text()).toContain("one of our own sites");
    web[url] = 404;
    await nextDay();
    expect(await names()).toEqual([]);
  });
  test("a page from the list of our own site still needs its mark", async () => {
    web[`${HOST}/p/anna`] = page("Anna", { mark: null });
    web[`${HOST}/p/ours`] = page("Ours", { mark: null });
    await ours(`${HOST}/p/ours`);
    await refresh(tools());
    expect(await names()).toEqual(["Lou", "Ours"]);
  });
});

describe("pages", () => {
  test("what a listed page writes can't break this site", async () => {
    const evil = `"><script>alert(1)</script>`;
    web[FILE] = JSON.stringify({ ...manifest, name: evil });
    web[`${HOST}/p/anna`] = page("x").replace("<title>x", `<title>&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;`);
    await join();
    await approve();
    await refresh(tools());
    const slug = await slugOf(`${HOST}/p/anna`);
    for (const path of ["/directory", `/directory/${slug}`, "/directory/sites/shops.dev", "/search?q=script", "/check/shops.dev"]) {
      const answer = await ask(path);
      expect(answer.status, path).toBe(200);
      const html = await answer.text();
      expect(html, path).not.toContain("<script>alert");
      expect(answer.headers.get("content-security-policy")).toContain("default-src 'none'");
      expect(answer.headers.get("content-security-policy")).toContain("connect-src 'self'");
    }
    expect(await (await ask(`/directory/${slug}`)).text()).toContain("&lt;script&gt;");
  });
  test("the data has every listed page", async () => {
    await join();
    await approve();
    await refresh(tools());
    const data = await (await ask("/directory.json")).json<{ pages: { url: string; words: string | null }[] }>();
    expect(data.pages.map((p) => [p.url, p.words]).sort()).toEqual([[`${HOST}/p/anna`, "ai-assisted"], [`${HOST}/p/lou`, null]]);
    expect((await ask("/directory?words=ai-assisted")).status).toBe(200);
    expect(await (await ask("/directory?words=human-only")).text()).toContain("no pages like this yet");
  });
  test("search: a number first, then words, also from the directory", async () => {
    expect(await (await ask("/search?q=h16")).text()).toContain("1 page for");
    expect(await (await ask("/search?q=visitors+report")).text()).toContain("H22. ");
    expect(await (await ask("/search?q=%22%3E%3Cb%3E")).text()).not.toContain('"><b>');
    expect(await (await ask("/search?q=%25")).status).toBe(200);
  });
  test("everyone in one IPv6 network counts as one visitor", async () => {
    const keys: string[] = [];
    const limited = { ...env, CHECKS: { limit: async ({ key }: { key: string }) => (keys.push(key), { success: true }) } } as unknown as Env;
    for (const ip of ["2001:DB8:0:7::1", "2001:db8:0:7:9999:1:2:3", "2001:db8::7:0:0:0:1", "2001:db8::1", "192.0.2.1"]) await handle(new Request("https://madebyagent.page/check/shops.dev", { headers: { "cf-connecting-ip": ip } }), limited, from(web));
    expect(keys).toEqual(["2001:db8:0:7", "2001:db8:0:7", "2001:db8:0:7", "2001:db8:0:0", "192.0.2.1"]);
  });
  test("checks are limited per visitor", async () => {
    const same = () => handle(new Request("https://madebyagent.page/check/shops.dev", { headers: { "cf-connecting-ip": "203.0.113.9" } }), env, from(web));
    const all = [];
    for (let i = 0; i < 12; i++) all.push((await same()).status);
    expect(all[0]).toBe(200);
    expect(all).toContain(429);
  });
  test("never checks itself", async () => {
    const get = from(web);
    for (const path of ["/check/madebyagent.page", "/check?address=https://madebyagent.page/check/shops.dev", "/check?address=www.madebyagent.page"]) {
      const answer = await handle(new Request(`https://madebyagent.page${path}`), env, get);
      expect(answer.status, path).toBe(400);
      expect(await answer.text()).toContain("This site has no agent pages");
    }
    expect(get.asked).toEqual([]);
  });
  test("moved and missing addresses", async () => {
    expect((await ask("/standard/0.1/h16.md")).headers.get("location")).toBe("/standard/0.1/H16.md");
    expect((await ask("/standard")).headers.get("location")).toBe("/standard/0.1");
    expect((await ask("/check?address=https://shops.dev/")).headers.get("location")).toBe("/check/shops.dev");
    for (const path of ["/nope", "/check/localhost", "/check/127.0.0.1", "/directory/pictures/..%2Fx", "/directory/sites/nobody.dev", "/__proto__", "/check/constructor"]) expect((await ask(path)).status, path).toBe(404);
    expect((await ask("/directory", { method: "POST" })).status).toBe(405);
  });
});
