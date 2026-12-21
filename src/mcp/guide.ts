// Auto-generated MCP design guide.
// Everything an AI needs to write a valid page is derived from the same `PageSpec` the sanitizers enforce, so
// what the guide documents is exactly what preview/publish accept: slots, links, behaviours, media, fonts,
// icons, limits and the surgical edits workflow. Hosts add their own content rules, notes and examples.
import { z } from "zod";
import { BEHAVIOUR_CATALOG, BEHAVIOUR_BUNDLES, type BehaviourBundle, type BehaviourDefinition } from "../behaviours/manifest.js";
import { MAX_EDITS_PER_FIELD } from "../edits/index.js";
import { ALLOWED_HTML_ELEMENTS, ALLOWED_SVG_ELEMENTS } from "../sanitize/index.js";
import { resolveSlotCardinality, type PageSpec, type SlotDef } from "../spec/index.js";
import { resolveToolNames, type DesignToolNames } from "./names.js";

export interface DesignGuideIconSet {
  prefix: string;
  name?: string;
  license?: string;
  style?: string;
}

export interface DesignGuideOptions<TContext = Record<string, unknown>> {
  /** Page context used to resolve dynamic slot cardinality; without it dynamic slots say "depends on the page". */
  context?: TContext;
  /** Guide title (defaults to `<spec.name> design guide`). */
  title?: string;
  /** One-paragraph introduction: what the page is and where it appears. */
  intro?: string;
  /** Tool names quoted in the workflow (must match `createDesignMcpTools`). */
  toolNames?: Partial<DesignToolNames>;
  /** Tool name prefix, as passed to `createDesignMcpTools`. */
  toolPrefix?: string;
  /** Name of the target argument (default `target`). */
  targetField?: string;
  /** Host content rules (e.g. "At most 3 offers", "No contact details"). */
  rules?: readonly string[];
  /** Host notes describing what surrounds the page (outer chrome). */
  chrome?: string;
  /** How media ids/URLs work on this host (images are validated by the host's `validateSrc`). */
  mediaNotes?: { images?: string; audio?: string; video?: string };
  /** Font catalogue to list when the spec uses a resolver instead of a fixed family set. */
  fontFamilies?: readonly string[];
  /** Icon sets to list (prefix, name, license). Defaults to `spec.icons.allowedSets`. */
  iconSets?: readonly DesignGuideIconSet[];
  /** Documented host CSS variables (e.g. `--m-viewport-h`). */
  cssVariables?: Readonly<Record<string, string>>;
  /** Documented host style hooks for behaviour controls (e.g. `.ap-b-prev`). */
  behaviourStyleHooks?: readonly string[];
  /** A short, valid example page. */
  example?: { html: string; css?: string; fonts?: readonly string[] };
  /** Replace the generated workflow (for hosts whose tools differ from `createDesignMcpTools`). */
  workflow?: readonly string[];
  /** Document the surgical edits workflow (default true; set false when the host's tools take no edits). */
  includeEdits?: boolean;
  /** Extra host-specific sections merged into the JSON guide. */
  extra?: Readonly<Record<string, unknown>>;
}

export interface GuideSlot {
  name: string;
  syntax: string;
  required: boolean;
  cardinality: { min: number; max: number | null } | "depends on the page";
  protected: boolean;
  fallback?: "above" | "below";
  interactive?: "form" | "htmx";
  description?: string;
  styleHooks?: readonly string[];
  attributes?: Record<string, unknown>;
  notes: string[];
}

export interface GuideBehaviour {
  attribute: string;
  name: string;
  description: string;
  childAttributes: string[];
}

