// Every component of the site, once. The build, the Worker and the Markdown pages all make their HTML here, and
// style.css has one chapter for each. README.md says which one to use for what.

import { escape, html, raw, type Html } from "./html.ts";

type Text = Html | string;

// ---------- Actions

/** `more` is for other attributes, such as html`rel="nofollow"`. */
export const button = (href: string, text: string, first = false, more?: Html): Html => html`<a class="button${first && " first"}" href="${href}"${more && html` ${more}`}>${text}</a>`;
/** The same for a form or a script, instead of a link. */
export const press = (text: string, first = false, more?: Html): Html => html`<button class="button${first && " first"}"${more && html` ${more}`}>${text}</button>`;

/** One choice out of a few, on the page itself. The CSS of the page looks at which one is checked. */
export const radios = (legend: string, name: string, options: readonly (readonly [id: string, text: string])[], fill = false): Html =>
  html`<fieldset class="choice${fill && " fill"}"><legend>${legend}</legend>${options.map(([id, text], i) => html`<label><input type="radio" name="${name}" id="${id}"${i === 0 && raw(" checked")}>${text}</label>`)}</fieldset>`;
/** The same choice, where each one is a page of its own. */
export const filters = (name: string, options: readonly (readonly [text: string, href: string, on: boolean])[]): Html =>
  html`<nav class="choice" aria-label="${name}">${options.map(([text, href, on]) => html`<a href="${href}"${on && raw(' aria-current="page"')}>${text}</a>`)}</nav>`;

/** To the page before and the page after. */
export interface Step {
  href: string;
  text: string;
}
export const pager = (name: string, before: Step | undefined, after: Step | undefined, words: readonly [string, string] = ["Previous", "Next"]): Html | false =>
  Boolean(before ?? after) && html`<nav class="pager" aria-label="${name}">${before && html`<a rel="prev" href="${before.href}"><span>${words[0]}</span><b>${before.text}</b></a>`}${after && html`<a rel="next" href="${after.href}"><span>${words[1]}</span><b>${after.text}</b></a>`}</nav>`;

// ---------- Headings

export interface Head {
  title: Text;
  text?: Text | undefined;
  /** A button, or `buttons`. */
  action?: Html | undefined;
  /** "page" is the title of a page, "home" the one of the home page. Without it, it is the start of a section. */
  size?: "page" | "home";
}
export const head = ({ title, text, action, size }: Head): Html => {
  const h = raw(size ? "h1" : "h2");
  return html`<header class="head${size && ` ${size}`}"><div><${h}>${title}</${h}>${text && html`<p>${text}</p>`}</div>${action && html`<div class="buttons">${action}</div>`}</header>`;
};

/** What there is when there is nothing. */
export const empty = (title: string, text: Text, action?: Html): Html =>
  html`<div class="empty"><h2>${title}</h2><p>${text}</p>${action && html`<div class="buttons">${action}</div>`}</div>`;

// ---------- Things to read

/** `solid` asks for something to be done, `line` is worth reading, and `plain` is fine. */
export const label = (text: string, kind: "solid" | "line" | "plain"): Html => html`<span class="label ${kind}">${text}</span>`;

/** A key, a title, a note at the right and a text. Only the key and one of title and body are needed. */
export interface Row {
  key: Text;
  title?: Text | undefined;
  note?: Text | undefined;
  body?: Text | undefined;
  /** Makes the whole row a link. */
  href?: string;
  id?: string;
  /** `must` or `should`, and what else the filter of the page looks for. With `big`, a key with `must` is a solid block
   *  and one with `should` an outline. */
  marks?: string;
  level?: "h2" | "h3";
}
/** `big` is for keys of a few characters, such as H9: they fill their column. `wide` puts the text next to the title where the page has room for it. The key is as wide as in every other list. */
export const rows = (items: readonly Row[], { big = false, wide = false, edge = false, ordered = false } = {}): Html => {
  const tag = raw(ordered ? "ol" : "ul");
  return html`<${tag} class="rows${big && " big"}${wide && " wide"}${edge && " edge"}">${items.map((r) => {
    const h = raw(r.level ?? "h3");
    return html`<li class="row${r.href && " linked"}${r.marks && ` ${r.marks}`}"${r.id && html` id="${r.id}"`}><div class="key">${r.key}</div>${r.title && html`<${h} class="name">${r.href ? html`<a href="${r.href}">${r.title}</a>` : r.title}</${h}>`}${r.note && html`<div class="note">${r.note}</div>`}${r.body && html`<div class="body">${r.body}</div>`}</li>`;
  })}</${tag}>`;
};

/** A name and what it means. `stacked` puts the meaning under the name, for a narrow place. */
export const terms = (items: readonly (readonly [name: Text, meaning: Text])[], stacked = false): Html =>
  html`<dl class="terms${stacked && " stacked"}">${items.map(([name, meaning]) => html`<div><dt>${name}</dt><dd>${meaning}</dd></div>`)}</dl>`;

/** Short texts next to each other. */
export const columns = (items: readonly (readonly [title: Text, text: Text])[]): Html =>
  html`<ul class="columns">${items.map(([title, text]) => html`<li><b>${title}</b><div>${text}</div></li>`)}</ul>`;

