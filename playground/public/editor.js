const $ = (id) => document.getElementById(id);
const html = $("html"), css = $("css"), frame = $("page"), issues = $("issues"), status = $("status");
let previewId = null;
let run = 0;

const post = (url, body) =>
  fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json());

function goTo(area, line, column) {
  const start = area.value.split("\n").slice(0, line - 1).join("\n").length + (line > 1 ? 1 : 0) + Math.max(0, column - 1);
  area.focus();
  area.setSelectionRange(start, start + 1);
  area.scrollTop = (line - 3) * 20;
}

async function check() {
  const mine = ++run;
  const res = await post("/api/check", { target: $("target").value, html: html.value, css: css.value });
  if (mine !== run) return; // a newer check is on its way
  frame.srcdoc = res.document;
  issues.replaceChildren(
    ...res.issues.map((i) => {
      const li = document.createElement("li");
      const b = document.createElement("button");
      b.type = "button";
      b.className = i.level;
      b.textContent = `${i.in.toUpperCase()} ${i.line}:${i.column}  ${i.message}`;
      b.onclick = () => goTo(i.in === "css" ? css : html, i.line, i.column);
      li.append(b);
      return li;
    }),
  );
  const errors = res.issues.filter((i) => i.level === "error").length;
  status.textContent = errors ? `${errors} to fix before it can be published` : "Passes the checks";
}

let timer;
const changed = () => {
  previewId = null;
  clearTimeout(timer);
  timer = setTimeout(check, 250);
};
html.oninput = css.oninput = changed;

async function load() {
  const res = await post("/api/tools/get", { target: $("target").value, include_source: true });
  html.value = res.html ?? "";
  css.value = res.css ?? "";
  previewId = null;
  await check();
}
$("target").onchange = load;
$("broken").onclick = async () => {
  const draft = await fetch("/api/broken").then((r) => r.json());
  html.value = draft.html;
  css.value = draft.css;
  previewId = null;
  await check();
};

async function preview() {
  const res = await post("/api/tools/preview", { target: $("target").value, html: html.value, css: css.value });
  if (res.status !== "ok") {
    status.textContent = "Refused: fix the errors first";
    return null;
  }
  previewId = res.preview_id;
  return res;
}
$("preview").onclick = async () => {
  const res = await preview();
  if (res) window.open(res.preview_url, "_blank");
};
$("chat").onclick = async () => {
  const res = await preview();
  if (res) location.href = `/chat?target=${encodeURIComponent($("target").value)}&preview=${res.preview_id}`;
};
$("publish").onclick = async () => {
  if (!previewId && !(await preview())) return;
  const res = await post("/api/tools/publish", { target: $("target").value, from_preview: previewId });
  status.textContent = res.status === "ok" ? "Published" : `Refused: ${JSON.stringify(res)}`;
};
for (const b of document.querySelectorAll("[data-width]")) {
  b.onclick = () => {
    frame.style.width = b.dataset.width;
    document.querySelectorAll("[data-width]").forEach((o) => o.setAttribute("aria-pressed", String(o === b)));
  };
}
await load();
