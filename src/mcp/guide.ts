// Auto-generated MCP design guide.
// Everything an AI needs to write a valid page is derived from the same `PageSpec` the sanitizers enforce, so
// what the guide documents is exactly what preview/publish accept: slots, links, behaviours, media, fonts,
// icons, limits and the surgical edits workflow. Hosts add their own content rules, notes and examples.
import { z } from "zod";
import { BEHAVIOUR_CATALOG, BEHAVIOUR_BUNDLES, type BehaviourBundle, type BehaviourDefinition, type BehaviourName } from "../behaviours/manifest.js";
import { BUILT_IN_OPTIONS } from "../behaviours/options.js";
import { MAX_EDITS_PER_FIELD } from "../edits/index.js";
import { CSS_RULES } from "../sanitize/css.js";
import { ALLOWED_HTML_ELEMENTS, ALLOWED_SVG_ELEMENTS, ELEMENT_ATTRS, GLOBAL_ATTRS, MAX_LABEL, SVG_ATTRS } from "../sanitize/html.js";
import { HEAD_LIMITS } from "../render/head.js";
import { longestFor } from "../sanitize/values.js";
import { SCENE_FILES, SCENE_MODULES, THREE_VERSION } from "../scene/modules.js";
import { behaviourContract, resolveSlotCardinality, SILENT_LOOP, type CustomBehaviourDef, type PageSpec, type SlotDef } from "../spec/index.js";
import { DISCLOSURE_VALUES } from "../standard/index.js";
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
  mediaNotes?: { images?: string; audio?: string; video?: string; sceneFiles?: string };
  /** Font catalogue to list when the spec uses a resolver instead of a fixed family set. */
  fontFamilies?: readonly string[];
  /** Icon sets to list (prefix, name, license). Defaults to `spec.icons.allowedSets`. */
  iconSets?: readonly DesignGuideIconSet[];
  /** Documented host CSS variables (e.g. `--shop-accent`). */
  cssVariables?: Readonly<Record<string, string>>;
  /** Documented host style hooks for behaviour controls (e.g. `.ap-b-prev`). */
  behaviourStyleHooks?: readonly string[];
  /** A short, valid example page. */
  example?: { html: string; css?: string; fonts?: readonly string[] };
  /** Replace the generated workflow (for hosts whose tools differ from `createDesignMcpTools`). */
  workflow?: readonly string[];
  /** What the host's tools can do besides (filled in by `createDesignMcpTools`). */
  can?: { listPages?: boolean; listImages?: boolean; goBack?: boolean };
  /** Document the surgical edits workflow (default true; set false when the host's tools take no edits). */
  includeEdits?: boolean;
  /** Set false when the host saves pages without `checkPage()`, so with `sanitizeHtml()` and `sanitizeCss()` alone. What only that check finds is advice then, and not a promise. */
  checkPage?: boolean;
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
  /** What its value may say: a word, a setting that takes a value (`"ms:"`), or under `""` a value without a name. Empty: no options. */
  options?: Readonly<Record<string, string>>;
  /** How many characters a label among those may have, by attribute. */
  labels?: Record<string, number>;
  /** Attributes the behaviour writes itself while it runs: for CSS selectors, not for the HTML. */
  stateAttributes?: string[];
}

