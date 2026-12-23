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
