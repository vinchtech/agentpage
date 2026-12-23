import { canJoin, EXAMPLES, type Finding, type Result } from "../check.ts";
import { html, raw, type Html } from "../html.ts";
import { button, layout, requirement, title } from "../layout.ts";
import { SITE } from "../menu.ts";

const LABEL: Record<Finding["kind"], string> = { fix: "Fix this", note: "Good to know", ok: "Fine" };
const NUMBER = ["Nothing", "One thing", "Two things", "Three things", "Four things", "Five things", "Six things", "Seven things", "Eight things", "Nine things"];
const summary = (r: Result) => {
  const n = r.findings.filter((f) => f.kind === "fix").length;
  return `${NUMBER[n] ?? `${n} things`} to fix`;
};
const pathOf = (r: Result) => (r.kind === "site" ? `/check/${r.host}` : `/check?address=${encodeURIComponent(r.address)}`);

const row = (f: Finding) => html`<div class="result-row ${f.kind}"><div class="kind">${LABEL[f.kind]}</div><div class="what"><h3>${f.title}</h3>${f.text && html`<p>${f.text}</p>`}</div><a href="${requirement(f.id)}" aria-label="${f.id} in the standard">${f.id}</a></div>`;

const form = (value: string) => html`<form class="address" action="/check"><label for="address">Address</label><input id="address" name="address" value="${value}" inputmode="url" autocapitalize="none" autocomplete="url" spellcheck="false" required maxlength="2000" placeholder="shops.example"><button>Check</button></form>`;
const beyond = html`<section class="beside"><div><h2>What we can’t see from here</h2><p>Whether your site refuses bad pages can only be tested where the check runs. There are 62 test pages for that, for any language.</p></div>${button("/build/tests", "Run the tests")}</section>`;
const shell = (name: string, address: string, middle: Html, path: string, hidden: boolean) =>
  layout({ title: name, description: "Fill in the address of a site or page, and see what it still has to do for the Agent Page Standard.", path, tab: "Check", hidden, body: html`${title("Check a site or page")}
<main id="main" class="check">${form(address)}${middle}${beyond}</main>` });

export const checkForm = (address = "", problem = ""): string =>
  shell("Check a site or page", address, html`${problem ? html`<p role="alert"><strong>${problem}</strong></p>` : html`<p>Fill in your site, such as shops.example, or one page of it. We open it as any visitor would.</p>`}
<nav class="choose" aria-label="Examples of a result">${Object.values(EXAMPLES).map((e, i) => html`<a href="/check/${e.host}">${["Example: a site with problems", "Example: a site that passes"][i]!}</a>`)}</nav>`, "/check", !!problem || !!address);

export function checkResult(r: Result, status?: string): string {
  const join = canJoin(r);
  const listed = { waiting: "This site is waiting for a person to look at it.", listed: "This site is in the directory.", refused: "This site isn’t in the directory." }[status ?? ""];
  return shell(`${summary(r)}: ${r.kind === "site" ? r.host : r.address}`, r.kind === "site" ? r.host : r.address, html`${r.example && html`<p>This site is made up. It shows what a result looks like.</p>`}
<section class="results"><div class="head"><div><h2>${summary(r)}</h2><p>${r.kind === "site" ? r.host : r.address}</p></div><div class="buttons">${r.example ? "" : join && !status ? html`<form method="post" action="/directory/add"><input type="hidden" name="site" value="${r.host}"><button class="button first">Add to the directory</button></form>` : ""}<a class="button" data-instead href="${pathOf(r).replace(/^\/check\?/, "/check.md?")}${r.kind === "site" && ".md"}">For your agent</a><button class="button" type="button" data-copy="#for-agent" hidden>Copy for your agent</button></div></div>
${r.findings.map(row)}</section>
${listed && html`<p>${listed}</p>`}
<pre id="for-agent" hidden>${checkText(r)}</pre>
${r.kind === "page" && html`<p class="buttons">${button(`/check/${r.host}`, `Check all of ${r.host}`)}</p>`}`, pathOf(r), true);
}

/** The same result as text, for an agent that is going to fix it. */
export function checkText(r: Result): string {
  const part = (kind: Finding["kind"], name: string) => {
    const found = r.findings.filter((f) => f.kind === kind);
    return found.length ? `\n## ${name}\n\n${found.map((f) => `- ${f.title}. ${f.text}${f.text ? " " : ""}(${f.id}: ${SITE}${requirement(f.id)}.md)`).join("\n")}\n` : "";
  };
  return `# ${summary(r)}: ${r.kind === "site" ? r.host : r.address}\n\nChecked from outside against the Agent Page Standard 0.1. Whether the site refuses bad pages can only be tested on the site itself: ${SITE}/build/tests.md\n${r.example ? "\nThis site is made up. It shows what a result looks like.\n" : ""}${part("fix", "Fix this")}${part("note", "Good to know")}${part("ok", "Fine")}`;
}

export const added = (host: string, status: string): string =>
  layout({
    title: status === "waiting" ? "Thanks, we’ll look at it" : status === "listed" ? "It’s in the directory" : "This site can’t be added",
    description: "Adding a site to the directory.",
    path: "/directory/add",
    tab: "Directory",
    hidden: true,
    body: html`${title(status === "waiting" ? "Thanks, we’ll look at it" : status === "listed" ? "It’s in the directory" : "This site can’t be added")}
<main id="main" class="check"><p>${status === "waiting" ? `${host} passed the check. A person looks at every new site before its pages show, because the pictures here are seen by everyone. After that, the pages on its list appear by themselves.` : status === "listed" ? `${host} is already in the directory. New pages on its list appear by themselves, usually within a day.` : `We looked at ${host} and decided not to list it. Think that’s wrong? Tell us on GitHub.`}</p><p class="buttons">${button("/directory", "Open the directory", true)}${raw(status === "refused" ? ' <a class="button" href="https://github.com/vinchtech/agentpage/issues">Open an issue</a>' : "")}</p></main>`,
  });
