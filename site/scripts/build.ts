// Makes every page that is the same for everyone into public/, and the search index the Worker reads. The Worker
// (src/index.ts) makes the rest: check, directory and search results.

import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { dish } from "../../film/directory/art.js";
import { CAPTIONS as DIRECTORY_CAPTIONS } from "../../film/directory/timeline.js";
import { SOURCE } from "../../film/pages.js";
import { CAPTIONS as FORMS_CAPTIONS } from "../../film/timeline.js";
import { FILMS, player } from "../src/films.ts";
import { button, callout, card, cells, code, exampleCase, head, label, pager, radios, rows, terms, type Row } from "../src/components.ts";
import { html, raw, type Html } from "../src/html.ts";
import { h2, layout, reading, requirement as at } from "../src/layout.ts";
import { MENUS, SITE, TABS, V, type Tab } from "../src/menu.ts";
import { home } from "../src/pages/home.ts";
import type { Entry } from "../src/pages/search.ts";
import { examplePage, examples, fontFiles, pictureFiles } from "./examples.ts";
import { forReaders, inline, strict, toHtml, toText } from "./markdown.ts";
import { readNotes, type Example } from "./requirements.ts";
import * as standard from "./standard.ts";
import type { Case, Requirement } from "./standard.ts";

const root = `${import.meta.dirname}/../`;
const out = `${root}public`;
rmSync(out, { recursive: true, force: true });

const entries: Entry[] = [];
const paths: string[] = [];
const write = (path: string, content: string) => {
  mkdirSync(dirname(out + path), { recursive: true });
  writeFileSync(out + path, content);
};
const fileOf = (path: string) => (path === "/" ? "/index" : path);
const page = (path: string, content: string) => {
  paths.push(path);
  write(`${fileOf(path)}.html`, content);
};

/** A page to read, with its Markdown version and its place in the search. */
function read(path: string, tab: Tab | undefined, name: string, description: string, markdown: string, extra: { here?: string; html?: string; where?: string; steps?: Html | false } = {}) {
  const text = extra.html ?? toHtml(markdown);
  const md = `${path}.md`;
  write(md, `# ${name}\n\n${forReaders(markdown, SITE)}`);
  page(path, reading({ title: name, description, path, ...(tab ? { tab } : {}), markdown: md, text: raw(text), ...(extra.here ? { here: extra.here } : {}), ...(extra.steps ? { steps: extra.steps } : {}) }));
  entries.push({ path, title: name, where: extra.where ?? tab ?? "", description, text: toText(text).slice(0, 6000) });
}

/** Numbers of requirements in running text become links. Not inside tags, links and code. */
const numbers = (text: string, self = ""): string => {
  const known = new Set(standard.requirements.map((r) => r.id));
  let off = 0;
  return text.split(/(<[^>]+>)/).map((piece) => {
    if (piece.startsWith("<")) {
      if (/^<(a|code|pre|h\d)\b/.test(piece)) off++;
      if (/^<\/(a|code|pre|h\d)>/.test(piece)) off--;
      return piece;
    }
    return off ? piece : piece.replace(/\b([PHAI]\d+|7\.\d)\b/g, (id) => (known.has(id) && id !== self ? `<a href="${at(id)}">${id}</a>` : id));
  }).join("");
};

const own = (path: string) => {
  const markdown = readFileSync(`${root}content/${path}.md`, "utf8");
  const [, name, description] = /^# (.+)\n<!-- (.+) -->\n/.exec(markdown) ?? [];
  if (!name || !description) throw new Error(`content/${path}.md needs a title and a description.`);
  return { name, description, markdown: markdown.split("\n").slice(2).join("\n").trim() };
};

// ---------- Home and examples

