// The page's elements as the browser gets them, with what the host draws in the places of the slots. While a page is checked
// the host draws its slots anyway, so a rule for ordinary elements such as `a { visibility: hidden }` can be judged on what
// it really does to them.
//
// `findDrawn` looks for the protected parts that such a rule hides. It looks twice: on the host's own styles alone, and with
// the page's CSS on top. Only what the page's CSS changed for the worse is reported, so a field that the host itself keeps
// out of sight is no problem.
import type { PageSpec } from "../spec/index.js";
import { findFaded } from "./faded.js";
import { mergeOutlines, PART, type OutlineElement, type ReadStyle, type StyleOutline } from "./hidden.js";
import { fadedAtTimes } from "./moments.js";
import type { DesignPart } from "./html.js";
import { addedElement, adder, isOverCopied, readPage, startTags } from "./parsed.js";
import { findUnseen } from "./shown.js";
import { Work } from "./work.js";

/** Looked at per page. A slot that no longer fits is checked by its placeholder only. */
const MAX_DRAWN = 4_000;
/** The same for the check on readable text, which takes the first ones: the items of a long list look alike. */
const MAX_READ = 2_000;

/** Nothing in these shows, or the browser draws it in its own way. */
const NEVER_SHOWN = new Set(["script", "style", "template", "noscript", "title", "datalist"]);
const SEALED = new Set(["svg", "select", "textarea", "iframe", "video", "audio", "object", "canvas"]);
const CONTROLS = new Set(["button", "input", "select", "textarea", "summary", "iframe"]);
const PICTURES = new Set(["img", "svg", "video", "audio", "object", "canvas"]);

export interface DrawnPage {
  /** What the sanitizer kept of the author's HTML, and its elements. */
  parts: readonly DesignPart[];
  outline: readonly OutlineElement[];
  /** HTML of the slots of the page itself, in their order; undefined for one that was not drawn. */
  placed: readonly (string | undefined)[];
  /** Whether the host drew it, per icon of the page itself, in their order. */
  icons: readonly boolean[];
  /** What the host puts above and below the page for slots it leaves out. */
  above: readonly { name: string; html: string }[];
  below: readonly { name: string; html: string }[];
}

/** One stretch of the HTML that the browser gets. */
interface Run {
  html: string;
  /** Of the host, in this slot; the author's when it is left out. */
  slot?: string;
  /** Place in the outline: of the slot, or of the first tag in the author's HTML. -1 for a slot that the author left out. */
  el: number;
  /** An icon that the host did not draw. */
  absent?: true;
}

/**
 * All of the page's HTML. `asWritten` has what the author put in a template slot, and not the list that the host made of it.
 * A slot without anything in it is one element: a protected part may come later.
 */
function runsOf<TContext>({ parts, outline, placed, icons, above, below }: DrawnPage, spec: PageSpec<TContext>, asWritten: boolean): Run[] {
  const runs: Run[] = [];
  let next = 0;
  let use = 0;
  let icon = 0;
  const author = (html: string, absent = false) => {
    runs.push({ html, el: next, ...(absent ? { absent } : {}) });
    next += startTags(html).length;
  };
  // The comment marks the place, also of a slot that has only text.
  const host = (slot: string, html: string, el: number) => void runs.push({ html: `<!---->${html}`, slot, el });
  const write = (list: readonly DesignPart[], inTemplate: boolean) => {
    for (const part of list) {
      if (part.kind === "html") author(part.html);
      if (part.kind === "icon") author("<svg></svg>", !inTemplate && !icons[icon++]);
      if (part.kind !== "slot") continue;
      const at = next;
      const { name, template } = part.slot;
      const html = inTemplate ? undefined : placed[use++];
      const { tag } = outline[at]!;
      if (template && (asWritten || html === undefined)) {
        author(`<${tag}>`);
        write(template, true);
        author(`</${tag}>`);
      } else if (html === undefined || (!html.trim() && spec.protectedSlotNames.has(name))) author(`<${tag}></${tag}>`);
      else {
        host(name, html, at);
        next++;
      }
      // The template inside a slot is part of what the host drew.
      while ((outline[next]?.parent ?? -1) >= at) next++;
    }
  };
  for (const { name, html } of above) host(name, html, -1);
  write(parts, false);
  for (const { name, html } of below) host(name, html, -1);
  return runs;
}

