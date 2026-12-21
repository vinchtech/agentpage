// The chat app's side of MCP Apps: it opens the viewer the server offers as `ui://` in a sandboxed frame and answers it.
const $ = (id) => document.getElementById(id);
const frame = $("viewer"), box = $("frame"), log = $("log");
const query = new URLSearchParams(location.search);
let mode = "inline";
let result = null;
let started = false;

const post = (url, body) =>
  fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json());
const send = (msg) => frame.contentWindow.postMessage({ jsonrpc: "2.0", ...msg }, "*");
const note = (dir, msg) => {
  log.textContent += `${dir} ${msg.method ?? `answer ${msg.id}`} ${JSON.stringify(msg.params ?? msg.result ?? {}).slice(0, 160)}\n`;
  log.scrollTop = log.scrollHeight;
};
const reply = (id, value) => send({ id, result: value });

const context = () => ({
  theme: $("dark").checked ? "dark" : "light",
  displayMode: mode,
  availableDisplayModes: $("canfull").checked ? ["inline", "fullscreen"] : ["inline"],
});
// Without these the viewer only shows the page, as in a chat where buttons in apps do nothing.
const capabilities = () => ($("canact").checked ? { serverTools: {}, openLinks: {}, message: { text: {} }, updateModelContext: { text: {} } } : {});
const APP_TOOLS = { render_design_view: "view", publish_design: "publish" };
const contextChanged = () => started && send({ method: "ui/notifications/host-context-changed", params: context() });

function setMode(next) {
  if (next === "fullscreen" && !$("canfull").checked) next = "inline";
  mode = next;
  box.classList.toggle("full", mode === "fullscreen");
}

window.addEventListener("message", async (ev) => {
  if (ev.source !== frame.contentWindow || ev.data?.jsonrpc !== "2.0") return;
  const m = ev.data;
  note("viewer:", m);
  if (m.method === "ui/initialize") {
    started = true;
    reply(m.id, { protocolVersion: m.params.protocolVersion, hostInfo: { name: "mock-chat", version: "1" }, hostCapabilities: capabilities(), hostContext: context() });
  } else if (m.method === "ui/notifications/initialized") {
    send({ method: "ui/notifications/tool-input", params: { arguments: { target: $("target").value } } });
    send({ method: "ui/notifications/tool-result", params: { structuredContent: result } });
  } else if (m.method === "ui/notifications/size-changed") {
    const limit = $("cap").checked ? 600 : Infinity;
    frame.style.height = `${Math.min(m.params.height, limit)}px`;
  } else if (m.method === "ui/request-display-mode") {
    setMode(m.params.mode);
    reply(m.id, { mode });
  } else if (m.method === "ui/open-link") {
    window.open(m.params.url, "_blank", "noopener");
    reply(m.id, {});
  } else if (m.method === "ui/message") {
    const bubble = document.createElement("div");
    bubble.className = "bubble";
    bubble.textContent = m.params.content.map((c) => c.text ?? "").join("\n");
    $("said").append(bubble);
    reply(m.id, {});
  } else if (m.method === "ui/update-model-context") {
    reply(m.id, {});
  } else if (m.method === "tools/call") {
    // A chat app only lets the viewer call tools the server allows it to.
    if (!Object.hasOwn(APP_TOOLS, m.params.name)) return send({ id: m.id, error: { code: -32602, message: "Not an app tool" } });
    const out = await post(`/api/tools/${APP_TOOLS[m.params.name]}`, m.params.arguments);
    reply(m.id, { structuredContent: out, isError: out.status !== "ok" });
  }
});

async function open(input) {
  started = false;
  setMode("inline");
  log.textContent = "";
  $("said").textContent = "";
  result = input;
  $("call").textContent = `preview_design: ${result.status}`;
  $("link").hidden = !result.preview_url;
  if (result.preview_url) $("link").href = result.preview_url;
  frame.style.height = "";
  frame.srcdoc = await fetch("/api/viewer").then((r) => r.text());
}

async function previewLive() {
  const target = $("target").value;
  const live = await post("/api/tools/get", { target, include_source: true });
  await open(await post("/api/tools/preview", { target, html: live.html ?? "<h1>Empty page</h1>", css: live.css ?? "" }));
}
$("target").onchange = previewLive;
$("again").onclick = previewLive;
$("broken").onclick = async () => {
  const draft = await fetch("/api/broken").then((r) => r.json());
  await open(await post("/api/tools/preview", { target: $("target").value, ...draft }));
};
$("dark").onchange = contextChanged;
$("canfull").onchange = () => {
  if (!$("canfull").checked) setMode("inline");
  contextChanged();
};
$("cap").onchange = $("canact").onchange = () => (frame.srcdoc = frame.srcdoc);
$("leave").onclick = () => {
  setMode("inline");
  contextChanged();
};
$("narrow").onchange = () => (document.querySelector(".chat").style.width = $("narrow").checked ? "24rem" : "");

if (query.get("target")) $("target").value = query.get("target");
const id = query.get("preview");
if (id) await open({ status: "ok", preview_id: id, preview_url: `${location.origin}/preview/${encodeURIComponent(id)}` });
else await previewLive();
