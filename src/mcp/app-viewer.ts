// Optional SEP-1865 MCP App (`ui://`) live preview viewer.
// One self-contained HTML resource renders a sanitized design inside a Shadow DOM in MCP App hosts (Claude Desktop,
// VS Code, Antigravity, ...), with a desktop/phone width toggle and, where the host supports it, full screen, approving
// the preview and asking for changes. It speaks the MCP Apps postMessage protocol directly
// (no `@modelcontextprotocol/ext-apps` dependency): it receives the design tool's input/result, then loads the rendered
// view through an app-only tool (`serverTools`) or, for hosts that don't proxy tool calls from views, a public GET.
// Hosts cache viewers by URI, so `previewViewerUri()` puts the deploy id in it.
import { z } from "zod";
import { DEFAULT_BEHAVIOUR_PREFIX } from "../behaviours/manifest.js";
import { VIDEO_PLAYER_ORIGINS, escAttr, escText } from "../sanitize/index.js";
import { escStyleText } from "../sanitize/css.js";
import type { DesignDraft } from "../edits/index.js";
import { renderPage, type RenderPageResult } from "../render/index.js";
import type { PageSpec } from "../spec/index.js";
import { pageInput, resolveAccess, type DesignFields, type DesignHostAdapter, type DesignMcpTool, type DesignToolResult } from "./tools.js";

export const MCP_APP_MIME = "text/html;profile=mcp-app";
export const MCP_APPS_PROTOCOL_VERSION = "2026-01-26";
export const DEFAULT_VIEW_TOOL_NAME = "render_design_view";

/** Versioned viewer URI: `ui://app/design-view.<deploy>.html`, so hosts never keep a stale cached viewer. */
export function previewViewerUri(baseUri: string, deployId?: string | null): string {
  const base = baseUri.replace(/\.html$/i, "");
  const build = (deployId ?? "").replace(/[^A-Za-z0-9]/g, "").slice(0, 12);
  return `${base}${build ? `.${build}` : ""}.html`;
}

/** `_meta` for a model-facing tool that opens the viewer (current and older MCP Apps keys). */
export function toolUiMeta(resourceUri: string): Record<string, unknown> {
  return { ui: { resourceUri }, "ui/resourceUri": resourceUri };
}

export interface ViewerCspOptions {
  /** Origins images, fonts and media load from (the host site, its image CDN). */
  resourceDomains?: readonly string[];
  /** Origins the viewer may fetch (the HTTP fallback's origin). */
  connectDomains?: readonly string[];
  /** Origins allowed in iframes (default: YouTube nocookie + Vimeo players). */
  frameDomains?: readonly string[];
  /**
   * For pages with 3D scenes: public address of the `js/scene/` folder, such as `https://your-app.example/js/scene/`.
   * Its origin may be framed, and the scenes' files fetched from `resourceDomains`. Without it, or in a chat app that
   * allows no frames, a scene shows its poster or label.
   */
  sceneBaseUrl?: string;
}

const ORIGIN_RE = /^https?:\/\/[A-Za-z0-9.-]+(?::\d{1,5})?$/;

function cleanOrigins(list: readonly string[] | undefined): string[] {
  const out = new Set<string>();
  for (const raw of list ?? []) {
    try {
      const origin = new URL(raw).origin;
      if (ORIGIN_RE.test(origin)) out.add(origin);
    } catch {
      /* skip invalid */
    }
  }
  return [...out];
}

/** The origins the viewer may use, for its own policy and the chat app's alike. */
function viewerOrigins(options: ViewerCspOptions & { httpFallbackUrl?: string }): { resource: string[]; connect: string[]; frames: string[] } {
  const scene = options.sceneBaseUrl ? [options.sceneBaseUrl] : [];
  return {
    resource: cleanOrigins(options.resourceDomains),
    connect: cleanOrigins([...(options.connectDomains ?? []), ...(options.httpFallbackUrl ? [options.httpFallbackUrl] : []), ...(scene.length ? (options.resourceDomains ?? []) : [])]),
    frames: cleanOrigins([...(options.frameDomains ?? VIDEO_PLAYER_ORIGINS), ...scene]),
  };
}

/** Resource `_meta` (CSP + display) for the viewer resource. */
export function previewViewerResourceMeta(options: ViewerCspOptions & { prefersBorder?: boolean } = {}): Record<string, unknown> {
  const { resource, connect, frames: frameDomains } = viewerOrigins(options);
  return {
    ui: {
      prefersBorder: options.prefersBorder ?? false,
      csp: {
        resourceDomains: resource,
        connectDomains: connect,
        ...(frameDomains.length ? { frameDomains } : {}),
      },
      // For "Copy link". Without it the viewer shows the link to copy by hand.
      permissions: { clipboardWrite: {} },
    },
  };
}

