// The playground: a neutral site around pagebyagent. `pnpm playground` builds pagebyagent and starts this.
// PORT (default 4400), HOST (default 127.0.0.1) and PUBLIC_URL (the address you open it at) can be set.
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { hostHeaderValidation, NodeStreamableHTTPServerTransport, originValidation } from "@modelcontextprotocol/node";
import { McpServer } from "@modelcontextprotocol/server";
import { memorySkillFiles, SkillsExtension } from "@modelcontextprotocol/server/ext/skills";
import { copyAssets } from "pagebyagent/assets";
import { BEHAVIOUR_BUNDLES, BEHAVIOUR_CATALOG } from "pagebyagent/behaviours/manifest";
import { behaviourScripts } from "pagebyagent/render";
import { AGENT_PAGES_PATH, buildAgentPagesManifest } from "pagebyagent/standard";
import { formatIssues } from "pagebyagent";
import { createHost } from "./host.mjs";
import { mediaFile } from "./media.mjs";
import { modelFile } from "./model.mjs";
import { BEHAVIOUR_SAMPLES, BROKEN_DRAFT } from "./samples.mjs";
import { SCENE_SAMPLES } from "./scenes.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT ?? 4400);
const bind = process.env.HOST ?? "127.0.0.1";
const origin = new URL(process.env.PUBLIC_URL ?? `http://localhost:${port}`).origin;

const assetsDir = join(here, ".assets");
const copied = copyAssets({
  out: assetsDir,
  behaviours: "all",
  three: true,
  fonts: ["fraunces", "inter-tight"],
  icons: ["lucide"],
  iconNamesOut: join(assetsDir, "icon-names.json"),
  nodeModulesDir: join(here, "..", "node_modules"),
});
if (copied.missing.length) throw new Error(`Missing: ${copied.missing.join(", ")}. Run pnpm install.`);

const host = createHost({ origin, assetsDir });
const tool = new Map(host.tools.map((t) => [t.key, t]));
const caller = { user: "local" };
const skills = await SkillsExtension.load(memorySkillFiles(host.skill.files), { strict: true });

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const NAV = [["/", "Pages"], ["/editor", "Editor"], ["/chat", "Mock chat"], ["/behaviours", "Behaviours"], ["/scenes", "3D scenes"], ["/guide", "Guide"]];

function layout({ title, path = "", body, head = "", about = `<meta name="robots" content="noindex"><title>${esc(title)}</title>`, lang = "en", foot = true }) {
  const nav = NAV.map(([href, label]) => `<a href="${href}"${href === path ? ' aria-current="page"' : ""}>${label}</a>`).join("");
  return `<!DOCTYPE html>
<html lang="${esc(lang)}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">${about}<link rel="icon" href="data:,"><link rel="stylesheet" href="/site.css">${head}</head>
<body>
<header class="top"><strong><a href="/">Example Host</a></strong><nav>${nav}</nav></header>
${body}
${foot ? `<footer class="foot">A made-up site for trying pagebyagent. Nothing here is saved. <a href="/report">Report a page</a></footer>` : ""}
</body></html>`;
}

/** A designed page on its own, for the editor's frame. */
const bareDocument = (r) =>
  `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><base href="${origin}/"><style>body{margin:0}</style></head><body>${r.html}${behaviourScripts(r.usedBundles, `${origin}/js`)}</body></html>`;

const pageOptions = () => host.pages().map((p) => `<option value="${p.slug}">${esc(p.title)}</option>`).join("");

async function sendDesigned(res, title, draft, target, { live = false } = {}) {
  const r = await host.render(draft, target);
  const notice = live ? "" : `<div class="notice" role="status">Preview, not published yet.</div>`;
  const about = host.head(r, title, { live, url: `${origin}/p/${target}` });
  const page = layout({ about, lang: r.head.lang, body: `${notice}<main>${r.html}</main>`, head: behaviourScripts(r.usedBundles) });
  send(res, 200, page, undefined, { "content-security-policy": host.policy(r) });
}

