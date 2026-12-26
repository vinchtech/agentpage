import { canJoin, EXAMPLES, type Finding, type Result } from "../check.ts";
import { button, head, label, rows } from "../components.ts";
import { html, type Html } from "../html.ts";
import { layout, requirement } from "../layout.ts";
import { REPO, SITE } from "../menu.ts";

const LABEL: Record<Finding["kind"], Html> = { fix: label("Fix this", "solid"), note: label("Good to know", "line"), ok: label("Fine", "plain") };
const NUMBER = ["Nothing", "One thing", "Two things", "Three things", "Four things", "Five things", "Six things", "Seven things", "Eight things", "Nine things"];
const summary = (r: Result) => {
  const n = r.findings.filter((f) => f.kind === "fix").length;
  return `${NUMBER[n] ?? `${n} things`} to fix`;
};
const pathOf = (r: Result) => (r.kind === "site" ? `/check/${r.host}` : `/check?address=${encodeURIComponent(r.address)}`);

const row = (f: Finding) => ({ key: LABEL[f.kind], title: f.title, note: html`<a href="${requirement(f.id)}" aria-label="${f.id} in the standard">${f.id}</a>`, body: f.text });

const form = (value: string, problem: string) => html`<form class="address" action="/check"><label for="address">Address</label><p id="address-hint">Your site, such as shops.example, or one page of it. We open it as any visitor would.</p>${problem && html`<p class="wrong" id="address-wrong" role="alert">${problem}</p>`}<div><input id="address" name="address" value="${value}" inputmode="url" autocapitalize="none" autocomplete="url" spellcheck="false" required maxlength="2000" aria-describedby="address-hint${problem && " address-wrong"}"${problem && html` aria-invalid="true"`}><button class="button first">Check</button></div></form>`;
const beyond = head({ title: "What we can’t see from here", text: "Whether your site refuses bad pages can only be tested where the check runs. There are 62 test pages for that, for any language.", action: button("/build/tests", "Run the tests") });
const shell = (name: string, address: string, problem: string, middle: Html, path: string, hidden: boolean) =>
  layout({ title: name, description: "Fill in the address of a site or page, and see what it still has to do for the Agent Page Standard.", path, tab: "Check", hidden, body: html`${head({ title: "Check a site or page", size: "page" })}
<div class="sheet">${form(address, problem)}${middle}${beyond}</div>` });

export const checkForm = (address = "", problem = ""): string => {
  const [wrong, right] = Object.values(EXAMPLES);
  return shell("Check a site or page", address, problem, html`<p>See what a result looks like for <a href="/check/${wrong!.host}">a site with problems</a> and for <a href="/check/${right!.host}">a site that passes</a>. Both are made up.</p>`, "/check", !!problem || !!address);
};

export function checkResult(r: Result, status?: string): string {
  const join = canJoin(r);
  const listed = { waiting: "This site is waiting for a person to look at it.", listed: "This site is in the directory.", refused: "This site isn’t in the directory." }[status ?? ""];
  const address = r.kind === "site" ? r.host : r.address;
  const add = !r.example && join && !status && html`<form method="post" action="/directory/add"><input type="hidden" name="site" value="${r.host}"><button class="button first">Add to the directory</button></form>`;
  const copy = html`<a class="button" data-instead href="${pathOf(r).replace(/^\/check\?/, "/check.md?")}${r.kind === "site" && ".md"}">For your agent</a><button class="button" type="button" data-copy="#for-agent" hidden>Copy for your agent</button>`;
  return shell(`${summary(r)}: ${address}`, address, "", html`<section>${head({ title: summary(r), text: r.example ? `${address} is made up. It shows what a result looks like.` : [address, listed].filter(Boolean).join(". "), action: html`${add}${copy}` })}
${rows(r.findings.map(row), "long")}</section>
<pre id="for-agent" hidden>${checkText(r)}</pre>
${r.kind === "page" && html`<div class="buttons">${button(`/check/${r.host}`, `Check all of ${r.host}`)}</div>`}`, pathOf(r), true);
}

/** The same result as text, for an agent that is going to fix it. */
export function checkText(r: Result): string {
  const part = (kind: Finding["kind"], name: string) => {
    const found = r.findings.filter((f) => f.kind === kind);
    return found.length ? `\n## ${name}\n\n${found.map((f) => `- ${f.title}. ${f.text}${f.text ? " " : ""}(${f.id}: ${SITE}${requirement(f.id)}.md)`).join("\n")}\n` : "";
  };
  return `# ${summary(r)}: ${r.kind === "site" ? r.host : r.address}\n\nChecked from outside against the Agent Page Standard 0.1. Whether the site refuses bad pages can only be tested on the site itself: ${SITE}/build/tests.md\n${r.example ? "\nThis site is made up. It shows what a result looks like.\n" : ""}${part("fix", "Fix this")}${part("note", "Good to know")}${part("ok", "Fine")}`;
}

export const added = (host: string, status: string): string => {
  const name = status === "waiting" ? "Thanks, we’ll look at it" : status === "listed" ? "It’s in the directory" : "This site can’t be added";
  return layout({
    title: name,
    description: "Adding a site to the directory.",
    path: "/directory/add",
    tab: "Directory",
    hidden: true,
    body: html`${head({ title: name, size: "page" })}
<div class="sheet"><p>${status === "waiting" ? `${host} passed the check. A person looks at every new site before its pages show, because the pictures here are seen by everyone. After that, the pages on its list appear by themselves.` : status === "listed" ? `${host} is already in the directory. New pages on its list appear by themselves, usually within a day.` : `We looked at ${host} and decided not to list it. Think that’s wrong? Tell us on GitHub.`}</p><div class="buttons">${button("/directory", "Open the directory", true)}${status === "refused" && button(`${REPO}/issues`, "Open an issue")}</div></div>`,
  });
};
