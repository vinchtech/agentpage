// Framework-agnostic MCP design tools.
// `createDesignMcpTools(spec, adapter)` returns plain tool definitions (name, title, description, annotations, Zod
// input schema, `run(input, caller)`), so any MCP server or HTTP layer can expose them. Hosts implement a small
// `DesignHostAdapter` (auth + storage + optional challenge/moderation hooks); validation, surgical edits, the
// preview -> publish promotion and diagnostics live here. `registerDesignMcpTools()` wires them into any server with
// a structural `registerTool(name, config, handler)` method (e.g. `@modelcontextprotocol/server`) without importing it.
import { z } from "zod";
import { applyDesignEdits, mergeHead, PageHeadEditSchema, DesignEditsSchema, type DesignDraft, type DesignEdits } from "../edits/index.js";
import { createIssue, enMessage, formatIssues, type Issue, type IssueFormatter } from "../i18n/index.js";
import type { UnseenPart } from "../look/index.js";
import { checkPage, type PageCheck, type RenderPageInput, type RenderPageOptions, type RenderPageResult } from "../render/index.js";
import { PART } from "../sanitize/hidden.js";
import type { PageSpec } from "../spec/index.js";
import { DISCLOSURE_VALUES, type Disclosure } from "../standard/index.js";
import { buildDesignGuide, designGuideToMarkdown, type DesignGuideOptions } from "./guide.js";
import { resolveToolNames, type DesignToolNames } from "./names.js";
import { addToLineage, buildsOn, designRevision } from "./revision.js";

export type DesignFields = Record<string, unknown>;
/** `images` only when the adapter has `listImages`. */
export type DesignOperation = "guide" | "get" | "preview" | "publish" | "remove" | "images" | "default";

/** Where a draft came from, so hooks can tell a straight promotion from new content. */
export type DraftSource = "full" | "from_preview" | "from_live" | "from_version";

export interface StoredLiveDesign<TFields extends DesignFields = DesignFields> {
  draft: DesignDraft<TFields>;
  url: string;
  updatedAt?: string;
}

export interface StoredPreviewDesign<TFields extends DesignFields = DesignFields> {
  id: string;
  /** The target this preview belongs to; promotion to another target is refused. */
  target: string;
  draft: DesignDraft<TFields>;
  url: string;
  expiresAt?: string;
  /** Live URL once published (the preview page redirects there). */
  publishedUrl?: string;
  /** Whether the preview passed `verifyChallenge` when it was made (default treated as true). */
  verified?: boolean;
  /** `meta.basedOn` from `savePreview`. Without it, publishing cannot tell that the live page changed in the meantime. */
  basedOn?: string;
}

/** An earlier version of a page: one that was live before the current one. */
export interface DesignVersion {
  id: string;
  /** When it went live, or when it was replaced; say which in your own docs. */
  updatedAt?: string;
  /** What tells it apart, for example "before the summer sale". */
  note?: string;
}

export interface ListQuery {
  /** Words the person used, to narrow the list. Hosts that cannot search ignore it. */
  query?: string;
  /** `nextCursor` of the page of results before this one. */
  cursor?: string;
}

export interface DesignPageEntry {
  target: string;
  title?: string;
  /** Address of the live page. */
  url?: string;
  /** Whether it has a live design. */
  live: boolean;
  updatedAt?: string;
}

export interface DesignImageEntry {
  /** What the agent writes in `<img src>`. */
  src: string;
  /** Where the image itself can be seen, when that is another address. */
  url?: string;
  /** What it shows. */
  alt?: string;
  width?: number;
  height?: number;
}

export type ResolveContextResult<TContext> =
  | { ok: true; context: TContext }
  | { ok: false; status: "not_found" | "forbidden" | "unauthenticated"; message?: string };

export interface ChallengeInput {
  token?: string;
  answer?: string;
}

export type ChallengeResult = { ok: true } | { ok: false; code: string; message: string };

export type ModerationResult =
  | { ok: true; notes?: readonly string[] }
  | { ok: false; reason: string; issues?: readonly unknown[] };

export interface HookInfo {
  operation: DesignOperation;
  source: DraftSource;
  /** True when the draft is an unedited stored preview being promoted. */
  unedited: boolean;
  previewId?: string;
  /** Set when the site's owner makes a page that nobody has claimed (`siteOwner`). Store it, so you can tell these pages apart. */
  bySiteOwner?: true;
}

/** Lets whoever runs the site make pages for listings that nobody has claimed yet, with the same tools and checks as everyone. */
export interface SiteOwner<TContext, TCaller> {
  /**
   * Whether this caller runs the site: compare the account they signed in with to one from your settings. A setting that
   * is missing has to give `false`. Only `true` counts.
   */
  isOwner(caller: TCaller): Promise<boolean> | boolean;
  /**
   * The page's context when nobody has claimed it, and otherwise `null`. Look it up every time: it is asked for every call,
   * and once more right before a page goes live.
   */
  unclaimed(target: string, operation: DesignOperation): Promise<TContext | null> | TContext | null;
}

export interface SaveMeta extends HookInfo {
  verified: boolean;
  /** Which versions this draft builds on. Store it with a preview and give it back from `getPreview`. */
  basedOn?: string;
  /** Whether `lookAtPage` answered. `false`: no browser has looked at this page yet, so do that later. Left out when there was nothing to look at. */
  looked?: boolean;
  /** Why it did not. Log it: when the look always fails, every page goes live without one. */
  lookError?: unknown;
}