/** The data the viewer renders (what the view tool and the HTTP fallback return). */
export interface ViewerPayload {
  status: "ok";
  kind: "live" | "preview";
  title?: string;
  url?: string;
  previewId?: string;
  publishedUrl?: string;
  expiresAt?: string;
  /** Full stylesheet for the shadow root (base + theme + fonts + author CSS). */
  css: string;
  /** Root element HTML (`<div class="<rootClass>">…</div>`), already sanitized. */
  bodyHtml: string;
  bundles: string[];
  /** The site's own behaviour prefix, when it has one: the bundles find the page's attributes by it. */
  prefix?: string;
}

/** Convert a render result into a viewer payload. */
export function viewerPayloadFromRender<TContext>(
  spec: PageSpec<TContext>,
  rendered: RenderPageResult,
  extra: Omit<ViewerPayload, "status" | "css" | "bodyHtml" | "bundles" | "prefix">,
): ViewerPayload {
  return {
    status: "ok",
    ...extra,
    css: rendered.css,
    bodyHtml: rendered.rootHtml,
    bundles: rendered.usedBundles,
    ...(spec.behaviourPrefix !== DEFAULT_BEHAVIOUR_PREFIX ? { prefix: spec.behaviourPrefix } : {}),
  };
}

export interface DesignViewToolOptions {
  name?: string;
  targetField?: string;
  /** Public URL of the live design (for the "open" button). */
  liveUrl?: (target: string, liveStoredUrl: string) => string;
  /** Viewer resource URI, for `_meta.ui.resourceUri` on the app-only tool. */
  resourceUri?: string;
}

/**
 * App-only tool (`_meta.ui.visibility: ["app"]`) the viewer calls to get a rendered live design or preview.
 * Uses the same adapter and renderer as the design tools, so the view matches the real page.
 */
export function createDesignViewTool<TContext, TCaller, TFields extends DesignFields = DesignFields>(
  spec: PageSpec<TContext>,
  adapter: DesignHostAdapter<TContext, TCaller, TFields>,
  options: DesignViewToolOptions = {},
): DesignMcpTool<TCaller> {
  const targetField = options.targetField ?? "target";
  const inputSchema = z.object({
    [targetField]: z.string().trim().min(1).max(200).describe("Which page to show."),
    preview_id: z.string().trim().min(1).max(128).optional().describe("Show this stored preview instead of the live design."),
  });
  return {
    key: "view",
    name: options.name ?? DEFAULT_VIEW_TOOL_NAME,
    title: "Render design view",
    description: "App-only tool for the design viewer: returns the sanitized shadow-root HTML and CSS of a live design or preview.",
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false, title: "Render design view" },
    inputSchema,
    _meta: { ui: { visibility: ["app"], ...(options.resourceUri ? { resourceUri: options.resourceUri } : {}) } },
    async run(raw, caller): Promise<DesignToolResult> {
      const parsed = inputSchema.safeParse(raw ?? {});
      if (!parsed.success) return { status: "invalid", errors: { _: parsed.error.issues[0]?.message ?? "Invalid input" } };
      const input = parsed.data as Record<string, unknown>;
      const target = input[targetField] as string;
      const res = await resolveAccess(adapter, target, caller, "get");
      if (!res.ok) return { status: res.status, ...(res.message ? { message: res.message } : {}) };
      const ctx = res.context;
      const draw = (draft: DesignDraft<TFields>) => renderPage(spec, pageInput(adapter, draft, ctx), { ...adapter.renderOptions?.(ctx), context: ctx });
      if (typeof input.preview_id === "string") {
        const prv = await adapter.getPreview(input.preview_id, ctx);
        if (!prv || prv.target !== target) return { status: "not_found" };
        return {
          ...viewerPayloadFromRender(spec, await draw(prv.draft), {
            kind: "preview",
            url: prv.url,
            previewId: prv.id,
            ...(prv.publishedUrl ? { publishedUrl: prv.publishedUrl } : {}),
            ...(prv.expiresAt ? { expiresAt: prv.expiresAt } : {}),
          }),
        };
      }
      const live = await adapter.getLive(target, ctx);
      if (!live) return { status: "not_found" };
      return { ...viewerPayloadFromRender(spec, await draw(live.draft), { kind: "live", url: options.liveUrl ? options.liveUrl(target, live.url) : live.url }) };
    },
  };
}

