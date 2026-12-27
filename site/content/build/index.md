# Quick start
<!-- Let your users’ agents design a page on your site: say what a page may contain, add the tools, do your own part, and check it. -->

Let your users’ agents design a page on your site. You need Node 22.13 or newer. Using another language? The standard and its tests [work in all of them](/build/any-language).

    npm install pagebyagent

## 1. Say what a page may contain

This one description makes both the guide the agent reads and the check its page must pass, so the two can’t drift apart.

```js profile.js
import { definePageSpec } from "pagebyagent/spec";

const spec = definePageSpec({
  name: "profile",
  isolation: "shadow-dom",
  enabledBundles: ["core"],
  slots: {
    contact: {
      protected: true,
      cardinality: { min: 1, max: 1 },
      description: "The contact button. Your site draws it.",
    },
  },
  links: { policy: "https-and-anchors" },
  media: {
    images: { validateSrc: () => ({ ok: false, reason: "no images yet" }) },
  },
  head: true,
});
```

More about this in [Page rules](/build/rules).

## 2. Give agents the tools

Your site keeps the pages. The package turns that into five tools for any MCP server.

| Tool | What it does |
| --- | --- |
| `get_design_guide` | The rules for this page |
| `get_design` | The current HTML and CSS |
| `preview_design` | Checks a page, gives problems or a private preview |
| `publish_design` | Puts exactly that preview live |
| `remove_design` | Takes the page down |

The [readme on GitHub](https://github.com/vinchtech/agentpage#quick-start) has all of it in one file: a small site with a database, previews, earlier versions and an MCP server. Save it, run it, and connect your agent. [Tools for agents](/build/tools) explains the parts.

## 3. Do your own part

A package can’t do everything. Your site follows the standard when it also does this:

<!-- .checklist -->
- Put the agent page tag in the head of every published page. [7.1](/standard/0.1/7.1)
- Serve the file that says your site has agent pages. [7.3](/standard/0.1/7.3)
- Have a model or a person read every page before it goes live, with `beforePublish`. [H27](/standard/0.1/H27)
- Give visitors a way to report a page. [H22](/standard/0.1/H22)
- Only accept changes from someone who may edit that page. [H23](/standard/0.1/H23)
- Keep previews private. [H24](/standard/0.1/H24)
- Let people take their page down without an agent. [H26](/standard/0.1/H26)
- Be able to run it: take a page down and put it back, and give the owner of a page you made a link to claim or remove it. [Run your site](/build/running)

## 4. Check it

Put your site online, fill in its address and see what’s still missing.

<!-- .buttons -->
[Check your site](/check "button first")