function homePage() {
  const rows = host
    .pages()
    .map((p) => `<li><span>${esc(p.title)} <span class="muted">${p.slug}</span></span>${p.live ? `<a href="/p/${p.slug}">View</a>` : `<span class="muted">nothing published</span>`}<a href="/editor?target=${p.slug}">Edit</a><a href="/chat?target=${p.slug}">Show in chat</a></li>`)
    .join("");
  return layout({
    title: "Example Host",
    path: "/",
    body: `<main class="wrap"><h1>Pages</h1><p class="muted">Everything is kept in memory: restarting puts these back.</p><ul class="list">${rows}</ul>
<h2>Connect an agent</h2><p>Add this address as an MCP server, then ask for a new design for one of the pages above.</p><pre>${origin}/mcp</pre><p>With Claude Code:</p><pre>claude mcp add --transport http example-host ${origin}/mcp</pre>
<p>The server also offers a <a href="/skill/SKILL.md">skill</a>, which tells an agent when and how to use it. For an agent that doesn't read skills from MCP servers, install it as a file. With Claude Code:</p><pre>mkdir -p ~/.claude/skills/${host.skill.name} && curl -o ~/.claude/skills/${host.skill.name}/SKILL.md ${origin}/skill/SKILL.md</pre></main>`,
  });
}

const editorPage = (target) =>
  layout({
    title: "Editor",
    path: "/editor",
    foot: false,
    head: `<script type="module" src="/editor.js"></script>`,
    body: `<div class="bar"><label>Page <select id="target">${pageOptions().replace(`value="${esc(target)}"`, (m) => `${m} selected`)}</select></label><button id="broken" type="button">Load a broken draft</button><span id="status" role="status"></span>
<span class="push"></span><button type="button" data-width="100%" aria-pressed="true">Full width</button><button type="button" data-width="768px">Tablet</button><button type="button" data-width="390px">Phone</button>
<button id="preview" type="button">Open preview</button><button id="chat" type="button">Show in chat</button><button id="publish" type="button">Publish</button></div>
<main class="editor"><div class="panes"><label for="html">HTML</label><textarea id="html" spellcheck="false"></textarea><label for="css">CSS</label><textarea id="css" spellcheck="false"></textarea><ul id="issues" class="issues" aria-label="Problems"></ul></div>
<div class="stage"><iframe id="page" title="The page" sandbox="allow-scripts allow-popups"></iframe></div></main>`,
  });

const chatPage = () =>
  layout({
    title: "Mock chat",
    path: "/chat",
    foot: false,
    head: `<script type="module" src="/chat.js"></script>`,
    body: `<div class="bar"><label>Page <select id="target">${pageOptions()}</select></label><button id="again" type="button">Preview the live page</button><button id="broken" type="button">Preview a broken draft</button>
<span class="push"></span><label><input type="checkbox" id="canfull" checked> Offers full screen</label><label><input type="checkbox" id="canact" checked> Lets the viewer act</label><label><input type="checkbox" id="cap"> Limits height</label><label><input type="checkbox" id="narrow"> Narrow</label><label><input type="checkbox" id="dark"> Dark</label></div>
<main class="chat"><div class="bubble">Show me the new design.</div><div class="tool" id="call"></div>
<div class="frame" id="frame"><div class="host-bar"><span>Mock chat, full screen</span><button id="leave" type="button">Back to the chat</button></div><iframe id="viewer" title="Design preview" sandbox="allow-scripts" allow="clipboard-write *"></iframe></div>
<div>Here it is. You can also <a id="link" target="_blank" hidden>open the preview in your browser</a>.</div>
<div id="said" class="said"></div>
<details><summary>Messages from the viewer</summary><pre class="log" id="log"></pre></details></main>`,
  });