/** Callbacks each host implements; everything else is shared. */
export interface DesignHostAdapter<TContext = Record<string, unknown>, TCaller = unknown, TFields extends DesignFields = DesignFields> {
  /** Authenticate the caller and load the target's context (used for slots, links and media rules). */
  resolveContext(target: string, caller: TCaller, operation: DesignOperation): Promise<ResolveContextResult<TContext>> | ResolveContextResult<TContext>;
  /**
   * Asked only when `resolveContext` says `forbidden`, so that has to be its answer for a page that exists and isn't the
   * caller's. The right ends by itself when `unclaimed` no longer gives a context.
   */
  siteOwner?: SiteOwner<TContext, TCaller>;
  getLive(target: string, ctx: TContext): Promise<StoredLiveDesign<TFields> | null> | StoredLiveDesign<TFields> | null;
  saveLive(target: string, draft: DesignDraft<TFields>, rendered: RenderPageResult, ctx: TContext, meta: SaveMeta): Promise<{ url: string }> | { url: string };
  removeLive?(target: string, ctx: TContext): Promise<boolean | void> | boolean | void;
  /**
   * For a site with a default page. Adds a tool that only gives a link: the default page goes live when the person opens it,
   * signed in, and presses the button there. Never turn it on here, or an agent can choose it by itself. Opening the link
   * changes nothing. `personSaid` is what the agent says they asked for: show it on that page.
   */
  askForDefault?(target: string, personSaid: string, ctx: TContext, info: { bySiteOwner?: true }): Promise<{ url: string; expiresAt?: string }> | { url: string; expiresAt?: string };
  getPreview(previewId: string, ctx: TContext): Promise<StoredPreviewDesign<TFields> | null> | StoredPreviewDesign<TFields> | null;
  savePreview(
    target: string,
    draft: DesignDraft<TFields>,
    rendered: RenderPageResult,
    ctx: TContext,
    meta: SaveMeta,
  ): Promise<{ id: string; url: string; expiresAt?: string }> | { id: string; url: string; expiresAt?: string };
  /** Record that a preview was published so its open tab redirects to `liveUrl`. */
  markPreviewPublished?(previewId: string, liveUrl: string, ctx: TContext): Promise<void> | void;
  /** Reverse CAPTCHA / agent verification. Skipped when promoting an unedited, verified preview. */
  verifyChallenge?(input: ChallengeInput, ctx: TContext, info: HookInfo): Promise<ChallengeResult> | ChallengeResult;
  /**
   * Opens the page in a browser of your own right before it goes live (`openAt` from `pagebyagent/look`), and gives back what
   * `lookAtParts` says. Only for a page with protected parts. When it fails, or takes longer than 30 seconds, the page goes live
   * all the same, with `looked: false` and `lookError` in the `meta` of `saveLive`.
   */
  lookAtPage?(draft: DesignDraft<TFields>, rendered: RenderPageResult, ctx: TContext): Promise<readonly UnseenPart[]>;
  /**
   * Reads what the page says and shows before it goes live, with a model or a person: the other checks can't see a scam, an
   * insult or a copy of somebody else's page (H27 and R17 of the standard). `rendered` has its `text`, `links` and `media`.
   * When your reviewer doesn't answer, throw: then nothing goes live. Without this function pages go live unread, and
   * `createDesignMcpTools` logs a warning, unless you set `reviewedElsewhere`.
   */
  beforePublish?(draft: DesignDraft<TFields>, rendered: RenderPageResult, ctx: TContext, info: HookInfo): Promise<ModerationResult> | ModerationResult;
  /** Validate host-specific `fields`; return field-path -> message errors. */
  validateFields?(fields: TFields | undefined, ctx: TContext): Promise<Record<string, string>> | Record<string, string>;
  /** Earlier versions of a page, newest first, without the live one. Together with `getVersion` this lets people go back. */
  listVersions?(target: string, ctx: TContext): Promise<readonly DesignVersion[]> | readonly DesignVersion[];
  /** One of those versions as it was stored, or null when this page has no such version. */
  getVersion?(target: string, versionId: string, ctx: TContext): Promise<DesignDraft<TFields> | null> | DesignDraft<TFields> | null;
  /** The pages this caller may edit, and no others. For the site's owner that includes the pages nobody has claimed. */
  listPages?(
    caller: TCaller,
    query: ListQuery,
  ): Promise<{ pages: readonly DesignPageEntry[]; nextCursor?: string } | Extract<ResolveContextResult<TContext>, { ok: false }>> | { pages: readonly DesignPageEntry[]; nextCursor?: string } | Extract<ResolveContextResult<TContext>, { ok: false }>;
  /** The images this page may use. */
  listImages?(
    target: string,
    query: ListQuery,
    ctx: TContext,
  ): Promise<{ images: readonly DesignImageEntry[]; nextCursor?: string }> | { images: readonly DesignImageEntry[]; nextCursor?: string };
  /** Render options (slot resolver, icons, fonts, base CSS) for previews and publishing. */
  renderOptions?(ctx: TContext): Omit<RenderPageOptions<TContext>, "context">;
  /**
   * What your site draws the page with besides the design itself: CSS shared by its pages, theme values, light or dark,
   * and its language. Without it, the check and the preview in the chat see another page than your visitors.
   */
  renderInput?(ctx: TContext): Pick<RenderPageInput, "sharedCss" | "themeVars" | "theme" | "lang">;
}

/** Who may do this: whoever `resolveContext` lets in, or the site's owner on a page that nobody has claimed. */
export async function resolveAccess<TContext, TCaller, TFields extends DesignFields>(
  adapter: DesignHostAdapter<TContext, TCaller, TFields>,
  target: string,
  caller: TCaller,
  operation: DesignOperation,
): Promise<ResolveContextResult<TContext> & { bySiteOwner?: true }> {
  const own = await adapter.resolveContext(target, caller, operation);
  if (own.ok || own.status !== "forbidden" || !adapter.siteOwner) return own;
  if ((await adapter.siteOwner.isOwner(caller)) !== true) return own;
  const context = await adapter.siteOwner.unclaimed(target, operation);
  if (context === null || context === undefined) {
    return { ok: false, status: "forbidden", message: "Someone has claimed this page, so only they can change it. The site's owner can no longer do that." };
  }
  return { ok: true, context, bySiteOwner: true };
}

/** A design as the site draws it: for the check and for the preview in the chat. */
export function pageInput<TContext, TCaller, TFields extends DesignFields>(
  adapter: DesignHostAdapter<TContext, TCaller, TFields>,
  { html, css, fonts, head, disclosure }: DesignDraft<TFields>,
  ctx: TContext,
): RenderPageInput {
  return { ...adapter.renderInput?.(ctx), html, css, ...(fonts ? { fonts } : {}), ...(head ? { head } : {}), ...(disclosure ? { disclosure } : {}) };
}

export interface CreateDesignMcpToolsOptions<TContext = Record<string, unknown>> {
  /** Override individual tool names. */
  toolNames?: Partial<DesignToolNames>;
  /** Prefix for default tool names (e.g. `listing_` -> `listing_preview_design`). */
  toolPrefix?: string;
  /** Name of the target argument (default `target`). */
  targetField?: string;
  /** Description of the target argument (e.g. "Listing id (lst_...) or slug"). */
  targetDescription?: string;
  /** Human noun for descriptions (default "page"). */
  noun?: string;
  /** Options passed to `buildDesignGuide`. */
  guide?: Omit<DesignGuideOptions<TContext>, "toolNames" | "toolPrefix" | "targetField" | "context">;
  /**
   * Schema for host `fields` (default: any JSON object). Everything that is saved goes through it, also fields changed
   * with edits or brought back from an earlier version, so it has to accept its own output.
   */
  fieldsSchema?: z.ZodTypeAny;
  /** Locale formatter for diagnostics. */
  formatter?: IssueFormatter;
  /** Accept challenge_token / challenge_answer arguments (default: when adapter.verifyChallenge exists). */
  challengeArgs?: boolean;
  /**
   * Pages are read in another place than `beforePublish`, such as when `saveLive` keeps them waiting for a person. Turns off
   * the warning that nobody reads them.
   */
  reviewedElsewhere?: boolean;
  /** Extra `_meta` per tool name (e.g. MCP App `ui.resourceUri` from `toolUiMeta`). */
  toolMeta?: Partial<Record<keyof DesignToolNames, Record<string, unknown>>>;
}