export interface PreviewViewerLabels {
  loading: string;
  error: string;
  desktop: string;
  phone: string;
  fullscreen: string;
  exitFullscreen: string;
  open: string;
  preview: string;
  published: string;
  problems: string;
  copyLink: string;
  copied: string;
  copyByHand: string;
  approve: string;
  approveConfirm: string;
  publish: string;
  publishing: string;
  publishFailed: string;
  /** No answer came back, so the design may or may not be live. */
  publishUnknown: string;
  requestChanges: string;
  requestChangesPrompt: string;
  /** Start of the chat message sent for the person, before the page and what they wrote. */
  requestChangesMessage: string;
  send: string;
  sent: string;
  sendFailed: string;
  cancel: string;
  close: string;
}

const DEFAULT_LABELS: PreviewViewerLabels = {
  loading: "Loading design…",
  error: "This design could not be shown.",
  desktop: "Desktop",
  phone: "Phone",
  fullscreen: "Full screen",
  exitFullscreen: "Exit full screen",
  open: "Open in browser",
  preview: "Preview, not published yet",
  published: "Published",
  problems: "Problems to fix",
  copyLink: "Copy link",
  copied: "Link copied",
  copyByHand: "Copy this link:",
  approve: "Approve",
  approveConfirm: "Publish this design? It goes live right away.",
  publish: "Publish",
  publishing: "Publishing…",
  publishFailed: "This design was not published.",
  publishUnknown: "No answer came back. Check the live page before you try again.",
  requestChanges: "Ask for changes",
  requestChangesPrompt: "What should change?",
  requestChangesMessage: "Please change this design",
  send: "Send",
  sent: "Sent to the chat",
  sendFailed: "The chat did not accept this message. Type it in the chat instead.",
  cancel: "Cancel",
  close: "Close",
};

export interface PreviewViewerOptions extends ViewerCspOptions {
  /** Document title and brand text in the bar. */
  title?: string;
  /** App-only render tool name (default `render_design_view`). */
  viewToolName?: string;
  /**
   * Publish tool name, such as `publish_design`: adds an Approve button to previews, which publishes the one on screen
   * after a second click, through the same checks as when the agent calls it. The tool must be callable from views
   * (`_meta.ui.visibility`, when set, includes "app"). Leave out for no button.
   */
  publishToolName?: string;
  /** Target argument name in the design tools (default `target`). */
  targetField?: string;
  /** Absolute URL of the public GET fallback (`?target=…&preview_id=…` returns a `ViewerPayload`). */
  httpFallbackUrl?: string;
  /** Phone frame width in px (default 390). */
  phoneWidth?: number;
  /** Extra CSS for the shell around the page (light DOM). */
  shellCss?: string;
  /** `@font-face` CSS for the document head (shadow roots ignore @font-face). */
  fontFaceCss?: string;
  /** Behaviour bundle sources to inline (e.g. the contents of dist/bundles/agentpage-core.js). */
  behaviourScripts?: readonly string[];
  /** UI strings. */
  labels?: Partial<PreviewViewerLabels>;
  /** `lang` of the viewer document (default "en"). */
  lang?: string;
}

/** Escape JS so it can sit inside an inline <script> without closing it. */
export function safeInlineScript(code: string): string {
  return code.replace(/<\/(script)/gi, "<\\/$1").replace(/<!--/g, "<\\!--");
}

/** JSON safe to embed inside an inline <script>. */
export function safeInlineJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