/** Something that the host drew in a slot. */
interface DrawnElement {
  node: number;
  /** The one around it in the same slot; -1 for none. */
  parent: number;
  attributes: ReadonlyMap<string, string>;
  classes: string[];
  /** Visitors have to see it, also without text. */
  shows: boolean;
  control: boolean;
  /** The host's HTML itself keeps it out of sight. */
  off: boolean;
}

/**
 * The page's elements, nested as the browser does it. Of what the host draws they have, with
 * - `slots`: one element per slot of the author, for the checks on the page itself;
 * - `parts`: each protected part whole, and around it only what a selector can reach it by;
 * - `all`: everything with its text, for the check on readable text.
 *
 * `read` can keep what it read: these three often have the same HTML.
 *
 * Null when a browser makes far more elements of the page than were written: it copies a <b> or an <a> that is still open
 * into every block after it.
 */
export function pageOutline<TContext>(page: DrawnPage, spec: PageSpec<TContext>, show: "slots" | "parts" | "all", read = (html: string) => readPage(html, spec.isolation === "shadow-dom")): OutlineElement[] | null {
  const { outline } = page;
  const runs = runsOf(page, spec, show === "slots");
  const starts: number[] = [];
  /** The author's elements by the place of their tag in the HTML. */
  const written = new Map<number, number>();
  let length = 0;
  for (const { html, slot, el } of runs) {
    starts.push(length);
    if (slot === undefined) startTags(html).forEach((at, i) => written.set(length + at, el + i));
    length += html.length;
  }
  const html = runs.map((r) => r.html).join("");
  const nodes = read(html);
  if (isOverCopied(nodes, startTags(html).length)) return null;

  const runAt = (at: number): number => {
    let [from, to] = [0, starts.length];
    while (to - from > 1) {
      const middle = (from + to) >> 1;
      if (starts[middle]! <= at) from = middle;
      else to = middle;
    }
    return from;
  };
  /** The slot that a node was drawn in. What a browser adds belongs to what is around it. */
  const drawnIn: (number | undefined)[] = [];
  const bySlot = new Map<number, number[]>();
  const noIcon = new Set<number>();
  nodes.forEach(({ at, parent }, n) => {
    const run = at === undefined ? drawnIn[parent] : runAt(at);
    if (run !== undefined && runs[run]!.absent) noIcon.add(n);
    drawnIn.push(run === undefined || runs[run]!.slot === undefined ? undefined : run);
    if (drawnIn[n] === undefined) return;
    if (!bySlot.has(drawnIn[n])) bySlot.set(drawnIn[n], []);
    bySlot.get(drawnIn[n])!.push(n);
  });
  const own = (n: number): OutlineElement | undefined => outline[written.get(nodes[n]?.at ?? -1) ?? -1];

  let placement = 0;
  let room = show === "all" ? MAX_READ : MAX_DRAWN;
  type Kept = Omit<OutlineElement, "parent" | "previous">;
  const kept = new Map<number, Kept>();
  /** One that the site draws above or below the page has no element of the author. */
  const slotOf = (run: number): Kept => {
    const { slot, el } = runs[run]!;
    return outline[el] ?? { tag: spec.slotTag, classes: [], slot: slot!, ...(spec.protectedSlotNames.has(slot!) ? { attributes: new Map([[PART, slot!]]) } : {}), text: false, hidden: false, behaviour: false, line: 0, column: 0 };
  };
  /** What to keep of one slot; false for a slot that stays a placeholder. */
  const keep = (run: number): boolean => {
    const { slot: name, el: at } = runs[run]!;
    if (room <= 0) return false;
    const elements = drawnElements(run);
    if (elements.length === 0) return false;
    const byNode = new Map(elements.map((el, i) => [el.node, i]));
    const part = spec.protectedSlotNames.has(name!) ? { slot: name!, at: placement++ } : null;
    const within: ({ slot: string; at: number } | null)[] = [];
    const around = new Set<number>([-1]);
    for (const { parent, classes } of elements) {
      const inside = part ?? within[byNode.get(parent) ?? -1] ?? null;
      const cls = inside ? undefined : classes.find((c) => spec.protectedSlotClasses.has(c.toLowerCase()));
      within.push(inside ?? (cls === undefined ? null : { slot: `.${cls}`, at: placement++ }));
      if (cls !== undefined) for (let p = parent; p >= 0 && !around.has(p); p = elements[byNode.get(p)!]!.parent) around.add(p);
    }
    const { line, column } = outline[at] ?? { line: 0, column: 0 };
    const mine: [number, Kept][] = [];
    elements.forEach(({ node, parent, attributes, classes, shows, control, off }, i) => {
      const { tag, text } = nodes[node]!;
      const [id, style] = [attributes.get("id"), attributes.get("style")];
      const el = { tag, ...(id ? { id } : {}), classes, ...(style ? { style } : {}), attributes, hidden: false, byHost: true, line, column };
      if (show === "all") {
        if (mine.length < room) mine.push([node, { ...el, text: text && !off, behaviour: [...attributes.keys()].some((a) => a.startsWith(`data-${spec.behaviourPrefix}-`)), within: name! }]);
      } else if (within[i] || around.has(parent)) {
        mine.push([node, { ...el, text: false, filled: (text || shows) && !off, behaviour: false, ...(within[i] && !off && (text || shows) ? { part: { ...within[i], text, control } } : {}) }]);
      }
    });
    if (mine.length > room) return false;
    room -= mine.length;
    for (const [node, el] of mine) kept.set(node, el);
    if (!part || show === "all") return true;
    // The comment in front stands for the slot itself while there is nothing to see in it.
    const comment = bySlot.get(run)!.find((n) => nodes[n]!.at === starts[run]);
    if (comment !== undefined && !mine.some(([, el]) => el.part)) kept.set(comment, { ...slotOf(run), absent: true });
    return true;
  };

  const drawnElements = (run: number): DrawnElement[] => {
    const elements: DrawnElement[] = [];
    const byNode = new Map<number, DrawnElement>();
    const closed = new Set<number>();
    for (const n of bySlot.get(run) ?? []) {
      const { tag, attrs } = nodes[n]!;
      let parent = nodes[n]!.parent;
      while (parent >= 0 && drawnIn[parent] !== run) parent = nodes[parent]!.parent;
      const around = byNode.get(parent);
      const attributes = new Map(attrs.map(({ name, value }) => [name, value]));
      // What is in its shadow root cannot be styled from here, but the element around it can.
      if (tag === "template" && attributes.has("shadowrootmode") && around) around.shows = true;
      if (closed.has(parent)) closed.add(n);
      if (closed.has(n) || tag === "#comment") continue;
      // Not to be seen, but a selector counts it: `:nth-child(3)` is about the third one with a <style> before it too.
      const unseen = NEVER_SHOWN.has(tag);
      if (unseen || SEALED.has(tag)) closed.add(n);
      const control = CONTROLS.has(tag) || (tag === "a" && attributes.has("href")) || tag.includes("-");
      const el = {
        node: n,
        parent,
        attributes,
        classes: (attributes.get("class") ?? "").split(/\s+/).filter(Boolean),
        shows: (control || PICTURES.has(tag)) && attributes.get("aria-hidden") !== "true",
        control,
        off: unseen || attributes.has("hidden") || (tag === "input" && attributes.get("type")?.toLowerCase() === "hidden") || (around?.off ?? false),
      };
      byNode.set(n, el);
      elements.push(el);
    }
    return elements;
  };

  // The protected slots first, so nothing else can use up the room.
  const isProtected = (run: Run) => run.slot !== undefined && spec.protectedSlotNames.has(run.slot);
  const drawn = [...runs.keys()].filter((r) => runs[r]!.slot !== undefined);
  const placeholders = new Set(show === "slots" ? drawn : [...drawn.filter((r) => isProtected(runs[r]!)), ...drawn.filter((r) => !isProtected(runs[r]!))].filter((r) => !keep(r)));

  const out: OutlineElement[] = [];
  const add = adder(out);
  /** A slot stands where the first element is that the host draws in it, or else its text. */
  const standsAt = new Set([...placeholders].map((run) => { const drew = bySlot.get(run) ?? []; return drew.find((n) => nodes[n]!.tag !== "#comment") ?? drew[0]; }));
  const place: number[] = [];
  nodes.forEach((node, n) => {
    const around = node.parent < 0 ? -1 : place[node.parent]!;
    const run = drawnIn[n];
    if (run === undefined) {
      const el = own(n);
      place.push(node.tag === "#comment" ? around : add(el ? { ...el, text: show !== "parts" && node.text, ...(show === "parts" && node.text ? { filled: true } : {}), ...(noIcon.has(n) ? { absent: true } : {}) } : addedElement(nodes, n, own), around));
    } else if (placeholders.has(run)) {
      place.push(standsAt.has(n) ? add({ ...slotOf(run), absent: node.tag === "#comment" }, around) : around);
    } else {
      const el = kept.get(n);
      place.push(el ? add(el, around) : around);
    }
  });
  return out;
}

