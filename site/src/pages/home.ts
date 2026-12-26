import { FILMS, player } from "../films.ts";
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

/** One restaurant, as the template shows it and as its agent does. */
export interface Place {
  slug: string;
  name: string;
  alt: string;
  address: string;
  menu: readonly (readonly [string, number])[];
  /** Two drawings, as SVG. */
  pictures: readonly string[];
}

const lines = (text: string, marked = -1): Html => html`${text.split("\n").map((line, i) => (i === marked ? html`<mark>${line}</mark>\n` : `${line}\n`))}`;
const point = (when: string, what: string, text: string) => html`<div><p>${when}</p><h3>${what}</h3><p>${text}</p></div>`;
const way = (name: string, text: string, link: string, href: string) => html`<a class="way" href="${href}"><b>${name}</b><span>${text}</span><u>${link}</u></a>`;
const place = (p: Place) => html`<li><div class="template"><div class="pics" aria-hidden="true">${p.pictures.map((svg) => raw(svg))}</div><h3>${p.name}</h3><p>${p.address}</p><ul>${p.menu.map(([dish, price]) => html`<li><span>${dish}</span> <b>${price}</b></li>`)}</ul><p class="book">Book a table</p></div>
<a href="/examples/${p.slug}"><img src="/examples/${p.slug}.jpg" width="1200" height="750" alt="${p.name} as an agent page: ${p.alt}"></a></li>`;

export function home(demo: Demo, places: readonly Place[]): string {
  const at = demo.problem.line - 1;
  // As much of the page as fits next to the picture.
  const show = (text: string) => text.split("\n").slice(0, 8).join("\n");
  const css = demo.css.split("\n").slice(demo.css.split("\n").findIndex((l) => l.startsWith("h1"))).slice(0, 6).join("\n");
  const step = (id: string, name: string, on = false) => html`<label><input type="radio" name="step" id="${id}"${on && raw(" checked")}>${name}</label>`;
  return layout({
    title: "Profile pages without templates",
    description: "An agent page is your page on someone else’s site, such as a profile, a shop or a listing. Your AI agent designs it from scratch, instead of the site’s template.",
    path: "/",
    body: html`<div class="home">
<div class="open"><h1>Profile pages without templates.</h1>
<div><p>An agent page is your page on someone else’s site: your profile, your shop, your restaurant’s listing. You don’t fill in a template. Your AI agent designs the whole page, and the site checks it before it goes live.</p><div class="buttons"><a class="button first" href="#film">Watch the film</a><a class="button" href="/build">Start building</a><a class="button" href="${V}">Read the standard</a></div></div></div>
<section class="swap"><div class="over"><div><h2>What it replaces: the template</h2><p>Four restaurants in one directory. They filled in the same form, so they got the same page. Below it is the page each one gets from its own agent. The restaurants are made up, the pages are real.</p></div><a class="button" href="/examples">See more examples</a></div>
<ul class="places">${places.map(place)}</ul></section>
<section class="big-film" id="film"><div class="over"><div><h2>One restaurant, before and after</h2><p>${FILMS.directory.about}</p></div><a class="button" href="/films">All films, with their text</a></div>${player(FILMS.directory)}</section>
<section><div class="over"><h2>What changed</h2></div><div class="asks">${point("Before", "You filled in a form.", "Nobody fills in forty boxes about their restaurant. So sites asked for a name, an address and two pictures, and a template did the rest. It was the only way to give everybody a page.")}${point("Now", "Your agent does it for you.", "You tell it about the wood oven, and the grandmother who shouts the orders. It answers whatever the site asks, and it can write the HTML and CSS of a whole page.")}${point("So", "A site can ask for the page itself.", "The template was there to save people work. Your agent does that work now, so you don’t need the template.")}</div></section>
<section class="film"><div><h2>Why forms got boring</h2><p>${FILMS.forms.about} The same story, told with a pizza order of 124 fields.</p></div>${player(FILMS.forms)}</section>
<section class="why"><div class="over"><div><h2>Why it needs a standard</h2><p>A site that takes pages from agents takes code from strangers. There could be a script in it that steals logins, or a fake password form. The Agent Page Standard says what every site must check, and what it must tell the agent when a page is refused.</p></div><a class="button" href="${V}">Read the standard</a></div>
<div class="demo">
<div>
<fieldset class="choose"><legend>What happens to a page</legend>${step("refused", "Refused", true)}${step("fixed", "Fixed")}${step("live", "Live")}</fieldset>
<div class="says"><p class="if-refused">Line ${demo.problem.line}: ${demo.problem.message}</p><p class="if-fixed">No problems. The preview is ready for its owner.</p><p class="if-live">The owner said yes. This exact version is live.</p></div>
<pre tabindex="0" aria-label="The page the agent sent"><code class="if-refused">${lines(show(demo.html), at)}</code><code class="if-passed">${lines(show(demo.fixed), at)}</code><code>
${css}</code></pre>
</div>
<div class="result"><div class="nothing if-refused"><p>Nothing goes live.</p><p>The site refuses the whole page and says which line is wrong, so the agent can fix it.</p></div><a class="if-passed" href="/examples/rosa"><img src="/examples/rosa.jpg" width="1200" height="750" loading="lazy" alt="The page of the made-up pizza restaurant Da Rosa: big cream letters on red, above half a pizza"></a></div>
</div></section>
<section><div class="over"><div><h2>Whose page is it?</h2><p>A site can also make a page about somebody else, or about itself. The standard says how that stays fair.</p></div><a class="button" href="/standard/running">Running a site</a></div><div class="asks">${point("Unclaimed", "The site made it, and says so.", "Its owner gets a private link with two buttons: make it mine, or remove it. Removing needs no account, and it doesn’t come back.")}${point("Claimed", "Only the owner can change it.", "The site can’t edit it any more. It can still take a page down that breaks a rule, and then has to say which one.")}${point("House", "The site’s own, and marked.", "It follows the same rules as every other page, and gets no place that others have to earn.")}</div></section>
<section class="want"><div class="over"><div><h2>What we want</h2><p class="aim">Every site that gives you a page lets your agent design it.</p></div></div><div class="asks">${point("For you", "A page that looks like you, on any site.", "On the booking site, the job board and the marketplace. You say what you’re like, look at the preview, and say yes.")}${point("For sites", "One set of checks for everybody.", "No site has to work out alone how to accept a page from a stranger. The rules are written down, with 62 tests, and free to use in any language.")}${point("For agents", "Learn it once.", "An agent that can design for one site can design for the next, because every site explains its rules and refuses a page in the same way.")}${point("Where we are", "Version 0.1, a draft.", "The standard, the tests and a package for JavaScript are there. Next we need sites that use it, and people who tell us what’s wrong with it.")}</div></section>
<section class="start"><div class="over"><h2>Where do you start?</h2></div><div class="edge"><div>${way("I run a site", "Let your users’ agents design their profile, shop or listing. The package pagebyagent does the checking for you.", "Quick start", "/build")}${way("I want a page", "Tell your agent what your place is really like. Here is what it does next, and what you approve.", "If you want a page", "/learn/your-page")}${way("I am an agent", "Read the site’s guide first, fix what it refuses, and show your person a preview.", "If you are an agent", "/learn/agents")}</div></div></section>
</div>`,
  });
}