export interface ToolAnnotations {
  title?: string;
  readOnlyHint?: boolean;
  destructiveHint?: boolean;
  idempotentHint?: boolean;
  openWorldHint?: boolean;
}

export type DesignToolStatus =
  | "ok"
  | "invalid"
  | "not_found"
  | "forbidden"
  | "unauthenticated"
  | "challenge_failed"
  | "blocked"
  | "try_again_later";

export interface DesignToolResult {
  status: DesignToolStatus;
  [key: string]: unknown;
}

export interface DesignMcpTool<TCaller = unknown> {
  /** Which standard tool this is (`view` for the app-only viewer tool). */
  key: keyof DesignToolNames | "view";
  name: string;
  title: string;
  description: string;
  annotations: ToolAnnotations;
  inputSchema: z.ZodObject<z.ZodRawShape>;
  _meta?: Record<string, unknown>;
  run(input: unknown, caller: TCaller): Promise<DesignToolResult>;
}

/** MCP `CallToolResult` shape (structural, no SDK import). */
export interface CallToolResultLike {
  content: { type: "text"; text: string }[];
  structuredContent?: Record<string, unknown>;
  isError?: boolean;
  [key: string]: unknown;
}

/** Convert a tool result to an MCP `CallToolResult`. */
export function toCallToolResult(result: DesignToolResult): CallToolResultLike {
  const isError = result.status !== "ok";
  if (typeof result.markdown === "string" && !isError) {
    return { content: [{ type: "text", text: result.markdown }], structuredContent: result };
  }
  return {
    content: [{ type: "text", text: JSON.stringify(result) }],
    structuredContent: result,
    ...(isError ? { isError: true } : {}),
  };
}

const READ_ONLY: ToolAnnotations = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const WRITE: ToolAnnotations = { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false };
const DESTRUCTIVE: ToolAnnotations = { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false };

/** Enough to find a page as it was; an agent has to read the whole list. */
const MAX_VERSIONS = 50;
/** Starting a browser included. */
const LOOK_TIME = 30_000;
const ID_RE = /^[A-Za-z0-9_.:-]{1,128}$/;

function zodErrors(error: z.ZodError, field?: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const path = field ? [field, ...issue.path] : issue.path;
    const key = path.length ? path.join(".") : "_";
    if (!(key in out)) out[key] = issue.message;
  }
  return out;
}

function fail(status: Exclude<DesignToolStatus, "ok" | "invalid" | "blocked">, message?: string): DesignToolResult {
  return message ? { status, message } : { status };
}

function invalid(errors: Record<string, string>, extra: Record<string, unknown> = {}): DesignToolResult {
  return { status: "invalid", errors, ...extra };
}

interface ValidationOutcome<TFields extends DesignFields> {
  /** The design to save: its fields as the host's schema reads them. */
  draft: DesignDraft<TFields>;
  rendered: PageCheck;
  fieldErrors: Record<string, string>;
  ok: boolean;
}

/** Once is enough: some hosts make the tools again for every request. */
let warnedUnread = false;