const problem = SOURCE.problem as { line: number; message: string };
// What these four filled in, as in the second film.
const places = ([
  ["rosa", "Pizzakade 12, Amsterdam", [["Margherita", 9], ["Diavola", 12], ["Bufala", 14]], "pizza", "slice"],
  ["sushi", "Stiltegracht 3, Amsterdam", [["Nigiri", 8], ["Maki", 7], ["Omakase", 65]], "sushi", "roll"],
  ["steak", "Vuurplein 1, Amsterdam", [["Ribeye", 38], ["T-bone", 72], ["Fries", 5]], "steak", "fries"],
  ["soup", "Lepelstraat 40, Amsterdam", [["Soup", 6], ["Soup, large", 8], ["More soup", 4]], "soup", "soup"],
] as const).map(([slug, address, menu, ...pics]) => ({ ...examples.find((e) => e.slug === slug)!, address, menu, pictures: pics.map((p) => dish(p)) }));
page("/", home({ html: SOURCE.html, fixed: SOURCE.fixed, css: SOURCE.css, problem }, places));

// Every word of the films, for who can't hear or see them, and for the search: about fifteen seconds in each piece. A
// caption can be half a sentence, and a piece only ends where a sentence does.
const said = (captions: readonly (readonly unknown[])[]) => {
  const pieces: { at: number; text: string }[] = [];
  for (const [at, text] of captions as readonly [number, string][]) {
    const last = pieces.at(-1);
    if (last && (at - last.at < 15 || !/[.?!]$/.test(last.text))) last.text = `${last.text} ${text}`.trim();
    else if (text) pieces.push({ at, text });
  }
  return pieces;
};
const clock = (at: number) => `${Math.floor(at / 60)}:${String(Math.floor(at % 60)).padStart(2, "0")}`;
const films = [
  { ...FILMS.directory, said: said(DIRECTORY_CAPTIONS) },
  { ...FILMS.forms, said: said(FORMS_CAPTIONS) },
];
const filmsAbout = "What agent pages replace, and why it can happen now. Two short films, with everything that is said in them.";
page("/films", layout({
  title: "Films",
  description: filmsAbout,
  path: "/films",
  tab: "Learn",
  body: html`${head({ title: "Films", size: "page" })}
${films.map((f) => html`<section id="${f.slug}">${head({ title: f.name, text: f.about })}${player(f)}<div class="band said"><h3>What is said</h3>${terms(f.said.map((s) => [clock(s.at), s.text]))}</div></section>`)}`,
}));
entries.push({ path: "/films", title: "Films", where: "Learn", description: filmsAbout, text: films.map((f) => `${f.name}. ${f.about} ${f.said.map((s) => s.text).join(" ")}`).join(" ") });

page("/examples", layout({
  title: "Examples",
  description: "Sixteen made-up places with real agent pages. Open them, and see what an agent can design when it doesn’t get a template.",
  path: "/examples",
  tab: "Learn",
  body: html`${head({ title: "Examples", text: "Sixteen places that don’t exist, with pages that do. An agent designed them for our films, and every one passed the check of pagebyagent. They aren’t in the directory.", action: button("/learn", "What is an agent page?"), size: "page" })}
${cells(examples.map((e) => card({ level: "h2", href: `/examples/${e.slug}`, title: e.name, picture: { src: `/examples/${e.slug}.jpg`, alt: e.alt } })), "four", true)}`,
}));
entries.push({ path: "/examples", title: "Examples", where: "Learn", description: "Sixteen made-up places with real agent pages.", text: examples.map((e) => `${e.name} ${e.alt}`).join(" ") });
for (const e of examples) write(`/examples/${e.slug}.html`, examplePage(e));

// ---------- Pages from content/

for (const [folder, tab] of [["learn", "Learn"], ["build", "Build"], ["community", "Community"]] as const) {
  for (const file of readdirSync(`${root}content/${folder}`)) {
    const name = file.replace(/\.md$/, "");
    const p = own(`${folder}/${name}`);
    read(name === "index" ? `/${folder}` : `/${folder}/${name}`, tab, p.name, p.description, p.markdown);
  }
}
const privacy = own("privacy");
read("/privacy", undefined, privacy.name, privacy.description, privacy.markdown, { where: "This site" });

// ---------- The standard

