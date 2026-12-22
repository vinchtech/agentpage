// Checks a scene's three.js code without running it, so an agent hears what is wrong with a line and column instead of a
// visitor seeing an empty box: syntax, module names, names that three.js does not have (any more), and files the host
// refuses. It also prepares the code for the frame: imports become lookups, on the same lines.
//
// This is help, not the safety boundary. Code cannot be judged safe by reading it; the sandboxed frame keeps it in.
import { parse, type Node } from "acorn";
import { suggestBehaviour } from "../behaviours/manifest.js";
import type { IssueParams } from "../i18n/index.js";
import { SCENE_FILES, SCENE_MODULES, THREE_VERSION } from "./modules.js";

export interface SceneIssue {
  /** Position in the scene code. */
  at: number;
  code: string;
  params?: IssueParams;
}

export interface SceneCheckOptions {
  /** The host's answer for an address in the code: where it is, why it is refused, or null when no rule knows it. */
  resolveFile: (written: string, isFile: boolean) => { url: string } | { reason: string } | null;
  transformText: (text: string) => string;
  maxFiles: number;
}

export interface SceneCheckResult {
  errors: SceneIssue[];
  warnings: SceneIssue[];
  code: string;
  modules: string[];
  files: [string, string][];
  colors: string[];
  /** Texts in the code that read like something shown to visitors. */
  texts: string[];
}

type AnyNode = Node & Record<string, any>;

/** Names three.js once had, and what replaced them. */
const RENAMED: Readonly<Record<string, string>> = {
  sRGBEncoding: "SRGBColorSpace",
  LinearEncoding: "LinearSRGBColorSpace",
  Geometry: "BufferGeometry",
  Face3: "BufferGeometry",
  RGBELoader: "HDRLoader",
  PlaneBufferGeometry: "PlaneGeometry",
  sRGBToLinear: "Color.convertSRGBToLinear",
  Math: "MathUtils",
  WebGLMultisampleRenderTarget: "WebGLRenderTarget with samples",
};