/** Create the standard design tools for a spec and host adapter. */
export function createDesignMcpTools<TContext = Record<string, unknown>, TCaller = unknown, TFields extends DesignFields = DesignFields>(
  spec: PageSpec<TContext>,
  adapter: DesignHostAdapter<TContext, TCaller, TFields>,
  options: CreateDesignMcpToolsOptions<TContext> = {},
): DesignMcpTool<TCaller>[] {
  if (!adapter.beforePublish && !options.reviewedElsewhere && !warnedUnread) {
    warnedUnread = true;
    console.warn(
      "pagebyagent: nobody reads these pages before they go live. The check can't see a scam or an insult. Give the adapter a beforePublish that asks a model or a person, or set reviewedElsewhere when that happens in another place. https://github.com/vinchtech/agentpage#somebody-reads-it-first",
    );
  }
  const names = resolveToolNames(options.toolNames, options.toolPrefix);
  const targetField = options.targetField ?? "target";
  const noun = options.noun ?? "page";
  const fmt = options.formatter;
  const canGoBack = !!adapter.listVersions && !!adapter.getVersion;
  const useChallenge = options.challengeArgs ?? typeof adapter.verifyChallenge === "function";

  const targetArg = z
    .string()
    .trim()
    .min(1)
    .max(200)
    .describe(options.targetDescription ?? `Which ${noun} to work on (id or slug).`);
  const htmlArg = z.string().max(spec.html.maxBytes * 2).describe(`The ${noun} HTML (what goes inside <body>), at most ${spec.html.maxBytes} bytes. See ${names.guide}.`);
  const cssArg = z.string().max(spec.css.maxBytes * 2).describe(`The stylesheet (no <style> tags), at most ${spec.css.maxBytes} bytes.`);
  const fontsArg = z
    .array(z.string().trim().min(1).max(80))
    .max(Math.max(spec.fonts.maxFonts, 1))
    .describe(`Font families used by the CSS, from the guide's font list. At most ${spec.fonts.maxFonts}.`);
  const fieldsArg = (options.fieldsSchema ?? z.record(z.string(), z.unknown())).describe("Host-specific fields stored with the design.");
  const disclosureArg = z
    .enum(DISCLOSURE_VALUES)
    .describe(
      "Who wrote the text: human-only (no AI in the words; an agent that only made the design does not count), ai-assisted (AI helped, and the person read this text) or ai-autonomous (nobody read it yet). Never say ai-assisted when nobody read it. Leave it out when you do not know.",
    );
  const revisionArg = z
    .string()
    .regex(/^(?:[0-9a-f]{16}|none)$/)
    .describe(`With full html: the revision from ${names.get} that you started from, so newer work by someone else is not lost.`);
  const previewIdArg = z.string().trim().min(1).max(128).describe(`Preview id returned by ${names.preview}.`);
  const headShape: z.ZodRawShape = spec.head
    ? { head: PageHeadEditSchema.optional().describe("Title, description, sharing image and language of the page. Send only what changes: the rest stays as it is live or in the preview (null takes one away).") }
    : {};
  const editsArg = DesignEditsSchema.omit({ head: true }).extend({ fonts: fontsArg.optional().describe(`Replace the font list (at most ${spec.fonts.maxFonts}; [] clears it).`) });
  const listShape = {
    query: z.string().trim().max(200).optional().describe("Words to narrow the list."),
    cursor: z.string().max(500).optional().describe("next_cursor from the answer before, for more."),
  };
  const challengeShape: z.ZodRawShape = useChallenge
    ? {
        challenge_token: z.string().trim().min(1).max(4000).optional().describe("Signed challenge token, when agent verification is enabled."),
        challenge_answer: z.string().trim().min(1).max(500).optional().describe("Exact answer to the challenge prompt."),
      }
    : {};

  const guideInput = z.object({
    format: z.enum(["json", "markdown"]).optional().describe("json (default) or markdown."),
    [targetField]: targetArg.optional().describe(`Optional ${noun} to tailor slot counts to.`),
  });
  const getInput = z.object({
    [targetField]: targetArg,
    include_source: z.boolean().optional().describe("Include the full html and css (needed before writing edits)."),
    preview_id: previewIdArg.optional().describe("Read a stored preview instead of the live design."),
    ...(canGoBack
      ? {
          include_versions: z.boolean().optional().describe("Also list the earlier versions of the live design, newest first."),
          version_id: previewIdArg.optional().describe("Read this earlier version instead of the live design."),
        }
      : {}),
  });
  const previewInput = z.object({
    [targetField]: targetArg,
    html: htmlArg.optional(),
    css: cssArg.optional(),
    fonts: fontsArg.optional(),
    fields: fieldsArg.optional(),
    disclosure: disclosureArg.optional(),
    from_preview: previewIdArg.optional().describe("Start from this stored preview and apply edits."),
    from_live: z.boolean().optional().describe("Start from the live design and apply edits."),
    ...(canGoBack ? { from_version: previewIdArg.optional().describe(`Bring back this earlier version (an id from ${names.get} with include_versions), with or without edits.`) } : {}),
    ...headShape,
    edits: editsArg.optional().describe("Surgical search-and-replace edits (with from_preview or from_live)."),
    revision: revisionArg.optional(),
    ...challengeShape,
  });
  const publishInput = z.object({
    [targetField]: targetArg,
    html: htmlArg.optional(),
    css: cssArg.optional(),
    fonts: fontsArg.optional(),
    fields: fieldsArg.optional(),
    disclosure: disclosureArg.optional(),
    from_preview: previewIdArg.optional().describe("Publish this stored preview as-is (or with edits) without resending HTML."),
    from_live: z.boolean().optional().describe("Apply edits to the live design and publish."),
    ...headShape,
    edits: editsArg.optional().describe("Surgical edits (with from_preview or from_live)."),
    revision: revisionArg.optional(),
    overwrite: z
      .boolean()
      .optional()
      .describe("Replace a live version this design does not build on. Only when the person said that newer version may go."),
    preview_id: previewIdArg.optional().describe("When sending full html, the preview it came from, so its open tab redirects to the live page."),
    ...challengeShape,
  });
  const removeInput = z.object({
    [targetField]: targetArg,
    confirm: z.literal(true).describe("Must be true: removes the live design."),
  });

  async function context(target: string, caller: TCaller, op: DesignOperation): Promise<{ ok: true; ctx: TContext; by: { bySiteOwner?: true }; as: { acting_as?: "site_owner" } } | { ok: false; out: DesignToolResult }> {
    const res = await resolveAccess(adapter, target, caller, op);
    if (!res.ok) return { ok: false, out: fail(res.status, res.message) };
    return { ok: true, ctx: res.context, by: res.bySiteOwner ? { bySiteOwner: true } : {}, as: res.bySiteOwner ? { acting_as: "site_owner" } : {} };
  }

  async function validate(written: DesignDraft<TFields>, ctx: TContext): Promise<ValidationOutcome<TFields>> {
    const fields = written.fields === undefined ? undefined : options.fieldsSchema?.safeParse(written.fields);
    const draft = fields?.success ? { ...written, fields: fields.data as TFields } : written;
    const rendered = await checkPage(spec, pageInput(adapter, draft, ctx), { ...adapter.renderOptions?.(ctx), context: ctx, formatter: fmt });
    const fieldErrors = fields?.error ? zodErrors(fields.error, "fields") : ((await adapter.validateFields?.(draft.fields, ctx)) ?? {});
    return { draft, rendered, fieldErrors, ok: rendered.ok && Object.keys(fieldErrors).length === 0 };
  }

  function invalidDesign({ rendered, fieldErrors }: ValidationOutcome<TFields>): DesignToolResult {
    const { htmlErrors, cssErrors, headErrors, fontErrors, warnings } = rendered;
    const errors: Record<string, string> = { ...fieldErrors };
    if (htmlErrors.length) errors.html = `${htmlErrors.length} problem(s) in the HTML: see html_errors.`;
    if (cssErrors.length) errors.css = `${cssErrors.length} problem(s) in the CSS: see css_errors.`;
    if (headErrors.length) errors.head = headErrors.map((e) => e.message).join(" ");
    if (fontErrors.length) errors.fonts = fontErrors.map((e) => e.message).join(" ");
    return invalid(errors, {
      ...(htmlErrors.length ? { html_errors: htmlErrors } : {}),
      ...(cssErrors.length ? { css_errors: cssErrors } : {}),
      ...(warnings.length ? { warnings } : {}),
    });
  }

  /** Asks the host's browser whether visitors see the protected parts. */
  async function look(v: ValidationOutcome<TFields>, ctx: TContext): Promise<{ looked?: boolean; lookError?: unknown; out?: DesignToolResult }> {
    if (!adapter.lookAtPage || !v.rendered.html.includes(` ${PART}="`)) return {};
    let late: ReturnType<typeof setTimeout> | undefined;
    let unseen: readonly UnseenPart[];
    try {
      unseen = await Promise.race([
        adapter.lookAtPage(v.draft, v.rendered, ctx),
        new Promise<never>((_, fail) => { late = setTimeout(() => fail(new Error(`lookAtPage did not answer within ${LOOK_TIME} ms.`)), LOOK_TIME); }),
      ]);
      if (!Array.isArray(unseen)) throw new TypeError("lookAtPage has to give back what lookAtParts says.");
    } catch (lookError) {
      return { looked: false, lookError };
    } finally {
      clearTimeout(late);
    }
    if (unseen.length === 0) return { looked: true };
    const htmlErrors = unseen.slice(0, 10).map(({ slot, at, widths, why }) => {
      const params = { name: at > 0 ? `${slot} #${at + 1}` : slot, widths: widths.join(", "), why };
      return createIssue("protected-slot-unseen", 0, 0, enMessage("protected-slot-unseen", params), params);
    });
    return { looked: true, out: invalidDesign({ ...v, rendered: { ...v.rendered, htmlErrors: formatIssues(htmlErrors, fmt) } }) };
  }

  function summary(r: RenderPageResult, resolved: Extract<Resolved, { ok: true }>): Record<string, unknown> {
    const dropped = resolved.droppedDisclosure;
    const warnings = dropped
      ? [...r.warnings, ...formatIssues([createIssue("disclosure-dropped", 0, 0, enMessage("disclosure-dropped", { value: dropped }), { value: dropped })], fmt)]
      : r.warnings;
    return {
      ...(warnings.length ? { warnings } : {}),
      ...(resolved.draft.disclosure ? { disclosure: resolved.draft.disclosure } : {}),
      ...(spec.head ? { head: r.head } : {}),
      placed_slots: [...r.placedSlots],
      ...(r.omittedFallbackSlots.length ? { auto_placed_slots: r.omittedFallbackSlots } : {}),
      used_behaviours: r.usedBehaviours,
      ...(r.scenes.length ? { scenes: r.scenes.map((s) => ({ label: s.label, line: s.line, modules: s.modules, files: s.files })) } : {}),
      used_fonts: r.usedFonts,
      text_chars: r.text.length,
    };
  }

  type Resolved =
    | { ok: true; draft: DesignDraft<TFields>; source: DraftSource; unedited: boolean; preview?: StoredPreviewDesign<TFields>; /** Versions it builds on, when known. */ basedOn?: string; /** What the base said about its text and no longer holds. */ droppedDisclosure?: Disclosure }
    | { ok: false; out: DesignToolResult };

  /** Turn the three input modes into one draft. */
  async function resolveDraft(input: Record<string, unknown>, target: string, ctx: TContext, op: "preview" | "publish"): Promise<Resolved> {
    const hasFull = input.html !== undefined || input.css !== undefined;
    const fromPreview = input.from_preview as string | undefined;
    const fromLive = input.from_live === true;
    const fromVersion = input.from_version as string | undefined;
    const head = input.head as z.infer<typeof PageHeadEditSchema> | undefined;
    const edits = input.edits as DesignEdits | undefined;
    const said = input.disclosure as Disclosure | undefined;
    const errors: Record<string, string> = {};

    const changes = !!edits || head !== undefined || input.fonts !== undefined || input.fields !== undefined;
    const modes = [hasFull, fromPreview !== undefined, fromLive, fromVersion !== undefined].filter(Boolean).length;
    if (modes === 0) errors.html = "Required: html (+ css), or from_preview / from_live with edits.";
    else if (modes > 1) errors.html = `Send exactly one of: full html/css, from_preview${canGoBack && op === "preview" ? ", from_version" : ""}, or from_live.`;
    if (hasFull && edits) errors.edits = "Edits apply to from_preview or from_live; with full html, just send the changed html.";
    if (op === "preview" && (fromPreview !== undefined || fromLive) && !changes) {
      errors.edits = `Required with ${fromPreview !== undefined ? "from_preview" : "from_live"} (the preview already exists otherwise).`;
    }
    if (op === "publish" && fromLive && !changes) errors.edits = "Required with from_live.";
    if (hasFull && typeof input.html !== "string") errors.html = "Required with css.";
    if (fromPreview !== undefined && !ID_RE.test(fromPreview)) errors.from_preview = "Not a valid preview id.";
    if (fromVersion !== undefined && !ID_RE.test(fromVersion)) errors.from_version = "Not a valid version id.";
    if (Object.keys(errors).length) return { ok: false, out: invalid(errors) };

    if (hasFull) {
      // New html says nothing about the title, so the one that is live stays unless the agent changes it.
      const liveHead = spec.head ? (await adapter.getLive(target, ctx))?.draft.head : undefined;
      const ownHead = mergeHead(liveHead, head ?? {});
      const draft: DesignDraft<TFields> = {
        html: input.html as string,
        css: (input.css as string | undefined) ?? "",
        ...(input.fonts ? { fonts: input.fonts as string[] } : {}),
        ...(input.fields ? { fields: input.fields as TFields } : {}),
        ...(Object.keys(ownHead).length ? { head: ownHead } : {}),
        ...(said ? { disclosure: said } : {}),
      };
      return { ok: true, draft, source: "full", unedited: false, ...(input.revision ? { basedOn: input.revision as string } : {}) };
    }

    let base: DesignDraft<TFields>;
    let preview: StoredPreviewDesign<TFields> | undefined;
    let source: DraftSource;
    let basedOn: string | undefined;
    if (fromPreview !== undefined) {
      const stored = await adapter.getPreview(fromPreview, ctx);
      if (!stored) return { ok: false, out: invalid({ from_preview: "Unknown or expired preview id." }) };
      if (stored.target !== target) return { ok: false, out: invalid({ from_preview: `This preview belongs to another ${noun}.` }) };
      base = stored.draft;
      preview = stored;
      source = "from_preview";
      // Its own version counts too: it may have been published since.
      if (stored.basedOn) basedOn = addToLineage(stored.basedOn, await designRevision(base));
    } else if (fromVersion !== undefined) {
      const version = await adapter.getVersion!(target, fromVersion, ctx);
      if (!version) return { ok: false, out: invalid({ from_version: `This ${noun} has no such version. ${names.get} with include_versions: true lists them.` }) };
      base = version;
      source = "from_version";
    } else {
      const live = await adapter.getLive(target, ctx);
      if (!live) return { ok: false, out: invalid({ from_live: `This ${noun} has no live design yet; send full html instead.` }) };
      base = live.draft;
      source = "from_live";
      basedOn = await designRevision(base);
    }

    // Plain fonts/fields alongside a base act as edits.
    let mergedEdits: DesignEdits | undefined = edits;
    if (input.fonts !== undefined || input.fields !== undefined || head !== undefined) {
      mergedEdits = {
        ...(edits ?? {}),
        ...(input.fonts !== undefined ? { fonts: input.fonts as string[] } : {}),
        ...(head !== undefined ? { head } : {}),
        ...(input.fields !== undefined ? { fields: { ...(edits?.fields ?? {}), ...(input.fields as Record<string, unknown>) } } : {}),
      };
    }
    // Saying who wrote the text is not an edit: the person may have read the preview in the meantime.
    const withSaid = (draft: DesignDraft<TFields>) => (said ? { ...draft, disclosure: said } : draft);
    if (!mergedEdits) return { ok: true, draft: withSaid(base), source, unedited: true, ...(preview ? { preview } : {}), ...(basedOn ? { basedOn } : {}) };
    const applied = applyDesignEdits<TFields>(base, mergedEdits);
    if (!applied.ok) return { ok: false, out: invalid({ ...applied.errors }) };
    const dropped = !said && base.disclosure && !applied.draft.disclosure ? { droppedDisclosure: base.disclosure } : {};
    return { ok: true, draft: withSaid(applied.draft), source, unedited: false, ...(preview ? { preview } : {}), ...(basedOn ? { basedOn } : {}), ...dropped };
  }

  /** Refuses to replace a live version this design does not build on: someone else's newer work. */
  async function newerLive(basedOn: string | undefined, draft: DesignDraft<TFields>, target: string, ctx: TContext): Promise<DesignToolResult | null> {
    if (!basedOn) return null;
    const live = await adapter.getLive(target, ctx);
    const revision = await designRevision(live?.draft);
    if (buildsOn(basedOn, revision) || revision === (await designRevision(draft))) return null;
    const message = live
      ? `The live ${noun} changed after this design was started. Read it with ${names.get} (include_source: true), make your change with from_live and edits, and show that preview. Send overwrite: true only when the person says the newer version may go.`
      : `The live ${noun} was removed after this design was started. Ask the person whether it should come back; if so, send overwrite: true.`;
    return invalid({ revision: message }, { live_revision: revision, ...(live ? { live_url: live.url } : {}), ...(live?.updatedAt ? { live_updated_at: live.updatedAt } : {}) });
  }

  async function challenge(input: Record<string, unknown>, ctx: TContext, info: HookInfo, preview?: StoredPreviewDesign<TFields>): Promise<{ verified: boolean; out?: DesignToolResult }> {
    if (!adapter.verifyChallenge) return { verified: true };
    if (info.unedited && preview && preview.verified !== false) return { verified: true };
    const res = await adapter.verifyChallenge(
      {
        ...(typeof input.challenge_token === "string" ? { token: input.challenge_token } : {}),
        ...(typeof input.challenge_answer === "string" ? { answer: input.challenge_answer } : {}),
      },
      ctx,
      info,
    );
    if (!res.ok) return { verified: false, out: { status: "challenge_failed", code: res.code, message: res.message } };
    return { verified: true };
  }

  function parse<T extends z.ZodTypeAny>(schema: T, raw: unknown): { ok: true; data: z.infer<T> } | { ok: false; out: DesignToolResult } {
    const parsed = schema.safeParse(raw ?? {});
    if (!parsed.success) return { ok: false, out: invalid(zodErrors(parsed.error)) };
    return { ok: true, data: parsed.data };
  }

  const listQuery = (input: Record<string, unknown>): ListQuery => ({
    ...(input.query ? { query: input.query as string } : {}),
    ...(input.cursor ? { cursor: input.cursor as string } : {}),
  });

  const tools: DesignMcpTool<TCaller>[] = [];
  const meta = (key: keyof DesignToolNames) => (options.toolMeta?.[key] ? { _meta: options.toolMeta[key] } : {});

  tools.push({
    key: "guide",
    name: names.guide,
    title: "Design guide",
    description: `How to write a custom ${noun}: allowed HTML, CSS, slots, links, behaviours, media, fonts, icons, limits and the preview -> publish workflow. Read it before ${names.preview}.`,
    annotations: { ...READ_ONLY, title: "Design guide" },
    inputSchema: guideInput,
    ...meta("guide"),
    async run(raw, caller) {
      const p = parse(guideInput, raw);
      if (!p.ok) return p.out;
      const input = p.data as Record<string, unknown>;
      let ctx: TContext | undefined;
      const target = input[targetField] as string | undefined;
      if (target) {
        const c = await context(target, caller, "guide");
        if (!c.ok) return c.out;
        ctx = c.ctx;
      }
      const guide = buildDesignGuide(spec, {
        ...options.guide,
        toolNames: names,
        targetField,
        can: { listPages: !!adapter.listPages, listImages: !!adapter.listImages, goBack: canGoBack, ...options.guide?.can },
        ...(ctx !== undefined ? { context: ctx } : {}),
      });
      if (input.format === "markdown") return { status: "ok", markdown: designGuideToMarkdown(guide) };
      return { status: "ok", guide };
    },
  });

  tools.push({
    key: "get",
    name: names.get,
    title: `Get ${noun} design`,
    description: `Read the live design of a ${noun} (or a stored preview with preview_id). Set include_source: true to get the html and css before writing edits.`,
    annotations: { ...READ_ONLY, title: `Get ${noun} design` },
    inputSchema: getInput,
    ...meta("get"),
    async run(raw, caller) {
      const p = parse(getInput, raw);
      if (!p.ok) return p.out;
      const input = p.data as Record<string, unknown>;
      const target = input[targetField] as string;
      const c = await context(target, caller, "get");
      if (!c.ok) return c.out;
      const withSource = input.include_source === true;
      const describe = (d: DesignDraft<TFields>) => ({
        ...(withSource ? { html: d.html, css: d.css } : { html_bytes: d.html.length, css_bytes: d.css.length }),
        fonts: d.fonts ?? [],
        ...(d.fields ? { fields: d.fields } : {}),
        ...(d.head ? { head: d.head } : {}),
        ...(d.disclosure ? { disclosure: d.disclosure } : {}),
      });
      if (typeof input.version_id === "string") {
        if (input.preview_id !== undefined) return invalid({ version_id: "Send either preview_id or version_id." });
        const version = ID_RE.test(input.version_id) ? await adapter.getVersion!(target, input.version_id, c.ctx) : null;
        if (!version) return fail("not_found", `This ${noun} has no such version.`);
        return { status: "ok", kind: "version", version_id: input.version_id, ...describe(version) };
      }
      if (typeof input.preview_id === "string") {
        const prv = await adapter.getPreview(input.preview_id, c.ctx);
        if (!prv || prv.target !== target) return fail("not_found", "Unknown or expired preview id.");
        return {
          status: "ok",
          kind: "preview",
          preview_id: prv.id,
          preview_url: prv.url,
          ...(prv.expiresAt ? { expires_at: prv.expiresAt } : {}),
          ...(prv.publishedUrl ? { published_url: prv.publishedUrl } : {}),
          ...describe(prv.draft),
        };
      }
      const live = await adapter.getLive(target, c.ctx);
      const versions = input.include_versions === true ? { versions: (await adapter.listVersions!(target, c.ctx)).slice(0, MAX_VERSIONS).map((v) => ({ version_id: v.id, ...(v.updatedAt ? { updated_at: v.updatedAt } : {}), ...(v.note ? { note: v.note } : {}) })) } : {};
      if (!live) return { status: "ok", kind: "live", live: false, ...c.as, revision: await designRevision(null), ...versions };
      return {
        status: "ok",
        kind: "live",
        live: true,
        url: live.url,
        ...c.as,
        revision: await designRevision(live.draft),
        ...(live.updatedAt ? { updated_at: live.updatedAt } : {}),
        ...describe(live.draft),
        ...versions,
      };
    },
  });

  tools.push({
    key: "preview",
    name: names.preview,
    title: `Preview ${noun} design`,
    description:
      `Check and store a preview of a ${noun} design without publishing. Send full html + css (+ fonts), or from_preview / from_live with surgical edits${canGoBack ? ", or from_version to bring back an earlier version" : ""}. ` +
      `Returns errors with line and column, warnings, preview_id and preview_url. Publish with ${names.publish} and from_preview.`,
    annotations: { ...WRITE, idempotentHint: true, title: `Preview ${noun} design` },
    inputSchema: previewInput,
    ...meta("preview"),
    async run(raw, caller) {
      const p = parse(previewInput, raw);
      if (!p.ok) return p.out;
      const input = p.data as Record<string, unknown>;
      const target = input[targetField] as string;
      const c = await context(target, caller, "preview");
      if (!c.ok) return c.out;
      const r = await resolveDraft(input, target, c.ctx, "preview");
      if (!r.ok) return r.out;
      const v = await validate(r.draft, c.ctx);
      if (!v.ok) return invalidDesign(v);
      const info: HookInfo = { operation: "preview", source: r.source, unedited: r.unedited, ...(r.preview ? { previewId: r.preview.id } : {}), ...c.by };
      const ch = await challenge(input, c.ctx, info, r.preview);
      if (ch.out) return ch.out;
      const basedOn = r.basedOn ?? (r.source === "full" || r.source === "from_version" ? await designRevision((await adapter.getLive(target, c.ctx))?.draft) : undefined);
      const saved = await adapter.savePreview(target, v.draft, v.rendered, c.ctx, { ...info, verified: ch.verified, ...(basedOn ? { basedOn } : {}) });
      return {
        status: "ok",
        preview_id: saved.id,
        preview_url: saved.url,
        ...c.as,
        ...(saved.expiresAt ? { expires_at: saved.expiresAt } : {}),
        next: `Show preview_url to the person. To publish: ${names.publish} with from_preview: "${saved.id}". To change: ${names.preview} with from_preview: "${saved.id}" + edits.`,
        ...summary(v.rendered, r),
      };
    },
  });

  tools.push({
    key: "publish",
    name: names.publish,
    title: `Publish ${noun} design`,
    description:
      `Publish a ${noun} design live. Preferred: from_preview with the preview_id from ${names.preview} (no need to resend HTML; the open preview tab moves to the live page). ` +
      "Also accepts full html + css, or from_live with edits." +
      (adapter.lookAtPage ? " A browser opens the page first, on a phone's width and a desktop's: when visitors cannot see or press a protected slot there, you get that as an error." : ""),
    // Publishing can replace a page that is live, and in MCP `false` promises that a tool only adds.
    annotations: { ...WRITE, destructiveHint: true, title: `Publish ${noun} design` },
    inputSchema: publishInput,
    ...meta("publish"),
    async run(raw, caller) {
      const p = parse(publishInput, raw);
      if (!p.ok) return p.out;
      const input = p.data as Record<string, unknown>;
      const target = input[targetField] as string;
      const c = await context(target, caller, "publish");
      if (!c.ok) return c.out;
      if (typeof input.preview_id === "string" && input.from_preview !== undefined && input.preview_id !== input.from_preview) {
        return invalid({ preview_id: "Differs from from_preview; send only from_preview." });
      }
      const r = await resolveDraft(input, target, c.ctx, "publish");
      if (!r.ok) return r.out;
      const newer = async () => (input.overwrite === true ? null : newerLive(r.basedOn, r.draft, target, c.ctx));
      const early = await newer();
      if (early) return early;
      const v = await validate(r.draft, c.ctx);
      if (!v.ok) return invalidDesign(v);
      const previewId = r.preview?.id ?? (typeof input.preview_id === "string" ? input.preview_id : undefined);
      const info: HookInfo = { operation: "publish", source: r.source, unedited: r.unedited, ...(previewId ? { previewId } : {}), ...c.by };
      const ch = await challenge(input, c.ctx, info, r.preview);
      if (ch.out) return ch.out;
      const { out: unseen, ...looked } = await look(v, c.ctx);
      if (unseen) return unseen;
      if (adapter.beforePublish) {
        const mod = await adapter.beforePublish(v.draft, v.rendered, c.ctx, info);
        if (!mod.ok) return { status: "blocked", reason: mod.reason, ...(mod.issues ? { issues: mod.issues } : {}) };
      }
      // A browser and a review can take a while.
      const late = adapter.lookAtPage || adapter.beforePublish ? await newer() : null;
      if (late) return late;
      // Someone may have claimed the page in the meantime. Then it is theirs.
      if (c.by.bySiteOwner) {
        const still = await context(target, caller, "publish");
        if (!still.ok) return still.out;
      }
      const saved = await adapter.saveLive(target, v.draft, v.rendered, c.ctx, {
        ...info,
        verified: ch.verified,
        ...(r.basedOn ? { basedOn: r.basedOn } : {}),
        ...looked,
      });
      if (previewId && adapter.markPreviewPublished) {
        // Only redirect previews of this target.
        const prv = r.preview ?? (await adapter.getPreview(previewId, c.ctx));
        if (prv && prv.target === target) await adapter.markPreviewPublished(previewId, saved.url, c.ctx);
      }
      return {
        status: "ok",
        url: saved.url,
        ...c.as,
        source: r.source,
        ...(previewId ? { preview_id: previewId } : {}),
        ...summary(v.rendered, r),
      };
    },
  });

  if (adapter.removeLive) {
    const removeLive = adapter.removeLive.bind(adapter);
    tools.push({
      key: "remove",
      name: names.remove,
      title: `Remove ${noun} design`,
      description: `Remove the live custom design of a ${noun}. Requires confirm: true.`,
      annotations: { ...DESTRUCTIVE, title: `Remove ${noun} design` },
      inputSchema: removeInput,
      ...meta("remove"),
      async run(raw, caller) {
        const p = parse(removeInput, raw);
        if (!p.ok) return p.out;
        const input = p.data as Record<string, unknown>;
        const target = input[targetField] as string;
        const c = await context(target, caller, "remove");
        if (!c.ok) return c.out;
        const res = await removeLive(target, c.ctx);
        if (res === false) return fail("not_found", `This ${noun} has no live design.`);
        return { status: "ok", removed: true };
      },
    });
  }

  if (adapter.askForDefault) {
    const askForDefault = adapter.askForDefault.bind(adapter);
    const input = z.object({
      [targetField]: targetArg,
      person_said: z.string().trim().min(10).max(500).describe("The person's own words in which they chose the default page over a design of their own. Never fill this in for them."),
    });
    tools.push({
      key: "default",
      name: names.default,
      title: `Ask for the default ${noun}`,
      description: `Only when the person said themselves that they want the site's default ${noun} and no design of their own. Not because it is quicker, a design failed its check, or something is missing: then use ${names.preview}, or ask. It puts nothing live. It gives a link where the person has to press the button themselves.`,
      annotations: { ...WRITE, title: `Ask for the default ${noun}` },
      inputSchema: input,
      ...meta("default"),
      async run(raw, caller) {
        const p = parse(input, raw);
        if (!p.ok) return p.out;
        const data = p.data as Record<string, unknown>;
        const target = data[targetField] as string;
        const c = await context(target, caller, "default");
        if (!c.ok) return c.out;
        if (await adapter.getLive(target, c.ctx)) return { status: "blocked", reason: `This ${noun} has a design that is live. The default is only for a ${noun} without one.` };
        const { url, expiresAt } = await askForDefault(target, data.person_said as string, c.ctx, c.by);
        return {
          status: "ok",
          live: false,
          press_url: url,
          ...(expiresAt ? { expires_at: expiresAt } : {}),
          ...c.as,
          next: `Nothing is live yet. Give the person this link: only they can press the button. Never open or press it for them. A design of their own is still possible with ${names.preview}.`,
        };
      },
    });
  }

  if (adapter.listPages) {
    const listPages = adapter.listPages.bind(adapter);
    const input = z.object(listShape);
    tools.push({
      key: "pages",
      name: names.pages,
      title: `List ${noun}s to design`,
      description: `The ${noun}s this person may design, with the ${targetField} the other tools take. Use it when you don't know which ${noun} they mean, or what it is called here.`,
      annotations: { ...READ_ONLY, title: `List ${noun}s to design` },
      inputSchema: input,
      ...meta("pages"),
      async run(raw, caller) {
        const p = parse(input, raw);
        if (!p.ok) return p.out;
        const res = await listPages(caller, listQuery(p.data));
        if ("ok" in res) return fail(res.status, res.message);
        return {
          status: "ok",
          pages: res.pages.map((e) => ({ [targetField]: e.target, ...(e.title ? { title: e.title } : {}), live: e.live, ...(e.url ? { url: e.url } : {}), ...(e.updatedAt ? { updated_at: e.updatedAt } : {}) })),
          ...(res.nextCursor ? { next_cursor: res.nextCursor } : {}),
        };
      },
    });
  }

  if (adapter.listImages) {
    const listImages = adapter.listImages.bind(adapter);
    const input = z.object({ [targetField]: targetArg, ...listShape });
    tools.push({
      key: "images",
      name: names.images,
      title: `List images for a ${noun}`,
      description: `The images a ${noun} may use. Write an entry's src exactly as given in <img src>.`,
      annotations: { ...READ_ONLY, title: `List images for a ${noun}` },
      inputSchema: input,
      ...meta("images"),
      async run(raw, caller) {
        const p = parse(input, raw);
        if (!p.ok) return p.out;
        const target = (p.data as Record<string, unknown>)[targetField] as string;
        const c = await context(target, caller, "images");
        if (!c.ok) return c.out;
        const res = await listImages(target, listQuery(p.data), c.ctx);
        return {
          status: "ok",
          images: res.images.map(({ src, url, alt, width, height }) => ({ src, ...(url && url !== src ? { url } : {}), ...(alt ? { alt } : {}), ...(width && height ? { width, height } : {}) })),
          ...(res.nextCursor ? { next_cursor: res.nextCursor } : {}),
        };
      },
    });
  }

  return tools;
}