const notes = readNotes(standard.requirements);
const count = (r: Requirement) => {
  const by = notes.get(r.id)!.check;
  const all = [r.tests.length && `${r.tests.length} test${r.tests.length > 1 ? "s" : ""}`, by && `${by.decision ? "decision model, then " : ""}${by.size} agent`].filter(Boolean).join(" + ");
  return all.charAt(0).toUpperCase() + all.slice(1);
};
const mustOf = (r: Requirement) => (r.must ? "must" : "should");
const rule = (r: Requirement, level: "h2" | "h3"): Row => ({
  id: r.id,
  key: html`<a href="${at(r.id)}" aria-label="${r.id}, ${r.title}">${r.id}</a>`,
  title: raw(inline(r.title)),
  note: count(r),
  body: raw(strict(numbers(toHtml(r.text), r.id))),
  marks: `${mustOf(r)}${r.tests.length ? " tested" : ""}`,
  level,
});

const abouts: Record<string, [name: string, description: string, lead: string]> = {
  page: ["The page", "What a page designed by an agent must be: P1 to P7 of the Agent Page Standard.", "What every agent page must be, whoever made it and wherever it is. A page follows the standard when it meets every MUST here."],
  host: ["The host", "What a site that publishes agent pages must do: H1 to H28 of the Agent Page Standard.", "The host is the site that checks, stores and serves the page. It follows the standard when it meets every MUST here and in the parts on talking and marks, and passes the tests."],
  agent: ["The agent", "How an agent must behave when it designs a page for a person: A1 to A7 of the Agent Page Standard.", "How an agent behaves when it designs a page for its person. An agent follows the standard when it meets every MUST here."],
  talk: ["How they talk", "The five operations between an agent and a site, and what every answer looks like: I1 to I3.", ""],
  marks: ["Marks and lists", "The tag on each page, the label for the words, the file for the site, and the list for directories: 7.1 to 7.4.", "How others can tell that a page is an agent page, who wrote its words, and which pages may be listed."],
};

for (const part of standard.parts) {
  const [name, description, lead] = abouts[part.name]!;
  let body = lead ? `<p class="lead">${lead}</p>` : "";
  let current: { name: string; rules: Row[] } | undefined;
  const close = () => {
    if (!current) return;
    body += html`<section>${current.name && h2(current.name)}${rows(current.rules, { big: true })}</section>`.value;
    current = undefined;
  };
  if (part.name === "host") {
    body += radios("Show", "show", [["show-all", "All"], ["show-must", "MUST"], ["show-should", "SHOULD"], ["show-tests", "With tests"]]).value;
  }
  for (const block of part.blocks) {
    if (block.kind === "group") {
      close();
      current = { name: block.name, rules: [] };
    } else if (block.kind === "text") {
      close();
      body += numbers(toHtml(block.text));
    } else if (part.name === "marks") {
      const r = block.requirement;
      body += `<h2 id="${r.id}"><a href="${at(r.id)}">${r.id}</a> ${inline(r.title)}</h2>${strict(numbers(toHtml(r.text), r.id))}`;
    } else {
      current ??= { name: "", rules: [] };
      current.rules.push(rule(block.requirement, current.name ? "h3" : "h2"));
    }
  }
  close();
  const markdown = [lead, ...part.blocks.map((b) => (b.kind === "text" ? b.text : b.kind === "group" ? `## ${b.name}` : `**${b.requirement.id}. ${b.requirement.title}.** ${b.requirement.text}`))].filter(Boolean).join("\n\n");
  read(`${V}/${part.name}`, "Standard", name, description, markdown, { html: body });
}

