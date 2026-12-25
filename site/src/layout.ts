import { html, raw, slug, type Html } from "./html.ts";
import { MENUS, REPO, SITE, TABS, V, type Tab } from "./menu.ts";
import { PLACE } from "./sponsors.ts";

export interface Page {
  title: string;
  description: string;
  path: string;
  body: Html;
  tab?: Tab;
  /** Address of the same page as Markdown. */
  markdown?: string;
  /** Kept out of search engines. */
  hidden?: boolean;
  /** What someone searched for, to fill in the search box. */
  search?: string;
}

export function layout(page: Page): string {
  const title = page.path === "/" ? page.title : `${page.title} · madebyagent.page`;
  return (
    "<!doctype html>\n" +
    html`<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${page.description}">
${page.hidden ? html`<meta name="robots" content="noindex">` : html`<link rel="canonical" href="${SITE + page.path}">`}
<meta property="og:title" content="${page.title}">
<meta property="og:description" content="${page.description}">
<meta property="og:type" content="website">
<meta property="og:image" content="${SITE}/share.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<script src="/theme.js"></script>
<link rel="stylesheet" href="/style.css">
${page.markdown && html`<link rel="alternate" type="text/markdown" href="${page.markdown}">`}
<script src="/site.js" defer></script>
${!page.hidden && html`<script src="/_a/t.js" defer></script>`}
</head>
<body>
<a class="skip" href="#main">Skip to the page</a>
<header class="top">
<div class="bar">
<a class="name" href="/">madebyagent.page</a>
<form class="search" action="/search" role="search"><label for="q">Search</label><input id="q" type="search" name="q" value="${page.search ?? ""}"></form>
<a class="cell" href="/standard/versions">Version 0.1, draft</a>
<a class="cell" href="${REPO}">GitHub</a>
<button class="cell theme" type="button"><span class="to-dark">Dark mode</span><span class="to-light">Light mode</span></button>
</div>
<nav class="tabs" aria-label="Main">${TABS.map(([name, href]) => html`<a href="${href}"${page.tab === name && raw(' aria-current="true"')}>${name}</a>`)}</nav>
</header>
<main id="main">
${page.body}
</main>
<footer class="foot">
<div class="say"><p class="h4">This is a draft. Say what’s wrong with it.</p><p>Version 0.1, 23 December 2026. Version 1.0 needs two independent sites and two independent implementations that pass the tests.</p></div>
<ul><li><a href="/community">Report a problem</a></li><li><a href="/standard/versions">Changes per version</a></li><li><a href="/privacy">Privacy</a></li></ul>
<ul><li><a href="/llms.txt">llms.txt</a></li>${page.markdown && html`<li><a href="${page.markdown}">This page as Markdown</a></li>`}<li><a href="https://www.npmjs.com/package/pagebyagent">pagebyagent on npm</a></li></ul>
</footer>${page.path === "/" && raw(PLACE)}
</body>
</html>
`.value
  );
}

export const title = (text: string): Html => html`<div class="title"><h1>${text}</h1></div>`;

const same = (a: string, b: string) => a === b;

/** A page to read: the menu of its tab, the text, and what is on the page. `here` is the menu item, when it is not the path itself. */
export function reading(page: Omit<Page, "body"> & { text: Html; here?: string }): string {
  const here = page.here ?? page.path;
  const menu = MENUS[page.tab!] ?? [];
  const headings = [...page.text.value.matchAll(/<h2 id="([^"]+)"[^>]*>(.*?)<\/h2>/g)];
  return layout({
    ...page,
    body: html`${title(page.title)}
<div class="read">
<nav class="menu" aria-label="${page.tab!}">${menu.map(
      ([name, items]) => html`<p>${name}</p><ul>${items.map(([text, href]) => html`<li><a href="${href}"${same(href, here) && raw(same(href, page.path) ? ' aria-current="page"' : ' aria-current="true"')}>${text}</a></li>`)}</ul>`,
    )}</nav>
<div class="text">${page.text}</div>
${headings.length > 1 ? html`<nav class="onpage" aria-label="On this page"><p>On this page</p><ul>${headings.map((h) => html`<li><a href="#${h[1]!}">${raw(h[2]!.replace(/<[^>]+>/g, ""))}</a></li>`)}</ul></nav>` : html`<div class="onpage"></div>`}
</div>`,
  });
}

export const h2 = (text: string): Html => html`<h2 id="${slug(text)}">${text}</h2>`;
export const button = (href: string, text: string, first = false): Html => html`<a class="button${first && " first"}" href="${href}">${text}</a>`;
export const requirement = (id: string): string => `${V}/${id}`;
