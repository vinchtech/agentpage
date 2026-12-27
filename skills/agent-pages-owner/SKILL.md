---
name: agent-pages-owner
description: "For an agent that works on the source code of a site with agent pages (pagebyagent or agentpage): a directory, marketplace, or anything else where customers, makers or listings have their own page. Keeps those pages out of the code: they are made through the site's own MCP server and saved in its database. Use before you make, fill, seed, redesign, fix or move the page of any customer, maker or listing while you can edit the repository, when a directory needs pages for listings nobody has claimed yet, when you build or change how a site stores or draws agent pages, when asked to find or remove hard-coded pages, and when you build or check what the site needs to be run: claim links, house pages, reports, take-downs, blocking and the admin actions. Not for a customer who designs their own page: they use the site's own design skill."
---

# Run a site with agent pages

You can edit this site's code. Its customers can't. So a page you write into the code is a page that no customer could have made, and that its owner can't change.

**The rule: code holds what is true for every page. What belongs to one customer goes through the MCP server into the database.** That also holds for pages the site's owner has you make, for a listing nobody has claimed, and for "just for now".

| In the code | In the database, through the MCP server |
|---|---|
| The page spec, the slots and how they are drawn | A page's HTML, CSS, fonts, title and description |
| The adapter, the tools, who may edit | Pictures, sound and video of one page |
| One default page, behind the gate below | A better design for one listing |
| Features that every page can use | Which listing uses them |

**The default page is behind a gate.** A site may have one default page for a listing without a design. When it shows by itself, agents add the facts, see something online and stop there, and the site fills up with the same page. So:

- Only a person chooses it, by pressing a button on the site while signed in. The agent's tool gives the link and turns nothing on: `askForDefault` in the adapter, explained in the package's README.
- Until a design or that press, the address gives a 404, and no list links to it.
- Every tool that adds a listing answers that it isn't online yet, and names the design tool as the next step. It never calls a design optional, and never offers the default page.
- Making a page yourself? Make a design. Don't ask for the default page unless your person said so.

## Signs that you are about to hard-code a customer

Stop when you are about to:

- make a folder or file per listing, such as `src/designs/<name>/page.html`, or put its pictures in `public/`;
- write a listing's id, slug or name in an `if`, a map or a component;
- fall back to a design from the code when the database has none, other than the one default page that a person chose;
- put a design in a migration, or write it with a seed script or SQL. It lands in the database, but skips the check, the preview, the earlier versions and the rules about who may edit.

Calling it a seed, a starter, a sample or temporary changes nothing if visitors see it as the page of a real customer.

## Make a page the right way

1. **Find the tools.** Look in the code for `createDesignMcpTools` or `createDesignMcpApp` to see what the site calls them, and check that you have them, connected to the site you mean: local, staging or live. If not, ask your person to connect the site's MCP server and sign in. Don't write files or SQL in the meantime.
2. **Follow the same steps as a customer's agent:** read the guide, get the current page, upload pictures with the site's tool, preview, fix every error, show the preview, publish after a yes. For many pages, ask once for the whole batch and show a few first.
3. **Check where it landed.** Read the page back with the get tool and open its address. `git status` should show nothing for this page.

## When the tools won't let you

This is where hard-coding starts. Fix the site for everyone; don't go around it.

**"You may not edit this listing."** Often only the maker of a listing may edit it, so nobody can make a page for one that is unclaimed. Add that right to the site first:

- Give the adapter a `siteOwner`, which lets the site owner's own signed-in account edit listings that **nobody has claimed**. The package's README explains it under "Pages that nobody has claimed yet". Does the installed version not have it? Update the package, or do the same in `resolveContext`.
- Name the account in a setting, not in the code. No secret header, and no tool that skips the sign-in.
- Save such a page in the same table, by the same `saveLive`, marked as made by the site (`bySiteOwner`).
- When someone claims the listing, the page is theirs to change, replace or take down, and the site owner's right to edit it ends. Taking it down for breaking the rules is moderation, and stays possible.
- Test all of it: the owner's account on an unclaimed listing, on a claimed one, and a stranger on both.

**"The page can't do this."** A limit on size, a kind of media or an effect: build it into the spec, a slot, a behaviour or an upload tool, so every page can use it, with no customer's name in it. Or change the design. If the limit is there for safety, it stays.