const EXPECT = { accept: "Accept", refuse: "Refuse", report: "Refuse or warn" } as const;
const NAMES: Record<string, string> = {
  "protected-missing": "The part is left out",
  "protected-display": "Hidden with display",
  "protected-opacity": "Made invisible",
  "protected-variable": "Hidden through a variable",
  "protected-clicks": "Can’t be clicked",
  "protected-hidden-element": "Inside a hidden element",
  "protected-closed-fold": "Inside a closed fold",
};
const readable = (id: string) => NAMES[id] ?? id.charAt(0).toUpperCase() + id.slice(1).replace(/-/g, " ").replace(/\b(css|svg|url|html|src)\b/gi, (w) => (w === "src" ? w : w.toUpperCase()));
const short = (text: string) => (text.length > 700 ? `${text.slice(0, 160)} … (${text.length.toLocaleString("en")} characters in all)` : text);
const VERDICT = { accept: "line", refuse: "solid", report: "solid" } as const;
const sample = (text: string, language: string) => code(short(text), { language, sample: true });
const say = (text: string) => raw(strict(numbers(toHtml(text))));
const exampleCards = (examples: readonly Example[]) =>
  cells(examples.map((e, i) => exampleCase(`example-${i + 1}`, raw(inline(e.title)), e.good ? label("Follows it", "line") : label("Breaks it", "solid"), e.pieces.map((p) => ("text" in p ? say(p.text) : sample(p.code, p.language))))), "two").value;
const testCards = (r: Requirement) =>
  cells(r.tests.map((c) => exampleCase(c.id, readable(c.id), label(EXPECT[c.expect], VERDICT[c.expect]), [say(notes.get(r.id)!.tests.get(c.id)!), sample(c.html, "html"), ...(c.css ? [sample(c.css, "css")] : [])])), "two").value;
const placeholder = "`{{contact}}` is where the site puts its protected part.";
const asks = (texts: string[]) => texts.some((t) => t.includes("{{contact"));

standard.requirements.forEach((r, i) => {
  const [before, after] = [standard.requirements[i - 1], standard.requirements[i + 1]];
  const name = `${r.id}. ${r.title.replace(/[`*]/g, "")}`;
  const note = notes.get(r.id)!;
  const situation = [note.situation, asks(note.examples.flatMap((e) => e.pieces.map((p) => ("code" in p ? p.code : "")))) ? placeholder : ""].filter(Boolean).join("\n\n");
  const tests = !r.tests.length ? "There is no test page for this. An agent checks it."
    : `${r.tests.length === 1 ? "There is one test page for this." : `There are ${r.tests.length} test pages for this.`}${asks(r.tests.map((c) => c.html)) ? ` ${placeholder}` : ""}`;
  const by = note.check;
  const who = by && (by.decision ? `**A decision model first.** What it doesn’t clearly pass goes to one ${by.size} agent.` : `**One ${by.size} agent.**`);
  const check = by ? `${who} Not the agent that did the work. [Which model that is, and what to ask](/build/tests#let-an-agent-check-the-rest).\n\n${by.text}` : "";
  const step = (to?: Requirement) => to && { href: at(to.id), text: `${to.id}. ${to.title.replace(/[`*]/g, "")}` };
  const related = note.related.map(([id, why]) => ({ ...standard.requirements.find((o) => o.id === id)!, why }));
  const section = (title: string, text: string) => (text ? h2(title).value + strict(numbers(toHtml(text), r.id)) : "");
  const body = [
    callout(raw(strict(numbers(toHtml(r.text), r.id)))).value,
    section("What it means", note.meaning),
    (situation ? section("Example", situation) : h2("Example").value) + exampleCards(note.examples),
    section("How to follow it", note.how),
    section("With pagebyagent", note.ours),
    section("Tests", tests),
    r.tests.length ? testCards(r) : "",
    section("How an agent checks it", check),
    related.length ? h2("Goes with").value + rows(related.map((o) => ({ key: o.id, title: raw(inline(o.title)), href: at(o.id), marks: mustOf(o), body: raw(inline(o.why)) })), { big: true }).value : "",
  ].join("\n");
  const fence = (language: string, text: string) => `\`\`\`${language}\n${short(text)}\n\`\`\``;
  const markdown = [
    r.text,
    "## What it means", note.meaning,
    "## Example", ...(situation ? [situation] : []), ...note.examples.flatMap((e) => [`### ${e.good ? "Follows it" : "Breaks it"}: ${e.title}`, ...e.pieces.map((p) => ("text" in p ? p.text : fence(p.language, p.code)))]),
    "## How to follow it", note.how,
    ...(note.ours ? ["## With pagebyagent", note.ours] : []),
    "## Tests", tests, ...r.tests.flatMap((c) => [`### ${readable(c.id)} (${EXPECT[c.expect].toLowerCase()})`, note.tests.get(c.id)!, fence("html", c.html), ...(c.css ? [fence("css", c.css)] : [])]),
    ...(check ? ["## How an agent checks it", check] : []),
    ...(related.length ? ["## Goes with", related.map((o) => `- [${o.id}. ${o.title}](${at(o.id)}): ${o.why}`).join("\n")] : []),
  ].join("\n\n");
  const first = toText(toHtml(r.text)).replace(/\s+/g, " ");
  read(at(r.id), "Standard", name, first.length > 155 ? `${first.slice(0, 152).replace(/\s+\S*$/, "")}…` : first, markdown, { html: body, here: `${V}/${r.part}`, steps: pager("Requirements", step(before), step(after)) });
});

