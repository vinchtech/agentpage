import { button, card, cells, code, empty, head, label, picture, radios, rows } from "../components.ts";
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

const place = (p: Place) => html`<div class="place"><div class="template"><div class="pics" aria-hidden="true">${p.pictures.map((svg) => raw(svg))}</div><h3>${p.name}</h3><p>${p.address}</p><ul>${p.menu.map(([dish, price]) => html`<li><span>${dish}</span> <b>${price}</b></li>`)}</ul><p class="book">Book a table</p></div>
<a href="/examples/${p.slug}">${picture({ src: `/examples/${p.slug}.jpg`, alt: `${p.name} as an agent page: ${p.alt}` })}</a></div>`;
const points = (...items: [key: string, title: string, body: string][]) => rows(items.map(([key, title, body]) => ({ key, title, body })), "wide", { edge: true });

export function home(demo: Demo, places: readonly Place[]): string {
  const wrong = demo.problem.line - 1;
  // As much of the page as fits next to the picture: its first element, and the styles of its title.
  const first = (text: string) => text.slice(0, text.indexOf("</header>") + "</header>".length);
  const css = /^h1 \{[^}]*\}/m.exec(demo.css)![0];
  const says = (when: string, name: Html, text: string) => html`<p class="says if-${when}">${name}<b>${text}</b></p>`;
  return layout({
    title: "Profile pages without templates",
    description: "An agent page is your page on someone else’s site, such as a profile, a shop or a listing. Your AI agent designs it from scratch, instead of the site’s template.",
    path: "/",
    body: html`${head({ title: "Profile pages without templates.", text: "An agent page is your page on someone else’s site: your profile, your shop, your restaurant’s listing. You don’t fill in a template. Your AI agent designs the whole page, and the site checks it before it goes live.", action: html`<a class="button first" href="#film">Watch the film</a>${button("/build", "Start building")}${button(V, "Read the standard")}`, size: "home" })}
<section>${head({ title: "What it replaces: the template", text: "Four restaurants in one directory. They filled in the same form, so they got the same page. Below it is the page each one gets from its own agent. The restaurants are made up, the pages are real.", action: button("/examples", "See more examples") })}
${cells(places.map(place), "four", true)}</section>
<section id="film">${head({ title: "One restaurant, before and after", text: FILMS.directory.about, action: button("/films", "All films, with their text") })}${player(FILMS.directory)}</section>
<section>${head({ title: "What changed" })}${points(
      ["Before", "You filled in a form.", "Nobody fills in forty boxes about their restaurant. So sites asked for a name, an address and two pictures, and a template did the rest. It was the only way to give everybody a page."],
      ["Now", "Your agent does it for you.", "You tell it about the wood oven, and the grandmother who shouts the orders. It answers whatever the site asks, and it can write the HTML and CSS of a whole page."],
      ["So", "A site can ask for the page itself.", "The template was there to save people work. Your agent does that work now, so you don’t need the template."],
    )}</section>
<section class="split">${head({ title: "Why forms got boring", text: `${FILMS.forms.about} The same story, told with a pizza order of 124 fields.` })}${player(FILMS.forms)}</section>
<section>${head({ title: "Why it needs a standard", text: "A site that takes pages from agents takes code from strangers. There could be a script in it that steals logins, or a fake password form. The Agent Page Standard says what every site must check, and what it must tell the agent when a page is refused.", action: button(V, "Read the standard") })}
<div class="split demo">
<div>${radios("What happens to a page", "step", [["refused", "Refused"], ["fixed", "Fixed"], ["live", "Live"]], true)}
${says("refused", label(`Line ${demo.problem.line}`, "solid"), demo.problem.message)}${says("fixed", label("No problems", "line"), "The preview is ready for its owner.")}${says("live", label("Live", "line"), "The owner said yes. This exact version is live.")}
<div class="if-refused">${code(first(demo.html), { name: "page.html", language: "html", sample: true, wrong })}</div><div class="if-passed">${code(first(demo.fixed), { name: "page.html", language: "html", sample: true })}</div>${code(css, { name: "page.css", language: "css", sample: true })}</div>
<div class="result"><div class="if-refused">${empty("Nothing goes live.", "The site refuses the whole page and says which line is wrong, so the agent can fix it.")}</div><a class="if-passed" href="/examples/rosa">${picture({ src: "/examples/rosa.jpg", alt: "The page of the made-up pizza restaurant Da Rosa: big cream letters on red, above half a pizza" })}</a></div>
</div></section>
<section>${head({ title: "Whose page is it?", text: "A site can also make a page about somebody else, or about itself. The standard says how that stays fair.", action: button("/standard/running", "Running a site") })}${points(
      ["Unclaimed", "The site made it, and says so.", "Its owner gets a private link with two buttons: make it mine, or remove it. Removing needs no account, and it doesn’t come back."],
      ["Claimed", "Only the owner can change it.", "The site can’t edit it any more. It can still take a page down that breaks a rule, and then has to say which one."],
      ["House", "The site’s own, and marked.", "It follows the same rules as every other page, and gets no place that others have to earn."],
    )}</section>
<section>${head({ title: "What we want", text: "Every site that gives you a page lets your agent design it." })}${points(
      ["For you", "A page that looks like you, on any site.", "On the booking site, the job board and the marketplace. You say what you’re like, look at the preview, and say yes."],
      ["For sites", "One set of checks for everybody.", "No site has to work out alone how to accept a page from a stranger. The rules are written down, with 62 tests, and free to use in any language."],
      ["For agents", "Learn it once.", "An agent that can design for one site can design for the next, because every site explains its rules and refuses a page in the same way."],
      ["Where we are", "Version 0.1, a draft.", "The standard, the tests and a package for JavaScript are there. Next we need sites that use it, and people who tell us what’s wrong with it."],
    )}</section>
<section>${head({ title: "Where do you start?" })}${cells([
      card({ href: "/build", title: "I run a site", text: "Let your users’ agents design their profile, shop or listing. The package pagebyagent does the checking for you.", go: "Quick start" }),
      card({ href: "/learn/your-page", title: "I want a page", text: "Tell your agent what your place is really like. Here is what it does next, and what you approve.", go: "If you want a page" }),
      card({ href: "/learn/agents", title: "I am an agent", text: "Read the site’s guide first, fix what it refuses, and show your person a preview.", go: "If you are an agent" }),
    ], "three", true)}</section>`,
  });
}
