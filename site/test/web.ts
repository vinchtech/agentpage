import type { Get } from "../src/fetch.ts";

/** A made-up internet: addresses with what they answer. Anything else is not found. */
export type Web = Record<string, string | number | "down">;
export const from = (web: Web): Get & { asked: string[] } => {
  const asked: string[] = [];
  const get: Get = async (url) => {
    asked.push(url);
    const found = web[url] ?? 404;
    if (found === "down") return { ok: false, why: "unreachable" };
    return typeof found === "number" ? { ok: true, status: found, url, type: "text/html", text: "" } : { ok: true, status: 200, url, type: "text/html; charset=utf-8", text: found };
  };
  return Object.assign(get, { asked });
};

export const page = (title: string, { mark = "0.1" as string | null, words = "ai-assisted" as string | null } = {}) =>
  `<!doctype html><html lang="en"><head><title>${title}</title>${mark === null ? "" : `<meta name="agent-page" content="${mark}">`}</head><body><div${words ? ` ai-disclosure="${words}"` : ""}><h1>${title}</h1></div></body></html>`;
export const list = (...urls: string[]) => `<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${u}</loc></url>`).join("")}</urlset>`;

export const HOST = "https://shops.dev";
export const FILE = `${HOST}/.well-known/agent-pages.json`;
export const manifest = { standard: "0.1", name: "Shops", guide: `${HOST}/guide.md`, report: `${HOST}/report`, pages: `${HOST}/pages.xml` };
/** A site that does everything right, with two pages. */
export const good = (): Web => ({
  [FILE]: JSON.stringify(manifest),
  [manifest.guide]: "The rules. ".repeat(40),
  [manifest.report]: "<form><textarea></textarea></form>",
  [manifest.pages]: list(`${HOST}/p/anna`, `${HOST}/p/lou`),
  [`${HOST}/p/anna`]: page("Anna"),
  [`${HOST}/p/lou`]: page("Lou", { words: null }),
});
