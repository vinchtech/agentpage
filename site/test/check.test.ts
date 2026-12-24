import { afterEach, describe, expect, test, vi } from "vitest";
import { canJoin, checkPage, checkSite } from "../src/check.ts";
import { get, publicUrl, readAddress } from "../src/fetch.ts";
import { readManifest, readMarks } from "../src/read.ts";
import { FILE, from, good, HOST, list, manifest, page } from "./web.ts";

const fixes = async (web: ReturnType<typeof good>) => (await checkSite(from(web), "shops.dev")).findings.filter((f) => f.kind === "fix");

describe("addresses", () => {
  test("only ordinary public https sites", () => {
    for (const bad of ["http://shops.dev", "https://localhost", "https://127.0.0.1", "https://2130706433", "https://0x7f.1", "https://[::1]", "https://10.0.0.1/", "https://shops.dev:8443", "https://user@shops.dev", "https://nas.local", "https://a.internal", "https://intranet", "https://x.test", "ftp://shops.dev", "https://169.254.169.254/latest", "https://shops.dev."])
      expect(publicUrl(bad), bad).toBeNull();
    for (const fine of ["https://shops.dev", "https://a-b.shops.co.uk/x?y=1", "https://bücher.de", "https://_x.shops.dev"]) expect(publicUrl(fine), fine).not.toBeNull();
  });
  test("reads what people fill in", () => {
    expect(readAddress(" Shops.dev ")?.href).toBe("https://shops.dev/");
    expect(readAddress("http://shops.dev/p#x")?.href).toBe("https://shops.dev/p");
    for (const bad of ["", "two words", "shops", "javascript:alert(1)", "https://"]) expect(readAddress(bad), bad).toBeNull();
  });
});

describe("opening a page", () => {
  afterEach(() => vi.unstubAllGlobals());
  const web = (answer: (url: string) => Response) => {
    const asked: string[] = [];
    vi.stubGlobal("fetch", async (url: string) => (asked.push(url), answer(url)));
    return asked;
  };
  test("never follows a redirect to a private address", async () => {
    const asked = web(() => new Response(null, { status: 302, headers: { location: "https://127.0.0.1/admin" } }));
    expect(await get("https://shops.dev")).toEqual({ ok: false, why: "address" });
    expect(asked).toEqual(["https://shops.dev/"]);
  });
  test("stops with endless redirects and endless answers", async () => {
    const asked = web(() => new Response(null, { status: 301, headers: { location: "/again" } }));
    expect(await get("https://shops.dev")).toEqual({ ok: false, why: "redirects" });
    expect(asked).toHaveLength(5);
    web(() => new Response(new ReadableStream({ pull: (c) => c.enqueue(new Uint8Array(1000)) })));
    expect(await get("https://shops.dev", { limit: 5000 })).toEqual({ ok: false, why: "large" });
  });
});

