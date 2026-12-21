# agentpage

**Let your users' AI agents design real pages inside your product, without you trusting or reviewing their HTML.**

agentpage is a library for developers who build products where users have a page: a profile, a listing, a landing page, a blog. Users now have agents that write excellent HTML and CSS. agentpage is how you accept that work safely.

## The problem

You have two options today, and both are bad:

- **Fixed templates or blocks.** Safe, but every page looks the same and the agent's design ability is wasted.
- **Raw HTML from the agent.** Full freedom, but you inherit XSS, phishing pages, content hidden from moderation, broken layouts and broken SEO.

## What agentpage does

It gives you a third option: free-form design inside a contract you define.

1. **One spec drives everything.** `definePageSpec()` declares what is allowed: slots, link policy, media rules, fonts, protected regions. The sanitizer, the renderer and the agent's design guide are all generated from it, so the agent is told the exact rules it will be checked against.
2. **A page that breaks the rules is rejected, with reasons.** Preview and publish refuse any page with errors and return each one with a code, line, column and message, so the agent fixes its own page on the next turn. A generic sanitizer silently strips content and says nothing, so a stripped page still goes live.
3. **Edits are small.** `applyDesignEdits()` changes one part of a page atomically, so iterating does not mean regenerating everything.
4. **No author-written JavaScript.** `<script>`, event handlers, `javascript:` links, forms and `hx-*` attributes are rejected. Interactivity comes from vetted behaviours the page references by name. Those ship their own code, and you can add more with `registerBehaviour()`. YouTube and Vimeo embeds are the only iframes, built from a parsed URL.
5. **You stay in control.** Anti-hiding protection, challenge and moderation hooks, and server-side rendering all sit with the host app.

## Who it is for

Developers building a product that:

- lets users publish a page, and
- exposes it to users' agents over MCP (or any API), and
- cannot afford to review each page by hand.

If you only need to clean a comment box, use a general sanitizer. agentpage is for pages that agents design.

## How it differs

| Alternative | What it lacks |
| --- | --- |
| A general HTML sanitizer | No spec, no agent guide, no diagnostics loop, no edit protocol |
| An iframe sandbox | Isolates the page, but gives no consistency, SEO or moderation |
| A human page builder | Built for people clicking, not agents calling tools |

## Used in

agentpage was extracted from a real product where users' agents publish custom pages, and is now being rolled out across the author's other apps that accept agent-designed pages (listings, profiles, landing pages, pop-ups). Each app supplies its own spec and storage adapter and shares the sanitizer, renderer, edit protocol and MCP tools. It is early: the API is still moving, so pin a version.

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

agentpage knows how to check, draw and edit a page. It knows nothing about any app that uses it: no app's names, prices, contact forms, old attribute names or link rules. Before adding something, ask whether an app you have never heard of would use it. If not, it goes in your app, through what the spec already offers:

- **Your own live parts:** `slots`, filled in by your `resolveSlots`.
- **Your own link rules:** `links.resolve` decides about each link (allow, change or refuse); say what it does in `links.description`, so the agent reads it in the guide.
- **Your own behaviours and attributes:** `customBehaviours`, with `registerBehaviour()` in the browser.
- **Your own names:** `behaviourPrefix`, `slotTag`, `iconTag` and a `tag` per slot.
- **Pages written before you used agentpage:** rewrite them once when you move over.

## Modules

Core:

- `agentpage/spec`: the declarative page contract (Shadow DOM or scoped CSS, slots, anti-hiding, link policy, media rules, fonts, icons).
- `agentpage/sanitize`: HTML allowlist tokenizer and `css-tree` CSS sanitizer, plus video link parsing and Markdown link checks.
- `agentpage/render`: `renderPage()` SSR with batched async slots and a Declarative Shadow DOM wrapper.
- `agentpage/edits`: atomic `applyDesignEdits()` and `DesignEditsSchema`.
- `agentpage/mcp`: `buildDesignGuide()`, `createDesignMcpTools(spec, adapter)`, `registerDesignMcpTools()` for any MCP server, and `createDesignMcpApp()`, which adds a live preview in the chat with buttons to open it in the browser, copy its link, ask for changes and approve it. See [Preview in the chat](#preview-in-the-chat).

Optional:

- `agentpage/behaviours`: 35 vetted behaviours in four lazy bundles (`core`, `media`, `motion`, `showcase`), and `registerBehaviour()` for your own.
- `agentpage/assets`: curated font and icon manifests, `copyAssets()` and the `agentpage copy-assets` CLI.
- `agentpage/i18n/nl`: Dutch diagnostics (English is built in).

Zero Node-only runtime dependencies, so it runs the same on Cloudflare Workers, Node and browsers.

### Preview in the chat

`createDesignMcpApp()` sets up the design tools and the `ui://` viewer together:

```js
const app = createDesignMcpApp(spec, adapter, {
  viewer: {
    uri: "ui://your-app/design-view.html",
    deployId, // changes with every deploy, because chat apps keep the viewer
    title: "Your app",
    resourceDomains: ["https://your-app.example"], // where images and fonts come from
    behaviourScripts: () => readBundles(), // contents of the js/ files from `agentpage copy-assets`
  },
});
app.register(mcpServer, getCaller);
```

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

### Icons

Run `agentpage copy-assets --icons=lucide --icon-names=icon-names.json`, then:

- `icons.hasIcon: createIconCheck(names)` in the spec refuses icons that don't exist, with a reason. `names` is that JSON file.
- `loadIcons: createIconLoader(fetchAsset)` in the render options loads the icons a page uses. `resolveSlots` gets the matching `renderIcon` as `(uses, ctx, { renderIcon })`, for `renderTemplate()`.

## Install

agentpage is installed from GitHub, not from the npm registry. The `release` branch holds the built package, so installing needs no build step:

```bash
npm install github:vinchtech/agentpage#release
```

Your lockfile pins the exact commit. To pick up a newer release, run `npm update agentpage` (or `pnpm update agentpage`).

## Releasing

After committing a change on `main`, run `pnpm release`. It typechecks, tests, builds and pushes the result to the `release` branch. Then, in each app that uses agentpage, run `npm update agentpage` (or `pnpm update agentpage`), check it, and commit the lockfile. Apps on other machines do the same there; they need nothing from this checkout.

## Development

```bash
pnpm typecheck
pnpm build
pnpm test
pnpm playground
```

### Playground

`pnpm playground` builds agentpage and starts a made-up site at `http://localhost:4400` that uses it as an app would. It has no brand, keeps everything in memory, and is not part of the released package.

- **Pages** and **Editor**: change a page's HTML and CSS and see the result and the diagnostics as you type.
- **Mock chat**: the `ui://` viewer in a chat column, with switches for full screen, acting on the page (approve, ask for changes), limited height, narrow and dark.
- **Behaviours**: every behaviour with a small sample.
- **Guide**: what an agent reads.
- **MCP server** at `/mcp`: connect an agent and let it preview and publish.

It has no sign-in, so it only listens on this computer. `PORT`, `HOST` and `PUBLIC_URL` (the address you open it at) change that. After changing `src/`, restart it.

## License

MIT
