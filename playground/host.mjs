// A made-up app that uses agentpage the way a real one does: its own spec, storage and slots, and nothing else.
// Everything is kept in memory, so a restart puts the starter pages back.
import { randomUUID } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { CURATED_FONT_FAMILIES, CURATED_ICON_SETS, buildFontFaceCss, iconChunkOf, isValidIconName, renderSvgIcon } from "agentpage/assets";
import { BASE_CSS } from "agentpage/behaviours";
import {
  buildPreviewViewerHtml,
  createDesignMcpTools,
  createDesignViewTool,
  previewViewerResourceMeta,
  previewViewerUri,
  toolUiMeta,
} from "agentpage/mcp";
import { renderPage, renderTemplate } from "agentpage/render";
import { definePageSpec } from "agentpage/spec";
import { STARTER_PAGES } from "./samples.mjs";

const MEDIA_NAMES = new Set(["clay", "glaze", "kiln", "hills", "before", "after", "sprite", "panorama"]);
const FONTS = ["Fraunces", "Inter Tight"].filter((f) => CURATED_FONT_FAMILIES.has(f.toLowerCase()));
const UPDATES = [
  { title: "Beginners", date: "First Saturday of the month", path: "beginners" },
  { title: "Glazing", date: "Second Saturday of the month", path: "glazing" },
  { title: "Open studio", date: "Last Saturday of the month", path: "open-studio" },
];
const PREVIEW_HOURS = 24;

/** What a page may contain on this site. */
export function createSpec({ media, hasIcon }) {
  return definePageSpec({
    name: "example-page",
    isolation: "shadow-dom",
    enabledBundles: ["core", "media", "motion", "showcase"],
    slots: {
      contact: {
        tag: "host-contact",
        cardinality: { max: 1 },
        protected: true,
        protectedClasses: ["host-contact"],
        fallback: "below",
        description: "The button to contact the owner. Added below the page when you leave it out.",
        styleHooks: [".host-contact"],
      },
      updates: {
        tag: "host-updates",
        template: true,
        cardinality: { max: 1 },
        description: "The owner's updates. Write one item inside it; it is repeated for each update.",
        styleHooks: [".host-updates"],
      },
      "item-title": { tag: "host-item-title", needsItem: true, description: "Title of the update." },
      "item-date": { tag: "host-item-date", needsItem: true, description: "Date of the update." },
    },
    links: { policy: "https-and-anchors", maxExternal: 10, itemHref: true },
    media: {
      images: {
        max: 20,
        validateSrc: (src) => {
          const name = /^media:([a-z]+)$/.exec(src)?.[1];
          return name && MEDIA_NAMES.has(name)
            ? { ok: true, resolvedSrc: `${media}/${name}.svg` }
            : { ok: false, reason: `Use one of: ${[...MEDIA_NAMES].map((n) => `media:${n}`).join(", ")}.` };
        },
      },
      video: { embeds: { youtube: true, vimeo: true, max: 2 } },
    },
    fonts: { allowedFamilies: new Set(FONTS), maxFonts: 2 },
    icons: { allowedSets: new Set(["lucide"]), hasIcon },
  });
}