async function behavioursPage() {
  const sections = await Promise.all(
    BEHAVIOUR_BUNDLES.map(async (bundle) => {
      const cards = await Promise.all(
        Object.values(BEHAVIOUR_CATALOG)
          .filter((b) => b.bundle === bundle)
          .map(async (b) => {
            const s = BEHAVIOUR_SAMPLES[b.name];
            const html = s.html.replaceAll("{media}", host.media);
            const r = await host.renderSample({ html, css: s.css ?? "" });
            const problems = formatIssues([...r.errors, ...r.warnings.filter((w) => w.code !== "html-h1-count")]).map((i) => `<p class="problem">${esc(i.message)}</p>`).join("");
            return `<article class="sample" id="${b.name}"><h3>${b.name}</h3><p class="muted">${esc(s.tip ?? b.description)}</p><div class="page">${r.html}</div>${problems}<details><summary>Source</summary><pre>${esc(s.html)}</pre>${s.css ? `<pre>${esc(s.css)}</pre>` : ""}</details></article>`;
          }),
      );
      return `<h2>${bundle}</h2><div class="grid">${cards.join("")}</div>`;
    }),
  );
  return layout({
    title: "Behaviours",
    path: "/behaviours",
    head: behaviourScripts(BEHAVIOUR_BUNDLES),
    body: `<main class="wrap"><h1>Behaviours</h1><p class="muted">All ${Object.keys(BEHAVIOUR_CATALOG).length}, each in a page of its own. With reduced motion switched on, the moving ones stay still.</p>${sections.join("")}</main>`,
  });
}

async function scenesPage() {
  const cards = await Promise.all(
    SCENE_SAMPLES.map(async (s) => {
      const r = await host.renderSample(s);
      const problems = formatIssues([...r.errors, ...r.warnings.filter((w) => w.code !== "html-h1-count")]).map((i) => `<p class="problem">${esc(i.message)}</p>`).join("");
      return `<article class="sample" id="${s.name}"><h3>${esc(s.title)}</h3><p class="muted">${esc(s.tip)}</p><div class="page">${r.html}</div>${problems}<details><summary>Source</summary><pre>${esc(s.html)}</pre>${s.css ? `<pre>${esc(s.css)}</pre>` : ""}</details></article>`;
    }),
  );
  return layout({
    title: "3D scenes",
    path: "/scenes",
    head: behaviourScripts(["scene", "motion"]),
    body: `<main class="wrap"><h1>3D scenes</h1><p class="muted">three.js code written by a page's author, each in a sandboxed frame without a network.</p>${cards.join("")}</main>`,
  });
}

async function guidePage() {
  const guide = await tool.get("guide").run({}, caller);
  return layout({ title: "Guide", path: "/guide", body: `<main class="wrap"><h1>What the agent reads</h1><p class="muted">Generated from this site's page spec.</p><pre style="white-space:pre-wrap">${esc(guide.markdown ?? JSON.stringify(guide, null, 2))}</pre></main>` });
}

function mcpServer() {
  const server = new McpServer({ name: "example-host", version: "1.0.0" }, { instructions: "A made-up site for trying pagebyagent. Read the design guide first, then preview, then publish.", extensions: [skills] });
  host.register(server, () => caller, (err, name) => console.error(name, err));
  return server;
}

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".json": "application/json", ".svg": "image/svg+xml", ".wav": "audio/wav" };
// The editor's and viewer's frames have no origin of their own, and fonts are only shared with those that are allowed.
const OPEN = { "access-control-allow-origin": "*" };

function sendFile(res, root, path) {
  const file = normalize(join(root, path));
  if (!file.startsWith(root) || !TYPES[extname(file)] || !existsSync(file)) return send(res, 404, layout({ title: "Not found", body: `<main class="wrap"><h1>Not found</h1></main>` }));
  res.writeHead(200, { "content-type": TYPES[extname(file)], "cache-control": "no-cache", ...OPEN }).end(readFileSync(file));
}
const send = (res, status, body, type = "text/html; charset=utf-8", headers = {}) => res.writeHead(status, { "content-type": type, "cache-control": "no-store", ...headers }).end(body);
const sendJson = (res, value, headers) => send(res, 200, JSON.stringify(value), "application/json", headers);

async function readJson(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 2_000_000) throw new Error("Too large");
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
}

const names = [...new Set(["localhost", "127.0.0.1", new URL(origin).hostname])];
const validHost = hostHeaderValidation(names);
const validOrigin = originValidation(names);