export interface GuideScenes {
  syntax: string;
  three: string;
  max: number;
  maxCodeChars: number;
  maxFiles: number;
  attributes: Record<string, string>;
  code: string[];
  page: Record<string, string>;
  fromThePage: string[];
  limits: string[];
  files?: string;
  /** Addon modules by folder: import them as three/addons/<folder>/<name>.js. */
  addons: Record<string, string>;
  example: string;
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
    maxPathLength: number;
    elements: readonly string[];
    svgElements: readonly string[];
    /** Attributes on every element, on some elements, and on SVG; also aria-* and the behaviours' own. */
    attributes: { global: readonly string[]; byElement: Readonly<Record<string, readonly string[]>>; svg: readonly string[] };
    notes: string[];
  };
  /** Who wrote the text (AI Content Disclosure for HTML). */
  disclosure: { attribute: "ai-disclosure"; values: readonly string[]; notes: string[] };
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
    /** Every property a rule may set; `margin-*` stands for all that start with it. Custom properties (--name) too. */
    properties: readonly string[];
    functions: readonly string[];
    limits: string[];
    variables?: Readonly<Record<string, string>>;
  };
  slots: GuideSlot[];
  links: {
    policy: PageSpec["links"]["policy"];
    description: string;
    maxExternal?: number;
    relativePaths: boolean;
    allowedDomains?: readonly string[];
    requiredAnchors: { href: string; min: number }[];
  };
  behaviours: {
    prefix: string;
    syntax: string;
    note: string;
    bundles: Partial<Record<BehaviourBundle, GuideBehaviour[]>>;
    custom: GuideBehaviour[];
    styleHooks?: readonly string[];
  };
  media: {
    images: { max?: number; notes?: string };
    audio: { allowed: boolean; max?: number; notes?: string };
    video: { uploaded: boolean; maxUploaded?: number; youtube: boolean; vimeo: boolean; maxEmbeds?: number; /** How a `<video>` plays. */ playback?: string; notes?: string };
  };
  fonts: { max: number; families?: string[]; notes: string };
  icons: { syntax: string; max: number; sets?: readonly DesignGuideIconSet[]; notes: string };
  /** 3D scenes with three.js, when the page may have them. */
  scenes?: GuideScenes;
  edits?: { description: string; maxEditsPerField: number; example: Record<string, unknown> };
  example?: { html: string; css?: string; fonts?: readonly string[] };
  [extra: string]: unknown;
}