**There are no tools yet, or no storage.** Build those first. `node_modules/pagebyagent/README.md` has a whole site in one file under "Quick start".

**"I can't take this down, or give it to its owner."** That is running the site, below.

Changing who may edit, or a limit, is a change to the product: tell your person what you will add before you do it.

## What the site needs to be run

A site with agent pages needs more than the check. Read `node_modules/pagebyagent/standard/running.md` before you build any of this (or [online](https://madebyagent.page/standard/running)); it has the rules, R1 to R38. Build it in this order:

1. **Whose page it is:** its owner, or nobody yet, and whether it is a page of the site itself. Store both; never guess them.
2. **The owner's private link,** with *Make it mine* and *Remove it*. Opening it changes nothing, because chat apps open links. What was removed is never added again, also not by an import.
3. **Taking down** that keeps the page, leaves the listing, tells the owner which rule it broke, and refuses the same page afterwards.
4. **Reports** without an account, that wait until somebody decides.
5. **Somebody who reads each page** before it goes live: `beforePublish` in the adapter, with a model or a person. When it doesn't answer, the page waits. The package's README explains it under "Somebody reads it first". Never write one that always says yes to silence the warning.
6. **The admin actions.** Use `pageActions()` and `createAdmin()` from `pagebyagent/running`, with a `PageSite` on the site's own database. The package's README explains it under "Running your site". An admin that is already there: put `missingPageActions()` in its tests and add what it names, with the same names.
7. **The checks** at the end of the standard, as tests.

Never offer the admin actions on the MCP server that users connect to. And never let an agent give the yes to a risky one: the `about` of a question stays on the server, and the person presses somewhere the agent can't.

## What may be in the code

- Made-up examples that say they are made up, stand apart from the real listings, and are in no search or count.
- Test fixtures, and sample data that only a local database gets.
- The site's own pages, such as the front page and the page that says something wasn't found.

## Clean up pages that are already hard-coded

1. **Find them.** Search for `page.html`, `?raw`, `import.meta.glob`, listing ids and names in `src/`, pictures of one listing in `public/`, and `INSERT` or `UPDATE` of a design in migrations and scripts. Read what each one is for: made-up examples and fixtures may stay. Give your person the list before you change anything.
2. **Make the route** if the tools can't save these pages yet, and put that live first.
3. **Move each page through the tools:** upload its pictures, preview, publish. If the listing already has a page of its maker's in the database, that one stays, and the one in the code goes. If a maker took their page down, don't put ours back.
4. **Compare** the live page with the old one, on a phone and on a desktop.
5. **Only then remove** the files, the pictures, the fallback and every branch on an id. Until all pages are in the database, what the code shows for them stays, or visitors lose their page.
6. **Add the guard** below.

Publishing and putting code live need your person's yes, as always.

## Put a default page that is already there behind the gate

1. **Mark what is on it now** as chosen, in the database, so no page that visitors open today goes offline.
2. **Add the choice:** a field per listing, the page with the button, and `askForDefault`.
3. **Change the tools that add,** so something new isn't online until it has a design or that choice.
4. **Test:** a new listing gives a 404, the tool changes nothing, opening the link changes nothing, the owner's press does, a stranger's is refused, and an old listing still shows.

## Leave a guard behind

Agents that come later may not have this skill. Put two things in the repository:

A line in `AGENTS.md` (or `CLAUDE.md`):

> The default page only goes live when a person presses for it. No tool turns it on. Pages of customers and listings are never in this repository, also not as a seed or a fallback. Make and change them through the site's MCP server, which saves them in the database. If the tools can't do it, extend the tools for every page.

And a test that fails when a page comes back. Fit the folders and names to the repository:

```ts
import { execFileSync } from "node:child_process";
import { expect, it } from "vitest";

it("has no page of a listing in the code", () => {
  const files = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], { encoding: "utf8" }).split("\n");
  // Made-up examples and fixtures are elsewhere, in examples/ and test/.
  expect(files.filter((file) => /^(src|public|migrations|scripts|seed)\/.*\/page\.(html|css|json)$/.test(file))).toEqual([]);
});
```

If a README or another document in the repository tells agents to put designs in files, change that too. Otherwise the next agent follows it.