const SHELL_CSS = `
:root{color-scheme:light dark;--v-bg:var(--color-background-secondary,#f4f4f5);--v-surface:var(--color-background-primary,#fff);--v-text:var(--color-text-primary,#18181b);--v-muted:var(--color-text-secondary,#52525b);--v-border:var(--color-border-primary,#d4d4d8);--v-accent:#2563eb;--v-danger:#b42318;--v-font:var(--font-sans,system-ui,-apple-system,"Segoe UI",sans-serif)}
:root[data-theme="dark"]{--v-bg:var(--color-background-secondary,#18181b);--v-surface:var(--color-background-primary,#09090b);--v-text:var(--color-text-primary,#fafafa);--v-muted:var(--color-text-secondary,#a1a1aa);--v-border:var(--color-border-primary,#3f3f46)}
*,*::before,*::after{box-sizing:border-box}
html,body{margin:0;padding:0;background:var(--v-bg);color:var(--v-text);font-family:var(--v-font);font-size:14px;line-height:1.5}
[hidden]{display:none!important}
.v-bar{position:sticky;top:0;z-index:10;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 10px;padding:6px 10px;background:var(--v-surface);border-bottom:1px solid var(--v-border)}
.v-brand{font-weight:600;overflow-wrap:anywhere}
.v-actions{display:flex;gap:6px;flex-wrap:wrap}
.v-btn{appearance:none;font:inherit;font-size:13px;padding:4px 10px;border-radius:6px;border:1px solid var(--v-border);background:transparent;color:var(--v-text);cursor:pointer}
.v-btn[aria-pressed="true"]{background:var(--v-text);color:var(--v-surface);border-color:var(--v-text)}
.v-btn:focus-visible{outline:2px solid var(--v-accent);outline-offset:2px}
.v-banner{padding:6px 10px;font-size:13px;border-bottom:1px solid var(--v-border);background:var(--v-surface);color:var(--v-muted)}
.v-btn--main{background:var(--v-accent);border-color:var(--v-accent);color:#fff}
.v-btn:disabled{opacity:.6;cursor:default}
.v-panel{display:grid;gap:8px;padding:10px;border-bottom:1px solid var(--v-border);background:var(--v-surface)}
.v-panel p{margin:0;overflow-wrap:anywhere}
.v-panel textarea{width:100%;min-height:72px;resize:vertical;font:inherit;padding:6px 8px;border-radius:6px;border:1px solid var(--v-border);background:var(--v-bg);color:var(--v-text)}
.v-panel textarea:focus-visible{outline:2px solid var(--v-accent);outline-offset:1px}
.v-panel-note{color:var(--v-danger);white-space:pre-line}
.v-state{margin:16px 12px;padding:12px 14px;border:1px solid var(--v-border);border-radius:8px;background:var(--v-surface)}
.v-state--error{border-color:var(--v-danger);color:var(--v-danger)}
.v-state ul{margin:6px 0 0;padding-left:18px}
.v-stage{min-height:200px}
.v-stage.is-phone{display:flex;justify-content:center;padding:12px}
.v-stage.is-phone .v-host{max-width:100%;border:1px solid var(--v-border);border-radius:12px;overflow:hidden}
.v-host{all:initial;box-sizing:border-box;display:block;position:relative;z-index:0;isolation:isolate;contain:paint;min-height:200px;background:#fff}
`.trim();