function slotSyntax<TContext>(spec: PageSpec<TContext>, name: string, def: SlotDef<TContext>): string {
  if (def.tag) return `<${def.tag}></${def.tag}>`;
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
  const attr = (name: string) => `data-${spec.behaviourPrefix}-${name}`;
  const replacing = [...spec.enabledBehaviours].flatMap((b) => (behaviourContract(spec, b).replaces ?? []).map((part) => (part === "" ? attr(b) : part === "<p>" ? `the first <p> in ${attr(b)}` : attr(part))));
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
        "Protected: visitors must be able to see and use it. CSS may make it quieter, such as a plain link in a calm colour or a place lower on the page, but must not hide, shrink, cover, fade or disable it, move it off-screen or past the end of the page, or give its text the colour of its background, also not through an element around it, a rule for every link or element, only on some screens, only in some state, while a visitor points at it, for links that were visited, or during or after an animation. Checked: display, visibility, opacity, size, position, clip, mask, filter, transform, colour, animation, pointer-events and var() in those. It is drawn above what is around it (position: relative; z-index: 1): leave that as it is, and give a sticky header or an open menu that has to go over it a higher z-index. Keep it out of hidden elements, closed <details> and blocks that fade in with the scroll" +
          `${replacing.length ? `, and out of elements whose content a behaviour writes itself: ${replacing.join(", ")}` : ""}.`,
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

function behaviourEntry({ behaviourPrefix: prefix, labelLimits }: Pick<PageSpec, "behaviourPrefix" | "labelLimits">, { name, description = "Host-provided behaviour.", childAttrs = [], labelAttrs = [], stateAttrs = [], options }: Omit<CustomBehaviourDef, "valuePattern"> & Pick<BehaviourDefinition, "stateAttrs">): GuideBehaviour {
  return {
    attribute: `data-${prefix}-${name}`,
    name,
    description: description.replace(/\bdata-b-/g, `data-${prefix}-`),
    // Some states are accepted as child attributes too, but writing them in the HTML does nothing.
    childAttributes: childAttrs.filter((a) => !stateAttrs.includes(a)).map((a) => `data-${prefix}-${a}`),
    ...(options ? { options } : {}),
    ...(labelAttrs.length ? { labels: Object.fromEntries(labelAttrs.map((a) => [`data-${prefix}-${a}`, labelLimits.get(a.toLowerCase()) ?? MAX_LABEL])) } : {}),
    ...(stateAttrs.length ? { stateAttributes: stateAttrs.map((a) => `data-${a}`) } : {}),
  };
}

function buildBehaviours<TContext>(spec: PageSpec<TContext>, styleHooks?: readonly string[]): DesignGuide["behaviours"] {
  const prefix = spec.behaviourPrefix;
  const bundles: Partial<Record<BehaviourBundle, GuideBehaviour[]>> = {};
  for (const bundle of BEHAVIOUR_BUNDLES) {
    const list: GuideBehaviour[] = [];
    for (const def of Object.values(BEHAVIOUR_CATALOG) as BehaviourDefinition[]) {
      if (def.bundle !== bundle || !spec.enabledBehaviours.has(def.name)) continue;
      // With code of its own, the site says itself which options there are.
      list.push(behaviourEntry(spec, spec.customBehaviours.has(def.name) ? def : { ...def, ...BUILT_IN_OPTIONS[def.name as BehaviourName] }));
    }
    if (list.length > 0) bundles[bundle] = list;
  }
  const custom: GuideBehaviour[] = [];
  for (const def of spec.customBehaviours.values()) {
    if (!spec.enabledBehaviours.has(def.name.toLowerCase())) continue;
    custom.push(behaviourEntry(spec, def));
  }
  return {
    prefix,
    syntax: `data-${prefix}-<name>="option; key: value" on the container, with data-${prefix}-<child> attributes on its parts.`,
    note:
      `${spec.scenes ? `Outside <${spec.sceneTag}>, behaviours` : "Behaviours"} are the only scripting: no <script>, no on* handlers. Content stays visible without them, they respect prefers-reduced-motion, and only the bundles a page uses are loaded.`,
    bundles,
    custom,
    ...(styleHooks?.length ? { styleHooks } : {}),
  };
}

function buildScenes<TContext>(spec: PageSpec<TContext>, filesNote?: string): GuideScenes | undefined {
  const s = spec.scenes;
  if (!s) return undefined;
  const p = spec.behaviourPrefix;
  const addons: Record<string, string> = {};
  for (const id of Object.keys(SCENE_MODULES)) {
    const m = /^three\/addons\/([^/]+)\/([^/]+)\.js$/.exec(id);
    // The folders pages use; the rest can be imported too.
    if (m && /^(?:controls|curves|effects|environments|geometries|lights|lines|loaders|materials|math|modifiers|objects|postprocessing|renderers|shaders|utils)$/.test(m[1]!)) {
      addons[m[1]!] = addons[m[1]!] ? `${addons[m[1]!]}, ${m[2]!}` : m[2]!;
    }
  }
  return {
    syntax: `<${spec.sceneTag} class="…" label="what the scene shows">three.js code</${spec.sceneTag}>`,
    three: THREE_VERSION,
    max: s.max,
    maxCodeChars: s.maxCode,
    maxFiles: s.maxFiles,
    attributes: {
      label: "Required. Says what the scene shows, for people who cannot see it.",
      "class, id": "For your CSS. The scene fills its box, which is 16:9 across the full width until you size it. To put it behind content: position: absolute; inset: 0.",
      poster: "Image shown until the scene draws, and where it cannot run.",
      track: "id of the element whose scrolling sets page.scroll, such as a tall section with the scene sticky inside it. Default: the scene itself.",
    },
    code: [
      'Plain three.js in a module: import * as THREE from "three", { OrbitControls } from "three/addons/controls/OrbitControls.js", or "three/webgpu" and "three/tsl". await works at the top level.',
      "The scene is a document of its own: size the renderer to innerWidth and innerHeight, handle resize, and add renderer.domElement to document.body.",
      "For a see-through background: new THREE.WebGLRenderer({ alpha: true, antialias: true }) and no scene.background. Limit the pixel ratio: renderer.setPixelRatio(Math.min(devicePixelRatio, 2)).",
      "Nothing imports a scene: no export and no import.meta, and import() takes one plain string. A scene cannot stand inside a repeating slot.",
      "Files load with the normal loaders. Write each full address as one plain string (no setPath, no joining), so it can be checked and handed to the scene. A model must be one file: .glb, not .gltf with parts.",
      `Come along, from any path: ${SCENE_FILES.join(", ")}. So DRACOLoader, KTX2Loader and FontLoader work.`,
    ],
    page: {
      "page.scroll": "0 to 1: how far the visitor scrolled past the tracked element.",
      "page.pointer": "{ x, y } from -1 to 1 over the scene, y up, as Raycaster takes it. Goes on outside the scene.",
      "page.reducedMotion": "true: draw a still image instead of moving.",
      'page.color("--name")': "One of the page's CSS colours as #rrggbb, or null.",
      'page.on("scroll" | "pointer" | "message" | "colors" | "motion", fn)': "Called when that changes; message gives the text a button sent.",
      'page.state = "open"': "Sets data-scene-state on the scene (a-z, 0-9 and -), for your CSS.",
    },
    fromThePage: [
      `<button type="button" data-${p}-scene-send="red">Red</button> sends "red" to every scene; "my-id: red" to the scene with id="my-id".`,
      'data-scene-status on the scene is loading, ready or failed; use it in CSS, as [data-scene-status="ready"].',
    ],
    limits: [
      "No network, no access to the page's HTML, no links or pop-ups, nothing kept between visits, no full screen or VR, no physics engines.",
      "Put headings, prices and links in the HTML, over or next to the scene: search engines and screen readers do not see what a scene draws.",
      "Do not trap the visitor: set controls.enableZoom = false, and on touch screens keep room to scroll beside a scene that can be dragged.",
      "Keep it light for phones: few draw calls, small textures, shadows only where they matter.",
    ],
    ...(s.files || filesNote ? { files: filesNote ?? "Models and other files are checked by the host's own rule." } : { files: "Images follow the media rules. This site takes no model files: build shapes in code." }),
    addons,
    example: [
      `<${spec.sceneTag} class="hero-scene" label="A slowly turning blue knot">`,
      'import * as THREE from "three";',
      "const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });",
      "renderer.setPixelRatio(Math.min(devicePixelRatio, 2));",
      "document.body.append(renderer.domElement);",
      "const scene = new THREE.Scene();",
      "const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 50);",
      "camera.position.z = 5;",
      'const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(1, 0.32, 160, 24), new THREE.MeshStandardMaterial({ color: "#3b6cf6", roughness: 0.35 }));',
      "scene.add(knot, new THREE.HemisphereLight(0xffffff, 0x8899aa, 3));",
      "const draw = () => renderer.render(scene, camera);",
      "function resize() {",
      "  camera.aspect = innerWidth / innerHeight;",
      "  camera.updateProjectionMatrix();",
      "  renderer.setSize(innerWidth, innerHeight);",
      "  draw();",
      "}",
      'addEventListener("resize", resize);',
      "resize();",
      "if (!page.reducedMotion) renderer.setAnimationLoop((t) => {",
      "  knot.rotation.y = t / 3000;",
      "  draw();",
      "});",
      `</${spec.sceneTag}>`,
    ].join("\n"),
  };
}

function linkDescription<TContext>(spec: PageSpec<TContext>): string {
  const own = spec.links.description ? ` ${spec.links.description}` : "";
  if (spec.links.policy === "allowlist") {
    return `Links may point to https:// URLs on the allowed domains${spec.links.allowRelativePaths ? ", root-relative /paths" : ""} or to #anchors on the page. The host sets rel on external links.${own}`;
  }
  const contact = spec.links.contactLinks !== "allow" ? ` No mailto: or tel: links.${spec.links.contactLinkHint ? ` ${spec.links.contactLinkHint}` : ""}` : "";
  return `Links may point to any https:// URL${spec.links.httpsOnly !== false ? " (not http://)" : ""}${spec.links.allowRelativePaths ? ", root-relative /paths" : ""} or to #anchors on the page. External links ${spec.links.openExternalInNewTab === true ? "open in a new tab" : "open in the same tab"} with rel set by the host.${contact}${own}`;
}

function buildWorkflow(names: DesignToolNames, targetField: string, can: NonNullable<DesignGuideOptions["can"]> = {}, head = false): string[] {
  return [
    `1. Read this guide (${names.guide}), then write the page's HTML and CSS.`,
    `2. ${names.preview} with ${targetField} + html + css (+ fonts). It returns errors with line and column, warnings, a preview_id and a preview_url to show the person.`,
    `3. Fix problems with small edits instead of resending everything: ${names.preview} with from_preview: "<preview_id>" + edits.`,
    `4. ${names.publish} with from_preview: "<preview_id>" publishes that exact preview without resending HTML; an open preview tab moves to the live page.`,
    `5. To change a live page later: ${names.get} with include_source: true, then ${names.preview} with from_live: true + edits, then ${names.publish} with from_preview.`,
    ...(can.goBack ? [`To go back to how a page was: ${names.get} with include_versions: true, then ${names.preview} with from_version: "<version_id>", then ${names.publish} with from_preview. The live page then becomes an earlier version itself, so nothing is lost.`] : []),
    ...(can.listPages ? [`${names.pages} lists the pages this person may design.`] : []),
    ...(can.listImages ? [`${names.images} lists the images a page may use, with the exact src to write.`] : []),
    ...(head ? [`Send head with ${names.preview}: title, description, image and lang. They are for the browser tab, search results and shared links, and are not shown in the page. At most ${HEAD_LIMITS.title}, ${HEAD_LIMITS.description} and, for imageAlt, ${HEAD_LIMITS.imageAlt} characters.`] : []),
  ];
}

const FAMILIES = ["margin", "padding", "border"] as const;

/** The allowed properties, with the long families (`margin-*`) written once. */
function listProperties(): string[] {
  const inFamily = (p: string) => FAMILIES.some((f) => p.startsWith(`${f}-`));
  return [...[...CSS_RULES.properties].filter((p) => !inFamily(p)), ...FAMILIES.map((f) => `${f}-*`)].sort();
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
      ? `The page renders inside its own Shadow DOM, so nothing leaks out to the host page. html, body and :root select the page root (.${spec.rootClass}); :host may only set custom properties. What sticks out of the page is cut off at its edges.`
      : `Every selector is scoped under .${spec.rootClass}: :scope, :root, html and body select the page root. What sticks out of the page is cut off at its edges.`;

  const htmlNotes = [
    "Write what goes inside <body>: no <html>, <head>, <script>, <style>, <form>, <input>, <object> or <embed>.",
    spec.css.allowInlineStyles
      ? "style attributes are allowed and checked with the same CSS rules."
      : "No style attributes: put all styling in the CSS.",
    "No on* event handlers, no hx-* attributes and no javascript: or data: URLs.",
    `ids: a letter, then letters, digits, - and _, at most 128 characters; the host may reserve some. Classes: the same, at most 64 characters.`,
    `Give every <img> an alt that says what it shows, or alt="" when it is only decoration.`,
    ...(options.checkPage === false
      ? [
          "Write no text that visitors cannot see but software can read. Text for screen readers goes in alt or aria-label.",
          "Nobody checks this here, so look yourself: text needs a contrast of at least 4.5 with its background (3 for large text), in dark mode and every theme too, and at least 11px. Keep a focus style, and let nothing but what scrolls get wider than a phone.",
          "These give a warning, because they make a page hard to use: links and buttons without a name, skipped heading levels, links to #, ids used twice, tags that are not closed, and placeholder text. Fix them before publishing.",
        ]
      : [
          "Text that visitors cannot see but software can read gives a warning: the hidden attribute, or CSS without size, off the screen or not displayed, when nothing on the page brings it back. Text for screen readers goes in alt or aria-label.",
          `A link or button whose text has a contrast under 2 with its background is refused, in dark mode and every theme too, and so is one that this site draws in a slot. ${spec.isolation === "shadow-dom" ? `A rule such as .${spec.rootClass} a { color: inherit } outweighs .button { color: #fff }: write a { … } for links in general.` : "Give a button its colour with a selector that weighs more than your rules for links."}`,
          "These give a warning too, because they make a page hard to use: text with a contrast under 4.5 (3 for large text) or smaller than 11px, a focus outline that is taken away without another focus style, anything wider than a phone that does not scroll, links and buttons without a name, skipped heading levels, links to # or to an id that is not there, ids used twice, tags that are not closed, and placeholder text. Fix them before publishing.",
        ]),
    `Write end tags for slots and icons. A behaviour's value is at most 300 characters, without < > \\ \` { }.${Number.isFinite(spec.html.maxBehaviours) ? ` At most ${spec.html.maxBehaviours} behaviours per page.` : ""}`,
    `Icons: <${spec.iconTag} name="set:icon"></${spec.iconTag}> renders an inline SVG icon; size is a number of pixels (20) or a length (1.5em).`,
    ...(spec.scenes ? [`3D: <${spec.sceneTag}> runs three.js code; see scenes. Its code counts towards the maximum size.`] : []),
  ];

  const refused = [
    "position: fixed",
    "@import, @font-face, @property, @page and other at-rules",
    "url() outside the host's media rules",
    `z-index beyond ±${spec.css.zIndexLimit}`,
    "backslash escapes in selectors and values",
    "expression(), behavior and -moz-binding",
  ];
  if (spec.isolation === "scoped-css") {
    refused.push(`on the root itself (:scope): position, offsets, margin, transform, overflow, mix-blend-mode, animation and display none/contents; style an element inside instead. Also :scope + x and :scope ~ x`);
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
  refused.push(`counters above ${CSS_RULES.limits.counterValue}: write such a number in the HTML, with start on <ol> or value on <li>`);
  if (css.urlsOnlyInImageProperties !== false) refused.push("url() / image-set() outside background, list-style, border-image, mask and custom properties");
  const allowed = [
    hooks
      ? `only the page's documented classes: every selector starts at one of them (${hooks.slice(0, 6).join(", ")}${hooks.length > 6 ? ", …" : ""}) or is :host; no ids, and [open] is the only attribute selector`
      : `classes, ids, elements, the usual pseudo-classes (including :is(), :where(), :not()${css.allowHas === true ? " and :has()" : ""}) and attribute tests on data-${spec.behaviourPrefix}-*, a behaviour's stateAttributes, aria-*, open, hidden, disabled, role, lang and dir`,
    "::before, ::after, ::marker, ::placeholder, ::first-line, ::first-letter, ::selection",
    "@media, @supports, @keyframes, @layer and @starting-style",
    "animations that follow the scroll: animation-timeline (after animation) with scroll() or view(), and animation-range",
    ...(spec.css.allowContainerQueries ? ["@container with container-type / container-name"] : []),
    `custom properties and var(), calc(), clamp(), min(), max(), gradients, grid, flexbox, position ${positions.filter((p) => p !== "static" && p !== "relative").join("/") || "relative"}`,
  ];

  const l = CSS_RULES.limits;
  const limits = [
    `At most ${l.selectorsPerRule} selectors per rule. A selector has at most ${l.compoundsPerSelector} parts (.a .b > .c is 3) and ${l.simpleSelectorsPerSelector} names, states and attribute tests in all. Combinators: space, >, + and ~.`,
    "Keep it simple enough to check. A page on which very many declarations hold for very many elements is refused: do not repeat rules, use a class instead of * or a common tag where you can, let conditions and attributes such as [data-open] set the same few properties, name the element in those rules (.plan[data-open] instead of [data-open]), and keep variables and selector lists short.",
    `A value has at most ${longestFor("color")} characters, counted with its variables filled in. Sizes, distances and lists of filters, transforms, fonts and grid tracks have at most ${longestFor("filter")}, lists of animations and transitions, masks, clip-path and custom properties at most ${longestFor("transition")}, and backgrounds at most ${longestFor("background")}. A long list of shadows belongs in box-shadow itself, which may be longer, and not in a custom property.`,
    `Pseudo-classes: ${[...CSS_RULES.pseudoClasses].filter((p) => p !== "has").join(", ")}. A pseudo-element comes last. No * inside :not(). An attribute test compares with at most 100 characters.`,
    `At-rules nest at most ${l.atRuleDepth} deep. @keyframes stands at the top level, with a plain name and only from, to and percentages.`,
    `@media tests: ${[...CSS_RULES.mediaFeatures].join(", ")}.`,
    ...(css.allowContainerQueries ? [`@container tests: ${[...CSS_RULES.containerFeatures].join(", ")}.`] : []),
    `Lengths: at most ${l.px}px, ${l.viewport}vw/vh and ${l.fontRelative}em/rem, also negative. text-indent not below ${CSS_RULES.textIndent}.`,
    `No var() in ${[...CSS_RULES.noVarProperties].join(", ")}.`,
    `Quoted text only in custom properties, ${[...CSS_RULES.stringProperties].join(", ")}${css.contentStrings ? " and content" : ""}, at most ${l.stringLength} characters.`,
    css.allowImportant
      ? "!important stays, and the checks follow it as browsers do: a page that hides, covers or fades a part of the site with it is refused. In layers it works the other way around: the first layer wins, and a rule outside every layer loses. Name all layers in one line at the top, outside @media and @supports. !important is taken out, with a warning, in :host rules, @keyframes and layers whose name starts with ap-, with revert-layer, and on animations, transitions and scroll-behavior. An important display also shows what is closed or hidden: write .panel:not([hidden]) for something that opens."
      : "!important is taken out, with a warning.",
    "Vertical text, such as writing-mode: vertical-rl for Japanese: give longer text a height, max-width: 100% and overflow-x: auto, or it grows past the page and is cut off.",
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
    workflow: options.workflow ? [...options.workflow] : buildWorkflow(names, targetField, options.can, spec.head),
    rules: options.rules ?? [],
    html: {
      maxBytes: spec.html.maxBytes,
      maxElements: spec.html.maxElements,
      maxDepth: spec.html.maxDepth,
      maxTextChars: spec.html.maxText,
      maxAttributeLength: spec.html.maxAttributeLength,
      maxPathLength: spec.html.maxPathLength,
      elements: ALLOWED_HTML_ELEMENTS.filter((t) => (t !== "audio" || !!spec.media.audio) && (t !== "video" || !!v?.validateSrc)),
      svgElements: ALLOWED_SVG_ELEMENTS,
      attributes: {
        global: [...GLOBAL_ATTRS],
        byElement: Object.fromEntries(
          Object.entries(ELEMENT_ATTRS)
            .filter(([t]) => (t !== "audio" || !!spec.media.audio) && (t !== "video" || !!v?.validateSrc) && (t !== "iframe" || v?.embeds?.youtube || v?.embeds?.vimeo))
            .map(([t, attrs]) => [t, t === "iframe" ? ["src", "class", "id", ...attrs] : [...attrs]]),
        ),
        svg: [...SVG_ATTRS],
      },
      notes: htmlNotes,
    },
    disclosure: {
      attribute: "ai-disclosure",
      values: DISCLOSURE_VALUES,
      notes: [
        "Says who wrote the text, not who made the design. human-only: no AI in the words. ai-assisted: AI helped, and a person read the text before it went live. ai-autonomous: nobody read it.",
        ...(options.workflow ? [] : [`For the whole page: send disclosure with ${names.preview} or ${names.publish}. When the person reads the preview, publish it with disclosure: "ai-assisted". Changing the html drops a value that no longer holds.`]),
        'For a part with another origin: <section ai-disclosure="human-only">.',
        "Never claim that a person read text when nobody did. Leave it out when you do not know.",
      ],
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
      properties: listProperties(),
      functions: [...CSS_RULES.functions].filter((f) => !css.refusedFunctions?.some((x) => x.toLowerCase() === f)),
      limits,
      ...(options.cssVariables ? { variables: options.cssVariables } : {}),
    },
    slots: buildSlots(spec, options.context),
    links: {
      policy: spec.links.policy,
      description: linkDescription(spec),
      maxExternal: spec.links.maxExternal ?? 10,
      relativePaths: spec.links.allowRelativePaths === true,
      ...(spec.links.allowedDomains ? { allowedDomains: spec.links.allowedDomains } : {}),
      requiredAnchors: (spec.links.requiredAnchors ?? []).map((a) => ({ href: a.href, min: a.min ?? 1 })),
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
        ...(v?.validateSrc
          ? {
              playback:
                v.attributes === "silent-loop"
                  ? `The site writes ${SILENT_LOOP.join(", ")} on every <video>, whatever you write. Do not write autoplay.`
                  : `A <video> never starts by itself: give it controls${spec.enabledBehaviours.has("hover-swap") ? `, or put it in an element with data-${spec.behaviourPrefix}-hover-swap, which plays it silently on hover` : ""}. No autoplay.`,
            }
          : {}),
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
    ...(spec.scenes ? { scenes: buildScenes(spec, options.mediaNotes?.sceneFiles) } : {}),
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

function optionsText(options: GuideBehaviour["options"]): string {
  if (!options) return "";
  const { "": plain, ...named } = options;
  const list = Object.entries(named).map(([name, does]) => `\`${name.endsWith(":") ? `${name} …` : name}\` (${does})`);
  return `${plain ? ` Value: ${plain}.` : ""}${list.length ? ` Options: ${list.join(", ")}.` : plain ? "" : " No options."}`;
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
    `Max ${guide.html.maxBytes} bytes, ${guide.html.maxElements} elements, ${guide.html.maxDepth} levels deep, ${guide.html.maxAttributeLength} characters per attribute (an SVG path d: ${guide.html.maxPathLength}). Text past ${guide.html.maxTextChars} characters is left out of search.`,
    ...guide.html.notes.map((n) => `- ${n}`),
    "",
    `Elements: ${guide.html.elements.join(", ")}`,
    "",
    `SVG: ${guide.html.svgElements.join(", ")}`,
    "",
    `Attributes on every element: ${guide.html.attributes.global.join(", ")}, aria-*, ${guide.disclosure.attribute}`,
    "",
    ...Object.entries(guide.html.attributes.byElement).map(([tag, attrs]) => `- ${tag}: ${attrs.join(", ")}`),
    `- SVG: ${guide.html.attributes.svg.join(", ")}`,
    "",
    "## Who wrote the text",
    "",
    `\`${guide.disclosure.attribute}\`: ${guide.disclosure.values.join(", ")}`,
    ...guide.disclosure.notes.map((n) => `- ${n}`),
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
    "Limits:",
    ...guide.css.limits.map((a) => `- ${a}`),
    "",
    `Properties: ${guide.css.properties.join(", ")}, and custom properties (--name)`,
    "",
    `Functions: ${guide.css.functions.join(", ")}`,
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
  for (const [bundle, list] of Object.entries({ ...guide.behaviours.bundles, custom: guide.behaviours.custom })) {
    if (!list?.length) continue;
    lines.push(`### ${bundle}`, "");
    for (const b of list) {
      const kids = b.childAttributes.length ? ` Parts: ${b.childAttributes.map((c) => `\`${c}\``).join(", ")}.` : "";
      const states = b.stateAttributes?.length ? ` Sets, for your CSS: ${b.stateAttributes.map((c) => `\`${c}\``).join(", ")}.` : "";
      const labels = b.labels ? ` Longest text: ${Object.entries(b.labels).map(([a, max]) => `\`${a}\` ${max} characters`).join(", ")}.` : "";
      lines.push(`- \`${b.attribute}\`: ${b.description}${optionsText(b.options)}${kids}${labels}${states}`);
    }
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
    `- Video: ${m.video.uploaded ? `uploaded clips${m.video.maxUploaded !== undefined ? ` (max ${m.video.maxUploaded})` : ""}` : "no uploaded clips"}${embeds ? `; ${embeds} embeds via <iframe src="…embed URL…" title="…"> (max ${m.video.maxEmbeds}). The site sets up the player: only the video, its start time (YouTube), title, class, id, width and height are kept, and it never starts by itself` : ""}${m.video.playback ? `. ${m.video.playback.replace(/\.$/, "")}` : ""}${m.video.notes ? `. ${m.video.notes}` : ""}`,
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

  if (guide.scenes) {
    const s = guide.scenes;
    lines.push(
      "## 3D scenes",
      "",
      `\`${s.syntax}\` runs three.js ${s.three}. At most ${s.max} per page, ${s.maxCodeChars} characters of code and ${s.maxFiles} files each. ${s.files ?? ""}`,
      "",
      ...Object.entries(s.attributes).map(([k, v]) => `- \`${k}\`: ${v}`),
      "",
      "The code:",
      ...s.code.map((c) => `- ${c}`),
      "",
      "What the code gets of the page:",
      ...Object.entries(s.page).map(([k, v]) => `- \`${k}\`: ${v}`),
      "",
      "From the page:",
      ...s.fromThePage.map((c) => `- ${c}`),
      "",
      "Limits:",
      ...s.limits.map((c) => `- ${c}`),
      "",
      "Addons, as three/addons/<folder>/<name>.js:",
      ...Object.entries(s.addons).map(([k, v]) => `- ${k}: ${v}`),
      "",
      "```html",
      s.example,
      "```",
      "",
    );
  }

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
