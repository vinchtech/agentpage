// Finds HTML that a browser quietly repairs by moving or dropping parts of it, and things an author left unfinished:
// links and buttons without a name, headings that skip a level, ids used twice and placeholder text.
//
// It follows the tags the way a browser does and only reports. What the sanitizer writes does not depend on it.
import type { IssueParams } from "../i18n/index.js";

export type StructureToken =
  | { t: "start"; name: string; attrs: readonly (readonly [string, string])[]; selfClosing: boolean; pos: number }
  | { t: "end"; name: string; pos: number }
  | { t: "text"; text: string; pos: number };

export interface StructureFinding {
  pos: number;
  code: string;
  params?: IssueParams;
}

export interface StructureOptions {
  /** Whether the host draws this tag: a slot, an icon or a scene. */
  isHostTag: (tag: string) => boolean;
  iconTag: string;
  /** Start of a behaviour's attribute, such as `data-b-`. */
  behaviourAttrStart: string;
  /** Line of a position, for messages about two places. */
  lineOf: (pos: number) => number;
}

const words = (s: string): ReadonlySet<string> => new Set(s.split(" "));
const VOID = words("area base br col embed hr img input link meta param source track wbr");
/** HTML lets authors leave these end tags out. */
const OPTIONAL_END = words("p li dt dd tr td th thead tbody tfoot caption colgroup rt rp option");
/** These end an open <p>. */
const ENDS_P = words("address article aside blockquote details dialog div dl fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hgroup hr main menu nav ol p pre section table ul");
const TABLE_PARTS = words("caption colgroup col thead tbody tfoot tr td th");
const TABLE_ONLY = words("table thead tbody tfoot tr");
/** A new one of these ends an open one, up to the element that holds them. */
const SIBLINGS: Readonly<Record<string, { ends: ReadonlySet<string>; within: ReadonlySet<string> }>> = {
  li: { ends: words("li"), within: words("ul ol menu") },
  dt: { ends: words("dt dd"), within: words("dl") },
  dd: { ends: words("dt dd"), within: words("dl") },
  tr: { ends: words("tr"), within: words("table") },
  td: { ends: words("td th"), within: words("tr table") },
  th: { ends: words("td th"), within: words("tr table") },
  thead: { ends: words("thead tbody tfoot caption colgroup"), within: words("table") },
  tbody: { ends: words("thead tbody tfoot caption colgroup"), within: words("table") },
  tfoot: { ends: words("thead tbody tfoot caption colgroup"), within: words("table") },
};
const P_STOPS_AT = words("button table td th caption svg");
const HEADINGS = words("h1 h2 h3 h4 h5 h6");
const PRESSED = words("a button");
const CODE = words("pre code");
const NAMING_ATTRS = words("aria-label aria-labelledby title");
/** Per kind; the first ones are enough to act on. */
const MAX_PER_CODE = 5;
const PLACEHOLDER_RE = /\blorem ipsum\b|\{\{[^{}]{0,60}\}\}|\[(?:your|insert|add|placeholder)\b[^\]]{0,60}\]/i;
const TODO_RE = /\b(?:TODO|FIXME)\b/;

interface Open {
  tag: string;
  pos: number;
  /** For links and buttons: whether anything in it gives it a name. */
  named?: boolean;
  /** This element, or the nearest one around it that the host does not replace. */
  real?: Open;
}