// The view controller: plain ES2020, no template literals, inlined as-is.
const VIEWER_JS = String.raw`
(function () {
  "use strict";
  var cfg = window.__AP_VIEWER__ || {};
  var L = cfg.labels || {};
  var $ = function (id) { return document.getElementById(id); };
  var parentWin = window.parent && window.parent !== window ? window.parent : null;
  var nextId = 1;
  var pending = {};
  var hostCaps = {};
  var hostModes = [];
  var displayMode = "inline";
  var lastArgs = {};
  var current = null;
  var shownTarget = "";
  var host = null;

  function send(msg) { if (parentWin) parentWin.postMessage(msg, "*"); }
  function request(method, params, wait) {
    return new Promise(function (resolve, reject) {
      var id = nextId++;
      pending[id] = { resolve: resolve, reject: reject };
      send({ jsonrpc: "2.0", id: id, method: method, params: params || {} });
      setTimeout(function () { if (pending[id]) { delete pending[id]; reject(new Error("timeout")); } }, wait || 20000);
    });
  }
  function notify(method, params) { send({ jsonrpc: "2.0", method: method, params: params || {} }); }

  function setState(title, items, isError) {
    var box = $("v-state");
    box.hidden = false;
    box.className = "v-state" + (isError ? " v-state--error" : "");
    box.textContent = "";
    var p = document.createElement("p");
    p.style.margin = "0";
    p.textContent = title;
    box.appendChild(p);
    if (items && items.length) {
      var ul = document.createElement("ul");
      items.slice(0, 12).forEach(function (t) { var li = document.createElement("li"); li.textContent = t; ul.appendChild(li); });
      box.appendChild(ul);
    }
  }

  function setDisplayMode(mode) {
    if (typeof mode === "string") displayMode = mode;
    var full = displayMode === "fullscreen";
    var btn = $("v-fullscreen");
    btn.hidden = hostModes.indexOf(full ? "inline" : "fullscreen") < 0;
    btn.textContent = full ? (L.exitFullscreen || "Exit full screen") : (L.fullscreen || "Full screen");
    resize();
  }

  // Host context updates are partial: only touch what this one carries.
  function applyContext(ctx) {
    if (!ctx) return;
    if (Array.isArray(ctx.availableDisplayModes)) hostModes = ctx.availableDisplayModes;
    if (ctx.availableDisplayModes || ctx.displayMode) setDisplayMode(ctx.displayMode);
    if (ctx.theme === "dark" || ctx.theme === "light") document.documentElement.setAttribute("data-theme", ctx.theme);
    var vars = ctx.styles && ctx.styles.variables;
    if (vars && typeof vars === "object") {
      Object.keys(vars).forEach(function (k) {
        if (/^--[A-Za-z0-9_-]{1,64}$/.test(k) && typeof vars[k] === "string") document.documentElement.style.setProperty(k, vars[k]);
      });
    }
  }

  // A tool's answer. Some chats pass on only the text copy of it, or answer with a sentence of their own.
  function answerOf(res) {
    var sc = res && res.structuredContent;
    if (sc && typeof sc === "object" && sc.status) return sc;
    var texts = ((res && Array.isArray(res.content)) ? res.content : []).map(function (c) { return c && typeof c.text === "string" ? c.text : ""; }).filter(Boolean);
    for (var i = 0; i < texts.length; i++) {
      try {
        var parsed = JSON.parse(texts[i]);
        if (parsed && typeof parsed === "object" && parsed.status) return parsed;
      } catch (e) {}
    }
    return { message: texts.length ? texts.join("\n").slice(0, 500) : "The chat passed on an empty answer." };
  }

  function issuesOf(sc) {
    var out = [];
    ["html_errors", "css_errors"].forEach(function (key) {
      (sc[key] || []).forEach(function (e) { out.push((key === "css_errors" ? "CSS " : "HTML ") + e.line + ":" + e.column + " " + e.message); });
    });
    if (!out.length && sc.errors) Object.keys(sc.errors).forEach(function (k) { out.push(k + ": " + sc.errors[k]); });
    if (!out.length && sc.message) out.push(String(sc.message));
    if (!out.length && sc.reason) out.push(String(sc.reason));
    if (!out.length && sc.status && sc.status !== "ok") out.push(String(sc.status));
    return out;
  }

  // One panel under the bar: confirm publishing, write what should change, or copy a link by hand.
  var panel = null;
  function openPanel(opts) {
    panel = opts;
    $("v-panel-text").textContent = opts.text;
    var input = $("v-panel-input");
    input.hidden = opts.value === undefined;
    input.value = opts.value || "";
    input.readOnly = !opts.run;
    panelNote("");
    var ok = $("v-panel-ok");
    ok.hidden = !opts.run;
    ok.textContent = opts.ok || "";
    ok.disabled = false;
    $("v-panel-cancel").textContent = opts.run ? L.cancel : L.close;
    $("v-panel-cancel").disabled = false;
    $("v-panel").hidden = false;
    if (input.hidden) $("v-panel-cancel").focus(); else { input.focus(); if (!opts.run) input.select(); }
  }
  function closePanel(refocus) {
    var from = panel && panel.from;
    panel = null;
    $("v-panel").hidden = true;
    if (refocus && from && !from.hidden) from.focus();
  }
  function panelNote(text) { $("v-panel-note").textContent = text; $("v-panel-note").hidden = !text; }
  function panelBusy(on, label) {
    $("v-panel-ok").disabled = on;
    $("v-panel-cancel").disabled = on;
    $("v-panel-ok").textContent = label;
  }
  // Says it on the button for a moment.
  function flash(btn, text, back) {
    btn.textContent = text;
    setTimeout(function () { btn.textContent = back; }, 2500);
  }

  function linkOf(p) {
    var url = p && (p.publishedUrl || p.url);
    return url && /^https?:\/\//.test(url) ? url : "";
  }

  // What can be done with the page on screen, in this chat.
  function updateActions() {
    var p = current;
    var banner = $("v-banner");
    if (p.publishedUrl) { banner.hidden = false; banner.textContent = (L.published || "Published") + ": " + p.publishedUrl; }
    else if (p.kind === "preview") { banner.hidden = false; banner.textContent = L.preview || "Preview"; }
    else banner.hidden = true;
    $("v-viewport").hidden = false;
    $("v-open").hidden = $("v-copy").hidden = !linkOf(p);
    $("v-changes").hidden = !hostCaps.message;
    $("v-approve").hidden = !(cfg.publishTool && hostCaps.serverTools && shownTarget && p.kind === "preview" && p.previewId && !p.publishedUrl);
  }

  function publish() {
    var p = current;
    var mine = panel;
    var args = { from_preview: p.previewId };
    args[cfg.targetField || "target"] = shownTarget;
    panelNote("");
    panelBusy(true, L.publishing);
    // Long: the chat may ask the person first, and the app may check the page before it goes live.
    request("tools/call", { name: cfg.publishTool, arguments: args }, 300000).then(function (res) {
      var sc = answerOf(res);
      // It ran, but the chat did not pass on how it went.
      if (res && !res.isError && !sc.status) return L.publishUnknown;
      if (!res || res.isError || sc.status !== "ok") return issuesOf(sc).join("\n") || L.publishFailed;
      p.publishedUrl = sc.url || p.url;
      // So the agent knows, without starting a new turn.
      if (hostCaps.updateModelContext) {
        request("ui/update-model-context", { content: [{ type: "text", text: "The person approved preview " + p.previewId + " of " + args[cfg.targetField || "target"] + " in the viewer. It is published: " + p.publishedUrl }] }).catch(function () {});
      }
      return "";
    }, function (err) {
      return err instanceof Error ? L.publishUnknown : L.publishFailed + (err && err.message ? "\n" + err.message : "");
    }).then(function (problem) {
      if (panel === mine) {
        if (problem) { panelBusy(false, L.publish); panelNote(problem); }
        else closePanel(false);
      }
      if (current === p) updateActions();
    });
  }

  function sendChanges() {
    var text = $("v-panel-input").value.trim();
    if (!text) { $("v-panel-input").focus(); return; }
    var mine = panel;
    var about = [shownTarget, current.previewId].filter(Boolean).join(", ");
    panelNote("");
    panelBusy(true, L.send);
    request("ui/message", { role: "user", content: [{ type: "text", text: L.requestChangesMessage + (about ? " (" + about + ")" : "") + ":\n" + text }] }, 120000)
      .then(function (res) { return !(res && res.isError); }, function () { return false; })
      .then(function (ok) {
        if (panel !== mine) return;
        panelBusy(false, L.send);
        if (!ok) { panelNote(L.sendFailed); return; }
        closePanel(true);
        flash($("v-changes"), L.sent, L.requestChanges);
      });
  }

  function copyLink() {
    var url = linkOf(current);
    if (!url) return;
    var btn = $("v-copy");
    var write = navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(url) : Promise.reject(new Error("no clipboard"));
    write.catch(function () {
      // Chats that don't pass on the clipboard permission often still allow the older way.
      var t = document.createElement("textarea");
      t.value = url;
      t.style.cssText = "position:fixed;top:0;opacity:0";
      document.body.appendChild(t);
      t.select();
      var done = false;
      try { done = document.execCommand("copy"); } catch (e) {}
      t.remove();
      btn.focus();
      if (!done) throw new Error("not copied");
    }).then(function () { flash(btn, L.copied, L.copyLink); }, function () { openPanel({ from: btn, text: L.copyByHand, value: url }); });
  }

  function render(p) {
    current = p;
    if (panel) closePanel(false);
    var stage = $("v-stage");
    if (!host) {
      host = document.createElement("div");
      host.className = "v-host";
      host.setAttribute("data-agentpage", "true");
      host.attachShadow({ mode: "open" });
      stage.appendChild(host);
    }
    if (p.prefix) host.setAttribute("data-agentpage-prefix", p.prefix);
    var rt = window.__agentpage;
    if (rt && rt.unmountRoot) { try { rt.unmountRoot(host.shadowRoot); } catch (e) {} }
    var faces = String(p.css || "").match(/@font-face\s*\{[^}]*\}/g) || [];
    var headFonts = $("v-page-fonts");
    headFonts.textContent = faces.join("\n");
    var root = host.shadowRoot;
    root.textContent = "";
    var style = document.createElement("style");
    style.textContent = String(p.css || "");
    root.appendChild(style);
    var wrap = document.createElement("div");
    wrap.innerHTML = String(p.bodyHtml || "");
    while (wrap.firstChild) root.appendChild(wrap.firstChild);
    if (rt && rt.mountRoot) { try { rt.mountRoot(root, host); } catch (e) {} }
    $("v-state").hidden = true;
    stage.hidden = false;
    updateActions();
    resize();
  }

  function load(target, previewId) {
    shownTarget = target;
    var args = {};
    args[cfg.targetField || "target"] = target;
    if (previewId) args.preview_id = previewId;
    var viaTool = hostCaps.serverTools
      ? request("tools/call", { name: cfg.viewTool, arguments: args }).then(answerOf)
      : Promise.reject(new Error("no serverTools"));
    return viaTool.catch(function (err) {
      if (!cfg.httpFallbackUrl) throw err;
      var q = Object.keys(args).map(function (k) { return encodeURIComponent(k) + "=" + encodeURIComponent(args[k]); }).join("&");
      return fetch(cfg.httpFallbackUrl + (cfg.httpFallbackUrl.indexOf("?") >= 0 ? "&" : "?") + q, { credentials: "omit" }).then(function (r) { return r.json(); });
    }).then(function (p) {
      if (p && p.status === "ok" && typeof p.bodyHtml === "string") render(p);
      else setState(L.error || "Error", p ? issuesOf(p) : [], true);
    }).catch(function (err) { setState(L.error || "Error", err && err.message ? [String(err.message).slice(0, 500)] : [], true); });
  }

  function onToolResult(result) {
    var sc = answerOf(result);
    if ((sc.status && sc.status !== "ok") || (result && result.isError)) { setState(L.problems || "Problems", issuesOf(sc), true); return; }
    var target = lastArgs[cfg.targetField || "target"];
    if (typeof sc.bodyHtml === "string") { shownTarget = target || ""; render(sc); return; }
    if (!target) return;
    var previewId = sc.url ? null : (sc.preview_id || null);
    load(target, previewId);
  }

  // Content height, not scrollHeight: that never drops below the frame's own height, so the frame could not shrink again.
  function resize() {
    if (displayMode === "fullscreen") return;
    var h = Math.ceil(document.documentElement.getBoundingClientRect().height);
    notify("ui/notifications/size-changed", { height: h });
  }

  window.addEventListener("message", function (ev) {
    if (parentWin && ev.source !== parentWin) return;
    var m = ev.data;
    if (!m || m.jsonrpc !== "2.0") return;
    if (m.id !== undefined && pending[m.id] && (m.result !== undefined || m.error !== undefined)) {
      var pr = pending[m.id];
      delete pending[m.id];
      if (m.error) pr.reject(m.error); else pr.resolve(m.result);
      return;
    }
    if (m.method === "ui/notifications/tool-input") { lastArgs = (m.params && m.params.arguments) || {}; return; }
    if (m.method === "ui/notifications/tool-result") { onToolResult(m.params); return; }
    if (m.method === "ui/notifications/host-context-changed") { applyContext(m.params); return; }
    if (m.method === "ui/resource-teardown" && m.id !== undefined) { send({ jsonrpc: "2.0", id: m.id, result: {} }); return; }
    if (m.id !== undefined && m.method) send({ jsonrpc: "2.0", id: m.id, error: { code: -32601, message: "Method not found" } });
  });

  $("v-viewport").addEventListener("click", function () {
    var btn = $("v-viewport");
    var phone = btn.getAttribute("aria-pressed") !== "true";
    btn.setAttribute("aria-pressed", phone ? "true" : "false");
    btn.textContent = phone ? (L.desktop || "Desktop") : (L.phone || "Phone");
    $("v-stage").classList.toggle("is-phone", phone);
    if (host) host.style.width = phone ? (cfg.phoneWidth || 390) + "px" : "";
    resize();
  });
  $("v-fullscreen").addEventListener("click", function () {
    var mode = displayMode === "fullscreen" ? "inline" : "fullscreen";
    if (hostModes.indexOf(mode) < 0) return;
    // The host answers with the mode it really set, which may not be the one asked for.
    request("ui/request-display-mode", { mode: mode }).then(function (res) { setDisplayMode(res && res.mode); }).catch(function () {});
  });
  $("v-open").addEventListener("click", function () {
    var url = linkOf(current);
    if (!url) return;
    if (hostCaps.openLinks) request("ui/open-link", { url: url }).catch(function () {});
    else window.open(url, "_blank", "noopener");
  });
  $("v-copy").addEventListener("click", copyLink);
  $("v-approve").addEventListener("click", function () {
    openPanel({ from: $("v-approve"), text: L.approveConfirm, ok: L.publish, run: publish });
  });
  $("v-changes").addEventListener("click", function () {
    openPanel({ from: $("v-changes"), text: L.requestChangesPrompt, value: "", ok: L.send, run: sendChanges });
  });
  $("v-panel-ok").addEventListener("click", function () { if (panel && panel.run) panel.run(); });
  $("v-panel-cancel").addEventListener("click", function () { closePanel(true); });
  $("v-panel").addEventListener("keydown", function (ev) {
    if (ev.key === "Escape" && !$("v-panel-cancel").disabled) closePanel(true);
  });
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(resize).observe(document.body);

  request("ui/initialize", {
    appInfo: { name: cfg.title || "Design viewer", version: "1.0.0" },
    appCapabilities: { availableDisplayModes: ["inline", "fullscreen"] },
    protocolVersion: cfg.protocolVersion
  }).then(function (res) {
    hostCaps = (res && res.hostCapabilities) || {};
    applyContext(res && res.hostContext);
    notify("ui/notifications/initialized", {});
  }).catch(function () {
    var q = new URLSearchParams(location.search);
    var t = q.get(cfg.targetField || "target");
    if (t) load(t, q.get("preview_id"));
  });
})();
`;