export interface DesignGuide {
  version: 1;
  title: string;
  name: string;
  isolation: PageSpec["isolation"];
  intro?: string;
  chrome?: string;
  workflow: string[];
  rules: readonly string[];
  html: {
    maxBytes: number;
    maxElements: number;
    maxDepth: number;
    maxTextChars: number;
    maxAttributeLength: number;
    elements: readonly string[];
    svgElements: readonly string[];
    notes: string[];
  };
  css: {
    maxBytes: number;
    maxRules: number;
    maxDeclarations: number;
    zIndexLimit: number;
    containerQueries: boolean;
    inlineStyles: boolean;
    scope: string;
    allowed: string[];
    refused: string[];
    variables?: Readonly<Record<string, string>>;
  };
  slots: GuideSlot[];
  links: {
    policy: PageSpec["links"]["policy"];
    description: string;
    maxExternal?: number;
    relativePaths: boolean;
    allowedDomains?: readonly string[];
    requiredAnchors: { href: string; min: number; messageAttr?: string }[];
  };
  behaviours: {
    prefix: string;
    syntax: string;
    note: string;
    legacyPrefixes?: readonly string[];
    bundles: Partial<Record<BehaviourBundle, GuideBehaviour[]>>;
    custom: GuideBehaviour[];
    styleHooks?: readonly string[];
  };
  media: {
    images: { max?: number; notes?: string };
    audio: { allowed: boolean; max?: number; notes?: string };
    video: { uploaded: boolean; maxUploaded?: number; youtube: boolean; vimeo: boolean; maxEmbeds?: number; notes?: string };
  };
  fonts: { max: number; families?: string[]; notes: string };
  icons: { syntax: string; max: number; sets?: readonly DesignGuideIconSet[]; notes: string };
  edits?: { description: string; maxEditsPerField: number; example: Record<string, unknown> };
  example?: { html: string; css?: string; fonts?: readonly string[] };
  [extra: string]: unknown;
}

function slotSyntax<TContext>(spec: PageSpec<TContext>, name: string, def: SlotDef<TContext>): string {
  if (def.tag) return `<${def.tag}></${def.tag}>`;
  if (def.legacyAttr) return `<${spec.slotTag} name="${name}"></${spec.slotTag}> (or ${def.legacyAttr} on an element)`;
  return `<${spec.slotTag} name="${name}"></${spec.slotTag}>`;
}

function attrsJsonSchema(schema: z.ZodTypeAny | undefined): Record<string, unknown> | undefined {
  if (!schema) return undefined;
  try {
    const { $schema: _ignored, ...rest } = z.toJSONSchema(schema, { io: "input", unrepresentable: "any" }) as Record<string, unknown>;
    return rest;
  } catch {
    return undefined;
  }
}

function buildSlots<TContext>(spec: PageSpec<TContext>, ctx: TContext | undefined): GuideSlot[] {
  const out: GuideSlot[] = [];
  for (const [name, def] of Object.entries(spec.slots)) {
    const dynamic = typeof def.cardinality === "function";
    let cardinality: GuideSlot["cardinality"];
    let required: boolean;
    if (dynamic && ctx === undefined) {
      cardinality = "depends on the page";
      required = false;
    } else {
      const c = resolveSlotCardinality(def, (ctx ?? {}) as TContext);
      cardinality = { min: c.min ?? 0, max: c.max ?? null };
      required = (c.min ?? 0) > 0;
    }
    const notes: string[] = [];
    if (required && cardinality !== "depends on the page") {
      notes.push(`Required: place it at least ${cardinality.min} time(s); publishing is refused without it.`);
    }
    if (cardinality !== "depends on the page" && cardinality.max !== null) {
      notes.push(`At most ${cardinality.max} time(s).`);
    }
    if (dynamic && cardinality === "depends on the page") {
      notes.push("How many are required depends on the page; preview reports the exact count.");
    }
    if (def.protected) {
      notes.push(
        "Protected: CSS may style it but must not hide, shrink, cover, move off-screen or disable it (display, visibility, opacity, size, clip, transform, pointer-events and var() on those are checked). Keep it out of hidden elements and closed <details>.",
      );
    }
    if (def.fallback && def.fallback !== "none") {
      notes.push(`Optional: if you leave it out, the host places it ${def.fallback} the page automatically.`);
    }
    if (def.template) {
      const inner = Object.entries(spec.slots).filter(([, d]) => d.needsItem).map(([n, d]) => slotSyntax(spec, n, d));
      notes.push(
        `Repeats: the HTML inside it is a template, shown once per item.${inner.length ? ` Show the item with ${inner.join(", ")}` : ""}${spec.links.itemHref ? `${inner.length ? " and link" : " Link"} to it with <a href="{url}">` : ""}. Leave it empty for the host's own layout. Templates do not nest. Behaviours such as a filter or carousel may go on the tag itself.`,
      );
    }
    if (def.needsItem) {
      notes.push(typeof def.needsItem === "function" ? "Only inside a repeating slot, or on a page about one item." : "Only inside a repeating slot.");
    }
    if (def.interactive === "htmx" || def.interactive === "form") {
      notes.push("Interactive: the host renders a live control here; leave its contents to the host.");
    }
    const attributes = attrsJsonSchema(def.attrs);
    out.push({
      name,
      syntax: slotSyntax(spec, name, def),
      required,
      cardinality,
      protected: def.protected === true,
      ...(def.fallback && def.fallback !== "none" ? { fallback: def.fallback } : {}),
      ...(def.interactive && def.interactive !== "static" ? { interactive: def.interactive } : {}),
      ...(def.description ? { description: def.description } : {}),
      ...(def.styleHooks?.length ? { styleHooks: def.styleHooks } : {}),
      ...(attributes ? { attributes } : {}),
      notes,
    });
  }
  return out;
}