describe("a site", () => {
  test("that does everything right", async () => {
    const result = await checkSite(from(good()), "shops.dev");
    expect(result.findings.map((f) => `${f.kind} ${f.id}`)).toEqual(["note 7.2", "ok 7.3", "ok H1", "ok H22", "ok 7.1"]);
    expect(canJoin(result)).toBe(true);
  });
  test("without the file, or with mistakes in it", async () => {
    expect((await fixes({}))[0]).toMatchObject({ id: "7.3", title: "Your file isn’t there" });
    const [found] = await fixes({ ...good(), [FILE]: JSON.stringify({ standard: 0.1, name: "", guide: "http://shops.dev/guide" }) });
    for (const word of ["standard", "name", "guide", '"report" is missing']) expect(found!.text).toContain(word);
    expect((await fixes({ ...good(), [FILE]: "<html>" }))[0]!.text).toContain("JSON");
  });
  test("with a guide or report page that needs an account, or is gone", async () => {
    const login = `<form><input name=p type=password></form>${"x".repeat(300)}`;
    expect((await fixes({ ...good(), [manifest.guide]: login, [manifest.report]: 404 })).map((f) => f.id)).toEqual(["H1", "H22"]);
    expect((await fixes({ ...good(), [manifest.guide]: "down", [manifest.report]: login })).map((f) => f.id)).toEqual(["H1", "H22"]);
  });
  test("with pages that are gone, unmarked or on another site", async () => {
    const found = await fixes({ ...good(), [manifest.pages]: list(`${HOST}/p/anna`, `${HOST}/p/lou`, `${HOST}/p/gone`, "https://other.dev/x", "https://notshops.dev/x"), [`${HOST}/p/lou`]: page("Lou", { mark: null }) });
    expect(found.map((f) => f.id).sort()).toEqual(["7.1", "7.4", "7.4"]);
    expect(found.map((f) => f.title).join()).toContain("2 addresses on your list aren’t yours");
    expect(found.find((f) => f.id === "7.1")!.text).toContain("/p/lou");
  });
  test("with many pages: opens twenty, and says so", async () => {
    const urls = Array.from({ length: 900 }, (_, i) => `${HOST}/p/${i}`);
    const get = from({ ...good(), [manifest.pages]: list(...urls), ...Object.fromEntries(urls.map((u) => [u, page("x")])) });
    const result = await checkSite(get, "shops.dev");
    expect(get.asked.filter((u) => u.includes("/p/"))).toHaveLength(20);
    expect(result.findings.find((f) => f.id === "7.1")!.text).toBe("We looked at 20 of the 900 pages on your list.");
  });
  test("with a megabyte of tags that never end, without reading it again from each of them", async () => {
    const web = { ...good(), [manifest.guide]: "<input ".repeat(140_000), [manifest.pages]: `<urlset>${"<loc>".repeat(200_000)}</urlset>` };
    const { findings } = await checkSite(from(web), "shops.dev");
    expect(findings.map((f) => f.title)).toContain("Your list is empty");
  });
  test("without a list can't join, and has nothing to fix", async () => {
    const { pages: _, ...rest } = manifest;
    const result = await checkSite(from({ ...good(), [FILE]: JSON.stringify(rest) }), "shops.dev");
    expect(result.findings.some((f) => f.kind === "fix")).toBe(false);
    expect(canJoin(result)).toBe(false);
  });
});

describe("a page", () => {
  test("says what is missing", async () => {
    const at = `${HOST}/p/x`;
    const bare = await checkPage(from({ [at]: "<html><body><h1>a</h1><h1>b</h1></body></html>" }), new URL(at));
    expect(bare.findings.map((f) => `${f.kind} ${f.id}`)).toEqual(["fix 7.1", "fix P2", "note P6", "note 7.2"]);
    const fine = await checkPage(from({ [at]: page("Anna") }), new URL(at));
    expect(fine.findings.every((f) => f.kind === "ok")).toBe(true);
  });
  test("marks are found in a shadow root and in any case", async () => {
    const marks = await readMarks(`<html lang=nl><head><TITLE>Caf&eacute; &#x26; bar</TITLE><META NAME="Agent-Page" CONTENT="0.1"></head><body><svg><title>No</title></svg><div><template shadowrootmode="open"><div AI-DISCLOSURE="Human-Only"><h1>Hi</h1></div></template></div></body></html>`);
    expect(marks).toEqual({ version: "0.1", words: "human-only", title: "Café & bar", h1: 1, lang: true });
  });
  test("an icon with an empty <title/> doesn't end the reading", async () => {
    expect(await readMarks('<html lang="en"><svg><title/></svg><title>Anna</title><h1>Hi</h1><div ai-disclosure="human-only"></div>')).toEqual({ version: null, words: "human-only", title: "Anna", h1: 1, lang: true });
  });
  test("a mark in text or a comment doesn't count", async () => {
    expect((await readMarks(`<!-- <meta name="agent-page" content="0.1"> --><p>&lt;meta name="agent-page"&gt;</p>`)).version).toBeNull();
  });
});

test("the checker reads the file as the schema of the standard does", async () => {
  expect(readManifest(JSON.stringify(manifest))).toEqual({ manifest });
  expect(readManifest(JSON.stringify({ ...manifest, more: 1 }))).toHaveProperty("manifest");
  expect(readManifest("[]")).toHaveProperty("problems");
});
