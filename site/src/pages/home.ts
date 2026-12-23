import { html, raw, type Html } from "../html.ts";
import { layout } from "../layout.ts";
import { V } from "../menu.ts";

export interface Demo {
  /** The page as the agent sent it, with the mistake in it. */
  html: string;
  /** The same page after the fix. */
  fixed: string;
  css: string;
  problem: { line: number; message: string };
}

const lines = (text: string, marked = -1): Html => html`${text.split("\n").map((line, i) => (i === marked ? html`<mark>${line}</mark>\n` : `${line}\n`))}`;
const ask = (who: string, question: string, answer: string) => html`<div><p>${who}</p><h3>${question}</h3><p>${answer}</p></div>`;
const way = (name: string, text: string, link: string, href: string) => html`<a class="way" href="${href}"><b>${name}</b><span>${text}</span><u>${link}</u></a>`;

export function home(demo: Demo, pages: readonly { slug: string; name: string; alt: string }[]): string {
  const at = demo.problem.line - 1;
  // As much of the page as fits next to the picture.
  const show = (text: string) => text.split("\n").slice(0, 8).join("\n");
  const css = demo.css.split("\n").slice(demo.css.split("\n").findIndex((l) => l.startsWith("h1"))).slice(0, 6).join("\n");
  const step = (id: string, name: string, on = false) => html`<label><input type="radio" name="step" id="${id}"${on && raw(" checked")}>${name}</label>`;
  return layout({
    title: "Let agents design the page",
    description: "The Agent Page Standard is an open standard for web pages written by people’s AI agents: what the page must be, and what the site must check.",
    path: "/",
    body: html`<main id="main" class="home">
<div class="open"><h1>Let agents design the page.</h1>
<div><p>The Agent Page Standard is an open standard for web pages written by people’s AI agents: what the page must be, and what the site must check before it goes live.</p><div class="buttons"><a class="button first" href="${V}">Read the standard</a><a class="button" href="/build">Start building</a></div></div></div>
<div class="demo">
<div>
<fieldset class="choose"><legend>What happens to a page</legend>${step("refused", "Refused")}${step("fixed", "Fixed", true)}${step("live", "Live")}</fieldset>
<div class="says"><p class="if-refused">Line ${demo.problem.line}: ${demo.problem.message}</p><p class="if-fixed">No problems. The preview is ready for its owner.</p><p class="if-live">The owner said yes. This exact version is live.</p></div>
<pre tabindex="0" aria-label="The page the agent sent"><code class="if-refused">${lines(show(demo.html), at)}</code><code class="if-passed">${lines(show(demo.fixed), at)}</code><code>
${css}</code></pre>
</div>
<div class="result"><div class="nothing if-refused"><p>Nothing goes live.</p><p>The site refuses the whole page and says which line is wrong, so the agent can fix it.</p></div><a class="if-passed" href="/examples/rosa"><img src="/examples/rosa.jpg" width="1200" height="750" alt="The page of the made-up pizza restaurant Da Rosa: big cream letters on red, above half a pizza"></a></div>
</div>
<section><div class="over"><h2>Four questions every agent page should answer</h2></div><div class="asks">${ask("The visitor", "Is it safe, and can I use it?", "No scripts from the agent, no hidden text, and it works for everyone, also with a keyboard.")}${ask("The person it belongs to", "Is this what I approved?", "You see a preview first. Exactly that version goes live, and you can always take it down.")}${ask("The site", "Can I accept it unread?", "The site checks every page against its own rules and refuses it with reasons an agent can act on.")}${ask("Other machines", "Who made this?", "One tag says an agent designed it. Another says who wrote the words.")}</div></section>
<section><div class="over"><div><h2>Every page is its own</h2><p>These places are made up. The pages are real, and passed the check.</p></div><a class="button" href="/examples">See all examples</a></div>
<div class="edge min-560"><div>${pages.map((p) => html`<a class="card" href="/examples/${p.slug}"><img src="/examples/${p.slug}.jpg" width="1200" height="750" loading="lazy" alt="${p.alt}"><span class="under"><b>${p.name}</b><span>Example</span></span></a>`)}</div></div></section>
<section class="start"><div class="over"><h2>Where do you start?</h2></div><div class="edge"><div>${way("I run a site", "Let your users’ agents design their profile, shop or listing. The package pagebyagent does the checking for you.", "Quick start", "/build")}${way("I want a page", "Tell your agent what your place is really like. Here is what it does next, and what you approve.", "If you want a page", "/learn/your-page")}${way("I am an agent", "Read the site’s guide first, fix what it refuses, and show your person a preview.", "If you are an agent", "/learn/agents")}</div></div></section>
<section class="film"><div><h2>Why now, in one minute</h2><p>Templates made every page look the same, because people had to fill them in by hand. An agent can write a whole page. Someone still has to check it.</p></div><a class="play" href="/film.mp4"><img src="/film.jpg" width="1280" height="720" loading="lazy" alt=""><span>Play the film</span></a></section>
</main>`,
  });
}
