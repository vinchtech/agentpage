---
name: agent-pages-owner
description: "For an agent that works on the source code of a site with agent pages (pagebyagent or agentpage): a directory, marketplace, or anything else where customers, makers or listings have their own page. Keeps those pages out of the code: they are made through the site's own MCP server and saved in its database. Use before you make, fill, seed, redesign, fix or move the page of any customer, maker or listing while you can edit the repository, when a directory needs pages for listings nobody has claimed yet, when you build or change how a site stores or draws agent pages, and when asked to find or remove hard-coded pages. Not for a customer who designs their own page: they use the site's own design skill."
---

# Run a site with agent pages

You can edit this site's code. Its customers can't. So a page you write into the code is a page that no customer could have made, and that its owner can't change.

**The rule: code holds what is true for every page. What belongs to one customer goes through the MCP server into the database.** That also holds for pages the site's owner has you make, for a listing nobody has claimed, and for "just for now".

| In the code | In the database, through the MCP server |
|---|---|
| The page spec, the slots and how they are drawn | A page's HTML, CSS, fonts, title and description |
| The adapter, the tools, who may edit | Pictures, sound and video of one page |
| One plain default for a listing without a design | A better design for one listing |
| Features that every page can use | Which listing uses them |

## Signs that you are about to hard-code a customer

Stop when you are about to:

- make a folder or file per listing, such as `src/designs/<name>/page.html`, or put its pictures in `public/`;
- write a listing's id, slug or name in an `if`, a map or a component;
- fall back to a design from the code when the database has none, other than the one plain default;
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

Changing who may edit, or a limit, is a change to the product: tell your person what you will add before you do it.

## What may be in the code

- Made-up examples that say they are made up, stand apart from the real listings, and are in no search or count.
- Test fixtures, and sample data that only a local database gets.
- The site's own pages, such as the front page and the page that says something wasn't found.

## Clean up pages that are already hard-coded

1. **Find them.** Search for `page.html`, `?raw`, `import.meta.glob`, listing ids and names in `src/`, pictures of one listing in `public/`, and `INSERT` or `UPDATE` of a design in migrations and scripts. Read what each one is for: made-up examples and fixtures may stay. Give your person the list before you change anything.
2. **Make the route** if the tools can't save these pages yet, and put that live first.
3. **Move each page through the tools:** upload its pictures, preview, publish. If the listing already has a page of its maker's in the database, that one stays, and the one in the code goes. If a maker took their page down, don't put ours back.
4. **Compare** the live page with the old one, on a phone and on a desktop.
5. **Only then remove** the files, the pictures, the fallback and every branch on an id. Until all pages are in the database, the fallback stays, or visitors lose their page.
6. **Add the guard** below.

Publishing and putting code live need your person's yes, as always.

## Leave a guard behind

Agents that come later may not have this skill. Put two things in the repository:

A line in `AGENTS.md` (or `CLAUDE.md`):

> Pages of customers and listings are never in this repository, also not as a seed or a fallback. Make and change them through the site's MCP server, which saves them in the database. If the tools can't do it, extend the tools for every page.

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
