// Framework-agnostic MCP design tools.
// `createDesignMcpTools(spec, adapter)` returns plain tool definitions (name, title, description, annotations, Zod
// input schema, `run(input, caller)`), so any MCP server or HTTP layer can expose them. Hosts implement a small
// `DesignHostAdapter` (auth + storage + optional challenge/moderation hooks); validation, surgical edits, the
// preview -> publish promotion and diagnostics live here. `registerDesignMcpTools()` wires them into any server with
// a structural `registerTool(name, config, handler)` method (e.g. `@modelcontextprotocol/server`) without importing it.
import { z } from "zod";
import { applyDesignEdits, DesignEditsSchema } from "../edits/index.js";
import { createIssue, enMessage, formatIssues } from "../i18n/index.js";
import { renderPage } from "../render/index.js";
import { isFontAllowed } from "../spec/index.js";
import { DISCLOSURE_VALUES } from "../standard/index.js";
import { buildDesignGuide, designGuideToMarkdown } from "./guide.js";
import { resolveToolNames } from "./names.js";
/** Convert a tool result to an MCP `CallToolResult`. */
export function toCallToolResult(result) {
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
const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const WRITE = { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false };
const DESTRUCTIVE = { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false };
const ID_RE = /^[A-Za-z0-9_.:-]{1,128}$/;
function zodErrors(error) {
    const out = {};
    for (const issue of error.issues) {
        const key = issue.path.length ? issue.path.join(".") : "_";
        if (!(key in out))
            out[key] = issue.message;
    }
    return out;
}
function fail(status, message) {
    return message ? { status, message } : { status };
}
function invalid(errors, extra = {}) {
    return { status: "invalid", errors, ...extra };
}
/** Create the standard design tools for a spec and host adapter. */
export function createDesignMcpTools(spec, adapter, options = {}) {
    const names = resolveToolNames(options.toolNames, options.toolPrefix);
    const targetField = options.targetField ?? "target";
    const noun = options.noun ?? "page";
    const fmt = options.formatter;
    const useChallenge = options.challengeArgs ?? typeof adapter.verifyChallenge === "function";
    const targetArg = z
        .string()
        .trim()
        .min(1)
        .max(200)
        .describe(options.targetDescription ?? `Which ${noun} to work on (id or slug).`);
    const htmlArg = z.string().max(spec.html.maxBytes * 2).describe(`The ${noun} HTML (what goes inside <body>). See ${names.guide}.`);
    const cssArg = z.string().max(spec.css.maxBytes * 2).describe("The stylesheet (no <style> tags).");
    const fontsArg = z
        .array(z.string().trim().min(1).max(80))
        .max(Math.max(spec.fonts.maxFonts, 1))
        .describe("Font families used by the CSS, from the guide's font list.");
    const fieldsArg = (options.fieldsSchema ?? z.record(z.string(), z.unknown())).describe("Host-specific fields stored with the design.");
    const disclosureArg = z
        .enum(DISCLOSURE_VALUES)
        .describe("Who wrote the text: human-only (no AI in the words; an agent that only made the design does not count), ai-assisted (AI helped, and the person read this text) or ai-autonomous (nobody read it yet). Never say ai-assisted when nobody read it. Leave it out when you do not know.");
    const previewIdArg = z.string().trim().min(1).max(128).describe(`Preview id returned by ${names.preview}.`);
    const challengeShape = useChallenge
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
        edits: DesignEditsSchema.optional().describe("Surgical search-and-replace edits (with from_preview or from_live)."),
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
        edits: DesignEditsSchema.optional().describe("Surgical edits (with from_preview or from_live)."),
        preview_id: previewIdArg.optional().describe("When sending full html, the preview it came from, so its open tab redirects to the live page."),
        ...challengeShape,
    });
    const removeInput = z.object({
        [targetField]: targetArg,
        confirm: z.literal(true).describe("Must be true: removes the live design."),
    });
    async function context(target, caller, op) {
        const res = await adapter.resolveContext(target, caller, op);
        if (!res.ok)
            return { ok: false, out: fail(res.status, res.message) };
        return { ok: true, ctx: res.context };
    }
    async function validate(draft, ctx) {
        const renderOpts = adapter.renderOptions?.(ctx) ?? {};
        const rendered = await renderPage(spec, { html: draft.html, css: draft.css, ...(draft.fonts ? { fonts: draft.fonts } : {}), ...(draft.disclosure ? { disclosure: draft.disclosure } : {}) }, { ...renderOpts, context: ctx, formatter: fmt, skipCardinalityChecks: false });
        const htmlErrors = rendered.htmlErrors;
        const cssErrors = rendered.cssErrors;
        const fontErrors = [];
        const fonts = draft.fonts ?? [];
        fonts.forEach((family, i) => {
            if (!isFontAllowed(spec, family)) {
                fontErrors.push(createIssue("font-not-allowed", 0, i + 1, `Font family "{family}" is not in the allowed font catalogue.`, { family }));
            }
        });
        if (new Set(fonts.map((f) => f.toLowerCase())).size > spec.fonts.maxFonts) {
            fontErrors.push(createIssue("font-too-many", 0, 0, "At most {max} font families per page.", { max: spec.fonts.maxFonts }));
        }
        const fieldErrors = adapter.validateFields ? await adapter.validateFields(draft.fields, ctx) : {};
        const formattedFonts = formatIssues(fontErrors, fmt);
        return {
            rendered,
            htmlErrors,
            cssErrors,
            fontErrors: formattedFonts,
            fieldErrors,
            warnings: rendered.warnings,
            ok: htmlErrors.length === 0 && cssErrors.length === 0 && formattedFonts.length === 0 && Object.keys(fieldErrors).length === 0,
        };
    }
    function invalidDesign(v) {
        const errors = { ...v.fieldErrors };
        if (v.htmlErrors.length)
            errors.html = `${v.htmlErrors.length} problem(s) in the HTML: see html_errors.`;
        if (v.cssErrors.length)
            errors.css = `${v.cssErrors.length} problem(s) in the CSS: see css_errors.`;
        if (v.fontErrors.length)
            errors.fonts = v.fontErrors.map((e) => e.message).join(" ");
        return invalid(errors, {
            ...(v.htmlErrors.length ? { html_errors: v.htmlErrors } : {}),
            ...(v.cssErrors.length ? { css_errors: v.cssErrors } : {}),
            ...(v.warnings.length ? { warnings: v.warnings } : {}),
        });
    }
    function summary(v, resolved) {
        const r = v.rendered;
        const dropped = resolved.droppedDisclosure;
        const warnings = dropped
            ? [...v.warnings, ...formatIssues([createIssue("disclosure-dropped", 0, 0, enMessage("disclosure-dropped", { value: dropped }), { value: dropped })], fmt)]
            : v.warnings;
        return {
            ...(warnings.length ? { warnings } : {}),
            ...(resolved.draft.disclosure ? { disclosure: resolved.draft.disclosure } : {}),
            placed_slots: [...r.placedSlots],
            ...(r.omittedFallbackSlots.length ? { auto_placed_slots: r.omittedFallbackSlots } : {}),
            used_behaviours: r.usedBehaviours,
            ...(r.scenes.length ? { scenes: r.scenes.map((s) => ({ label: s.label, line: s.line, modules: s.modules, files: s.files })) } : {}),
            used_fonts: r.usedFonts,
            text_chars: r.text.length,
        };
    }
    /** Turn the three input modes into one draft. */
    async function resolveDraft(input, target, ctx, op) {
        const hasFull = input.html !== undefined || input.css !== undefined;
        const fromPreview = input.from_preview;
        const fromLive = input.from_live === true;
        const edits = input.edits;
        const said = input.disclosure;
        const errors = {};
        const modes = [hasFull, fromPreview !== undefined, fromLive].filter(Boolean).length;
        if (modes === 0)
            errors.html = "Required: html (+ css), or from_preview / from_live with edits.";
        else if (modes > 1)
            errors.html = "Send exactly one of: full html/css, from_preview, or from_live.";
        if (hasFull && edits)
            errors.edits = "Edits apply to from_preview or from_live; with full html, just send the changed html.";
        if (op === "preview" && (fromPreview !== undefined || fromLive) && !edits) {
            errors.edits = `Required with ${fromPreview !== undefined ? "from_preview" : "from_live"} (the preview already exists otherwise).`;
        }
        if (op === "publish" && fromLive && !edits)
            errors.edits = "Required with from_live.";
        if (hasFull && typeof input.html !== "string")
            errors.html = "Required with css.";
        if (fromPreview !== undefined && !ID_RE.test(fromPreview))
            errors.from_preview = "Not a valid preview id.";
        if (Object.keys(errors).length)
            return { ok: false, out: invalid(errors) };
        if (hasFull) {
            const draft = {
                html: input.html,
                css: input.css ?? "",
                ...(input.fonts ? { fonts: input.fonts } : {}),
                ...(input.fields ? { fields: input.fields } : {}),
                ...(said ? { disclosure: said } : {}),
            };
            return { ok: true, draft, source: "full", unedited: false };
        }
        let base;
        let preview;
        let source;
        if (fromPreview !== undefined) {
            const stored = await adapter.getPreview(fromPreview, ctx);
            if (!stored)
                return { ok: false, out: invalid({ from_preview: "Unknown or expired preview id." }) };
            if (stored.target !== target)
                return { ok: false, out: invalid({ from_preview: `This preview belongs to another ${noun}.` }) };
            base = stored.draft;
            preview = stored;
            source = "from_preview";
        }
        else {
            const live = await adapter.getLive(target, ctx);
            if (!live)
                return { ok: false, out: invalid({ from_live: `This ${noun} has no live design yet; send full html instead.` }) };
            base = live.draft;
            source = "from_live";
        }
        // Plain fonts/fields alongside a base act as edits.
        let mergedEdits = edits;
        if (input.fonts !== undefined || input.fields !== undefined) {
            mergedEdits = {
                ...(edits ?? {}),
                ...(input.fonts !== undefined ? { fonts: input.fonts } : {}),
                ...(input.fields !== undefined ? { fields: { ...(edits?.fields ?? {}), ...input.fields } } : {}),
            };
        }
        // Saying who wrote the text is not an edit: the person may have read the preview in the meantime.
        const withSaid = (draft) => (said ? { ...draft, disclosure: said } : draft);
        if (!mergedEdits)
            return { ok: true, draft: withSaid(base), source, unedited: true, ...(preview ? { preview } : {}) };
        const applied = applyDesignEdits(base, mergedEdits);
        if (!applied.ok)
            return { ok: false, out: invalid({ ...applied.errors }) };
        const dropped = !said && base.disclosure && !applied.draft.disclosure ? { droppedDisclosure: base.disclosure } : {};
        return { ok: true, draft: withSaid(applied.draft), source, unedited: false, ...(preview ? { preview } : {}), ...dropped };
    }
    async function challenge(input, ctx, info, preview) {
        if (!adapter.verifyChallenge)
            return { verified: true };
        if (info.unedited && preview && preview.verified !== false)
            return { verified: true };
        const res = await adapter.verifyChallenge({
            ...(typeof input.challenge_token === "string" ? { token: input.challenge_token } : {}),
            ...(typeof input.challenge_answer === "string" ? { answer: input.challenge_answer } : {}),
        }, ctx, info);
        if (!res.ok)
            return { verified: false, out: { status: "challenge_failed", code: res.code, message: res.message } };
        return { verified: true };
    }
    function parse(schema, raw) {
        const parsed = schema.safeParse(raw ?? {});
        if (!parsed.success)
            return { ok: false, out: invalid(zodErrors(parsed.error)) };
        return { ok: true, data: parsed.data };
    }
    const tools = [];
    const meta = (key) => (options.toolMeta?.[key] ? { _meta: options.toolMeta[key] } : {});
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
            if (!p.ok)
                return p.out;
            const input = p.data;
            let ctx;
            const target = input[targetField];
            if (target) {
                const c = await context(target, caller, "guide");
                if (!c.ok)
                    return c.out;
                ctx = c.ctx;
            }
            const guide = buildDesignGuide(spec, {
                ...options.guide,
                toolNames: names,
                targetField,
                ...(ctx !== undefined ? { context: ctx } : {}),
            });
            if (input.format === "markdown")
                return { status: "ok", markdown: designGuideToMarkdown(guide) };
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
            if (!p.ok)
                return p.out;
            const input = p.data;
            const target = input[targetField];
            const c = await context(target, caller, "get");
            if (!c.ok)
                return c.out;
            const withSource = input.include_source === true;
            const describe = (d) => ({
                ...(withSource ? { html: d.html, css: d.css } : { html_bytes: d.html.length, css_bytes: d.css.length }),
                fonts: d.fonts ?? [],
                ...(d.fields ? { fields: d.fields } : {}),
                ...(d.disclosure ? { disclosure: d.disclosure } : {}),
            });
            if (typeof input.preview_id === "string") {
                const prv = await adapter.getPreview(input.preview_id, c.ctx);
                if (!prv || prv.target !== target)
                    return fail("not_found", "Unknown or expired preview id.");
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
            if (!live)
                return { status: "ok", kind: "live", live: false };
            return {
                status: "ok",
                kind: "live",
                live: true,
                url: live.url,
                ...(live.updatedAt ? { updated_at: live.updatedAt } : {}),
                ...describe(live.draft),
            };
        },
    });
    tools.push({
        key: "preview",
        name: names.preview,
        title: `Preview ${noun} design`,
        description: `Check and store a preview of a ${noun} design without publishing. Send full html + css (+ fonts), or from_preview / from_live with surgical edits. ` +
            `Returns errors with line and column, warnings, preview_id and preview_url. Publish with ${names.publish} and from_preview.`,
        annotations: { ...WRITE, idempotentHint: true, title: `Preview ${noun} design` },
        inputSchema: previewInput,
        ...meta("preview"),
        async run(raw, caller) {
            const p = parse(previewInput, raw);
            if (!p.ok)
                return p.out;
            const input = p.data;
            const target = input[targetField];
            const c = await context(target, caller, "preview");
            if (!c.ok)
                return c.out;
            const r = await resolveDraft(input, target, c.ctx, "preview");
            if (!r.ok)
                return r.out;
            const v = await validate(r.draft, c.ctx);
            if (!v.ok)
                return invalidDesign(v);
            const info = { operation: "preview", source: r.source, unedited: r.unedited, ...(r.preview ? { previewId: r.preview.id } : {}) };
            const ch = await challenge(input, c.ctx, info, r.preview);
            if (ch.out)
                return ch.out;
            const saved = await adapter.savePreview(target, r.draft, v.rendered, c.ctx, { ...info, verified: ch.verified });
            return {
                status: "ok",
                preview_id: saved.id,
                preview_url: saved.url,
                ...(saved.expiresAt ? { expires_at: saved.expiresAt } : {}),
                next: `Show preview_url to the person. To publish: ${names.publish} with from_preview: "${saved.id}". To change: ${names.preview} with from_preview: "${saved.id}" + edits.`,
                ...summary(v, r),
            };
        },
    });
    tools.push({
        key: "publish",
        name: names.publish,
        title: `Publish ${noun} design`,
        description: `Publish a ${noun} design live. Preferred: from_preview with the preview_id from ${names.preview} (no need to resend HTML; the open preview tab moves to the live page). ` +
            "Also accepts full html + css, or from_live with edits.",
        annotations: { ...WRITE, title: `Publish ${noun} design` },
        inputSchema: publishInput,
        ...meta("publish"),
        async run(raw, caller) {
            const p = parse(publishInput, raw);
            if (!p.ok)
                return p.out;
            const input = p.data;
            const target = input[targetField];
            const c = await context(target, caller, "publish");
            if (!c.ok)
                return c.out;
            if (typeof input.preview_id === "string" && input.from_preview !== undefined && input.preview_id !== input.from_preview) {
                return invalid({ preview_id: "Differs from from_preview; send only from_preview." });
            }
            const r = await resolveDraft(input, target, c.ctx, "publish");
            if (!r.ok)
                return r.out;
            const v = await validate(r.draft, c.ctx);
            if (!v.ok)
                return invalidDesign(v);
            const previewId = r.preview?.id ?? (typeof input.preview_id === "string" ? input.preview_id : undefined);
            const info = { operation: "publish", source: r.source, unedited: r.unedited, ...(previewId ? { previewId } : {}) };
            const ch = await challenge(input, c.ctx, info, r.preview);
            if (ch.out)
                return ch.out;
            if (adapter.beforePublish) {
                const mod = await adapter.beforePublish(r.draft, v.rendered, c.ctx, info);
                if (!mod.ok)
                    return { status: "blocked", reason: mod.reason, ...(mod.issues ? { issues: mod.issues } : {}) };
            }
            const saved = await adapter.saveLive(target, r.draft, v.rendered, c.ctx, { ...info, verified: ch.verified });
            if (previewId && adapter.markPreviewPublished) {
                // Only redirect previews of this target.
                const prv = r.preview ?? (await adapter.getPreview(previewId, c.ctx));
                if (prv && prv.target === target)
                    await adapter.markPreviewPublished(previewId, saved.url, c.ctx);
            }
            return {
                status: "ok",
                url: saved.url,
                source: r.source,
                ...(previewId ? { preview_id: previewId } : {}),
                ...summary(v, r),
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
                if (!p.ok)
                    return p.out;
                const input = p.data;
                const target = input[targetField];
                const c = await context(target, caller, "remove");
                if (!c.ok)
                    return c.out;
                const res = await removeLive(target, c.ctx);
                if (res === false)
                    return fail("not_found", `This ${noun} has no live design.`);
                return { status: "ok", removed: true };
            },
        });
    }
    return tools;
}
/**
 * Register design tools on an MCP server. `getCaller(extra)` maps the request (auth info, session) to the caller
 * passed to the adapter. Unexpected errors become a short `try_again_later` result and go to `onError`.
 */
export function registerDesignMcpTools(server, tools, getCaller, onError) {
    for (const tool of tools) {
        server.registerTool(tool.name, {
            title: tool.title,
            description: tool.description,
            inputSchema: tool.inputSchema,
            annotations: tool.annotations,
            ...(tool._meta ? { _meta: tool._meta } : {}),
        }, async (args, extra) => {
            try {
                return toCallToolResult(await tool.run(args, getCaller(extra)));
            }
            catch (err) {
                onError?.(err, tool.name);
                return {
                    content: [{ type: "text", text: JSON.stringify({ status: "try_again_later" }) }],
                    structuredContent: { status: "try_again_later" },
                    isError: true,
                };
            }
        });
    }
}
//# sourceMappingURL=tools.js.map