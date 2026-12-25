import { env } from "cloudflare:test";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { html } from "../src/html.ts";
import { handle } from "../src/index.ts";
import { layout } from "../src/layout.ts";
import { PLACE, sponsorsAt, withSponsors, type Later } from "../src/sponsors.ts";

const MINUTE = 60_000;
const beta = { name: "Beta", href: "https://beta.example/?utm_source=madebyagent&utm_medium=sponsors" };
const gamma = { name: "Gamma", href: "https://gamma.example/" };
/** What cmsfor.app gives, with more in it than this site uses. */
const give = (...sponsors: unknown[]) => () => Response.json({ group: "default", sponsors, rotates_at: "2027-01-01T03:00:00.000Z" });

let answer: () => Response | Promise<Response>;
let asked: string[];
/** The work that goes on after a page is sent. */
let after: Promise<unknown>[];
const later: Later = { waitUntil: (work) => void after.push(work) };

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: Date.parse("2027-01-01T00:00:00Z") });
  [asked, after] = [[], []];
  vi.spyOn(globalThis, "fetch").mockImplementation(async (url) => (asked.push(String(url)), answer()));
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

test("one answer is enough for five minutes, and nothing more than a name and a link is kept", async () => {
  answer = give({ ...beta, slug: "beta", category: null, logo_url: "https://beta.example/logo.png" });
  const sponsors = sponsorsAt("https://cms.example/list");
  expect(await sponsors()).toEqual([beta]);
  expect(await sponsors()).toEqual([beta]);
  expect(asked).toEqual(["https://cms.example/list"]);
});
test("an older list is shown once more, and the next visitor gets the new one", async () => {
  answer = give(beta);
  const sponsors = sponsorsAt("https://cms.example/list");
  await sponsors(later);
  answer = give(gamma);
  vi.advanceTimersByTime(6 * MINUTE);
  expect(await sponsors(later)).toEqual([beta]);
  expect(await sponsors(later)).toEqual([beta]);
  expect(after).toHaveLength(1);
  await Promise.all(after);
  expect(await sponsors(later)).toEqual([gamma]);
});
test.each<[string, () => Response | Promise<Response>]>([
  ["an error", () => new Response("no", { status: 503 })],
  ["no answer", () => Promise.reject(new DOMException("Too late", "TimeoutError"))],
  ["something that isn't JSON", () => new Response("<h1>Hello</h1>")],
  ["no list", () => Response.json({ sponsors: "none" })],
  ["a link that runs code", give(beta, { name: "Bad", href: "javascript:alert(1)" })],
  ["a link that isn't safe", give({ name: "Bad", href: "http://bad.example/" })],
  ["a sponsor without a name", give({ name: " ", href: "https://bad.example/" })],
  ["nothing where a sponsor should be", give(null)],
])("%s gives no sponsors, or leaves the last ones", async (_what, wrong) => {
  answer = wrong;
  const sponsors = sponsorsAt("https://cms.example/list");
  expect(await sponsors()).toEqual([]);
  // It isn't asked again for every visitor.
  await sponsors();
  expect(asked).toHaveLength(1);
  answer = give(beta);
  vi.advanceTimersByTime(2 * MINUTE);
  expect(await sponsors()).toEqual([beta]);
  answer = wrong;
  vi.advanceTimersByTime(6 * MINUTE);
  expect(await sponsors()).toEqual([beta]);
});

test("a name is only text, and without sponsors there is no trace of them", () => {
  const page = `<footer></footer>\n${PLACE}\n</body>`;
  expect(withSponsors(page, [])).toBe("<footer></footer>\n\n</body>");
  expect(withSponsors(page, [{ name: "$& <script>", href: 'https://a.example/?a=1&b="' }])).toContain('<a href="https://a.example/?a=1&amp;b=&quot;" rel="noopener">$&amp; &lt;script&gt;</a>');
});
test("the home page has them, whatever the browser still has, and no other page", async () => {
  // The files of the build aren't here in the tests.
  const file = layout({ title: "Home", description: "", path: "/", body: html`<h1>Home</h1>` });
  const files = { fetch: async (_url: unknown, init?: RequestInit) => (expect(init?.headers).toBeUndefined(), new Response(file, { headers: { etag: '"a"', "content-type": "text/html" } })) };
  const open = (path: string) => handle(new Request(`https://madebyagent.page${path}`, { headers: { "if-none-match": '"a"' } }), { ...env, ASSETS: files as unknown as Fetcher }, undefined, later);
  answer = () => new Response("no", { status: 500 });
  const without = await (await open("/")).text();
  expect(without).toContain("<h1>Home</h1>");
  expect(without).not.toMatch(/sponsors/i);
  answer = give(beta, gamma);
  vi.advanceTimersByTime(2 * MINUTE);
  await open("/");
  await Promise.all(after);
  const home = await open("/");
  expect(home.status).toBe(200);
  expect(home.headers.get("etag")).toBeNull();
  expect(home.headers.get("content-security-policy")).toContain("default-src 'none'");
  const text = await home.text();
  expect(text).toContain('<p id="sponsors">Sponsors</p>');
  expect(text).toContain('<li><a href="https://beta.example/?utm_source=madebyagent&amp;utm_medium=sponsors" rel="noopener">Beta</a></li>');
  expect(new Set(asked)).toEqual(new Set(["https://cmsfor.app/api/v1/sites/site_3f3a9062c969c997161b/sponsors.json?show=5"]));
  expect(await (await open("/check")).text()).not.toContain("sponsors");
});