/** `ids` are the ids in the HTML; `anchors` the links to a place on the page. */
export function checkStructure(tokens: readonly StructureToken[], options: StructureOptions): { findings: StructureFinding[]; ids: Set<string>; anchors: { id: string; pos: number }[] } {
  const { isHostTag, iconTag, behaviourAttrStart, lineOf } = options;
  const findings: StructureFinding[] = [];
  const counts = new Map<string, number>();
  const report = (pos: number, code: string, params?: IssueParams) => {
    const n = (counts.get(code) ?? 0) + 1;
    counts.set(code, n);
    if (n <= MAX_PER_CODE) findings.push({ pos, code, ...(params ? { params } : {}) });
  };

  const stack: Open[] = [];
  const unnamed: Open[] = [];
  const ids = new Map<string, number>();
  const anchors: { id: string; pos: number }[] = [];
  let heading: { level: number; pos: number } | null = null;
  /** End tags still to come for elements that were closed early; their problem was reported already. */
  const early = new Map<string, number>();
  /** Blocks that ended the <p> around them. */
  const endedP: { tag: string; pos: number }[] = [];

  // Looked up by name: a page can have thousands of tags that never close, and each new one asks what is open.
  const places = new Map<string, number[]>();
  /** The innermost open element with one of these names, as its place on the stack; -1 for none. */
  const nearest = (names: Iterable<string>): number => {
    let found = -1;
    for (const name of names) found = Math.max(found, places.get(name)?.at(-1) ?? -1);
    return found;
  };
  const push = (entry: Open) => {
    entry.real = isHostTag(entry.tag) ? stack.at(-1)?.real : entry;
    if (!places.has(entry.tag)) places.set(entry.tag, []);
    places.get(entry.tag)!.push(stack.push(entry) - 1);
    if (entry.named === false) unnamed.push(entry);
  };
  const pop = (): Open => {
    const entry = stack.pop()!;
    places.get(entry.tag)!.pop();
    return entry;
  };
  const close = (entry: Open) => {
    if (entry.named === false) report(entry.pos, "name-missing", { tag: entry.tag });
  };
  /** Close everything from `index` on. What stands inside it and needed its own end tag is reported. */
  const closeFrom = (index: number, by: string) => {
    while (stack.length > index) {
      const entry = pop();
      if (stack.length > index && !OPTIONAL_END.has(entry.tag) && !isHostTag(entry.tag)) {
        report(entry.pos, "html-unclosed", { tag: entry.tag, by });
        early.set(entry.tag, (early.get(entry.tag) ?? 0) + 1);
      }
      close(entry);
    }
  };
  const giveName = () => {
    for (const entry of unnamed.splice(0)) entry.named = true;
  };
  /** The table part this would stand in directly; slots are replaced by the host, so they do not count. */
  const inTable = (): string | undefined => {
    const around = stack.at(-1)?.real?.tag;
    return around !== undefined && TABLE_ONLY.has(around) ? around : undefined;
  };

  for (const tok of tokens) {
    if (tok.t === "text") {
      if (!tok.text.trim()) continue;
      giveName();
      const table = inTable();
      if (table) report(tok.pos, "html-moved-from-table", { found: "Text", parent: table });
      if (nearest(CODE) < 0) {
        const left = PLACEHOLDER_RE.exec(tok.text) ?? TODO_RE.exec(tok.text);
        if (left) report(tok.pos + left.index, "text-placeholder", { text: left[0] });
      }
      continue;
    }

    const tag = tok.name;
    if (tok.t === "end") {
      if (VOID.has(tag)) continue;
      const at = nearest([tag]);
      if (at >= 0) {
        closeFrom(at, `</${tag}> in line ${lineOf(tok.pos)}`);
        continue;
      }
      const block = tag === "p" ? endedP.pop() : undefined;
      const left = early.get(tag) ?? 0;
      if (block) report(block.pos, "html-block-in-p", { tag: block.tag });
      else if (left > 0) early.set(tag, left - 1);
      else if (!isHostTag(tag)) report(tok.pos, "html-end-unmatched", { tag });
      continue;
    }

    // Attributes: a browser keeps the first of two with the same name.
    const seen = new Set<string>();
    let named = false;
    let behaviour = false;
    let href: string | undefined;
    for (const [attr, value] of tok.attrs) {
      if (seen.has(attr)) report(tok.pos, "attr-twice", { attr, tag });
      else if (attr === "id" && value) {
        const before = ids.get(value);
        if (before === undefined) ids.set(value, tok.pos);
        else report(tok.pos, "id-twice", { id: value, line: lineOf(before) });
      } else if (attr === "href") href = value.trim();
      if (NAMING_ATTRS.has(attr) && value.trim()) named = true;
      if (attr.startsWith(behaviourAttrStart)) behaviour = true;
      seen.add(attr);
    }
    if (named || (tag === "img" && tok.attrs.some(([k, v]) => k === "alt" && v.trim()))) giveName();
    if (isHostTag(tag)) {
      // An icon is a picture: it says something only with a label. What a slot draws is the host's.
      if (tag !== iconTag || tok.attrs.some(([k, v]) => k === "label" && v.trim())) giveName();
      if (tag !== iconTag) heading = null;
      if (!tok.selfClosing) push({ tag, pos: tok.pos });
      continue;
    }

    const inSvg = nearest(["svg"]) >= 0;
    if (!inSvg) {
      if (TABLE_PARTS.has(tag)) {
        if (nearest(["table"]) < 0) report(tok.pos, "html-table-part", { tag });
      } else {
        const table = inTable();
        if (table) report(tok.pos, "html-moved-from-table", { found: `<${tag}>`, parent: table });
      }
      if (ENDS_P.has(tag)) {
        const p = nearest(["p"]);
        if (p > nearest(P_STOPS_AT)) {
          while (stack.length > p) {
            const inner = pop();
            if (stack.length > p) early.set(inner.tag, (early.get(inner.tag) ?? 0) + 1);
          }
          if (tag !== "p") endedP.push({ tag, pos: tok.pos });
        }
      }
      const siblings = SIBLINGS[tag];
      if (siblings) {
        const before = nearest(siblings.ends);
        if (before > nearest(siblings.within)) closeFrom(before, `<${tag}> in line ${lineOf(tok.pos)}`);
      }
      const around =
        PRESSED.has(tag) ? nearest(PRESSED)
        : HEADINGS.has(tag) ? nearest(HEADINGS)
        : -1;
      if (around >= 0) report(tok.pos, "html-nested", { tag, outer: stack[around]!.tag });
    }

    if (HEADINGS.has(tag)) {
      const level = Number(tag[1]);
      if (heading && level > heading.level + 1) report(tok.pos, "heading-skipped", { tag, before: `h${heading.level}`, line: lineOf(heading.pos), use: `h${heading.level + 1}` });
      heading = { level, pos: tok.pos };
    }
    if (tag === "a" && href !== undefined) {
      if (href === "#") report(tok.pos, "link-dead", {});
      else if (href.startsWith("#") && href !== "#top") anchors.push({ id: href.slice(1), pos: tok.pos });
    }

    if (VOID.has(tag) || (tok.selfClosing && (inSvg || tag === "svg"))) continue;
    const needsName = (tag === "a" && href !== undefined) || tag === "button" || tag === "summary";
    // A behaviour may write the name itself, such as the button that switches the theme.
    push({ tag, pos: tok.pos, ...(needsName ? { named: named || behaviour } : {}) });
  }

  // The end of the page closes what is still open.
  while (stack.length > 0) {
    const entry = pop();
    if (!OPTIONAL_END.has(entry.tag) && !isHostTag(entry.tag)) report(entry.pos, "html-unclosed", { tag: entry.tag, by: "the end of the page" });
    close(entry);
  }
  return { findings: findings.sort((a, b) => a.pos - b.pos), ids: new Set(ids.keys()), anchors };
}
