import { head, pager, type Step } from "./components.ts";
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
<a class="site" href="/">madebyagent.page</a>
<form class="search" action="/search" role="search"><label class="unseen" for="q">Search</label><input id="q" type="search" name="q" value="${page.search ?? ""}" placeholder="Search"><kbd hidden></kbd></form>
<a class="extra" href="/standard/versions">Version 0.1, draft</a>
<a class="extra" href="${REPO}">GitHub</a>
<button class="theme" type="button"><span class="to-dark">Dark mode</span><span class="to-light">Light mode</span></button>
</div>
<nav class="tabs" aria-label="Main">${TABS.map(([name, href]) => html`<a href="${href}"${page.tab === name && raw(` aria-current="${href === page.path ? "page" : "true"}"`)}>${name}</a>`)}</nav>
</header>
<main id="main">
${page.body}
</main>
<footer class="foot">
<div><h2>This is a draft. Say what’s wrong with it.</h2><p>Version 0.1, 23 December 2026. Version 1.0 needs two independent sites and two independent implementations that pass the tests.</p></div>
<div><h3>Project</h3><ul><li><a href="/blog">Blog</a></li><li><a href="/standard/versions">Versions</a></li><li><a href="${REPO}">GitHub</a></li><li><a href="${REPO}/issues">Report a problem</a></li><li><a href="/privacy">Privacy</a></li></ul></div>
<div><h3>For machines</h3><ul>${page.markdown && html`<li><a href="${page.markdown}">This page as Markdown</a></li>`}<li><a href="/llms.txt">llms.txt</a></li><li><a href="https://www.npmjs.com/package/pagebyagent">pagebyagent on npm</a></li></ul></div>
</footer>${page.path === "/" && raw(PLACE)}
</body>
</html>
`.value
  );
}

/** A list of links with a name above it, for the menu of a tab and for what is on the page. On a narrow screen it opens
 *  from the bar above the text. */
interface Links {
  name: string;
  items: readonly { text: Html | string; href: string; current?: "page" | "true" | undefined }[];
}
const links = (id: "menu" | "onpage", name: string, groups: readonly Links[]): Html =>
  html`<nav class="links ${id}" id="${id}" aria-label="${name}" popover><button class="shut" type="button" popovertarget="${id}" popovertargetaction="hide">Close</button>${groups.map(
    (g) => html`<h2>${g.name}</h2><ul>${g.items.map((i) => html`<li><a href="${i.href}"${i.current && raw(` aria-current="${i.current}"`)}>${i.text}</a></li>`)}</ul>`,
  )}</nav>`;

/** A page to read: the menu of its tab, the text, and what is on the page. `here` is the menu item, when it is not the
 *  path itself. Without `steps`, the pages before and after it in the menu are at the end. */
export function reading(page: Omit<Page, "body"> & { text: Html; here?: string; steps?: Html | false }): string {
  const here = page.here ?? page.path;
  const menu = (page.tab && MENUS[page.tab]) ?? [];
  const all: Step[] = menu.flatMap(([, items]) => items.map(([text, href]) => ({ text, href })));
  const at = all.findIndex((s) => s.href === page.path);
  const headings = [...page.text.value.matchAll(/<h2 id="([^"]+)"[^>]*>(.*?)<\/h2>/g)];
  const inside = headings.length > 1;
  return layout({
    ...page,
    body: html`${head({ title: page.title, size: "page" })}
<div class="read">
<div class="opens">${menu.length > 0 && html`<button type="button" popovertarget="menu">Menu</button>`}${inside && html`<button type="button" popovertarget="onpage">On this page</button>`}</div>
${menu.length > 0 && links("menu", page.tab!, menu.map(([name, items]) => ({ name, items: items.map(([text, href]) => ({ text, href, current: href !== here ? undefined : href === page.path ? "page" : "true" })) })))}
<div class="text">${page.text}
${page.steps ?? (at >= 0 && pager("Pages", all[at - 1], all[at + 1]))}</div>
${inside && links("onpage", "On this page", [{ name: "On this page", items: headings.map((h) => ({ href: `#${h[1]!}`, text: raw(h[2]!.replace(/<[^>]+>/g, "")) })) }])}
</div>`,
  });
}

export const h2 = (text: string): Html => html`<h2 id="${slug(text)}">${text}</h2>`;
export const requirement = (id: string): string => `${V}/${id}`;