export function createHost({ origin, assetsDir }) {
  const media = `${origin}/media`;

  const spec = createSpec({ media, hasIcon: (set, name) => loadIcon(set, name) !== null });

  function loadIcon(set, name) {
    const chunks = CURATED_ICON_SETS.find((s) => s.prefix === set)?.chunks;
    if (!chunks || !isValidIconName(name)) return null;
    const file = join(assetsDir, "icons", set, `${iconChunkOf(name, chunks)}.json`);
    if (!existsSync(file)) return null;
    const chunk = JSON.parse(readFileSync(file, "utf8"));
    if (!Object.hasOwn(chunk.icons, name)) return null;
    const [body, w = chunk.w, h = chunk.h] = chunk.icons[name];
    return [body, w, h];
  }
  const renderIcon = (icon) => {
    const entry = loadIcon(icon.set, icon.name);
    return entry ? renderSvgIcon(icon, entry) : "";
  };

  const contactHtml = `<p class="host-contact"><button type="button">Contact (drawn by the host)</button></p>`;
  const renderOptions = () => ({
    baseCss: BASE_CSS,
    fontFaceCss: (used) => buildFontFaceCss(used, { basePath: `${origin}/fonts` }),
    renderIcon,
    renderFallback: () => contactHtml,
    resolveSlots: (uses) =>
      new Map(
        uses.map((use) => {
          if (use.name === "contact") return [use, contactHtml];
          const items = UPDATES.map((item) =>
            renderTemplate(use.template ?? [], {
              renderIcon,
              renderSlot: (slot) => (slot.name === "item-title" ? item.title : item.date),
              itemHref: `${origin}/#${item.path}`,
            }),
          ).join("");
          return [use, `<div class="host-updates"${use.behaviours ?? ""}>${items}</div>`];
        }),
      ),
  });

  const titles = new Map(Object.entries(STARTER_PAGES).map(([slug, p]) => [slug, p.title]));
  titles.set("blank", "Empty page");
  const live = new Map();
  const previews = new Map();
  for (const [slug, { html, css, fonts }] of Object.entries(STARTER_PAGES)) {
    live.set(slug, { draft: { html, css, fonts }, url: `${origin}/p/${slug}`, updatedAt: new Date().toISOString() });
  }

  const adapter = {
    resolveContext: (target) =>
      titles.has(target)
        ? { ok: true, context: { target } }
        : { ok: false, status: "not_found", message: `Pages here: ${[...titles.keys()].join(", ")}.` },
    getLive: (target) => live.get(target) ?? null,
    saveLive(target, draft) {
      const url = `${origin}/p/${target}`;
      live.set(target, { draft, url, updatedAt: new Date().toISOString() });
      return { url };
    },
    removeLive: (target) => live.delete(target),
    getPreview(id) {
      const found = previews.get(id);
      return found && Date.parse(found.expiresAt) > Date.now() ? found : null;
    },
    savePreview(target, draft, _rendered, _ctx, meta) {
      const id = `prv_${randomUUID().replaceAll("-", "").slice(0, 16)}`;
      const url = `${origin}/preview/${id}`;
      const expiresAt = new Date(Date.now() + PREVIEW_HOURS * 3_600_000).toISOString();
      previews.set(id, { id, target, draft, url, expiresAt, verified: meta.verified });
      return { id, url, expiresAt };
    },
    markPreviewPublished(id, publishedUrl) {
      const found = previews.get(id);
      if (found) previews.set(id, { ...found, publishedUrl });
    },
    renderOptions,
  };

  const viewer = {
    uri: previewViewerUri("ui://example-host/design-view.html"),
    meta: previewViewerResourceMeta({ resourceDomains: [origin], connectDomains: [origin] }),
    html: buildPreviewViewerHtml({
      title: "Example Host",
      publishToolName: "publish_design",
      resourceDomains: [origin],
      httpFallbackUrl: `${origin}/api/view`,
      behaviourScripts: ["core", "media", "motion", "showcase"].map((b) => readFileSync(join(assetsDir, "js", `agentpage-${b}.js`), "utf8")),
    }),
  };

  const tools = [
    ...createDesignMcpTools(spec, adapter, {
      targetDescription: `Which page: ${[...titles.keys()].join(", ")}.`,
      toolMeta: { preview: toolUiMeta(viewer.uri), publish: toolUiMeta(viewer.uri) },
    }),
    createDesignViewTool(spec, adapter, { resourceUri: viewer.uri }),
  ];

  return {
    spec,
    tools,
    viewer,
    media,
    pages: () => [...titles].map(([slug, title]) => ({ slug, title, live: live.has(slug) })),
    getLive: (slug) => live.get(slug) ?? null,
    getPreview: (id) => adapter.getPreview(id),
    render: (draft, target = "blank") => renderPage(spec, draft, { ...renderOptions(), context: { target } }),
    /** A behaviour sample: the page alone, without the contact button this site adds. */
    renderSample: (draft) => renderPage(spec, draft, { ...renderOptions(), renderFallback: undefined }),
    /** Same checks as the preview tool, without storing anything. */
    check: (draft, target = "blank") => renderPage(spec, draft, { ...renderOptions(), context: { target }, skipCardinalityChecks: false }),
  };
}
