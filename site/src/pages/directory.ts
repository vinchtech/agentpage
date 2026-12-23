import type { Listed } from "../directory.ts";
import { html, type Html } from "../html.ts";
import { button, layout, title } from "../layout.ts";
import { V } from "../menu.ts";
import { WORDS, type Words } from "../read.ts";

const said = (words: Words | null) => (words ? WORDS[words] : "Doesn’t say who wrote the words");
const day = (at: string) => new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const picture = (p: Listed, alt: string): Html => (p.picture_at ? html`<img src="/directory/pictures/${p.slug}.jpg?${p.picture_at.slice(0, 10)}" width="1200" height="750" loading="lazy" alt="${alt}">` : html`<span class="none"></span>`);
const card = (p: Listed) => html`<a class="card" href="/directory/${p.slug}">${picture(p, "")}<span class="about"><b>${p.title}</b><span class="site">${p.host}</span><span>${said(p.words)}</span></span></a>`;
const small = (p: Listed) => html`<a class="card" href="/directory/${p.slug}">${picture(p, "")}<span class="about"><b>${p.title}</b></span></a>`;
const about = html`<section class="three"><div><h2>Listing is a choice</h2><p>A site may only list a page when its owner said yes. It is off until they turn it on.</p></div><div><h2>We look again</h2><p>We check that a page still has its mark. Pages that are gone or lost it leave the directory.</p></div><div><h2>Not a sign of trust</h2><p>A page here is marked as an agent page. That doesn’t say its owner or its claims are good.</p></div></section>`;
const pager = (path: string, page: number, more: boolean) => {
  const to = (n: number) => `${path}${path.includes("?") ? "&" : "?"}page=${n}`;
  return page > 1 || more ? html`<nav class="pager" aria-label="More pages">${page > 1 && button(to(page - 1), "Newer")}${more && button(to(page + 1), "Older")}</nav>` : "";
};

export function directoryPage(pages: readonly Listed[], { words, page, more }: { words: Words | undefined; page: number; more: boolean }): string {
  const empty = !pages.length && !words && page === 1;
  const path = words ? `/directory?words=${words}` : "/directory";
  const filters: [string, string, boolean][] = [["All pages", "/directory", !words], ...(Object.entries(WORDS) as [Words, string][]).map(([id, name]): [string, string, boolean] => [name, `/directory?words=${id}`, id === words])];
  return layout({
    title: "Directory",
    description: "Pages that people had designed by their agent, on sites that follow the Agent Page Standard. Everyone here asked to be listed.",
    path: "/directory",
    tab: "Directory",
    body: html`${title("Every page is its own")}
<main id="main"><div class="intro"><p>Pages that people had designed by their agent, on sites that follow the standard. Everyone here asked to be listed.</p>${button("/check", "Add your site", true)}</div>
${empty
  ? html`<div class="edge min-400"><div><div class="empty-first"><h2>Nobody is listed yet.</h2><p>The directory opens with the first site that asks its people. Yours can be that site.</p></div>${Array.from({ length: 5 }, () => html`<div class="empty"></div>`)}</div></div>`
  : html`<nav class="filter" aria-label="Who wrote the words"><div class="choose">${filters.map(([name, href, on]) => html`<a href="${href}"${on ? html` aria-current="page"` : ""}>${name}</a>`)}</div></nav>
${pages.length ? html`<div class="edge min-400"><div>${pages.map(card)}</div></div>` : html`<div class="found"><p class="none-found">There are no pages like this yet.</p></div>`}${pager(path, page, more)}`}
</main>${about}`,
  });
}

export const sitePage = (site: { host: string; name: string; report: string }, pages: readonly Listed[], page: number, more: boolean): string =>
  layout({
    title: site.name,
    description: `Agent pages from ${site.host} whose owners asked to be listed.`,
    path: `/directory/sites/${site.host}`,
    tab: "Directory",
    body: html`${title(site.name)}
<main id="main"><div class="intro"><p>Agent pages on ${site.host}. Their owners asked to be listed.</p><div class="buttons">${button(`https://${site.host}/`, `Visit ${site.host}`, true)}${button(`/check/${site.host}`, "Check this site")}</div></div>
<div class="edge min-400"><div>${pages.map(card)}</div></div>${pager(`/directory/sites/${site.host}`, page, more)}</main>`,
  });

const fact = (name: string, value: Html | string) => html`<div><dt>${name}</dt><dd>${value}</dd></div>`;
export const listedPage = (p: Listed, others: readonly Listed[]): string =>
  layout({
    title: p.title,
    description: `An agent page on ${p.host}, in the directory of madebyagent.page.`,
    path: `/directory/${p.slug}`,
    tab: "Directory",
    body: html`${title(p.title)}
<main id="main"><div class="one"><div>${picture(p, `The page of ${p.title}`)}</div><div class="facts"><dl>${fact("On", html`<a href="/directory/sites/${p.host}">${p.site}</a>`)}${fact("Who wrote the words", said(p.words))}${fact("Says it follows", html`<a href="${V}">Agent Page Standard ${p.version ?? ""}</a>`)}${fact("Last seen with its mark", day(p.last_seen))}</dl><div class="do"><p>Title and picture come from the page itself. Being here is no sign of trust.</p><a class="button first" href="${p.url}" rel="ugc nofollow">Visit the page</a><a class="button" href="${p.report}" rel="nofollow">Report it to ${p.host}</a></div></div></div>
${others.length > 0 && html`<section class="more"><h2>More from ${p.site}</h2><div class="edge min-290"><div>${others.map(small)}</div></div></section>`}</main>`,
  });