/** Build the single-file viewer HTML (serve it as the `ui://` resource with `MCP_APP_MIME`). */
export function buildPreviewViewerHtml(options: PreviewViewerOptions = {}): string {
  const labels = { ...DEFAULT_LABELS, ...options.labels };
  const title = options.title ?? "Design preview";
  const { resource, connect, frames } = viewerOrigins(options);
  const src = (list: string[]) => (list.length ? ` ${list.join(" ")}` : "");
  const csp = [
    "default-src 'none'",
    "script-src 'unsafe-inline'",
    "style-src 'unsafe-inline'",
    `img-src data: blob:${src(resource)}`,
    `font-src data:${src(resource)}`,
    `media-src blob:${src(resource)}`,
    `connect-src${connect.length ? src(connect) : " 'none'"}`,
    `frame-src${frames.length ? src(frames) : " 'none'"}`,
    "base-uri 'none'",
    "form-action 'none'",
  ].join("; ");

  let fallback: string | undefined;
  if (options.httpFallbackUrl) {
    try {
      const u = new URL(options.httpFallbackUrl);
      if (u.protocol === "https:" || u.protocol === "http:") fallback = u.href;
    } catch {
      fallback = undefined;
    }
  }
  const config = {
    title,
    viewTool: options.viewToolName ?? DEFAULT_VIEW_TOOL_NAME,
    ...(options.publishToolName ? { publishTool: options.publishToolName } : {}),
    targetField: options.targetField ?? "target",
    ...(fallback ? { httpFallbackUrl: fallback } : {}),
    phoneWidth: Math.min(Math.max(Math.round(options.phoneWidth ?? 390), 240), 1200),
    protocolVersion: MCP_APPS_PROTOCOL_VERSION,
    labels,
  };
  const scripts = (options.behaviourScripts ?? []).map((code) => `<script>${safeInlineScript(code)}</script>`).join("\n");

  return `<!DOCTYPE html>
<html lang="${escAttr(options.lang ?? "en")}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${escAttr(csp)}">
<title>${escText(title)}</title>
<style>${escStyleText(options.fontFaceCss ?? "")}</style>
<style id="v-page-fonts"></style>
<style>${escStyleText(SHELL_CSS)}${options.shellCss ? `\n${escStyleText(options.shellCss)}` : ""}</style>
</head>
<body>
<header class="v-bar">
  <span class="v-brand">${escText(title)}</span>
  <span class="v-actions">
    <button id="v-viewport" type="button" class="v-btn" aria-pressed="false" hidden>${escText(labels.phone)}</button>
    <button id="v-fullscreen" type="button" class="v-btn" hidden>${escText(labels.fullscreen)}</button>
    <button id="v-open" type="button" class="v-btn" hidden>${escText(labels.open)}</button>
    <button id="v-copy" type="button" class="v-btn" hidden>${escText(labels.copyLink)}</button>
    <button id="v-changes" type="button" class="v-btn" hidden>${escText(labels.requestChanges)}</button>
    <button id="v-approve" type="button" class="v-btn v-btn--main" hidden>${escText(labels.approve)}</button>
  </span>
</header>
<section id="v-panel" class="v-panel" aria-labelledby="v-panel-text" hidden>
  <p id="v-panel-text"></p>
  <textarea id="v-panel-input" aria-labelledby="v-panel-text" maxlength="4000" hidden></textarea>
  <p id="v-panel-note" class="v-panel-note" role="alert" hidden></p>
  <span class="v-actions">
    <button id="v-panel-ok" type="button" class="v-btn v-btn--main"></button>
    <button id="v-panel-cancel" type="button" class="v-btn"></button>
  </span>
</section>
<div id="v-banner" class="v-banner" role="status" hidden></div>
<main>
  <section id="v-state" class="v-state" role="status" aria-live="polite">${escText(labels.loading)}</section>
  <div id="v-stage" class="v-stage" hidden></div>
</main>
<script>window.__AP_VIEWER__=${safeInlineJson(config)};${options.sceneBaseUrl ? `window.__agentpageScene=${safeInlineJson(options.sceneBaseUrl.replace(/\/*$/, "/"))};` : ""}</script>
${scripts}
<script>${safeInlineScript(VIEWER_JS)}</script>
</body>
</html>
`;
}
