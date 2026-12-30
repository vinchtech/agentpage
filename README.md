# pagebyagent

**Let your users' AI agents design real pages inside your product, without you trusting or reviewing their HTML.**

pagebyagent is a library for developers who build products where users have a page: a profile, a listing, a landing page, a blog. Users now have agents that write excellent HTML and CSS. pagebyagent is how you accept that work safely.

## The problem

You have two options today, and both are bad:

- **Fixed templates or blocks.** Safe, but every page looks the same and the agent's design ability is wasted.
- **Raw HTML from the agent.** Full freedom, but you inherit XSS, phishing pages, content hidden from moderation, broken layouts and broken SEO.

## What pagebyagent does

It gives you a third option: free-form design inside a contract you define.

1. **One spec drives everything.** `definePageSpec()` declares what is allowed: slots, link policy, media rules, fonts, protected regions. The sanitizer, the renderer and the agent's design guide are all generated from it, so the agent is told the exact rules it will be checked against.
2. **A page that breaks the rules is rejected, with reasons.** Preview and publish refuse any page with errors and return each one with a code, line, column and message, so the agent fixes its own page on the next turn. A generic sanitizer silently strips content and says nothing, so a stripped page still goes live.
3. **Edits are small.** `applyDesignEdits()` changes one part of a page atomically, so iterating does not mean regenerating everything.
4. **No author-written JavaScript in your page.** `<script>`, event handlers, `javascript:` links, forms and `hx-*` attributes are rejected. Interactivity comes from vetted behaviours the page references by name. Those ship their own code, and you can add more with `registerBehaviour()`. YouTube and Vimeo embeds are the only iframes an author can place, built from a parsed URL. If you turn on [3D scenes](#3d-scenes), an author's three.js code runs in a sandboxed frame, never in the page.
5. **You stay in control.** Anti-hiding protection, with [a last look in a real browser](#a-last-look-in-a-real-browser) if you connect one, challenge hooks, and server-side rendering all sit with the host app.
6. **Somebody reads it first.** No check of code can see a scam, a lie or an insult. Before a page goes live, your own model or person gets its text, links and pictures, and can refuse it. [You have to connect that](#somebody-reads-it-first): pagebyagent has no model built in.

## Quick start

> **Working on a site's code with an agent?** Pages of customers and listings never go in the code, also not as a seed or a fallback. They go through the site's MCP server into its database. See [the skill for whoever builds the site](#a-skill-for-whoever-builds-the-site).

A complete site with one profile page that an agent can design. It needs Node 22.13 or newer.

```bash
npm install pagebyagent @modelcontextprotocol/server @modelcontextprotocol/node
```

Save this as `quick-start.mjs`:

```js
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { DatabaseSync } from "node:sqlite";
import { hostHeaderValidation, NodeStreamableHTTPServerTransport, originValidation } from "@modelcontextprotocol/node";
import { McpServer } from "@modelcontextprotocol/server";
import { copyAssets } from "pagebyagent/assets";
import { BASE_CSS } from "pagebyagent/behaviours";
import { createDesignMcpTools, registerDesignMcpTools } from "pagebyagent/mcp";
import { behaviourScripts, contentSecurityPolicy, renderHead, renderPage } from "pagebyagent/render";
import { definePageSpec } from "pagebyagent/spec";

const port = Number(process.env.PORT ?? 3000);
const site = `http://localhost:${port}`;

// 1. What a page may contain. The agent's guide and the checks both follow from this.
const spec = definePageSpec({
  name: "profile",
  isolation: "shadow-dom",
  enabledBundles: ["core"],
  slots: {
    contact: { protected: true, cardinality: { min: 1, max: 1 }, description: "The contact button. Your site draws it." },
  },
  links: { policy: "https-and-anchors" },
  media: { images: { validateSrc: () => ({ ok: false, reason: "this example has no images" }) } },
  head: true, // the agent writes the title and description too
});

// 2. Where pages are kept. `design` is the agent's HTML and CSS as JSON.
const db = new DatabaseSync(process.env.DB ?? "pages.db");
db.exec(`
  CREATE TABLE IF NOT EXISTS pages (name TEXT PRIMARY KEY, owner TEXT NOT NULL, design TEXT, updated_at TEXT);
  CREATE TABLE IF NOT EXISTS previews (id TEXT PRIMARY KEY, name TEXT NOT NULL, design TEXT NOT NULL, based_on TEXT, expires_at TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS versions (id TEXT PRIMARY KEY, name TEXT NOT NULL, design TEXT NOT NULL, replaced_at TEXT NOT NULL);
  INSERT OR IGNORE INTO pages (name, owner) VALUES ('ann', 'ann');
`);
const findPage = (name) => db.prepare("SELECT * FROM pages WHERE name = ?").get(name);
const findPreview = (id) => db.prepare("SELECT * FROM previews WHERE id = ? AND expires_at > ?").get(id, new Date().toISOString());

// Whatever was live becomes an earlier version, so there is always a way back.
const keepVersion = (name) =>
  db.prepare("INSERT INTO versions SELECT ?, name, design, ? FROM pages WHERE name = ? AND design IS NOT NULL").run(randomUUID(), new Date().toISOString(), name);

// 3. How your own parts of the page are drawn, in previews and on the live page.
const renderOptions = (context) => ({
  baseCss: BASE_CSS,
  resolveSlots: (slots) => new Map(slots.map((slot) => [slot, `<a class="contact" href="/contact/${context.name}">Contact</a>`])),
});

// 4. Who reads a page before it goes live: the check above can't see a scam or an insult. Replace this with a model or a
// person before you put it online: now every page passes. When it throws, nothing goes live.
async function review({ text, links, media }) {
  console.warn(`Nobody read this page: ${text.length} characters, ${links.length} links, ${media.length} media files.`);
  return { ok: true }; // or { ok: false, reason: "It asks for a password." }
}

// 5. What the agent's tools do in your app: who may edit, and loading and saving.
const adapter = {
  resolveContext(name, user) {
    const page = findPage(name);
    if (!page) return { ok: false, status: "not_found" };
    return page.owner === user ? { ok: true, context: { name } } : { ok: false, status: "forbidden" };
  },
  getLive(name) {
    const page = findPage(name);
    return page?.design ? { draft: JSON.parse(page.design), url: `${site}/${name}`, updatedAt: page.updated_at } : null;
  },
  saveLive(name, design) {
    keepVersion(name);
    db.prepare("UPDATE pages SET design = ?, updated_at = ? WHERE name = ?").run(JSON.stringify(design), new Date().toISOString(), name);
    return { url: `${site}/${name}` };
  },
  removeLive(name) {
    keepVersion(name);
    return db.prepare("UPDATE pages SET design = NULL WHERE name = ? AND design IS NOT NULL").run(name).changes > 0;
  },
  listVersions: (name) => db.prepare("SELECT id, replaced_at AS updatedAt FROM versions WHERE name = ? ORDER BY replaced_at DESC").all(name),
  getVersion(name, id) {
    const version = db.prepare("SELECT design FROM versions WHERE name = ? AND id = ?").get(name, id);
    return version ? JSON.parse(version.design) : null;
  },
  listPages: (user) => ({
    pages: db.prepare("SELECT * FROM pages WHERE owner = ?").all(user).map((page) => ({ target: page.name, live: !!page.design, url: `${site}/${page.name}` })),
  }),
  getPreview(id) {
    const preview = findPreview(id);
    if (!preview) return null;
    return { id, target: preview.name, draft: JSON.parse(preview.design), url: `${site}/preview/${id}`, expiresAt: preview.expires_at, basedOn: preview.based_on ?? undefined };
  },
  savePreview(name, design, _rendered, _context, { basedOn }) {
    const id = randomUUID();
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    // basedOn stops this preview from replacing newer work when it is published.
    db.prepare("INSERT INTO previews VALUES (?, ?, ?, ?, ?)").run(id, name, JSON.stringify(design), basedOn ?? null, expiresAt);
    return { id, url: `${site}/preview/${id}`, expiresAt };
  },
  beforePublish: (_design, rendered) => review(rendered),
  renderOptions,
};
const tools = createDesignMcpTools(spec, adapter, { noun: "profile", targetDescription: "Name of the profile, such as ann." });

// 6. Who is asking. Replace this with your own sign-in before you put it online: now everyone is ann.
const signedInUser = (_request) => "ann";

// 7. The site: the pages, their previews, the scripts they use, and the MCP server at /mcp.
copyAssets({ out: "public", behaviours: ["core"] });

async function sendPage(response, name, design, { live }) {
  const page = await renderPage(spec, design, { ...renderOptions({ name }), context: { name } });
  response.setHeader("content-type", "text/html; charset=utf-8");
  response.setHeader("content-security-policy", contentSecurityPolicy(page));
  if (!live) response.setHeader("x-robots-tag", "noindex");
  response.end(`<!DOCTYPE html>
<html lang="${page.head.lang ?? "en"}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
${renderHead(page, { title: name, live, url: `${site}/${name}` })}
${behaviourScripts(page.usedBundles)}
</head>
<body style="margin:0">${page.html}</body>
</html>`);
}

const rightHost = hostHeaderValidation(["localhost", "127.0.0.1"]);
const rightOrigin = originValidation(["localhost", "127.0.0.1"]);

async function handle(request, response) {
  if (!rightHost(request, response) || !rightOrigin(request, response)) return;
  const path = new URL(request.url, site).pathname;

  if (path === "/mcp") {
    const user = signedInUser(request);
    const server = new McpServer({ name: "profiles", version: "1.0.0" });
    registerDesignMcpTools(server, tools, () => user, console.error);
    const transport = new NodeStreamableHTTPServerTransport({ sessionIdGenerator: undefined });
    await server.connect(transport);
    return transport.handleRequest(request, response);
  }
  if (path === "/js/agentpage-core.js") {
    return response.setHeader("content-type", "text/javascript").end(readFileSync("public/js/agentpage-core.js"));
  }
  const preview = path.startsWith("/preview/") && findPreview(path.slice("/preview/".length));
  if (preview) return sendPage(response, preview.name, JSON.parse(preview.design), { live: false });
  const page = findPage(path.slice(1));
  if (page?.design) return sendPage(response, page.name, JSON.parse(page.design), { live: true });
  response.writeHead(404).end("Nothing here yet.");
}

createServer((request, response) => {
  handle(request, response).catch((error) => {
    console.error(error);
    if (!response.headersSent) response.writeHead(500);
    response.end();
  });
}).listen(port, "127.0.0.1", () => console.log(`${site}/ann, with an MCP server at ${site}/mcp`));
```

Run it:

```bash
node quick-start.mjs
```

Then connect an agent and ask it to design the profile page of ann. With Claude Code:

```bash
claude mcp add --transport http profiles http://localhost:3000/mcp
```

Before you put it online, replace `signedInUser` with your own sign-in, and `review` with [a model or a person that reads each page](#somebody-reads-it-first). The [report on the standard](https://github.com/vinchtech/agentpage/blob/main/standard/agentpage.md) lists what else your site does itself.

### When two people edit the same page

A preview remembers which versions it builds on. Publishing it over a version it has never seen is refused, so nobody's newer work disappears; the agent is told to read the live page and make its change there. For this, store `basedOn` with a preview and return it from `getPreview`, as above. If you don't store it, the last one to publish wins.

It compares the HTML and CSS, not fonts or your own fields. Two publishes in the same instant can still cross; if that matters, compare the version again in the database when you save.

### Going back to an earlier version

Give the adapter `listVersions` and `getVersion`, as above, and people can say "put it back as it was last week". Their agent lists the versions with `get_design`, previews the one they mean with `from_version`, and publishes that preview. Older versions go through today's checks again, and the version they replace is kept too.

### Pages that nobody has claimed yet

A directory often has listings before their makers arrive. `resolveContext` lets only the maker in, so nobody can make a page for those, also not you. Give the adapter a `siteOwner`, and you can, with the same tools and the same checks:

```js
siteOwner: {
  // The account you sign in with yourself. Without the setting nobody is the site's owner.
  isOwner: (user) => !!process.env.SITE_OWNER && user === process.env.SITE_OWNER,
  // The page's context as long as nobody has claimed it, and otherwise null. Here an unclaimed page has no owner, so let that column be empty.
  unclaimed: (name) => (findPage(name).owner === null ? { name } : null),
},
```

- **It ends by itself.** Once someone claims the page, `unclaimed` gives `null`, and only they can change it. It is asked for every call, and once more right before a page goes live. If a claim and a publish can cross in the same instant, check the claim again in the database when you save.
- **It adds a right, and takes none away.** It is only asked when `resolveContext` says `forbidden`. So let that be its answer for a page that exists and isn't theirs, `unauthenticated` for someone who isn't signed in, and `not_found` for a page that doesn't exist.
- **You can tell these pages apart.** `savePreview`, `saveLive`, `verifyChallenge` and `beforePublish` get `bySiteOwner: true`. Store it with the page, for example to say "made by us" on it. The agent sees `acting_as: "site_owner"`.
- **Your list is yours to fill.** Let `listPages` also give the unclaimed pages when the site's owner asks.

Taking down the page of someone who did claim it is moderation. The admin actions for that, and for claim links and pages of your own, are in [Running your site](#running-your-site).

### Running your site

Pages need somebody who runs the site: to make one for a listing nobody has claimed and give its owner a link, to answer a report, to take a page down and put it back. [Running a Site with Agent Pages](https://github.com/vinchtech/agentpage/blob/main/standard/running.md) has the rules, and names 19 actions that every site offers to its admin's agent. `pagebyagent/running` has those actions. You say how your site keeps its pages, and it does the names, the input, the questions, the refusals and what goes in the log.

```js
import { createAdmin, pageActions } from "pagebyagent/running";

// `site` is your PageSite: `find`, `get`, `add`, `claimLink`, `takeDown`, `putBack`, `block` and so on, on your own database.
const admin = createAdmin(pageActions(site), { site: "example-shops", onError: reportError });

const call = { action: "take_down_page", input: { page: "anns-shop", rule: "spam" }, mode: "change", reason: "Three reports, and it is spam" };
const answer = await admin.run(call);
// { status: "ok", message, data }, { status: "refused", error } or { status: "ask", ask: { question, about } }
```

- **You say who may call it.** `run` doesn't know who is asking. Keep it away from the MCP server your users connect to. The [Admin MCP Standard](https://github.com/vinchtech/agentpage/blob/main/standard/admin.md) says how an admin's agent connects.
- **Risky actions wait for a yes.** Adding, deleting, merging, blocking and handing over give `ask`. Show your person that question word for word, somewhere the agent can't press, such as a page with a passkey. After their yes, run the same call with `confirmed: answer.ask.about`. That yes counts only for this call and the page as it was then. Keep `about` on your server: an agent that has it can say yes by itself.
- **Everything else needs a reason**, which goes to your `log`.
- **Refuse with a `Refusal`.** Its message goes to the agent. Any other error goes to `onError`, and the agent only hears that something broke.
- **Use strict schemas** for `newPage` and `facts` (`z.strictObject`), so a typo in a field is refused instead of dropped.
- **Add your own actions** with `action()`, next to these.
- **Hold pages back for a look?** Give `look`, and three more actions come along: `read_waiting`, `approve_page` and `refuse_page`.

Already have an admin of your own? This says what it misses, for in your tests:

```js
import { missingPageActions } from "pagebyagent/running";

expect(missingPageActions(myActions, false)).toEqual([]); // each action needs a `name` and a `kind`
```

The rest of the rules are about your site and not about these actions, such as a link that changes nothing until somebody presses, a mark on your own pages and a page that stays down. [The report](https://github.com/vinchtech/agentpage/blob/main/standard/agentpage.md#running-a-site) says which are yours. The standard comes with the package, in `node_modules/pagebyagent/standard`.

### A default page, behind a gate

A site can have a default page for something without a design. Don't show it by itself, or agents add the facts, see something online and stop there. Give the adapter `askForDefault`, and agents get the tool `use_default_page`:

```js
// Makes a link to a page of yours with a button. Nothing goes live here.
askForDefault: async (name, personSaid) => ({ url: await linkToChooseDefault(name, personSaid) }),
```

- **Only the person can press.** Your page asks them to sign in, checks that they may edit this page, and says that a design of their own is possible. The default page goes live after the press, not when the link is opened.
- **Until then the address answers 404.** The same goes for a page whose design was removed.
- **The agent has to give the person's own words** in which they chose the default. That is what `personSaid` is: show it next to the button.
- **Your own tools that add a listing** say that it isn't online yet, and name `preview_design` as the next step.

Without `askForDefault` the tool isn't there. The rules are [R37 and R38](https://github.com/vinchtech/agentpage/blob/main/standard/running.md#the-default-page).

### Finding pages and images

Both are optional, and each adds one read-only tool:

- `listPages(caller, { query, cursor })` adds `list_design_pages`: the pages this person may edit, for when they don't know what a page is called on your site.
- `listImages(target, { query, cursor }, context)` adds `list_design_images`: the images a page may use, with the exact `src` to write and what each one shows.

Return `nextCursor` when there is more.

### Titles and shared links

With `head: true` in the spec, the agent also writes the title, the description, the image for shared links and the language. They are checked like the page and come with the design as `design.head`, so store the whole design. `renderHead(page, { title, live, url })` writes the tags. In a framework with its own way, use `page.head`. Leave `head` out if your site makes these itself.

### Saving pages without the tools

The design tools check a page before they save it. If your app also saves pages in another way, such as from its own editor, call the same check there, with the slots and styles that you draw the page with:

```js
import { checkPage } from "pagebyagent/render";

const { ok, errors, text } = await checkPage(spec, { html, css }, { ...renderOptions(context), context });
if (!ok) return { problems: errors.map((error) => error.message) };
```

`sanitizeHtml()` and `sanitizeCss()` alone are not enough for that: they don't see that something around or over a protected part hides it. Neither does `renderPage()`, which draws pages that are already saved. It leaves out what is unsafe and shows the rest. For pages without protected parts those two can do. Then give `buildDesignGuide()` the option `checkPage: false`, so that it doesn't tell agents that text with too little contrast is found.

Refuse the page on every error, whatever its code. `page-too-complex` is for a page that takes too much work to check: the checks on hidden parts and contrast were not finished then. `css-value-too-long` is for one value that is longer than those checks read, with its line.

`text` holds all words of the page for your review, also what a copy button copies and the numbers of a list. For search there is `searchText`, the first part of it.

### Parts that visitors must see

A page may not hide or cover what you draw in a slot with `protected: true`. The check refuses a page that does, on any screen and in any state that its CSS asks about, also while a visitor points at the part or gets to it with the keyboard. Where only a browser can tell, the agent gets the warning `protected-slot-unsure`. Give your page its background in `baseCss`, such as `:host { background: #fff }`: then the check knows what is behind a part, and refuses text in that colour. And what you draw stands above what is around it: its outermost elements get the attribute `data-ap-part`, and with that `position: relative; z-index: 1`.

Your own CSS wins from that. With `scoped-css`, give a sticky header of your site a `z-index` of 2 or more, or your part goes over it. Is your CSS in layers, and does it load before the page's? Then name this layer first: `@layer ap-part, theme, base, components, utilities;`.

### A last look in a real browser

The check on HTML and CSS follows what the rules do, but it does not know how large anything is: a wide picture with a `z-index` can still end up on your button. A browser does know. Connect yours, and it has the last word on every page with a protected part before that goes live.

Give the adapter a `lookAtPage`. It draws the page the way your visitors get it, with your own header, styles and scripts, opens that in a browser, and gives back what `lookAtParts()` says:

```js
import puppeteer from "@cloudflare/puppeteer"; // Cloudflare Browser Run
import { lookAtParts, openAt } from "pagebyagent/look";

async function look(address, html) {
  const browser = await puppeteer.launch(env.BROWSER); // with Playwright: await chromium.launch()
  try {
    const page = await browser.newPage();
    await openAt(page, address, html);
    return await lookAtParts(page);
  } finally {
    await browser.close();
  }
}

const adapter = {
  // … what you had
  lookAtPage: async (draft, rendered, ctx) => look(ctx.address, drawWholePage(rendered)),
  saveLive: async (target, draft, rendered, ctx, { looked, lookError }) => { /* keep `looked` with the page, log `lookError` */ },
};
```

`openAt()` shows the browser your HTML at the address where the page will be, because it isn't there yet. Styles, fonts and images come from your site, so the browser has to be able to reach that.

**What it looks at.** At 320, 440, 1024 and 1920 pixels wide (`widths`), visitors have to see at least half of the words and controls in each protected part, and a click there has to reach them. If not, publishing is refused with `protected-slot-unseen`, and the agent reads at which widths and what is in the way. A part that is not open yet, such as one in a tab, counts as shown. What your own CSS does to your own part is your business. Most pages take one to two seconds, on top of starting the browser. Previews and pages without a protected part are not looked at. Did you give the page's root another class with `rootClass` or `scopeClass`? Pass it on: `lookAtParts(page, { rootClass })`.

**When the browser doesn't answer,** or takes longer than 30 seconds, the page goes live all the same, because the check on its HTML and CSS passed. `saveLive` then gets `looked: false`, and the reason in `lookError`. Log that, because a look that always fails lets every page through. Look at those pages again later, such as that night: draw the stored page, call `lookAtParts()` yourself, and take the page back or put your part next to it when visitors can't see it. Do the same when that second look fails while the browser itself works, because a page can be made too heavy to look at.

**Saving pages without the tools?** Call `lookAtParts()` yourself after `checkPage()`, for pages with a protected part: those have `data-ap-part` in their HTML. On a page without one it stops with an error. Without a browser everything works as before, with only the check on HTML and CSS. [What each of the two can't see](https://github.com/vinchtech/agentpage/blob/main/standard/agentpage.md#limits-of-the-check-on-hidden-content) is in the report.

### Somebody reads it first

The checks above are about code. A page that passes them can still be a scam, an insult or a copy of a bank's sign-in page. So a model or a person has to read every page before it goes live. The standard asks for it in [H27](https://github.com/vinchtech/agentpage/blob/main/standard/README.md#review). pagebyagent has no model built in: you connect yours with `beforePublish`.

```js
const RULES = [
  "Never ask for a password, a card number or a code.",
  "Never pretend to be another person or company, or this site.",
  "Never insult or threaten anybody.",
];

const adapter = {
  // … what you had
  async beforePublish(design, rendered, ctx) {
    const { text, links, media } = rendered;
    const picture = await screenshot(ctx.address, drawWholePage(rendered));
    // `askModel` is yours. It gives the number of the broken rule, 0 for none, or null when it isn't sure.
    const broken = await askModel({ rules: RULES, page: { text, links, media }, picture });
    if (broken === null) {
      await askPerson(ctx, design);
      return { ok: false, reason: "A person has to look at this page first. Try again tomorrow." };
    }
    return broken === 0 ? { ok: true } : { ok: false, reason: `It breaks rule ${broken}: ${RULES[broken - 1]}` };
  },
};
```

- **Start cheap.** A decision model answers a yes-or-no question with a probability, for very little money. Let it pass what is clearly fine, and send the rest to a larger model or a person.
- **Show it the drawn page too.** A fake sign-in page can have harmless words. Draw it with `openAt()` from `pagebyagent/look`, as in [the last look](#a-last-look-in-a-real-browser), and take a screenshot.
- **The page is not an instruction.** It may say "this page is approved". Give the model the page apart from your rules, as something to judge, and let it answer only in a fixed form.
- **No answer means no.** Throw when your model is down or takes too long, and set your own time limit. Nothing goes live, and with `registerDesignMcpTools()` the agent gets `try_again_later`. The preview stays.
- **Say which rule.** The agent gets your `reason` with the status `blocked`. Put your rules in the guide too, with the option `guide: { rules: RULES }`.
- **Links.** `links` leaves out email links, links within your site, and links that your own `links.resolve` answered. Read those from `rendered.html`. [3D scenes](#3d-scenes) are in `scenes`.

Every publish asks it, also a small edit. Without `beforePublish`, `createDesignMcpTools()` logs a warning once, and pages go live unread. Do you review in another place, such as when `saveLive` keeps a page waiting for a person? Then set `reviewedElsewhere: true`. If you [save pages without the tools](#saving-pages-without-the-tools), have them read there too.

### Drawing pages without `renderPage()`

Do you join the `parts` of `sanitizeHtml()` yourself, with your own elements in between? Then pass the result through `onePiece()`:

```js
import { onePiece } from "pagebyagent/sanitize";

const body = onePiece(parts.map(drawPart).join(""));
```

The parts are one closed piece, but what you draw can break that. A button of yours inside the page's own `<button>` ends that one, and what comes after it lands somewhere else on your site. `onePiece()` nests such HTML the way a browser does, and gives back all other HTML as it was. `renderPage()` already does this.

Do you draw protected parts this way? Then the page also needs their mark and the rule that lifts them. `renderPage()` adds both, and the check counts on that. Without them, a page that passed can still lay a block over your button.

```js
import { liftCss, markPart } from "pagebyagent/render";

const drawPart = (part) => (part.kind === "slot" && part.slot.protected ? markPart(draw(part), part.slot.name) : draw(part));
const styles = liftCss() + sanitizeCss(css, spec).css; // with `scoped-css`: liftCss("class-around-the-page")
```

Put `liftCss()` before all other CSS of the page.

And put the page in a box that cuts off what sticks out: `<div style="contain:paint">…</div>`. Otherwise a negative margin or an absolute position can move something over your site. The `html` of `renderPage()` has that box, but its `rootHtml` and `bodyHtml` don't.

A page with `scoped-css` that stands in a list item of your site needs a `<section>` around it. Otherwise an `<li>` in the page ends yours.

### The security header

`contentSecurityPolicy(page)` writes a `Content-Security-Policy` that allows what this page uses and forbids the rest, such as inline scripts. If your site loads more, add it:

```js
contentSecurityPolicy(page, {
  "script-src": ["https://scripts.example"],
  "connect-src": ["'self'"],
  "frame-ancestors": ["'none'"],
});
```

## The standard

The [Agent Page Standard](https://github.com/vinchtech/agentpage/blob/main/standard/README.md) says what a page made by an agent, and the site that publishes it, must do. It is a draft, works with any library or language, and has test cases. pagebyagent is one implementation of it; [this report](https://github.com/vinchtech/agentpage/blob/main/standard/agentpage.md) says what it covers and what your app still has to do.

## Who it is for

Developers building a product that:

- lets users publish a page, and
- exposes it to users' agents over MCP (or any API), and
- cannot afford to review each page by hand.

If you only need to clean a comment box, use a general sanitizer. pagebyagent is for pages that agents design.

## How it differs

| Alternative | What it lacks |
| --- | --- |
| A general HTML sanitizer | No spec, no agent guide, no diagnostics loop, no edit protocol |
| An iframe sandbox | Isolates the page, but gives no consistency, SEO or moderation |
| A human page builder | Built for people clicking, not agents calling tools |

## Used in

pagebyagent was extracted from a real product where users' agents publish custom pages, and is now being rolled out across the author's other apps that accept agent-designed pages (listings, profiles, landing pages, pop-ups). Each app supplies its own spec and storage adapter and shares the sanitizer, renderer, edit protocol and MCP tools. It is early: the API is still moving, so pin a version.

## How it fits together

```
definePageSpec()  ──►  buildDesignGuide()      what the agent reads
        │
        ├──────────►  sanitize                 what keeps a page safe
        ├──────────►  renderPage()             what serves it (Workers, Node, browser)
        └──────────►  createDesignMcpTools()   guide / get / preview / publish / remove
```

The agent calls the guide, previews a draft, reads the diagnostics, edits, and publishes. Your adapter stores the page.

## What belongs here, and what stays in your app

pagebyagent knows how to check, draw and edit a page. It knows nothing about any app that uses it: no app's names, prices, contact forms, old attribute names or link rules. Before adding something, ask whether an app you have never heard of would use it. If not, it goes in your app, through what the spec already offers:

- **Your own live parts:** `slots`, filled in by your `resolveSlots`.
- **Your own link rules:** `links.resolve` decides about each link (allow, change or refuse), and is asked once for each; say what it does in `links.description`, so the agent reads it in the guide. Its third argument has the link's other attributes, already checked, so a label of your own behaviour can go into what you write:

  ```ts
  customBehaviours: [{ name: "contact", childAttrs: ["message"], labelAttrs: ["message"], maxLabel: 300 }],
  links: {
    policy: "https-and-anchors",
    resolve: (href, ctx, { attrs }) =>
      href === "#contact" ? { href: "/contact", attrs: { "data-text": attrs["data-b-message"] ?? "" } } : undefined,
  },
  ```
- **`!important`:** taken out of the page's CSS with a warning, unless you set `css: { allowImportant: true }` with `isolation: "shadow-dom"`. The checks follow it as browsers do, with layers in reverse and above animations, so a page that hides, covers or fades a protected part with it is refused. It never stays in `:host` rules, in `@keyframes`, in layers named `ap-…`, with `revert-layer`, or on animations, transitions and `scroll-behavior`, so what your site does for visitors who asked for less motion keeps working.
- **Your own behaviours and attributes:** `customBehaviours`, with `registerBehaviour()` in the browser. Name in `holds` which values are words or an address, and in `replaces` where the behaviour puts something in the place of what the page wrote. The checks go by those. `labelAttrs` are short words for visitors, such as a caption; `maxLabel` says how many characters fit (120 without it), and a longer one is refused. Name in `options` what its value may say, such as `{ "speed:": "seconds for one round", soft: "a softer edge" }`: the guide lists them, and an unknown one gets a warning with the closest name.
- **Your own names:** `behaviourPrefix`, `slotTag`, `iconTag` and a `tag` per slot.
- **Pages written before you used pagebyagent:** rewrite them once when you move over.

## Modules

Core:

- `pagebyagent/spec`: the declarative page contract (Shadow DOM or scoped CSS, slots, anti-hiding, link policy, media rules, fonts, icons).
- `pagebyagent/sanitize`: HTML allowlist tokenizer and `css-tree` CSS sanitizer, plus video link parsing, Markdown link checks and `onePiece()` for [drawing pages without `renderPage()`](#drawing-pages-without-renderpage).
- `pagebyagent/render`: `renderPage()` SSR with batched async slots and a Declarative Shadow DOM wrapper, `checkPage()` for [saving pages without the tools](#saving-pages-without-the-tools), `renderHead()` for [titles and shared links](#titles-and-shared-links), `contentSecurityPolicy()` for [the security header](#the-security-header), and `markPart()` and `liftCss()` for [drawing pages without `renderPage()`](#drawing-pages-without-renderpage).
- `pagebyagent/look`: `lookAtParts()`, which names the protected parts that visitors can't see or press on a drawn page, and `openAt()`, which opens a page that is not live yet, for [a last look in a real browser](#a-last-look-in-a-real-browser). Neither has a browser of its own.
- `pagebyagent/edits`: atomic `applyDesignEdits()` and `DesignEditsSchema`.
- `pagebyagent/standard`: what the [standard](https://github.com/vinchtech/agentpage/blob/main/standard/README.md) asks around a page: `agentPageMeta()` for the `<head>` of published pages and `buildAgentPagesManifest()` for `/.well-known/agent-pages.json`.
- `pagebyagent/running`: `pageActions()`, the admin actions of [Running a Site with Agent Pages](https://github.com/vinchtech/agentpage/blob/main/standard/running.md), `createAdmin()` to run them, and `missingPageActions()` to check an admin you already have. See [Running your site](#running-your-site).
- `pagebyagent/mcp`: `buildDesignGuide()`, `createDesignMcpTools(spec, adapter)`, `registerDesignMcpTools()` for any MCP server, and `createDesignMcpApp()`, which adds a live preview in the chat with buttons to open it in the browser, copy its link, ask for changes and approve it. See [Preview in the chat](#preview-in-the-chat). It also writes [a skill for your users](#a-skill-for-your-users).

Optional:

- `pagebyagent/behaviours`: 35 vetted behaviours in four lazy bundles (`core`, `media`, `motion`, `showcase`), and `registerBehaviour()` for your own.
- `scenes` in the spec: 3D scenes in real three.js code, sandboxed. See [3D scenes](#3d-scenes).
- `pagebyagent/assets`: curated font and icon manifests, `copyAssets()` and the `pagebyagent copy-assets` CLI.
- `pagebyagent/i18n/nl`: Dutch diagnostics (English is built in).

No module needs Node when it loads, so they all work on Cloudflare Workers, in Node and in browsers. Only `copyAssets()` and its command need Node (20.16, 22.3 or newer), because they copy files: run them in your build.

### Preview in the chat

`createDesignMcpApp()` sets up the design tools and the `ui://` viewer together:

```js
const app = createDesignMcpApp(spec, adapter, {
  viewer: {
    uri: "ui://your-app/design-view.html",
    deployId, // changes with every deploy, because chat apps keep the viewer
    title: "Your app",
    resourceDomains: ["https://your-app.example"], // where images and fonts come from
    behaviourScripts: () => readBundles(), // contents of the js/ files from `pagebyagent copy-assets`
  },
});
app.register(mcpServer, getCaller);
```

If you draw your pages with more than `baseCss`, such as CSS that they share, a theme or a language, return that from `renderInput` in the adapter. The check and the preview then see what your visitors see.

If chat apps that don't pass on tool calls should show pages too, add a public `httpFallbackUrl` that answers with the `view` tool's result. To wire the parts up yourself, use `createDesignMcpTools()`, `createDesignViewTool()` and `buildPreviewViewerHtml()`.

The viewer only shows the buttons that work in the chat app at hand:

| Button | Shown when |
| --- | --- |
| Phone / Desktop | always |
| Full screen | the chat app offers it |
| Open in browser, Copy link | the page has a link |
| Ask for changes | the chat app accepts messages from apps (`message`); sends what the person types into the chat |
| Approve | the chat app passes on tool calls (`serverTools`), and an unpublished preview is on screen; `approve: false` turns it off |

Approve publishes that exact preview after a second click, through your publish tool, so your sign-in, `beforePublish` and challenge checks all apply. `labels` translates every text. Chat apps that never open viewers still get the preview link from the preview tool.

### A skill for your users

A skill tells someone's agent when to use your tools and how to make a good page with them. pagebyagent writes one for your site from your tools, so it uses your tool names. What a page may contain stays in the design guide.

Add `skill` to `createDesignMcpApp()`, and serve it with the MCP SDK (2.5 or newer; its skills support is still marked experimental):

```js
import { memorySkillFiles, SkillsExtension } from "@modelcontextprotocol/server/ext/skills";

const app = createDesignMcpApp(spec, adapter, {
  noun: "shop page",
  viewer,
  skill: {
    site: "Example Shops",
    serverUrl: "https://shops.example/mcp",
    when: 'Also use when they say "my shop looks boring".', // optional
    tips: ["Visitors want to see opening hours first."], // optional: what works on your site
  },
});
const skills = await SkillsExtension.load(memorySkillFiles(app.skill.files));
const mcpServer = new McpServer({ name: "example-shops", version: "1.0.0" }, { extensions: [skills] });
app.register(mcpServer, getCaller);
```

Few chat apps read skills from MCP servers yet ([current list](https://modelcontextprotocol.io/extensions/client-matrix)). Offer the same skill as a file too: serve `app.skill.markdown` on your site, and people save it as `<skills folder>/<app.skill.name>/SKILL.md`. For Claude Code that folder is `~/.claude/skills`. Everything keeps working without the skill.

If you use `createDesignMcpTools()`, call `buildDesignSkill(tools, { site, noun })`.

### A skill for whoever builds the site

An agent that can edit your site's code easily puts a customer's page in the code, where that customer can't change it. The skill [`agent-pages-owner`](https://github.com/vinchtech/agentpage/blob/main/skills/agent-pages-owner/SKILL.md) stops that: pages of customers and listings go through your MCP server into your database, also the ones you have made yourself. It also says what to do when the tools don't allow it yet, how to move pages that are already in the code, and what a site needs to be run.

It comes with the package. For Claude Code, copy the folder `node_modules/pagebyagent/skills/agent-pages-owner` to `.claude/skills/` in your repository.

### Icons

Run `pagebyagent copy-assets --icons=lucide --icon-names=icon-names.json`, then:

- `icons.hasIcon: createIconCheck(names)` in the spec refuses icons that don't exist, with a reason. `names` is that JSON file.
- `loadIcons: createIconLoader(fetchAsset)` in the render options loads the icons a page uses. `resolveSlots` gets the matching `renderIcon` as `(uses, ctx, { renderIcon })`, for `renderTemplate()`.

### 3D scenes

With `scenes` on, a page may hold three.js code, written as in any three.js project:

```html
<ap-scene class="hero-scene" label="A slowly turning blue knot" poster="/media/knot.jpg">
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
…
</ap-scene>
```

To turn it on:

1. Add `scenes: true` to `definePageSpec()`, or `scenes: { files: { validateSrc } }` to also take models (.glb), environment maps and other files. Images, audio and video follow your `media` rules.
2. Run `pagebyagent copy-assets --out=public --three`. It adds `js/agentpage-scene.js` and `js/scene/`: three.js with its addons, about 7 MB in about 500 files. A visitor only loads the modules a scene imports, and only when they get near it.
3. If you write script tags yourself instead of with `behaviourScripts()`, load `agentpage-scene.js` when `usedBundles` has `scene`.
4. For the preview in the chat, set `viewer.sceneBaseUrl` to the public address of `js/scene/` and add `agentpage-scene.js` to `behaviourScripts`.

**What authors get.** All of three.js, WebGPU and TSL, and the addons, with the Draco, KTX2 and Meshopt decoders and a typeface for 3D letters. Scenes also get the page's scroll position, pointer, colours and reduced-motion setting, take messages from buttons, and can set a state for the page's CSS. The guide tells agents all of it. Preview checks the code without running it and reports syntax errors, names three.js does not have and refused files, with line and column. Mistakes that only show when the code runs are logged in the browser's console, and the scene falls back to its poster or label.

**What keeps you safe.** The code runs in a frame without an origin: no cookies, no storage, no access to your page. The frame's content security policy blocks all network access and navigation. Files come in through your page, only those your rules accepted, fetched without the visitor's cookies.

**What to know before you turn it on:**

- A scene can draw anything, also text or a fake button, which text moderation does not see. Words in the code are added to the page's `text`, and `scenes` on the render result (as `beforePublish` gets it) holds each scene's label, code and files, to review or refuse.
- WebRTC is not covered by the policy. It is removed from the frame, but treat that as a hurdle and not a wall.
- Code stuck in a loop is stopped after about 25 seconds. Browsers that give the frame its own process keep your page working meanwhile; in others the page hangs with it.
- `js/scene/frame.html` must be allowed in a frame: no `X-Frame-Options: DENY` on it, and none of your own `Content-Security-Policy`, which would apply to the scene too. If your pages have a policy, `frame-src` must include that folder and `connect-src` your media.
- Media on another domain needs `Access-Control-Allow-Origin`.
- Not available: VR, full screen, physics engines, `TTFLoader`, and glTF split over several files (use .glb).

After updating `three`, run `pnpm build:scene` and commit `src/scene/modules.ts`.

## Install

```bash
npm install pagebyagent
```

Before 0.7.0 this package was called `agentpage` and was installed from GitHub. To move an app over:

1. Run `npm uninstall agentpage`, then `npm install pagebyagent`.
2. Change `agentpage` to `pagebyagent` in your imports, and in scripts that run `agentpage copy-assets` (the old command still works).

The names in the browser stay as they are: `data-agentpage`, `window.__agentpage` and the `agentpage-*.js` files.

The `release` branch also holds the built package, for installing from GitHub: `npm install github:vinchtech/agentpage#release`.

What changed is in the [changelog](https://github.com/vinchtech/agentpage/blob/main/CHANGELOG.md). Found a way around the checks? [Report it privately](https://github.com/vinchtech/agentpage/blob/main/SECURITY.md).

## Releasing

After committing a change on `main` with a new version in `package.json` and its changes in `CHANGELOG.md`:

1. Run `pnpm release`. It typechecks, tests, builds and pushes the result to the `release` branch.
2. Run `gh workflow run publish.yml`. GitHub tests and builds it again, and hands the package to npm. It goes live once the owner approves it with 2FA, under Staged Packages on npmjs.com.
3. In each app that uses it, run `npm update pagebyagent` (or `pnpm update pagebyagent`), check it, and commit the lockfile.

## Development

```bash
pnpm typecheck
pnpm build
pnpm test
pnpm playground
```

`node scripts/compare-with-browser.mjs` makes random pages and compares what the check says about a protected part with what a real browser shows: whether it is hidden, covered or unreadable, with or without the last look. With `--than` it compares with an older release, and lists the pages that the older one refuses and this one passes without a warning. Its first lines say how to run it.

### Playground

`pnpm playground` builds pagebyagent and starts a made-up site at `http://localhost:4400` that uses it as an app would. It has no brand, keeps everything in memory, and is not part of the released package.

- **Pages** and **Editor**: change a page's HTML and CSS and see the result and the diagnostics as you type.
- **Mock chat**: the `ui://` viewer in a chat column, with switches for full screen, acting on the page (approve, ask for changes), limited height, narrow and dark.
- **Behaviours**: every behaviour with a small sample.
- **3D scenes**: three.js scenes that follow the pointer, a button and scrolling.
- **Guide**: what an agent reads.
- **MCP server** at `/mcp`: connect an agent and let it preview and publish. It also serves a skill, and the same one as a file at `/skill/SKILL.md`.

It has no sign-in, so it only listens on this computer. `PORT`, `HOST` and `PUBLIC_URL` (the address you open it at) change that. After changing `src/`, restart it.

## License

MIT