/** The rule a page is about. */
export const callout = (text: Html): Html => html`<div class="callout">${text}</div>`;

// ---------- Things to open

/** Boxes that share their lines, two to four next to each other. */
export const cells = (items: readonly Html[], count: "two" | "three" | "four", edge = false): Html => html`<div class="cells ${count}${edge && " edge"}">${items}</div>`;

export interface Card {
  href: string;
  title: string;
  /** null is a picture that isn't there yet. Leave it out when there never is one. */
  picture?: Picture | null;
  /** A short fact, such as the site it is on. */
  note?: string;
  text?: string;
  /** Where the link goes, when the title doesn't say it. */
  go?: string;
  /** "h2" right under the title of the page. */
  level?: "h2" | "h3";
}
export const card = (c: Card): Html => {
  const h = raw(c.level ?? "h3");
  return html`<article class="card">${c.picture !== undefined && picture(c.picture)}<div><${h}><a href="${c.href}">${c.title}</a></${h}>${c.note && html`<p class="note">${c.note}</p>`}${c.text && html`<p>${c.text}</p>`}${c.go && html`<p class="go">${c.go}</p>`}</div></article>`;
};

/** The top of a page, as a picture. */
export interface Picture {
  src: string;
  alt: string;
}
export const picture = (p: Picture | null): Html => (p ? html`<img class="picture" src="${p.src}" width="1200" height="750" loading="lazy" alt="${p.alt}">` : html`<div class="picture none">No picture yet</div>`);

// ---------- Code

const LANGUAGES: Record<string, string> = { js: "JavaScript", json: "JSON", html: "HTML", css: "CSS", xml: "XML", bash: "Terminal", http: "HTTP", text: "Text" };
const MARKUP = /(?<dim><!--[\s\S]*?-->)|(?<open><\/?)(?<strong>[a-z][\w:-]*)|(?<sign>\/?>|=)/gi;
const SCRIPT = /(?<dim>\/\/.*|\/\*[\s\S]*?\*\/)|(?<text>"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|\b(?<strong>import|from|export|default|const|let|return|async|await|function|new|if|else|for|of|in|typeof|throw|true|false|null)\b|(?<sign>[{}()[\],;:]|=>)/g;
const STYLE = /(?<dim>\/\*[\s\S]*?\*\/)|(?<strong>[^{};]+(?=\{))|(?<sign>[{};:])/g;
const GRAMMAR: Record<string, RegExp> = { html: MARKUP, xml: MARKUP, js: SCRIPT, json: SCRIPT, css: STYLE };

/** Code without colour: what counts is bold, and signs step back. With `breaks`, a long line can break after a sign. */
function drawn(text: string, language: string, breaks: boolean): string {
  const grammar = GRAMMAR[language];
  if (!grammar) return escape(text);
  let out = "", at = 0;
  for (const found of text.matchAll(grammar)) {
    const { dim, open, strong, sign } = found.groups!;
    out += escape(text.slice(at, found.index));
    at = found.index + found[0].length;
    if (dim) out += `<i>${escape(dim)}</i>`;
    else if (strong) out += `${open ? `<s>${escape(open)}</s>` : ""}<b>${escape(strong)}</b>`;
    else if (sign) out += `<s>${escape(sign)}</s>${breaks && /[>{};]$/.test(sign) ? "<wbr>" : ""}`;
    else out += escape(found[0]);
  }
  return out + escape(text.slice(at));
}

export interface Code {
  language?: string;
  /** Name of the file. */
  name?: string;
  /** Breaks long lines and leaves out the copy button: for a small sample inside something else. */
  sample?: boolean;
  /** The line that is wrong, counted from 0. */
  wrong?: number;
}
export function code(text: string, { language = "", name, sample = false, wrong }: Code = {}): Html {
  const title = name ?? LANGUAGES[language] ?? "";
  // A single line without a name is a command: that is what people come to copy.
  const command = !sample && !title && !text.includes("\n");
  const inner = wrong === undefined ? drawn(text, language, sample) : text.split("\n").map((line, i) => (i === wrong ? `<mark>${escape(line)}</mark>` : drawn(line, language, false))).join("\n");
  const copy = !sample && html`<button type="button" data-copy aria-label="Copy ${title || "this"}" hidden>Copy</button>`;
  const pre = html`<pre tabindex="0" role="group" aria-label="${title || "Code"}"><code>${raw(inner)}</code></pre>`;
  return html`<figure class="code${sample && " sample"}${command && " command"}">${command ? html`${pre}${copy}` : html`${(title || copy) && html`<figcaption><span>${title}</span>${copy}</figcaption>`}${pre}`}</figure>`;
}

/** Something small inside `cells` to learn from, such as a test page: its name, a verdict, and texts and code. */
export const exampleCase = (id: string, title: Text, verdict: Html, pieces: readonly Html[]): Html =>
  html`<article class="case" id="${id}"><header><h3>${title}</h3>${verdict}</header>${pieces}</article>`;
