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
5. **You stay in control.** Anti-hiding protection, challenge and moderation hooks, and server-side rendering all sit with the host app.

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
- **Your own link rules:** `links.resolve` decides about each link (allow, change or refuse); say what it does in `links.description`, so the agent reads it in the guide.
- **Your own behaviours and attributes:** `customBehaviours`, with `registerBehaviour()` in the browser.
- **Your own names:** `behaviourPrefix`, `slotTag`, `iconTag` and a `tag` per slot.
- **Pages written before you used pagebyagent:** rewrite them once when you move over.

## Modules

Core:

- `pagebyagent/spec`: the declarative page contract (Shadow DOM or scoped CSS, slots, anti-hiding, link policy, media rules, fonts, icons).
- `pagebyagent/sanitize`: HTML allowlist tokenizer and `css-tree` CSS sanitizer, plus video link parsing and Markdown link checks.
- `pagebyagent/render`: `renderPage()` SSR with batched async slots and a Declarative Shadow DOM wrapper.
- `pagebyagent/edits`: atomic `applyDesignEdits()` and `DesignEditsSchema`.
- `pagebyagent/standard`: what the [standard](https://github.com/vinchtech/agentpage/blob/main/standard/README.md) asks around a page: `agentPageMeta()` for the `<head>` of published pages and `buildAgentPagesManifest()` for `/.well-known/agent-pages.json`.
- `pagebyagent/mcp`: `buildDesignGuide()`, `createDesignMcpTools(spec, adapter)`, `registerDesignMcpTools()` for any MCP server, and `createDesignMcpApp()`, which adds a live preview in the chat with buttons to open it in the browser, copy its link, ask for changes and approve it. See [Preview in the chat](#preview-in-the-chat). It also writes [a skill for your users](#a-skill-for-your-users).

Optional:

- `pagebyagent/behaviours`: 35 vetted behaviours in four lazy bundles (`core`, `media`, `motion`, `showcase`), and `registerBehaviour()` for your own.
- `scenes` in the spec: 3D scenes in real three.js code, sandboxed. See [3D scenes](#3d-scenes).
- `pagebyagent/assets`: curated font and icon manifests, `copyAssets()` and the `pagebyagent copy-assets` CLI.
- `pagebyagent/i18n/nl`: Dutch diagnostics (English is built in).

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
    behaviourScripts: () => readBundles(), // contents of the js/ files from `pagebyagent copy-assets`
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

## Releasing

After committing a change on `main` with a new version in `package.json`:

1. Run `pnpm release`. It typechecks, tests, builds and pushes the result to the `release` branch.
2. Run `npm publish`. It tests and builds again, and puts the package on npm.
3. In each app that uses it, run `npm update pagebyagent` (or `pnpm update pagebyagent`), check it, and commit the lockfile.

## Development

```bash
pnpm typecheck
pnpm build
pnpm test
pnpm playground
```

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