/** The standard counts its sections; here each one is a page. */
const sections = (text: string) =>
  text.replace(/\bsections? \d(?:(?:, | and )\d)*/g, (all) => all.replace(/\d/g, (n) => {
    const part = ["page", "host", "agent", "talk", "marks"][Number(n) - 3];
    return part ? `<a href="${V}/${part}">${n}</a>` : n;
  }));
const V1 = "The Agent Page Standard 0.1 says what a page made by an agent, the site that publishes it, and the agent itself must do.";
const index = standard.parts.map((p) => {
  const ids = p.blocks.flatMap((b) => (b.kind === "requirement" ? [b.requirement.id] : []));
  const [name, about] = abouts[p.name]!;
  return { name, path: `${V}/${p.name}`, ids: [ids[0]!, ids.at(-1)!], about: `${about.split(":")[0]}.` };
});
/** The overview, with the parts as a table for who reads Markdown, and as a list of links on the page. */
const overview = (parts: string) => `${standard.overview}\n\n## All in one file\n\nThe whole standard as one Markdown file, for you or your agent: [whole.md](${V}/whole.md).`.replace("\n\n## Terms", `\n\n## The parts\n\n${parts}\n\n## Terms`);
read(V, "Standard", "Agent Page Standard", V1, overview(`| Part | About | Requirements |\n| --- | --- | --- |\n${index.map((p) => `| [${p.name}](${p.path}) | ${p.about} | ${p.ids.join(" to ")} |`).join("\n")}`), {
  html: sections(numbers(toHtml(overview("PARTS")))).replace("<p>PARTS</p>", () => rows(index.map((p) => ({ key: p.ids[0]![0]!, title: p.name, note: p.ids.join("–"), href: p.path, body: p.about })), { big: true }).value),
});
write(`${V}/whole.md`, forReaders(standard.whole, SITE));
for (const [name, text] of Object.entries(standard.files)) write(`${V}/${name}`, text);