function behaviourEntry(prefix: string, name: string, description: string, childAttrs: readonly string[] = []): GuideBehaviour {
  return {
    attribute: `data-${prefix}-${name}`,
    name,
    description,
    childAttributes: childAttrs.map((a) => `data-${prefix}-${a}`),
  };
}

function buildBehaviours<TContext>(spec: PageSpec<TContext>, styleHooks?: readonly string[]): DesignGuide["behaviours"] {
  const prefix = spec.behaviourPrefix;
  const bundles: Partial<Record<BehaviourBundle, GuideBehaviour[]>> = {};
  for (const bundle of BEHAVIOUR_BUNDLES) {
    const list: GuideBehaviour[] = [];
    for (const def of Object.values(BEHAVIOUR_CATALOG) as BehaviourDefinition[]) {
      if (def.bundle !== bundle || !spec.enabledBehaviours.has(def.name)) continue;
      list.push(behaviourEntry(prefix, def.name, def.description, def.childAttrs));
    }
    if (list.length > 0) bundles[bundle] = list;
  }
  const custom: GuideBehaviour[] = [];
  for (const def of spec.customBehaviours.values()) {
    custom.push(behaviourEntry(prefix, def.name, def.description ?? "Host-provided behaviour.", def.childAttrs));
  }
  return {
    prefix,
    syntax: `data-${prefix}-<name>="option; key: value" on the container, with data-${prefix}-<child> attributes on its parts.`,
    note:
      "Behaviours are the only scripting: no <script>, no on* handlers. Content stays visible without them, they respect prefers-reduced-motion, and only the bundles a page uses are loaded.",
    ...(spec.legacyAliases.behaviourPrefixes.length > 0
      ? { legacyPrefixes: spec.legacyAliases.behaviourPrefixes.map((p) => `data-${p}-*`) }
      : {}),
    bundles,
    custom,
    ...(styleHooks?.length ? { styleHooks } : {}),
  };
}

function linkDescription<TContext>(spec: PageSpec<TContext>): string {
  const anchors = (spec.links.requiredAnchors ?? []).map((a) => a.href).join(", ");
  switch (spec.links.policy) {
    case "single-destination":
      return `Links may only point to the page's one canonical destination${anchors ? ` (write it as ${anchors})` : ""} or to #anchors on the page.`;
    case "allowlist":
      return `Links may point to https:// URLs on the allowed domains${spec.links.allowRelativePaths ? ", root-relative /paths" : ""} or to #anchors on the page.`;
    default: {
      const contact = spec.links.contactLinks !== "allow" ? ` No mailto: or tel: links.${spec.links.contactLinkHint ? ` ${spec.links.contactLinkHint}` : ""}` : "";
      const messages = (spec.links.requiredAnchors ?? []).filter((a) => a.messageAttr).map((a) => ` <a href="${a.href}" ${a.messageAttr}="…"> passes that text on to the host.`).join("");
      return `Links may point to any https:// URL${spec.links.httpsOnly !== false ? " (not http://)" : ""}${spec.links.allowRelativePaths ? ", root-relative /paths" : ""} or to #anchors on the page. External links ${spec.links.openExternalInNewTab === true ? "open in a new tab" : "open in the same tab"} with rel set by the host.${contact}${messages}`;
    }
  }
}

