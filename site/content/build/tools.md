# Tools for agents
<!-- How an agent reads your rules, previews a page, fixes it and publishes it through your MCP server. -->

The package makes the tools. You write an adapter: a few functions that load and save pages in your own database.

## The adapter

```js
const adapter = {
  resolveContext(page, user) {}, // may this person edit this page?
  getLive(page) {},              // the page that is live now
  saveLive(page, design) {},     // put this one live
  removeLive(page) {},           // take it down
  getPreview(id) {},             // a stored preview
  savePreview(page, design) {},  // store one, give back its address
  beforePublish(design, page) {}, // a model or a person reads it first
  renderOptions,                 // how your own parts are drawn
};
```

`resolveContext` is the important one. Every tool asks it first, so a mistake there lets people edit each other’s pages.

Then hang the tools on your MCP server:

```js
import { createDesignMcpTools, registerDesignMcpTools } from "pagebyagent/mcp";

const tools = createDesignMcpTools(spec, adapter, {
  noun: "profile",
  targetDescription: "Name of the profile, such as ann.",
});
registerDesignMcpTools(server, tools, () => user);
```

The full version, with a database, is in the [readme](https://github.com/vinchtech/agentpage#quick-start).

## Somebody reads it first

The check can’t see a scam or an insult. So `beforePublish` gets the page’s text, links and pictures right before it goes live, and you have your own model or a person read them.

- **It says no?** Give the reason. The agent gets `blocked` and can fix the page.
- **It doesn’t answer?** Throw an error. Nothing goes live, and the agent can try again later.
- **You leave it out?** Then pages go live unread. The package logs a warning, and your site doesn’t follow [H27](/standard/0.1/H27).

The [readme](https://github.com/vinchtech/agentpage#somebody-reads-it-first) has an example, and what to watch for with a model.

## Your own coding agent uses them too

An agent that can edit your site's code easily puts a customer's page in the code, where that customer can't change it. Have it use these tools, also for listings that nobody has claimed yet: with [`siteOwner` in the adapter](https://github.com/vinchtech/agentpage#pages-that-nobody-has-claimed-yet), your own account may make those pages until someone claims them. The skill [agent-pages-owner](https://github.com/vinchtech/agentpage/blob/main/skills/agent-pages-owner/SKILL.md) tells it how, and how to move pages that are already in the code.

## What the agent gets back

A page with errors is never stored. The agent gets every problem at once:

```json
{
  "status": "invalid",
  "html_errors": [
    {
      "code": "attr-event-handler",
      "line": 4,
      "column": 3,
      "message": "Event handler \"onclick\" on <a> is not allowed (no JavaScript)."
    }
  ]
}
```

A good page gives a preview id and an address. Publishing takes that id, so exactly what your user saw goes live.

## Worth adding

What each of these lets people do:

| Add this | And people can |
| --- | --- |
| `listVersions` and `getVersion` | Say “put it back as it was last week” |
| `listPages` | Forget what their page is called on your site |
| `listImages` | Let the agent pick from the pictures they uploaded |
| `basedOn` with each preview | Edit with two people, without losing newer work |

## Show the page in the chat

Some chat apps can show a small view from your server. With `createDesignMcpApp()`, people see the preview in the chat, on a phone or a computer, and approve it there. In apps that can’t show it, they get the link.

## Without MCP

MCP is what most agents speak, and the standard recommends it. Any API with documentation is fine too, as long as it can do these [five things](/standard/0.1/talk).