{
  const byRule = standard.requirements.filter((r) => r.tests.length);
  const n = standard.tests.cases.length;
  const intro = `<!-- .lead -->\n${n} small pages that a site must accept or refuse. They are the same for every language.\n\n${standard.tests.about.map((a) => `- ${a.replace(/(\{\{[\w-]+\}\})/g, "`$1`").replace(/^(expect|absent)\b/, "`$1`").replace(/`expect` (accept): (.+) refuse: (.+) report: (.+)/, "`expect` is `accept`: $2 `refuse`: $3 `report`: $4")}`).join("\n")}\n\n<!-- .buttons -->\n[Get cases.json](${V}/cases.json "button first") [How to run them](/build/tests "button")`;
  const body = toHtml(intro) + byRule.map((r) => `<h2 id="${r.id}"><a href="${at(r.id)}">${r.id}</a> ${inline(r.title)}</h2>${testCards(r)}`).join("\n");
  const markdown = `${intro}\n\n| Test | Requirement | The site must |\n| --- | --- | --- |\n${byRule.flatMap((r) => r.tests.map((c) => `| ${c.id} | [${r.id}](${at(r.id)}) | ${EXPECT[c.expect].toLowerCase()} |`)).join("\n")}`;
  read(`${V}/tests`, "Standard", "Tests", `${n} test pages that a site must accept or refuse, for any programming language.`, markdown, { html: body });
}
{
  const markdown = `The answers of the tools, and the file that says a site has agent pages, as JSON Schema.\n\n## Manifest\n\nFor \`/.well-known/agent-pages.json\`, from [7.3](${at("7.3")}). As a file: [manifest.schema.json](${V}/manifest.schema.json).\n\n\`\`\`json manifest.schema.json\n${standard.files["manifest.schema.json"].trim()}\n\`\`\`\n\n## Result\n\nFor the answers of the tools, from [I1](${at("I1")}). As a file: [result.schema.json](${V}/result.schema.json).\n\n\`\`\`json result.schema.json\n${standard.files["result.schema.json"].trim()}\n\`\`\``;
  read(`${V}/schemas`, "Standard", "Schemas", "JSON Schemas for agent-pages.json and for the answers of the design tools.", markdown);
}
const without = (text: string) => text.replace(/^# .+\n+/, "");
read(`${V}/pagebyagent`, "Standard", "How pagebyagent does", "What the package pagebyagent covers of the Agent Page Standard 0.1, what a site still does itself, and what the check can’t see.", without(standard.report), { html: numbers(toHtml(without(standard.report))) });
read("/standard/versions", "Standard", "Versions", "What changed in each version of the Agent Page Standard, and what version 1.0 still needs.", standard.versions);
read("/standard/admin", "Standard", "Admin MCP Standard", "What an admin MCP server must do, and what an app must offer, so the person who runs an app can run it through their agent.", without(standard.admin), { html: toHtml(without(standard.admin)) });
read("/standard/running", "Standard", "Running a site with agent pages", "Which admin actions every site with agent pages must have, and how unclaimed pages, claims, house pages, reports and take-downs work.", without(standard.running), { html: toHtml(without(standard.running)) });

// ---------- For machines

for (const [path, where, description] of [["/directory", "Directory", "Websites where your agent can design your page."], ["/check", "Check", "Fill in an address and see what a site still has to do for the standard."]] as const)
  entries.push({ path, title: where === "Check" ? "Check a site or page" : "Directory", where, description, text: "" });

const listOf = (tab: Tab) => entries.filter((e) => e.where === tab && !/\/([A-Z]\d+|7\.\d)$/.test(e.path)).map((e) => `- [${e.title}](${SITE}${e.path}${/^\/(directory|check|examples|films)$/.test(e.path) ? "" : ".md"}): ${e.description}`).join("\n");
write("/llms.txt", `# madebyagent.page

> An agent page is a person's page on someone else's site (a profile, a shop, a listing) that their AI agent designed from scratch, instead of the site's template. This is the home of the Agent Page Standard, which says what such a page must be, what the site must check before it goes live, and how the agent must behave.

Are you designing a page for your person? Read ${SITE}/learn/agents.md first, then the guide of the site you design for. That guide decides what is allowed there.

Every page on this site is also Markdown: add .md to its address. A requirement has its own address, such as ${SITE}${at("H16")}.md. Search with ${SITE}/search?q=words.

## The standard

- [The whole standard in one file](${SITE}${V}/whole.md)
${listOf("Standard")}
- [Tests as data](${SITE}${V}/cases.json)
- [Schema of agent-pages.json](${SITE}${V}/manifest.schema.json)
- [Schema of the tools' answers](${SITE}${V}/result.schema.json)

## Learn

${listOf("Learn")}

## Build

${listOf("Build")}

## Directory and check

- [The directory as data](${SITE}/directory.json): every website in it, with its address and one line about it
- Check a site: ${SITE}/check/shops.example.md, with the site you mean in place of shops.example. It gives what to fix, with the requirement each point comes from.

## Community

${listOf("Community")}
`);
write("/robots.txt", `User-agent: *\nDisallow: /check/\nDisallow: /search\n\nSitemap: ${SITE}/sitemap.xml\nSitemap: ${SITE}/blog/sitemap.xml\n`);
write("/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...paths, "/directory", "/check"].map((p) => `<url><loc>${SITE}${p}</loc></url>`).join("\n")}\n</urlset>\n`);

// ---------- Files

cpSync(`${root}assets`, out, { recursive: true });
for (const file of ["style.css", "site.js", "theme.js"]) cpSync(`${root}src/${file}`, `${out}/${file}`);
mkdirSync(`${out}/fonts`);
for (const file of fontFiles) cpSync(`${root}../film/fonts/${file}`, `${out}/fonts/${file}`);
mkdirSync(`${out}/examples/img`);
for (const file of pictureFiles) cpSync(`${root}../film/directory/img/${file}`, `${out}/examples/img/${file}`);
cpSync(`${root}../film/fonts/LICENSES.txt`, `${out}/fonts/LICENSES.txt`);
const { HEADERS, EXAMPLE_POLICY } = await import("../src/headers.ts");
write("/_headers", `/*\n${Object.entries(HEADERS).map(([k, v]) => `  ${k}: ${v}`).join("\n")}\n/examples/*\n  ! content-security-policy\n  content-security-policy: ${EXAMPLE_POLICY}\n/*.md\n  content-type: text/markdown; charset=utf-8\n  access-control-allow-origin: *\n${V}/*.json\n  access-control-allow-origin: *\n/fonts/*\n  cache-control: public, max-age=31536000, immutable\n`);

mkdirSync(`${root}src/generated`, { recursive: true });
writeFileSync(`${root}src/generated/films.json`, JSON.stringify(Object.fromEntries(Object.keys(FILMS).map((f) => [`/films/${f}.mp4`, statSync(`${root}assets/films/${f}.mp4`).size]))));
writeFileSync(`${root}src/generated/search.json`, JSON.stringify(entries));

// ---------- Every menu item and every link must lead somewhere

const made = new Set(readdirSync(out, { recursive: true, encoding: "utf8" }).map((f) => `/${f}`));
// The Worker answers these, and statsfor.app's route on this site answers /_a/.
const live = [/^\/directory/, /^\/check/, /^\/search/, /^\/standard$/, /^\/blog(?:\/|$)/, /^\/_a\//];
const exists = (path: string) => path === "/" || made.has(`${path}.html`) || (made.has(path) && /\.\w+$/.test(path)) || live.some((l) => l.test(path));
for (const [name, path] of [...TABS, ...Object.values(MENUS).flatMap((groups) => groups!.flatMap(([, items]) => items))]) if (!exists(path)) throw new Error(`The menu item “${name}” leads nowhere: ${path}`);
const ids = new Map<string, Set<string>>();
const idsOf = (file: string) => ids.get(file) ?? ids.set(file, new Set([...readFileSync(out + file, "utf8").matchAll(/ id="([^"]+)"/g)].map((m) => m[1]!))).get(file)!;
const dead: string[] = [];
for (const file of made) {
  if (!file.endsWith(".html")) continue;
  for (const [, href] of readFileSync(out + file, "utf8").matchAll(/ (?:href|src)="([^"]*)"/g)) {
    if (/^(https:|data:)/.test(href!)) continue;
    const [path, hash] = href!.split("#") as [string, string?];
    const target = path ? path.split("?")[0]! : file.replace(/\.html$/, "").replace(/^\/index$/, "/");
    if (!exists(target)) dead.push(`${file}: ${href}`);
    else if (hash && made.has(`${fileOf(target)}.html`) && !idsOf(`${fileOf(target)}.html`).has(hash)) dead.push(`${file}: ${href}`);
  }
}
if (dead.length) throw new Error(`Links that lead nowhere:\n${[...new Set(dead)].join("\n")}`);
console.log(`${paths.length} pages, ${examples.length} examples, ${entries.length} in the search.`);