function buildWorkflow(names: DesignToolNames, targetField: string): string[] {
  return [
    `1. Read this guide (${names.guide}), then write the page's HTML and CSS.`,
    `2. ${names.preview} with ${targetField} + html + css (+ fonts). It returns errors with line and column, warnings, a preview_id and a preview_url to show the person.`,
    `3. Fix problems with small edits instead of resending everything: ${names.preview} with from_preview: "<preview_id>" + edits.`,
    `4. ${names.publish} with from_preview: "<preview_id>" publishes that exact preview without resending HTML; an open preview tab moves to the live page.`,
    `5. To change a live page later: ${names.get} with include_source: true, then ${names.preview} with from_live: true + edits, then ${names.publish} with from_preview.`,
  ];
}

/** Build the authoritative design guide for a spec. Pure and deterministic for a given spec + options. */
export function buildDesignGuide<TContext = Record<string, unknown>>(
  spec: PageSpec<TContext>,
  options: DesignGuideOptions<TContext> = {},
): DesignGuide {
  const names = resolveToolNames(options.toolNames, options.toolPrefix);
  const targetField = options.targetField ?? "target";
  const scope =
    spec.isolation === "shadow-dom"
      ? `The page renders inside its own Shadow DOM, so nothing leaks out to the host page. html, body and :root select the page root (.${spec.rootClass}); :host may only set custom properties.`
      : `Every selector is scoped under .${spec.rootClass}: :scope, :root, html and body select the page root.`;

  const htmlNotes = [
    "Write what goes inside <body>: no <html>, <head>, <script>, <style>, <form>, <input>, <object> or <embed>.",
    spec.css.allowInlineStyles
      ? "style attributes are allowed and checked with the same CSS rules."
      : "No style attributes: put all styling in the CSS.",
    "No on* event handlers and no javascript: URLs. ids and classes are free, except names the host reserves.",
    `Icons: <${spec.iconTag} name="set:icon"></${spec.iconTag}> renders an inline SVG icon.`,
  ];

  const refused = [
    "position: fixed",
    "@import, @font-face, @layer, @property, @page and other at-rules",
    "url() outside the host's media rules",
    `z-index beyond ±${spec.css.zIndexLimit}`,
    "backslash escapes in selectors and values",
    "expression(), behavior and -moz-binding",
  ];
  if (spec.isolation === "scoped-css") {
    refused.push(`on the root itself (:scope): position, offsets, margin, transform, overflow, animation and display none/contents; style an element inside instead. Also :scope + x and :scope ~ x`);
  }
  if (!spec.css.allowContainerQueries) refused.push("@container");
  const css = spec.css;
  const hooks = options.context !== undefined ? css.hooks?.(options.context) : undefined;
  const positions = (css.allowedPositions ?? (hooks ? ["static", "relative", "absolute"] : ["static", "relative", "absolute", "sticky"])).filter(
    (p) => !["initial", "inherit", "unset", "revert", "revert-layer"].includes(p),
  );
  if (css.allowHas !== true) refused.push(":has()");
  if (css.contentStrings !== true) refused.push('text in content: only none, normal, "", the quote keywords and one counter() with a digit or bullet style');
  refused.push(["attr()", "env() other than the safe-area insets", "path()", ...(css.refusedFunctions ?? []).map((f) => `${f}()`)].join(", "));
  if (!positions.includes("sticky")) refused.push("position: sticky");
  if (css.urlsOnlyInImageProperties !== false) refused.push("url() / image-set() outside background, list-style, border-image, mask and custom properties");
  const allowed = [
    hooks
      ? `only the page's documented classes: every selector starts at one of them (${hooks.slice(0, 6).join(", ")}${hooks.length > 6 ? ", …" : ""}) or is :host; no ids, and [open] is the only attribute selector`
      : `classes, ids, elements, the usual pseudo-classes (including :is(), :where(), :not()${css.allowHas === true ? " and :has()" : ""}) and attribute tests on data-${spec.behaviourPrefix}-*, aria-*, open, hidden, disabled, role, lang and dir`,
    "::before, ::after, ::marker, ::placeholder, ::first-line, ::first-letter, ::selection",
    "@media, @supports and @keyframes",
    ...(spec.css.allowContainerQueries ? ["@container with container-type / container-name"] : []),
    `custom properties and var(), calc(), clamp(), min(), max(), gradients, grid, flexbox, position ${positions.filter((p) => p !== "static" && p !== "relative").join("/") || "relative"}`,
  ];

  const families = options.fontFamilies
    ? [...options.fontFamilies]
    : spec.fonts.allowedFamilies
      ? [...spec.fonts.allowedFamilies]
      : undefined;

  const iconSets =
    options.iconSets ?? (spec.icons.allowedSets ? [...spec.icons.allowedSets].map((prefix) => ({ prefix })) : undefined);

  const v = spec.media.video;
  const guide: DesignGuide = {
    version: 1,
    title: options.title ?? `${spec.name} design guide`,
    name: spec.name,
    isolation: spec.isolation,
    ...(options.intro ? { intro: options.intro } : {}),
    ...(options.chrome ? { chrome: options.chrome } : {}),
    workflow: options.workflow ? [...options.workflow] : buildWorkflow(names, targetField),
    rules: options.rules ?? [],
    html: {
      maxBytes: spec.html.maxBytes,
      maxElements: spec.html.maxElements,
      maxDepth: spec.html.maxDepth,
      maxTextChars: spec.html.maxText,
      maxAttributeLength: spec.html.maxAttributeLength,
      elements: ALLOWED_HTML_ELEMENTS.filter((t) => (t !== "audio" || !!spec.media.audio) && (t !== "video" || !!v?.validateSrc)),
      svgElements: ALLOWED_SVG_ELEMENTS,
      notes: htmlNotes,
    },
    css: {
      maxBytes: spec.css.maxBytes,
      maxRules: spec.css.maxRules,
      maxDeclarations: spec.css.maxDeclarations,
      zIndexLimit: spec.css.zIndexLimit,
      containerQueries: spec.css.allowContainerQueries,
      inlineStyles: spec.css.allowInlineStyles,
      scope,
      allowed,
      refused,
      ...(options.cssVariables ? { variables: options.cssVariables } : {}),
    },
    slots: buildSlots(spec, options.context),
    links: {
      policy: spec.links.policy,
      description: linkDescription(spec),
      ...(spec.links.policy !== "single-destination" ? { maxExternal: spec.links.maxExternal ?? 10 } : {}),
      relativePaths: spec.links.allowRelativePaths === true,
      ...(spec.links.allowedDomains ? { allowedDomains: spec.links.allowedDomains } : {}),
      requiredAnchors: (spec.links.requiredAnchors ?? []).map((a) => ({ href: a.href, min: a.min ?? 1, ...(a.messageAttr ? { messageAttr: a.messageAttr } : {}) })),
    },
    behaviours: buildBehaviours(spec, options.behaviourStyleHooks),
    media: {
      images: {
        ...(spec.media.images.max !== undefined ? { max: spec.media.images.max } : {}),
        ...(options.mediaNotes?.images ? { notes: options.mediaNotes.images } : {}),
      },
      audio: {
        allowed: !!spec.media.audio,
        ...(spec.media.audio?.max !== undefined ? { max: spec.media.audio.max } : {}),
        ...(options.mediaNotes?.audio ? { notes: options.mediaNotes.audio } : {}),
      },
      video: {
        uploaded: !!v?.validateSrc,
        ...(v?.maxUploaded !== undefined ? { maxUploaded: v.maxUploaded } : {}),
        youtube: v?.embeds?.youtube === true,
        vimeo: v?.embeds?.vimeo === true,
        ...(v?.embeds && (v.embeds.youtube || v.embeds.vimeo) ? { maxEmbeds: v.embeds.max ?? 6 } : {}),
        ...(options.mediaNotes?.video ? { notes: options.mediaNotes.video } : {}),
      },
    },
    fonts: {
      max: spec.fonts.maxFonts,
      ...(families ? { families } : {}),
      notes: "Use font-family in CSS with a family from the list and list it in fonts; the host serves the files. No @font-face.",
    },
    icons: {
      syntax: `<${spec.iconTag} name="set:icon" label="optional accessible label"></${spec.iconTag}>`,
      max: spec.icons.maxIcons,
      ...(iconSets ? { sets: iconSets } : {}),
      notes: "1em square in the current text colour; add label when the icon means something on its own.",
    },
    ...(options.includeEdits === false
      ? {}
      : {
          edits: {
            description:
              "Exact search-and-replace on the current html and css. Each target must match exactly once (or set replaceAll: true); every failing edit is reported with its path. fonts replaces the font list.",
            maxEditsPerField: MAX_EDITS_PER_FIELD,
            example: {
              from_preview: "<preview_id>",
              edits: {
                html: [{ target: "<h1>Old title</h1>", replacement: "<h1>New title</h1>" }],
                css: [{ target: "color: #333;", replacement: "color: #111;" }],
              },
            },
          },
        }),
    ...(options.example ? { example: options.example } : {}),
    ...(options.extra ?? {}),
  };
  return guide;
}

