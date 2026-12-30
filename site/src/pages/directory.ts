import { pictureOf, type Site } from "../directory.ts";
import { button, card, cells, columns, empty, head, pager } from "../components.ts";
import { html } from "../html.ts";
import { layout } from "../layout.ts";

const shown = (s: Site) => card({ level: "h2", href: `https://${s.host}/`, title: s.name, picture: s.picture_at ? { src: `/directory/pictures/${pictureOf(s.host)}?${s.picture_at.slice(0, 10)}`, alt: "" } : null, note: s.host, text: s.about });
const to = (n: number) => ({ href: `/directory?page=${n}`, text: `Page ${n}` });

export function directoryPage(sites: readonly Site[], page: number, more: boolean): string {
  const add = button("/check", "Add your site", true);
  return layout({
    title: "Directory",
    description: "Websites where your agent can design your page, instead of filling in a template.",
    path: "/directory",
    tab: "Directory",
    body: html`${head({ title: "Websites with agent pages", text: "On these sites your agent designs your page, instead of filling in a template.", action: add, size: "page" })}
${sites.length ? cells(sites.map(shown), "three", true) : empty("There are no sites here.", "Yours can be the next one.", add)}
${(page > 1 || more) && html`<div class="band">${pager("More sites", page > 1 ? to(page - 1) : undefined, more ? to(page + 1) : undefined, ["Earlier", "Later"])}</div>`}
<section class="band">${columns([
      ["One card per website", "The pages themselves are on the sites. Go there to see them, or to have yours made."],
      ["Every site can join", "Follow the standard, check your site, and add it. A person looks at it first."],
      ["Some are ours", "We make a number of these sites ourselves. Being here is no sign of trust."],
    ])}</section>`,
  });
}
