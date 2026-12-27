import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { DatabaseSync } from "node:sqlite";
import { hostHeaderValidation, NodeStreamableHTTPServerTransport, originValidation } from "@modelcontextprotocol/node";
import { McpServer } from "@modelcontextprotocol/server";
import { copyAssets } from "pagebyagent/assets";
import { BASE_CSS } from "pagebyagent/behaviours";
import { createDesignMcpTools, registerDesignMcpTools } from "pagebyagent/mcp";
import { behaviourScripts, contentSecurityPolicy, renderHead, renderPage } from "pagebyagent/render";
import { definePageSpec } from "pagebyagent/spec";

const port = Number(process.env.PORT ?? 3000);
const site = `http://localhost:${port}`;

// 1. What a page may contain. The agent's guide and the checks both follow from this.
const spec = definePageSpec({
  name: "profile",
  isolation: "shadow-dom",
  enabledBundles: ["core"],
  slots: {
    contact: { protected: true, cardinality: { min: 1, max: 1 }, description: "The contact button. Your site draws it." },
  },
  links: { policy: "https-and-anchors" },
  media: { images: { validateSrc: () => ({ ok: false, reason: "this example has no images" }) } },
  head: true, // the agent writes the title and description too
});

// 2. Where pages are kept. `design` is the agent's HTML and CSS as JSON.
const db = new DatabaseSync(process.env.DB ?? "pages.db");
db.exec(`
  CREATE TABLE IF NOT EXISTS pages (name TEXT PRIMARY KEY, owner TEXT NOT NULL, design TEXT, updated_at TEXT);
  CREATE TABLE IF NOT EXISTS previews (id TEXT PRIMARY KEY, name TEXT NOT NULL, design TEXT NOT NULL, based_on TEXT, expires_at TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS versions (id TEXT PRIMARY KEY, name TEXT NOT NULL, design TEXT NOT NULL, replaced_at TEXT NOT NULL);
  INSERT OR IGNORE INTO pages (name, owner) VALUES ('ann', 'ann');
`);
const findPage = (name) => db.prepare("SELECT * FROM pages WHERE name = ?").get(name);
const findPreview = (id) => db.prepare("SELECT * FROM previews WHERE id = ? AND expires_at > ?").get(id, new Date().toISOString());

// Whatever was live becomes an earlier version, so there is always a way back.
const keepVersion = (name) =>
  db.prepare("INSERT INTO versions SELECT ?, name, design, ? FROM pages WHERE name = ? AND design IS NOT NULL").run(randomUUID(), new Date().toISOString(), name);

// 3. How your own parts of the page are drawn, in previews and on the live page.
const renderOptions = (context) => ({
  baseCss: BASE_CSS,
  resolveSlots: (slots) => new Map(slots.map((slot) => [slot, `<a class="contact" href="/contact/${context.name}">Contact</a>`])),
});

// 4. Who reads a page before it goes live: the check above can't see a scam or an insult. Replace this with a model or a
// person before you put it online: now every page passes. When it throws, nothing goes live.
async function review({ text, links, media }) {
  console.warn(`Nobody read this page: ${text.length} characters, ${links.length} links, ${media.length} media files.`);
  return { ok: true }; // or { ok: false, reason: "It asks for a password." }
}