function cardText(c: GuideSlot["cardinality"]): string {
  if (c === "depends on the page") return c;
  return c.max === null ? `${c.min}+` : c.min === c.max ? `${c.min}` : `${c.min}–${c.max}`;
}

/** Render a design guide as compact Markdown (for MCP resources, llms.txt or text-only clients). */
export function designGuideToMarkdown(guide: DesignGuide): string {
  const lines: string[] = [`# ${guide.title}`, ""];
  if (guide.intro) lines.push(guide.intro, "");
  if (guide.chrome) lines.push(guide.chrome, "");
  lines.push("## Workflow", "", ...guide.workflow, "");
  if (guide.rules.length) lines.push("## Rules", "", ...guide.rules.map((r) => `- ${r}`), "");

  lines.push(
    "## HTML",
    "",
    `Max ${guide.html.maxBytes} bytes, ${guide.html.maxElements} elements, ${guide.html.maxDepth} levels deep, ${guide.html.maxTextChars} characters of text.`,
    ...guide.html.notes.map((n) => `- ${n}`),
    "",
    `Elements: ${guide.html.elements.join(", ")}`,
    "",
    `SVG: ${guide.html.svgElements.join(", ")}`,
    "",
  );

  lines.push(
    "## CSS",
    "",
    `Max ${guide.css.maxBytes} bytes, ${guide.css.maxRules} rules, ${guide.css.maxDeclarations} declarations. ${guide.css.scope}`,
    "",
    "Allowed:",
    ...guide.css.allowed.map((a) => `- ${a}`),
    "",
    "Refused:",
    ...guide.css.refused.map((a) => `- ${a}`),
    "",
  );
  if (guide.css.variables) {
    lines.push("Host variables:", ...Object.entries(guide.css.variables).map(([k, v]) => `- \`${k}\`: ${v}`), "");
  }

  if (guide.slots.length) {
    lines.push("## Slots", "");
    for (const s of guide.slots) {
      lines.push(`### ${s.name}${s.required ? " (required)" : ""}`, "", `\`${s.syntax}\` — count: ${cardText(s.cardinality)}`);
      if (s.description) lines.push("", s.description);
      for (const n of s.notes) lines.push(`- ${n}`);
      if (s.styleHooks?.length) lines.push(`- Style hooks: ${s.styleHooks.map((h) => `\`${h}\``).join(", ")}`);
      if (s.attributes) lines.push("", "Attributes:", "```json", JSON.stringify(s.attributes), "```");
      lines.push("");
    }
  }

  lines.push("## Links", "", guide.links.description);
  if (guide.links.maxExternal !== undefined) lines.push(`- At most ${guide.links.maxExternal} distinct external links.`);
  if (guide.links.allowedDomains?.length) lines.push(`- Allowed domains: ${guide.links.allowedDomains.join(", ")}`);
  for (const a of guide.links.requiredAnchors) lines.push(`- Required: at least ${a.min} link(s) to \`${a.href}\`.`);
  lines.push("");

  lines.push("## Behaviours", "", guide.behaviours.syntax, guide.behaviours.note, "");
  for (const [bundle, list] of Object.entries(guide.behaviours.bundles)) {
    lines.push(`### ${bundle}`, "");
    for (const b of list ?? []) {
      const kids = b.childAttributes.length ? ` Parts: ${b.childAttributes.map((c) => `\`${c}\``).join(", ")}.` : "";
      lines.push(`- \`${b.attribute}\`: ${b.description}${kids}`);
    }
    lines.push("");
  }
  if (guide.behaviours.custom.length) {
    lines.push("### custom", "");
    for (const b of guide.behaviours.custom) lines.push(`- \`${b.attribute}\`: ${b.description}`);
    lines.push("");
  }
  if (guide.behaviours.styleHooks?.length) {
    lines.push(`Style hooks: ${guide.behaviours.styleHooks.map((h) => `\`${h}\``).join(", ")}`, "");
  }

  const m = guide.media;
  lines.push("## Media", "");
  lines.push(`- Images${m.images.max !== undefined ? ` (max ${m.images.max})` : ""}${m.images.notes ? `: ${m.images.notes}` : ""}`);
  lines.push(`- Audio: ${m.audio.allowed ? `allowed${m.audio.max !== undefined ? ` (max ${m.audio.max})` : ""}${m.audio.notes ? `. ${m.audio.notes}` : ""}` : "not allowed"}`);
  const embeds = [m.video.youtube ? "YouTube" : "", m.video.vimeo ? "Vimeo" : ""].filter(Boolean).join(" and ");
  lines.push(
    `- Video: ${m.video.uploaded ? `uploaded clips${m.video.maxUploaded !== undefined ? ` (max ${m.video.maxUploaded})` : ""}` : "no uploaded clips"}${embeds ? `; ${embeds} embeds via <iframe src="…embed URL…" title="…"> (max ${m.video.maxEmbeds})` : ""}${m.video.notes ? `. ${m.video.notes}` : ""}`,
  );
  lines.push("");

  lines.push("## Fonts", "", `${guide.fonts.notes} Max ${guide.fonts.max} families.`);
  if (guide.fonts.families?.length) lines.push("", guide.fonts.families.join(", "));
  lines.push("");

  lines.push("## Icons", "", `\`${guide.icons.syntax}\` (max ${guide.icons.max}). ${guide.icons.notes}`);
  if (guide.icons.sets?.length) {
    lines.push("", ...guide.icons.sets.map((s) => `- \`${s.prefix}\`${s.name ? ` ${s.name}` : ""}${s.license ? ` (${s.license})` : ""}`));
  }
  lines.push("");

  if (guide.edits) {
    lines.push(
      "## Edits",
      "",
      `${guide.edits.description} Max ${guide.edits.maxEditsPerField} edits per field.`,
      "```json",
      JSON.stringify(guide.edits.example, null, 2),
      "```",
      "",
    );
  }

  if (guide.example) {
    lines.push("## Example", "", "```html", guide.example.html, "```");
    if (guide.example.css) lines.push("```css", guide.example.css, "```");
    lines.push("");
  }
  return lines.join("\n").replace(/\n{3,}/g, "\n\n").trimEnd() + "\n";
}
