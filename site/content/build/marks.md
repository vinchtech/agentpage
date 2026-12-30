# Marks and lists
<!-- The tag, the label and the file that tell others a page was designed by an agent, and how to get your site in the directory. -->

Others can only tell that a page is an agent page when you say so. That takes one tag, one file, and one list if people want to be found.

## The tag on every page

```js
import { agentPageMeta } from "pagebyagent/standard";

agentPageMeta(); // <meta name="agent-page" content="0.1">
```

Put it in the `<head>` of pages that are live, not of previews. It says an agent made the design and your site checked it. It says nothing about the words.

## Who wrote the words

The tools ask the agent. Keep its answer with the page, and give it back when you draw the page:

```js
await renderPage(spec, { html, css, disclosure: design.disclosure });
```

The package writes it in the right place. When nobody said anything, it writes nothing. Never fill it in yourself.

## The file for your site

Serve this at `/.well-known/agent-pages.json`:

```js
import { buildAgentPagesManifest } from "pagebyagent/standard";

const file = buildAgentPagesManifest({
  name: "Example Shops",
  guide: "https://shops.example/agents/guide.md",
  report: "https://shops.example/report",
  mcp: "https://shops.example/mcp",
  pages: "https://shops.example/agent-pages.xml",
});
```

`guide` and `report` must open without signing in. `mcp` and `pages` are optional.

## The list, if people want to be found

`pages` is a normal XML sitemap. Only put a page in it when its owner said yes to being listed:

- It is off until they turn it on.
- They can publish without it.
- When they change their mind, take the page out.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://shops.example/p/anna</loc></url>
</urlset>
```

## Get in the directory

[Check your site](/check). When nothing has to be fixed, you can add your site. The directory lists websites, so your site gets one card and its pages stay on your site.
