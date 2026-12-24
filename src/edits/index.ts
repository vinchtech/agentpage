// Atomic surgical search-and-replace edits for AI-authored designs.
// Pure and atomic: locates every edit against the pre-edit text, verifies unique matches
// (unless `replaceAll: true`) and zero overlaps, and reports every failing edit with its
// field path so the AI fixes all missed targets in one turn.
import { z } from "zod";
import type { Disclosure } from "../standard/index.js";

export const MAX_EDITS_PER_FIELD = 30;

export const TextEditSchema = z.object({
  target: z.string().min(1).describe("Exact existing text to replace; include surrounding lines if it appears more than once."),
  replacement: z.string().describe("Replacement text (empty string removes target)."),
  replaceAll: z.boolean().optional().describe("Replace every occurrence instead of requiring a single unique match."),
});
export type TextEdit = z.infer<typeof TextEditSchema>;

/** What a page says about itself outside the page. The host puts it in `<head>`; see `renderHead`. */
export interface PageHead {
  title?: string;
  description?: string;
  /** Sharing image, written like an image in the page. */
  image?: string;
  /** What that image shows, for people who cannot see it. */
  imageAlt?: string;
  /** Language of the text, such as `en` or `nl-BE`. */
  lang?: string;
}

export const PageHeadEditSchema = z.object({
  title: z.string().max(1000).nullable().optional().describe("Shown in the browser tab, in search results and above a shared link. Best around 60 characters, at most 120."),
  description: z.string().max(2000).nullable().optional().describe("What the page is about, in one or two sentences. Best around 160 characters, at most 320."),
  image: z.string().max(2000).nullable().optional().describe("Image for shared links, about 1200 by 630 pixels. Same addresses as images in the page."),
  imageAlt: z.string().max(2000).nullable().optional().describe("What that image shows."),
  lang: z.string().max(40).nullable().optional().describe("Language of the text, such as en or nl-BE."),
});

export const DesignEditsSchema = z.object({
  html: z.array(TextEditSchema).min(1).max(MAX_EDITS_PER_FIELD).optional().describe("Exact search-and-replace edits on the design HTML."),
  css: z.array(TextEditSchema).min(1).max(MAX_EDITS_PER_FIELD).optional().describe("Exact search-and-replace edits on the design CSS."),
  fonts: z.array(z.string().trim().min(1).max(80)).max(8).optional().describe("Replace the hosted font list (pass [] to clear)."),
  fields: z.record(z.string(), z.unknown()).optional().describe("Partial field updates merged shallowly into the draft fields (null deletes a field)."),
  head: PageHeadEditSchema.optional().describe("Partial update of the title, description, sharing image and language (null deletes one)."),
});
export type DesignEdits = z.infer<typeof DesignEditsSchema>;

export interface DesignDraft<TFields extends Record<string, unknown> = Record<string, unknown>> {
  readonly html: string;
  readonly css: string;
  readonly fonts?: readonly string[];
  readonly fields?: TFields;
  /** Title, description, sharing image and language, when the spec has `head`. Store it with the draft and pass it to `renderPage`. */
  readonly head?: PageHead;
  /** Who wrote this version of the text, as the agent said; store it with the draft and pass it to `renderPage`. */
  readonly disclosure?: Disclosure;
}

export type ApplyDesignEditsResult<TFields extends Record<string, unknown> = Record<string, unknown>> =
  | { readonly ok: true; readonly draft: DesignDraft<TFields> }
  | { readonly ok: false; readonly errors: Readonly<Record<string, string>> };

interface Span {
  readonly start: number;
  readonly end: number;
  readonly replacement: string;
  readonly editIndex: number;
}

/** Far over what any page may hold: one short edit with replaceAll must not fill the memory before the page is checked. */
const MAX_RESULT_CHARS = 1_000_000;
const ENOUGH = 12;
const quote = (s: string) => JSON.stringify(s.length > 60 ? `${s.slice(0, 60)}…` : s);

/** Where the text to replace stops being the same as the source, so that it can be corrected without reading everything again. */
function whereItStops(source: string, target: string): string {
  let same = 0;
  let end = target.length;
  while (same < end) {
    const half = Math.ceil((same + end) / 2);
    if (source.includes(target.slice(0, half))) same = half;
    else end = half - 1;
  }
  if (target.slice(0, same).trim().length < ENOUGH) return `It starts with ${quote(target)}, which is not there. Read the current source and copy exact text.`;
  const at = source.indexOf(target.slice(0, same)) + same;
  const line = source.slice(0, at).split("\n").length;
  return `The first ${same} characters are there, up to line ${line}. After that the source has ${quote(source.slice(at, at + 80))} and your target has ${quote(target.slice(same, same + 80))}.`;
}