async function handle(req, res) {
  // No sign-in here, so only pages of this site itself may write to it.
  if (!validHost(req, res)) return;
  const url = new URL(req.url, origin);
  const path = url.pathname;

  if (path === "/mcp") {
    if (!validOrigin(req, res)) return;
    const transport = new NodeStreamableHTTPServerTransport({ sessionIdGenerator: undefined });
    await mcpServer().connect(transport);
    return transport.handleRequest(req, res);
  }

  if (req.method === "POST") {
    if (!validOrigin(req, res)) return;
    const input = await readJson(req);
    if (path === "/api/check") {
      const r = await host.check({ html: input.html ?? "", css: input.css ?? "" }, input.target);
      const list = (issues, where, level) => formatIssues(issues).map((i) => ({ ...i, in: where, level }));
      const isCss = (i) => i.code.startsWith("css-");
      return sendJson(res, {
        document: bareDocument(r),
        issues: [
          ...list(r.htmlErrors, "html", "error"),
          ...list(r.cssErrors, "css", "error"),
          ...list(r.warnings.filter((i) => !isCss(i)), "html", "warning"),
          ...list(r.warnings.filter(isCss), "css", "warning"),
        ],
      });
    }
    const wanted = /^\/api\/tools\/([a-z]+)$/.exec(path)?.[1];
    if (wanted && tool.has(wanted)) return sendJson(res, await tool.get(wanted).run(input, caller));
    return send(res, 404, "Not found", "text/plain");
  }

  if (path === "/") return send(res, 200, homePage());
  if (path === "/editor") return send(res, 200, editorPage(url.searchParams.get("target") ?? "workshop"));
  if (path === "/chat") return send(res, 200, chatPage());
  if (path === "/behaviours") return send(res, 200, await behavioursPage());
  if (path === "/scenes") return send(res, 200, await scenesPage());
  if (path === "/skill/SKILL.md") return send(res, 200, host.skill.markdown, "text/markdown; charset=utf-8");
  if (path === AGENT_PAGES_PATH) return sendJson(res, buildAgentPagesManifest({ name: "Example Host", guide: `${origin}/guide`, mcp: `${origin}/mcp`, report: `${origin}/report` }));
  if (path === "/report") return send(res, 200, layout({ title: "Report a page", body: `<main class="wrap"><h1>Report a page</h1><p>On a real site, visitors tell you here what is wrong with a page. This made-up one keeps nothing.</p></main>` }));
  if (path === "/guide") return send(res, 200, await guidePage());
  if (path === "/api/viewer") return send(res, 200, await host.viewer.html(), "text/plain; charset=utf-8");
  if (path === "/api/broken") return sendJson(res, BROKEN_DRAFT);
  if (path === "/api/view") return sendJson(res, await tool.get("view").run(Object.fromEntries(url.searchParams), caller), OPEN);

  const live = /^\/p\/([a-z-]+)$/.exec(path)?.[1];
  if (live && host.getLive(live)) return sendDesigned(res, host.pages().find((p) => p.slug === live).title, host.getLive(live).draft, live, { live: true });
  const preview = /^\/preview\/(\w+)$/.exec(path)?.[1];
  const stored = preview && host.getPreview(preview);
  if (stored?.publishedUrl) return res.writeHead(302, { location: stored.publishedUrl, "cache-control": "no-store" }).end();
  if (stored) return sendDesigned(res, "Preview", stored.draft, stored.target);

  const drawn = path.startsWith("/media/") && mediaFile(path.slice(7));
  const model = path.startsWith("/media/") && modelFile(path.slice(7));
  if (model) return res.writeHead(200, { "content-type": "model/gltf-binary", ...OPEN }).end(model);
  if (drawn) return res.writeHead(200, { "content-type": TYPES[extname(path)], ...OPEN }).end(drawn);
  if (/^\/(js|fonts|icons|css)\//.test(path)) return sendFile(res, assetsDir, path);
  return sendFile(res, join(here, "public"), path);
}

createServer((req, res) => {
  handle(req, res).catch((err) => {
    console.error(err);
    if (!res.headersSent) send(res, 500, "Something went wrong; see the terminal.", "text/plain");
  });
}).listen(port, bind, () => console.log(`Playground: ${origin}\nMCP server: ${origin}/mcp`));