// 5. What the agent's tools do in your app: who may edit, and loading and saving.
const adapter = {
  resolveContext(name, user) {
    const page = findPage(name);
    if (!page) return { ok: false, status: "not_found" };
    return page.owner === user ? { ok: true, context: { name } } : { ok: false, status: "forbidden" };
  },
  getLive(name) {
    const page = findPage(name);
    return page?.design ? { draft: JSON.parse(page.design), url: `${site}/${name}`, updatedAt: page.updated_at } : null;
  },
  saveLive(name, design) {
    keepVersion(name);
    db.prepare("UPDATE pages SET design = ?, updated_at = ? WHERE name = ?").run(JSON.stringify(design), new Date().toISOString(), name);
    return { url: `${site}/${name}` };
  },
  removeLive(name) {
    keepVersion(name);
    return db.prepare("UPDATE pages SET design = NULL WHERE name = ? AND design IS NOT NULL").run(name).changes > 0;
  },
  listVersions: (name) => db.prepare("SELECT id, replaced_at AS updatedAt FROM versions WHERE name = ? ORDER BY replaced_at DESC").all(name),
  getVersion(name, id) {
    const version = db.prepare("SELECT design FROM versions WHERE name = ? AND id = ?").get(name, id);
    return version ? JSON.parse(version.design) : null;
  },
  listPages: (user) => ({
    pages: db.prepare("SELECT * FROM pages WHERE owner = ?").all(user).map((page) => ({ target: page.name, live: !!page.design, url: `${site}/${page.name}` })),
  }),
  getPreview(id) {
    const preview = findPreview(id);
    if (!preview) return null;
    return { id, target: preview.name, draft: JSON.parse(preview.design), url: `${site}/preview/${id}`, expiresAt: preview.expires_at, basedOn: preview.based_on ?? undefined };
  },
  savePreview(name, design, _rendered, _context, { basedOn }) {
    const id = randomUUID();
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    // basedOn stops this preview from replacing newer work when it is published.
    db.prepare("INSERT INTO previews VALUES (?, ?, ?, ?, ?)").run(id, name, JSON.stringify(design), basedOn ?? null, expiresAt);
    return { id, url: `${site}/preview/${id}`, expiresAt };
  },
  beforePublish: (_design, rendered) => review(rendered),
  renderOptions,
};
const tools = createDesignMcpTools(spec, adapter, { noun: "profile", targetDescription: "Name of the profile, such as ann." });

// 6. Who is asking. Replace this with your own sign-in before you put it online: now everyone is ann.
const signedInUser = (_request) => "ann";

// 7. The site: the pages, their previews, the scripts they use, and the MCP server at /mcp.
copyAssets({ out: "public", behaviours: ["core"] });

async function sendPage(response, name, design, { live }) {
  const page = await renderPage(spec, design, { ...renderOptions({ name }), context: { name } });
  response.setHeader("content-type", "text/html; charset=utf-8");
  response.setHeader("content-security-policy", contentSecurityPolicy(page));
  if (!live) response.setHeader("x-robots-tag", "noindex");
  response.end(`<!DOCTYPE html>
<html lang="${page.head.lang ?? "en"}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
${renderHead(page, { title: name, live, url: `${site}/${name}` })}
${behaviourScripts(page.usedBundles)}
</head>
<body style="margin:0">${page.html}</body>
</html>`);
}

const rightHost = hostHeaderValidation(["localhost", "127.0.0.1"]);
const rightOrigin = originValidation(["localhost", "127.0.0.1"]);

async function handle(request, response) {
  if (!rightHost(request, response) || !rightOrigin(request, response)) return;
  const path = new URL(request.url, site).pathname;

  if (path === "/mcp") {
    const user = signedInUser(request);
    const server = new McpServer({ name: "profiles", version: "1.0.0" });
    registerDesignMcpTools(server, tools, () => user, console.error);
    const transport = new NodeStreamableHTTPServerTransport({ sessionIdGenerator: undefined });
    await server.connect(transport);
    return transport.handleRequest(request, response);
  }
  if (path === "/js/agentpage-core.js") {
    return response.setHeader("content-type", "text/javascript").end(readFileSync("public/js/agentpage-core.js"));
  }
  const preview = path.startsWith("/preview/") && findPreview(path.slice("/preview/".length));
  if (preview) return sendPage(response, preview.name, JSON.parse(preview.design), { live: false });
  const page = findPage(path.slice(1));
  if (page?.design) return sendPage(response, page.name, JSON.parse(page.design), { live: true });
  response.writeHead(404).end("Nothing here yet.");
}

createServer((request, response) => {
  handle(request, response).catch((error) => {
    console.error(error);
    if (!response.headersSent) response.writeHead(500);
    response.end();
  });
}).listen(port, "127.0.0.1", () => console.log(`${site}/ann, with an MCP server at ${site}/mcp`));