function applyTextEdits(
  source: string,
  edits: readonly TextEdit[],
  pathPrefix: string,
  label: string,
  errors: Record<string, string>,
): string {
  const spans: Span[] = [];
  for (let i = 0; i < edits.length; i++) {
    const edit = edits[i];
    if (edit === undefined) continue;
    const starts: number[] = [];
    let from = 0;
    while (from <= source.length) {
      const pos = source.indexOf(edit.target, from);
      if (pos === -1) break;
      starts.push(pos);
      from = pos + edit.target.length;
    }
    const key = `${pathPrefix}.${i}`;
    if (starts.length === 0) {
      errors[key] =
        source.length === 0
          ? `Target not found: ${label} is currently empty.`
          : `Target not found in ${label}. ${whereItStops(source, edit.target)}`;
      continue;
    }
    if (starts.length > 1 && edit.replaceAll !== true) {
      errors[key] = `Target matched ${starts.length} times in ${label}; include more surrounding context or set replaceAll: true.`;
      continue;
    }
    for (const start of starts) {
      spans.push({ start, end: start + edit.target.length, replacement: edit.replacement, editIndex: i });
    }
  }

  spans.sort((a, b) => a.start - b.start || a.end - b.end);
  for (let i = 1; i < spans.length; i++) {
    const prev = spans[i - 1];
    const curr = spans[i];
    if (prev !== undefined && curr !== undefined && prev.end > curr.start) {
      const key = `${pathPrefix}.${curr.editIndex}`;
      if (!(key in errors)) {
        errors[key] = `Overlaps with edit ${prev.editIndex} in ${label}; combine neighboring changes into one edit.`;
      }
    }
  }

  const length = spans.reduce((n, s) => n + s.replacement.length - (s.end - s.start), source.length);
  if (length > MAX_RESULT_CHARS) errors[pathPrefix] = `The ${label} would become ${length} characters long. Replace a longer target, or fewer places.`;

  // Only skip splicing if any error occurred for this field (still return original source).
  if (Object.keys(errors).some((k) => k === pathPrefix || k.startsWith(`${pathPrefix}.`))) {
    return source;
  }

  let out = "";
  let cursor = 0;
  for (const s of spans) {
    out += source.slice(cursor, s.start) + s.replacement;
    cursor = s.end;
  }
  return out + source.slice(cursor);
}

/**
 * What is still known about the text after an edit. New HTML may hold new text that nobody read, so only
 * `ai-autonomous` stays true; a change of styling leaves the text as it was.
 */
function disclosureAfter(base: Disclosure | undefined, wordsChanged: boolean): Disclosure | undefined {
  return wordsChanged && base !== "ai-autonomous" ? undefined : base;
}

const WORDS_IN_HEAD = ["title", "description", "imageAlt"] as const;

/** `base` with these values; null and empty text take one away. */
export function mergeHead(base: PageHead | undefined, edits: z.infer<typeof PageHeadEditSchema>): PageHead {
  return Object.fromEntries(Object.entries({ ...base, ...Object.fromEntries(Object.entries(edits).filter(([, v]) => v !== undefined)) }).filter(([, v]) => v));
}

/** Apply surgical HTML/CSS search-and-replace edits plus optional font and field updates atomically. */
export function applyDesignEdits<TFields extends Record<string, unknown> = Record<string, unknown>>(
  base: DesignDraft<TFields>,
  edits: DesignEdits,
): ApplyDesignEditsResult<TFields> {
  const errors: Record<string, string> = {};
  if (
    edits.html === undefined &&
    edits.css === undefined &&
    edits.fonts === undefined &&
    edits.fields === undefined &&
    edits.head === undefined
  ) {
    return {
      ok: false,
      errors: { edits: "Provide at least one of edits.html, edits.css, edits.fonts, edits.fields, or edits.head." },
    };
  }

  const nextHtml =
    edits.html !== undefined ? applyTextEdits(base.html, edits.html, "edits.html", "HTML", errors) : base.html;
  const nextCss =
    edits.css !== undefined ? applyTextEdits(base.css, edits.css, "edits.css", "CSS", errors) : base.css;
  const nextFonts = edits.fonts !== undefined ? [...edits.fonts] : base.fonts;

  let nextFields = base.fields;
  if (edits.fields !== undefined) {
    const merged: Record<string, unknown> = { ...(base.fields ?? {}) };
    for (const [key, value] of Object.entries(edits.fields)) {
      if (key === "__proto__" || key === "constructor" || key === "prototype") {
        errors[`edits.fields.${key}`] = `Field "${key}" is not allowed.`;
        continue;
      }
      if (value === null) {
        delete merged[key];
      } else {
        merged[key] = value;
      }
    }
    nextFields = merged as TFields;
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  const nextHead = edits.head ? mergeHead(base.head, edits.head) : base.head;

  const disclosure = disclosureAfter(base.disclosure, nextHtml !== base.html || (edits.head !== undefined && WORDS_IN_HEAD.some((f) => nextHead?.[f] !== base.head?.[f])));
  const draft: DesignDraft<TFields> = {
    html: nextHtml,
    css: nextCss,
    ...(nextFonts !== undefined ? { fonts: nextFonts } : {}),
    ...(nextFields !== undefined ? { fields: nextFields } : {}),
    ...(nextHead && Object.keys(nextHead).length > 0 ? { head: nextHead } : {}),
    ...(disclosure !== undefined ? { disclosure } : {}),
  };
  return { ok: true, draft };
}