export interface DrawnFinding {
  code: "protected-slot-hidden" | "protected-slot-disabled" | "protected-slot-conditions" | "protected-slot-unsure" | "protected-slot-hover";
  reason: string;
  line: number;
  column: number;
  cssLine?: number;
}

/** What the page's CSS (`css`) does to the protected parts as the host draws and styles (`host`) them. */
export function findDrawn<TContext>(
  drawn: readonly OutlineElement[],
  host: StyleOutline,
  css: readonly StyleOutline[],
  spec: PageSpec<TContext>,
  scopeClass: string,
  inline: ReadStyle,
  work = new Work(),
): DrawnFinding[] {
  if (!drawn.some((el) => el.part || (el.slot !== undefined && spec.protectedSlotNames.has(el.slot)))) return [];
  const both = mergeOutlines(host, ...css);
  // The page's own elements without their styles.
  const bare = drawn.some((el) => !el.byHost && el.style) ? drawn.map((el) => (el.byHost || el.style === undefined ? el : { ...el, style: undefined })) : drawn;
  const fadedBefore = new Set(findFaded(bare, host, spec, scopeClass, inline, undefined, work).map((f) => f.element));
  const faded = findFaded(drawn, both, spec, scopeClass, inline, undefined, work).flatMap(({ element, ...f }) => (element === undefined || fadedBefore.has(element) ? [] : [{ ...f, code: f.code ?? ("protected-slot-hidden" as const) }]));
  // What holds always, by its names alone, was looked at now. The rest differs from one moment to the next.
  if (faded.length === 0) faded.push(...fadedAtTimes(drawn, both, spec, scopeClass, inline, work).map((f) => ({ ...f, code: f.code ?? ("protected-slot-hidden" as const) })));
  // One problem per placement is enough to act on.
  const seen = new Set<string>();
  return [...findUnseen(drawn, both, spec, scopeClass, inline, work), ...faded].filter(({ code, line, column }) => {
    const place = `${line}:${column}:${code}`;
    return !seen.has(place) && seen.add(place);
  });
}
