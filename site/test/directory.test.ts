import { applyD1Migrations, env } from "cloudflare:test";
import { beforeEach, describe, expect, inject, test } from "vitest";
import { list as listed, pictureOf, refresh, type Tools } from "../src/directory.ts";
import { handle } from "../src/index.ts";
import { FILE, from, good, manifest, type Web } from "./web.ts";

const DAY = 86_400_000;
let web: Web, now: number, taken: string[];
const tools = (): Tools => ({ db: env.DB, get: from(web), pictures: env.PICTURES, picture: async (url) => (taken.push(url), new TextEncoder().encode("jpeg").buffer as ArrayBuffer), now: new Date(now) });
const nextDay = async () => {
  now += DAY + 1000;
  await refresh(tools());
};
const names = async () => (await listed(env.DB)).sites.map((s) => s.name);
const ask = (path: string, init?: RequestInit) => handle(new Request(`https://madebyagent.page${path}`, { ...init, headers: { "cf-connecting-ip": crypto.randomUUID() } }), env, from(web));
const join = () => ask("/directory/add", { method: "POST", body: new URLSearchParams({ site: "shops.dev" }) });
const approve = () => env.DB.prepare("UPDATE sites SET status = 'listed'").run();

beforeEach(async () => {
  await applyD1Migrations(env.DB, inject("migrations"));
  await env.DB.prepare("DELETE FROM sites").run();
  web = good();
  now = Date.parse("2027-01-01T00:00:00Z");
  taken = [];
});

describe("joining", () => {
  test("a site waits for a person, and then is one card that goes to the site", async () => {
    expect(await (await join()).text()).toContain("we’ll look at it");
    expect(await names()).toEqual([]);
    expect(await (await ask("/directory")).text()).toContain("There are no sites here");
    await approve();
    const html = await (await ask("/directory")).text();
    expect(html.match(/<article/g)).toHaveLength(1);
    expect(html).toContain('href="https://shops.dev/"');
  });
  test("pages of a site are never listed, opened or photographed", async () => {
    await join();
    await approve();
    const t = tools(), get = t.get as ReturnType<typeof from>;
    await refresh(t);
    expect(get.asked).toEqual([FILE]);
    expect(taken).toEqual(["https://shops.dev/"]);
    for (const path of ["/directory", "/directory.json", "/search?q=shops"]) expect(await (await ask(path)).text(), path).not.toMatch(/Anna|Lou|\/p\//);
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
  test("a site without its file leaves after three days, with its picture, and comes back with it", async () => {
    expect(await env.PICTURES.head(pictureOf("shops.dev"))).not.toBeNull();
    const file = web[FILE]!;
    web[FILE] = 404;
    await nextDay();
    await nextDay();
    expect(await names()).toEqual(["Shops"]);
    await nextDay();
    expect(await names()).toEqual([]);
    expect(await env.PICTURES.head(pictureOf("shops.dev"))).toBeNull();
    web[FILE] = file;
    await nextDay();
    expect(await names()).toEqual(["Shops"]);
  });
  test("a site of our own needs no file, and is never checked", async () => {
    await env.DB.prepare("UPDATE sites SET ours = 1").run();
    web = {};
    for (let i = 0; i < 5; i++) await nextDay();
    expect(await names()).toEqual(["Shops"]);
  });
  test("a picture of our own is never taken again", async () => {
    await env.DB.prepare("UPDATE sites SET picture_tried_at = '9999-12-31T00:00:00.000Z'").run();
    now += 31 * DAY;
    await refresh(tools());
    expect(taken).toHaveLength(1);
  });
  test("a picture is taken again after a month, and a failed one a day later", async () => {
    await nextDay();
    expect(taken).toHaveLength(1);
    now += 31 * DAY;
    await refresh({ ...tools(), picture: async () => { throw new Error("no browser"); } });
    await refresh(tools());
    expect(taken).toHaveLength(1);
    await nextDay();
    expect(taken).toHaveLength(2);
  });
});

describe("pages", () => {
  test("what a listed site writes can't break this site", async () => {
    const evil = `"><script>alert(1)</script>`;
    web[FILE] = JSON.stringify({ ...manifest, name: evil });
    await join();
    await approve();
    await env.DB.prepare("UPDATE sites SET about = ?").bind(evil).run();
    for (const path of ["/directory", "/search?q=script", "/check/shops.dev"]) {
      const answer = await ask(path);
      expect(answer.status, path).toBe(200);
      expect(await answer.text(), path).not.toContain("<script>alert");
      expect(answer.headers.get("content-security-policy")).toContain("default-src 'none'");
    }
    expect(await (await ask("/directory")).text()).toContain("&lt;script&gt;");
  });
  test("the data has every listed site", async () => {
    await join();
    await approve();
    const data = await (await ask("/directory.json")).json<{ sites: unknown[] }>();
    expect(data.sites).toEqual([{ name: "Shops", url: "https://shops.dev/", about: "", ours: false }]);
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
    for (const path of ["/nope", "/check/localhost", "/check/127.0.0.1", "/directory/pictures/..%2Fx", "/directory/sites/shops.dev", "/directory/shops-dev-p-anna-00000000", "/__proto__", "/check/constructor"]) expect((await ask(path)).status, path).toBe(404);
    expect((await ask("/directory", { method: "POST" })).status).toBe(405);
  });
});