const FILE_EXT = /\.(?:png|jpe?g|webp|avif|gif|svg|glb|gltf|bin|obj|mtl|fbx|stl|ply|3mf|dae|usdz?|vox|hdr|exr|ktx2?|dds|tga|cube|splat|spz|mp3|ogg|wav|m4a|mp4|webm|mov|json|ttf|otf|woff2?)(?:[?#].*)?$/i;
const LOADS = new Set(["load", "loadAsync", "fetch"]);
const COLOR_VAR = /^--[A-Za-z_][A-Za-z0-9_-]{0,47}$/;

const moduleNames = new Map<string, Set<string>>();
function exportsOf(id: string): Set<string> {
  let names = moduleNames.get(id);
  if (!names) moduleNames.set(id, (names = new Set(SCENE_MODULES[id]!.split(" "))));
  return names;
}

/** The module an import means: also `three/examples/jsm/…`, a missing `.js` and the usual CDN addresses. */
function moduleId(written: string): string | null {
  let id = written.replace(/^https:\/\/[^?#]*?\/(three)(?:@[^/]+)?(?=\/|$)/, "$1").replace(/[?#].*$/, "");
  if (/^three(?:\/build\/three(?:\.module)?(?:\.min)?\.js)?$/.test(id)) return "three";
  id = id.replace(/^three\/build\/three\.(webgpu|tsl)(?:\.min)?\.js$/, "three/$1").replace(/^three\/examples\/jsm\//, "three/addons/");
  for (const name of [id, `${id}.js`]) if (Object.hasOwn(SCENE_MODULES, name)) return name;
  return null;
}

function suggestModule(written: string): string {
  const last = (id: string) => id.replace(/^.*\//, "").replace(/\.js$/, "");
  const name = RENAMED[last(written)] ?? last(written);
  const ids = Object.keys(SCENE_MODULES);
  const exact = ids.find((id) => last(id) === name);
  if (exact) return ` Did you mean "${exact}"?`;
  if (!written.includes("three")) return "";
  const near = suggestBehaviour(name, ids.map(last));
  const id = near && ids.find((i) => last(i).toLowerCase() === near.toLowerCase());
  return id ? ` Did you mean "${id}"?` : "";
}

function suggestName(name: string, id: string): string {
  const names = exportsOf(id);
  const renamed = RENAMED[name] ?? (name.endsWith("BufferGeometry") ? name.replace("BufferGeometry", "Geometry") : undefined);
  if (renamed && renamed !== name) return ` It is now ${renamed}.`;
  const elsewhere = Object.keys(SCENE_MODULES).find((m) => m.startsWith("three/addons/") && exportsOf(m).has(name));
  if (id === "three" && elsewhere) return ` Import it from "${elsewhere}".`;
  const near = suggestBehaviour(name, names);
  return near ? ` Did you mean ${near}?` : "";
}

/** Words for people, as far as a string in code shows it: not a key, a colour, a selector or shader code. */
function readsAsText(s: string): boolean {
  if (!/\p{L}{2}/u.test(s) || /[;{}=<>]|\b(?:void|uniform|varying|vec[234])\b/.test(s)) return false;
  return /\p{L}\s+\p{L}/u.test(s) || /^\p{Lu}[\p{L}\d!?.,'’-]+$/u.test(s);
}

const blank = (s: string): string => s.replace(/[^\n]/g, "");

export function checkScene(source: string, options: SceneCheckOptions): SceneCheckResult {
  const errors: SceneIssue[] = [];
  const warnings: SceneIssue[] = [];
  const result: SceneCheckResult = { errors, warnings, code: "", modules: [], files: [], colors: [], texts: [] };

  let ast: AnyNode;
  try {
    ast = parse(source, { ecmaVersion: "latest", sourceType: "module" }) as AnyNode;
  } catch (err) {
    const e = err as { pos?: number; message: string };
    errors.push({ at: e.pos ?? 0, code: "scene-syntax", params: { reason: e.message.replace(/\s*\(\d+:\d+\)$/, "") } });
    return result;
  }

  const modules = new Set<string>();
  const files = new Map<string, string>();
  const colors = new Set<string>();
  const words = new Set<string>();
  const namespaces = new Map<string, string>();
  const names = new Set<string>();
  const edits: { start: number; end: number; text: string }[] = [];
  let prelude = "";

  const useModule = (node: AnyNode): string | null => {
    const id = moduleId(String(node.value));
    if (id) modules.add(id);
    else errors.push({ at: node.start, code: "scene-module-unknown", params: { name: String(node.value).slice(0, 80), suggestion: suggestModule(String(node.value)) } });
    return id;
  };
  const checkName = (name: string, id: string, at: number) => {
    if (!exportsOf(id).has(name)) errors.push({ at, code: "scene-name-unknown", params: { name, module: id, version: THREE_VERSION, suggestion: suggestName(name, id) } });
  };

  const useImport = (node: AnyNode) => {
    edits.push({ start: node.start, end: node.end, text: blank(source.slice(node.start, node.end)) });
    const id = useModule(node.source);
    if (!id) return;
    const picked: string[] = [];
    for (const s of node.specifiers as AnyNode[]) {
      if (s.type === "ImportNamespaceSpecifier") {
        namespaces.set(s.local.name, id);
        prelude += `const ${s.local.name}=__require(${JSON.stringify(id)});`;
        continue;
      }
      const name: string = s.type === "ImportDefaultSpecifier" ? "default" : (s.imported.name ?? s.imported.value);
      checkName(name, id, s.start);
      picked.push(`${JSON.stringify(name)}:${s.local.name}`);
    }
    if (picked.length) prelude += `const {${picked.join(",")}}=__require(${JSON.stringify(id)});`;
  };

  /** A string in the code: a file of the page, a page colour, a text, or none of the page's business. */
  const useString = (node: AnyNode, value: string, loaded: boolean) => {
    if (COLOR_VAR.test(value)) return void colors.add(value);
    const isFile = loaded || FILE_EXT.test(value);
    if (value.length <= 1_000 && !/^(?:data|blob):/i.test(value) && !/\s/.test(value) && (isFile || /[:/.]/.test(value))) {
      if (SCENE_FILES.some((f) => value === f || value.endsWith(`/${f}`))) return;
      const answer = files.has(value) ? { url: files.get(value)! } : options.resolveFile(value, isFile);
      if (answer && "url" in answer) {
        if (!files.has(value) && files.size >= options.maxFiles) errors.push({ at: node.start, code: "scene-too-many-files", params: { max: options.maxFiles } });
        else files.set(value, answer.url);
        return;
      }
      if (isFile && value) errors.push({ at: node.start, code: "scene-file-refused", params: { url: value.slice(0, 120), reason: answer?.reason ?? "this site has no rule for such files" } });
      return;
    }
    if (!readsAsText(value)) return;
    const shown = options.transformText(value);
    result.texts.push(shown);
    if (shown === value) return;
    if (node.type === "Literal") edits.push({ start: node.start, end: node.end, text: JSON.stringify(shown) });
    else edits.push({ start: node.start, end: node.end, text: shown.replace(/[\\`]|\$\{/g, "\\$&") });
  };

  const loadArgs = new Set<AnyNode>();
  const visit = (node: AnyNode) => {
    switch (node.type) {
      case "ImportDeclaration":
        useImport(node);
        return;
      case "ExportNamedDeclaration":
      case "ExportDefaultDeclaration":
      case "ExportAllDeclaration":
        errors.push({ at: node.start, code: "scene-export" });
        return;
      case "MetaProperty":
        if (node.meta.name === "import") errors.push({ at: node.start, code: "scene-import-meta" });
        return;
      case "ImportExpression": {
        if (node.source.type !== "Literal") {
          errors.push({ at: node.start, code: "scene-import-dynamic" });
          return;
        }
        const id = useModule(node.source);
        edits.push({ start: node.start, end: node.end, text: `__import(${JSON.stringify(id ?? "")})` });
        return;
      }
      case "Identifier":
        names.add(node.name);
        break;
      case "MemberExpression":
        if (!node.computed && node.object.type === "Identifier" && namespaces.has(node.object.name)) {
          checkName(node.property.name, namespaces.get(node.object.name)!, node.property.start);
        }
        break;
      case "CallExpression": {
        const callee = node.callee.type === "MemberExpression" ? node.callee.property : node.callee;
        const arg = node.arguments[0] as AnyNode | undefined;
        if (arg && callee.type === "Identifier" && LOADS.has(callee.name)) {
          for (const a of (arg.type === "ArrayExpression" ? arg.elements : [arg]) as (AnyNode | null)[]) {
            if (!a) continue;
            if (a.type === "Literal") loadArgs.add(a);
            else if (a.type === "TemplateLiteral" && !a.expressions.length) loadArgs.add(a.quasis[0]);
            else if (a.type === "TemplateLiteral" || a.type === "BinaryExpression") warnings.push({ at: a.start, code: "scene-file-built" });
          }
        }
        break;
      }
      case "Literal":
        if (typeof node.value === "string") {
          words.add(node.value);
          useString(node, node.value, loadArgs.has(node));
        }
        return;
      case "TemplateElement":
        words.add(node.value.cooked ?? "");
        useString(node, node.value.cooked ?? "", loadArgs.has(node));
        return;
    }
    for (const key of Object.keys(node)) {
      const child = node[key];
      if (Array.isArray(child)) for (const c of child) c && typeof c.type === "string" && visit(c);
      else if (child && typeof child.type === "string" && key !== "type") visit(child);
    }
  };
  // Imports first: they count for the whole file wherever they stand.
  const body = ast.body as AnyNode[];
  for (const node of body) if (node.type === "ImportDeclaration") visit(node);
  for (const node of body) if (node.type !== "ImportDeclaration") visit(node);

  const moves = names.has("setAnimationLoop") || names.has("requestAnimationFrame");
  if (moves && !names.has("reducedMotion") && ![...words].some((w) => w.includes("prefers-reduced-motion"))) warnings.push({ at: 0, code: "scene-reduced-motion" });
  if ((names.has("OrbitControls") || names.has("MapControls") || names.has("TrackballControls")) && !names.has("enableZoom") && !names.has("noZoom")) warnings.push({ at: 0, code: "scene-scroll-trap" });

  let code = "";
  let from = 0;
  for (const e of edits.sort((a, b) => a.start - b.start)) {
    code += source.slice(from, e.start) + e.text;
    from = e.end;
  }
  result.code = prelude + code + source.slice(from);
  result.modules = [...modules];
  result.files = [...files];
  result.colors = [...colors];
  return result;
}
