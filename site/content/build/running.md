# Run your site
<!-- What to build next to the check: who owns a page, the private link for its owner, house pages, take-downs, and the actions for your admin agent. -->

The check keeps a page safe. This is about everything around it: pages that nobody has claimed yet, pages of your own, and pages that have to go. The rules are in [Running a site with agent pages](/standard/running). This is an order to build them in.

## 1. Store whose page it is

Keep two facts with every page: its owner, which can be nobody yet, and whether it is a house page. Don't work them out from something else, such as who added it.

| State | Whose it is | Who may change it |
| --- | --- | --- |
| Unclaimed | Nobody's yet. You made it | You |
| Claimed | An account's | Only that owner |
| House | Yours, and marked as yours | You |

With pagebyagent, [`siteOwner` in the adapter](https://github.com/vinchtech/agentpage#pages-that-nobody-has-claimed-yet) lets your own agent design a page until somebody claims it.

## 2. No design, no page

Don't build a standard page for what has no design yet. Where there is one, agents add the facts, see something online and stop there.

- **Without a live design, the address gives a 404.** Your lists may name the thing, but not link to it.
- **Adding isn't done until the design is live.** Let the tool that adds something say so, and name the design tool as the next step.
- **A removed design leaves nothing behind.** No page of yours takes its place.

## 3. Give the owner a private link

It opens a page with two buttons: *Make it mine* and *Remove it*. Removing needs no account.

- **Opening it changes nothing.** Chat apps open links to preview them, so only a press counts.
- **Sign the link, and keep a value with the page that you can change.** Change it, and the old link stops working.
- **Check again at the press.** The page may have been claimed or removed since the link was opened.
- **Remember what was removed.** Every way to add a page has to look there first, imports too.

## 4. Take down the page, not the listing

Keep the page and switch it off. Its owner keeps the listing, and the address says that the page is offline. Putting it back gives exactly what was there. Refuse the same page when it is sent again, from any account.

Pick the broken rule from a fixed list instead of typing it. Then its owner can read it in their own language.

## 5. Give your admin agent the actions

The names are the same on every site, so an agent that can run one can run the next. Start with these:

| Action | What it does |
| --- | --- |
| `find_pages`, `read_page` | Find any page, and see all of it |
| `add_page`, `get_claim_link` | Make an unclaimed page, and get the link for its owner |
| `add_house_page`, `make_house_page`, `end_house_page` | Your own pages. On a claimed page, its owner has to say yes first |
| `take_down_page`, `put_back_page` | Take a page offline, and put it back |
| `read_reports`, `close_report` | See what visitors reported, and decide |

[The whole list](/standard/running#what-every-admin-offers) also says which ones need your yes. How an agent connects and asks is in the [Admin MCP Standard](/standard/admin).

With pagebyagent you don't write them yourself. You say how your site keeps its pages, and the package does the names, the questions and the refusals:

```js admin.js
import { createAdmin, pageActions } from "pagebyagent/running";

const admin = createAdmin(pageActions(site), {
  site: "example-shops",
  onError: reportError,
});
```

The [readme](https://github.com/vinchtech/agentpage#running-your-site) explains what `site` has to do, and how your yes works. Keep these actions away from the server your users connect to.

## 6. Check it

The standard ends with [eight checks](/standard/running#check-a-site) for your own tests. Two that are easy to get wrong: add a page again after its owner removed it, and open a claim link without pressing anything.

Do you have an admin already? `missingPageActions()` from the same package says what it misses.

<!-- .buttons -->
[Read the rules](/standard/running "button first") [What is an admin agent?](/learn/admin "button")