/** Minimal structural MCP server interface (`@modelcontextprotocol/server` McpServer satisfies it). */
export interface McpServerLike {
  registerTool(
    name: string,
    config: {
      title?: string;
      description?: string;
      inputSchema?: unknown;
      annotations?: ToolAnnotations;
      _meta?: Record<string, unknown>;
    },
    handler: (args: unknown, extra: unknown) => Promise<CallToolResultLike>,
  ): unknown;
}

/**
 * The same schema for whoever lists the tools, but every argument gets through. An MCP library refuses a wrong one by itself, in
 * plain text without a `status`. `registerDesignMcpTools()` checks them instead, and answers `invalid` with the field.
 * This is for `@modelcontextprotocol/server`. The older `@modelcontextprotocol/sdk` reads the schema in another way and still
 * refuses a wrong argument by itself.
 */
function checkedHere(schema: z.ZodObject<z.ZodRawShape>): z.ZodObject<z.ZodRawShape> {
  const standard = { ...schema["~standard"], validate: (value: unknown) => ({ value }) };
  return Object.create(schema, { "~standard": { value: standard } }) as z.ZodObject<z.ZodRawShape>;
}

/**
 * Register design tools on an MCP server. `getCaller(extra)` maps the request (auth info, session) to the caller
 * passed to the adapter. Unexpected errors become a short `try_again_later` result and go to `onError`.
 */
export function registerDesignMcpTools<TCaller>(
  server: McpServerLike,
  tools: readonly DesignMcpTool<TCaller>[],
  getCaller: (extra: unknown) => TCaller,
  onError?: (err: unknown, toolName: string) => void,
): void {
  for (const tool of tools) {
    server.registerTool(
      tool.name,
      {
        title: tool.title,
        description: tool.description,
        inputSchema: checkedHere(tool.inputSchema),
        annotations: tool.annotations,
        ...(tool._meta ? { _meta: tool._meta } : {}),
      },
      async (args, extra) => {
        try {
          const input = await tool.inputSchema.safeParseAsync(args ?? {});
          if (!input.success) return toCallToolResult(invalid(zodErrors(input.error)));
          return toCallToolResult(await tool.run(input.data, getCaller(extra)));
        } catch (err) {
          onError?.(err, tool.name);
          return toCallToolResult({ status: "try_again_later" });
        }
      },
    );
  }
}
