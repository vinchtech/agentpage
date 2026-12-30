import type { Listed } from "../directory.ts";
import { button, card, cells, columns, empty, filters, head, pager, picture, terms } from "../components.ts";
import { html } from "../html.ts";
import { layout } from "../layout.ts";
import { V } from "../menu.ts";
import { WORDS, type Words } from "../read.ts";

const said = (words: Words | null) => (words ? WORDS[words] : "Doesn’t say who wrote the words");
const day = (at: string) => new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const shot = (p: Listed, alt = "") => (p.picture_at ? { src: `/directory/pictures/${p.slug}.jpg?${p.picture_at.slice(0, 10)}`, alt } : null);
const listed = (pages: readonly Listed[]) => cells(pages.map((p) => card({ level: "h2", href: `/directory/${p.slug}`, title: p.title, picture: shot(p), note: p.host, text: said(p.words) })), "three", true);
const about = html`<section class="band">${columns([
  ["Listing is a choice", "A site may only list a page when its owner said yes. Only our own sites are always here, and their pages say that they are ours."],
  ["We look again", "Pages that are gone leave the directory, and so do pages of others that lost their mark."],
  ["Not a sign of trust", "An agent designed the page. That doesn’t say its owner or its claims are good."],
])}</section>`;
const turn = (path: string, page: number, more: boolean) => {
  const to = (n: number, text: string) => ({ href: `${path}${path.includes("?") ? "&" : "?"}page=${n}`, text });
  return (page > 1 || more) && html`<div class="band">${pager("More pages", page > 1 ? to(page - 1, `Page ${page - 1}`) : undefined, more ? to(page + 1, `Page ${page + 1}`) : undefined, ["Newer", "Older"])}</div>`;
};

export function directoryPage(pages: readonly Listed[], { words, page, more }: { words: Words | undefined; page: number; more: boolean }): string {
  const nobody = !pages.length && !words && page === 1;
  const path = words ? `/directory?words=${words}` : "/directory";
  const kinds = [["All pages", "/directory", !words] as const, ...(Object.entries(WORDS) as [Words, string][]).map(([id, name]) => [name, `/directory?words=${id}`, id === words] as const)];
  const add = button("/check", "Add your site", true);
  return layout({
    title: "Directory",
    description: "Pages that were designed by an agent, each with a look of its own. See what they look like, and add your site.",
    path: "/directory",
    tab: "Directory",
    body: html`${head({ title: "Every page is its own", text: "An agent designed every page here, and no two look the same. Open one, or add the pages of your site.", action: nobody ? undefined : add, size: "page" })}
${nobody
  ? empty("Nobody is listed yet.", "The directory opens with the first site that asks its people. Yours can be that site.", html`${add}${button("/examples", "Look at examples")}`)
  : html`<div class="band">${filters("Who wrote the words", kinds)}</div>
${pages.length ? listed(pages) : empty("There are no pages like this yet.", "Try another choice, or look at all of them.", button("/directory", "All pages"))}${turn(path, page, more)}`}
${about}`,
  });
}

export const sitePage = (site: { host: string; name: string; report: string; ours: number }, pages: readonly Listed[], page: number, more: boolean): string =>
  layout({
    title: site.name,
    description: site.ours ? `Agent pages from ${site.host}, one of our own sites.` : `Agent pages from ${site.host} whose owners asked to be listed.`,
    path: `/directory/sites/${site.host}`,
    tab: "Directory",
    body: html`${head({ title: site.name, text: site.ours ? `Agent pages on ${site.host}, one of our own sites.` : `Agent pages on ${site.host}. Their owners asked to be listed.`, action: html`${button(`https://${site.host}/`, `Visit ${site.host}`, true)}${button(`/check/${site.host}`, "Check this site")}`, size: "page" })}
${listed(pages)}${turn(`/directory/sites/${site.host}`, page, more)}`,
  });

export const listedPage = (p: Listed, others: readonly Listed[]): string => {
  const seen = shot(p, `The page of ${p.title}`);
  return layout({
    title: p.title,
    description: `An agent page on ${p.host}, in the directory of madebyagent.page.`,
    path: `/directory/${p.slug}`,
    tab: "Directory",
    body: html`${head({ title: p.title, size: "page" })}
<div class="split aside"><div>${picture(seen)}</div><div class="facts">${terms([
      ["On", html`<a href="/directory/sites/${p.host}">${p.site}</a>${p.ours ? ", one of our own sites" : ""}`],
      ["Who wrote the words", said(p.words)],
      ...(p.version === null ? [] : [["Says it follows", html`<a href="${V}">Agent Page Standard ${p.version}</a>`] as const]),
      [p.version === null ? "Last seen" : "Last seen with its mark", day(p.last_seen)],
    ], true)}<p>Title and picture come from the page itself. Being here is no sign of trust.</p><div class="buttons">${button(p.url, "Visit the page", true, html`rel="ugc nofollow"`)}${button(p.report, `Report it to ${p.host}`, false, html`rel="nofollow"`)}</div></div></div>
${others.length > 0 && html`<section>${head({ title: `More from ${p.site}` })}${cells(others.map((o) => card({ href: `/directory/${o.slug}`, title: o.title, picture: shot(o) })), "four", true)}</section>`}`,
  });
};
