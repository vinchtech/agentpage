// A made-up app that uses pagebyagent the way a real one does: its own spec, storage and slots, and nothing else.
// Everything is kept in memory, so a restart puts the starter pages back.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { CURATED_FONT_FAMILIES, buildFontFaceCss, createIconCheck, createIconLoader } from "pagebyagent/assets";
import { BASE_CSS } from "pagebyagent/behaviours";
import { createDesignMcpApp } from "pagebyagent/mcp";
import { contentSecurityPolicy, renderHead, renderPage, renderTemplate } from "pagebyagent/render";
import { definePageSpec } from "pagebyagent/spec";
import { STARTER_PAGES } from "./samples.mjs";

const MEDIA = {
  clay: "Clay on a wheel",
  glaze: "Bowls being glazed",
  kiln: "Shelves next to the kiln",
  hills: "Hills",
  before: "Before, to compare with after",
  after: "After, to compare with before",
  sprite: "Frames of an arrow turning round, for a sprite animation",
  panorama: "A wide view",
};
const MEDIA_NAMES = new Set(Object.keys(MEDIA));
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
        description: "The button to contact the owner. Added below the page when you leave it out. It is a paragraph with a button in it.",
        styleHooks: [".host-contact", ".host-contact button"],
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
      audio: {
        max: 1,
        validateSrc: (src) => (src === "media:tone" ? { ok: true, resolvedSrc: `${media}/tone.wav` } : { ok: false, reason: "Use media:tone." }),
      },
      video: { embeds: { youtube: true, vimeo: true, max: 2 } },
    },
    fonts: { allowedFamilies: new Set(FONTS), maxFonts: 2 },
    head: true,
    scenes: {
      files: {
        max: 4,
        validateSrc: (src) => (src === "media:crate.glb" ? { ok: true, resolvedSrc: `${media}/crate.glb` } : { ok: false, reason: "Use media:crate.glb." }),
      },
    },
    icons: { allowedSets: new Set(["lucide"]), hasIcon },
  });
}

export function createHost({ origin, assetsDir }) {
  const media = `${origin}/media`;

  const spec = createSpec({ media, hasIcon: createIconCheck(JSON.parse(readFileSync(join(assetsDir, "icon-names.json"), "utf8"))) });
  const loadIcons = createIconLoader(async (path) => new Response(readFileSync(join(assetsDir, path))));

  const contactHtml = `<p class="host-contact"><button type="button">Contact (drawn by the host)</button></p>`;
  const renderOptions = () => ({
    baseCss: BASE_CSS,
    fontFaceCss: (used) => buildFontFaceCss(used, { basePath: `${origin}/fonts` }),
    loadIcons,
    renderFallback: () => contactHtml,
    resolveSlots: (uses, _ctx, { renderIcon }) =>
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
  const versions = new Map();
  const keepVersion = (target) => {
    const was = live.get(target);
    if (was) versions.set(target, [{ id: `ver_${randomUUID().slice(0, 8)}`, updatedAt: was.updatedAt, note: was.draft.head?.title, draft: was.draft }, ...(versions.get(target) ?? [])]);
  };
  for (const [slug, { html, css, fonts, head }] of Object.entries(STARTER_PAGES)) {
    live.set(slug, { draft: { html, css, fonts, head }, url: `${origin}/p/${slug}`, updatedAt: new Date().toISOString() });
  }

  const adapter = {
    resolveContext: (target) =>
      titles.has(target)
        ? { ok: true, context: { target } }
        : { ok: false, status: "not_found", message: `Pages here: ${[...titles.keys()].join(", ")}.` },
    getLive: (target) => live.get(target) ?? null,
    saveLive(target, draft) {
      keepVersion(target);
      const url = `${origin}/p/${target}`;
      live.set(target, { draft, url, updatedAt: new Date().toISOString() });
      return { url };
    },
    removeLive(target) {
      keepVersion(target);
      return live.delete(target);
    },
    listVersions: (target) => versions.get(target) ?? [],
    getVersion: (target, id) => versions.get(target)?.find((v) => v.id === id)?.draft ?? null,
    listPages: (_caller, { query = "" }) => ({
      pages: [...titles]
        .filter(([slug, title]) => `${slug} ${title}`.toLowerCase().includes(query.toLowerCase()))
        .map(([target, title]) => ({ target, title, live: live.has(target), ...(live.has(target) ? { url: `${origin}/p/${target}`, updatedAt: live.get(target).updatedAt } : {}) })),
    }),
    listImages: (_target, { query = "" }) => ({
      images: Object.entries(MEDIA)
        .filter(([name, alt]) => `${name} ${alt}`.toLowerCase().includes(query.toLowerCase()))
        .map(([name, alt]) => ({ src: `media:${name}`, url: `${media}/${name}.svg`, alt })),
    }),
    getPreview(id) {
      const found = previews.get(id);
      return found && Date.parse(found.expiresAt) > Date.now() ? found : null;
    },
    savePreview(target, draft, _rendered, _ctx, meta) {
      const id = `prv_${randomUUID().replaceAll("-", "").slice(0, 16)}`;
      const url = `${origin}/preview/${id}`;
      const expiresAt = new Date(Date.now() + PREVIEW_HOURS * 3_600_000).toISOString();
      previews.set(id, { id, target, draft, url, expiresAt, verified: meta.verified, basedOn: meta.basedOn });
      return { id, url, expiresAt };
    },
    markPreviewPublished(id, publishedUrl) {
      const found = previews.get(id);
      if (found) previews.set(id, { ...found, publishedUrl });
    },
    renderOptions,
  };

  const { tools, viewer, register, skill } = createDesignMcpApp(spec, adapter, {
    reviewedElsewhere: true, // By you: only this computer sees these pages.
    targetDescription: `Which page: ${[...titles.keys()].join(", ")}.`,
    skill: {
      site: "Example Host",
      serverUrl: `${origin}/mcp`,
      tips: ["On a page with workshops or other dates, put those dates and the contact button where visitors see them."],
    },
    viewer: {
      uri: "ui://example-host/design-view.html",
      title: "Example Host",
      resourceDomains: [origin],
      httpFallbackUrl: `${origin}/api/view`,
      sceneBaseUrl: `${origin}/js/scene/`,
      behaviourScripts: () => ["core", "media", "motion", "showcase", "scene"].map((b) => readFileSync(join(assetsDir, "js", `agentpage-${b}.js`), "utf8")),
    },
  });

  return {
    spec,
    tools,
    viewer,
    register,
    skill,
    pages: () => [...titles].map(([slug, title]) => ({ slug, title, live: live.has(slug) })),
    getLive: (slug) => live.get(slug) ?? null,
    getPreview: (id) => adapter.getPreview(id),
    render: (draft, target = "blank") => renderPage(spec, draft, { ...renderOptions(), context: { target } }),
    head: (page, title, options) => renderHead(page, { title, siteName: "Example Host", ...options }),
    /** The site's own stylesheet and icon are on the same origin; its icon is inline data. */
    policy: (page) => contentSecurityPolicy(page, { "img-src": ["data:"] }),
    /** A behaviour sample: the page alone, without the contact button this site adds. */
    renderSample: (draft) => renderPage(spec, draft, { ...renderOptions(), renderFallback: undefined }),
    /** Same checks as the preview tool, without storing anything. */
    check: (draft, target = "blank") => renderPage(spec, draft, { ...renderOptions(), context: { target }, skipCardinalityChecks: false }),
  };
}
