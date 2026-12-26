# Running a Site with Agent Pages

**Version 0.2, draft, 26 December 2026**

What a site with agent pages owes the people those pages are about, and what whoever runs the site must be able to do.

The [Agent Page Standard](README.md) says when a page is safe to publish. The [Admin MCP Standard](admin.md) says how an admin agent connects, and how it asks. This one says what every site with agent pages must offer on top of that, so that running one site works like running the next.

MUST, SHOULD and MAY have the meaning of [BCP 14](https://www.rfc-editor.org/info/bcp14) when written in capitals. Each requirement has a number that never changes or gets reused.

## Whose page it is

The site stores two facts about every page, and never guesses them from something else: **who owns it** (nobody yet, or one account) and **whether it is a house page**. Together they give three states:

| State | Owner | Who may change it |
| --- | --- | --- |
| `unclaimed` | Nobody yet. The site made it, or an agent added it without an account | The site |
| `claimed` | An account | Only that owner |
| `house` | The site's own account, and marked as a house page | The site |

Whether a page is online is a separate thing: `waiting` until it has a design or its owner chose the default page, until its day, or until a look, `live`, `off` by its owner, or `taken_down` by the site.

| From | To | How |
| --- | --- | --- |
| nothing | `unclaimed` | `add_page` |
| nothing | `house` | `add_house_page` |
| `unclaimed` | `claimed` | The owner uses the claim link, or proves that it is theirs. When neither works: `transfer_page` |
| `unclaimed` | gone | The owner presses remove |
| `unclaimed` | `house` | `make_house_page` |
| `claimed` | `house` | `make_house_page`, and then the owner's own yes |
| `house` | `unclaimed` | `end_house_page`, which gives a new claim link |

## The default page

A site can have a default page for something without a design. When an agent can end up there without choosing, it adds the facts, sees something online and stops, and the whole site gets the same page. So it is behind a gate.

**R37. Only a person chooses the default page.** It MUST NOT go live because a design is missing, failed its check or was removed by an agent. Only a take-down by the site is different (R21). It goes live for one page when a person who may edit that page chooses it on the site, by a press that an agent can't make. For an unclaimed or house page, that person is whoever runs the site.

- An agent's tool for this MUST only give a link to that press, and MUST change nothing itself. Opening the link changes nothing either.
- The tool MUST say that it is only for when the person asked for the default page, and the press MUST say that a design of their own is possible.
- Without a design or that choice, the address MUST say that nothing is there, and stay out of lists that link to it, search engines and the sitemap. The owner can still manage it.
- Pages that were on the default page before a site had this gate MAY stay.

**R38. Adding isn't done until there is a page.** The answer of every tool that adds something MUST say that it isn't online yet, and name the tool that makes its design as the next step. It MUST NOT call the design optional, or offer the default page as the next step.

## Pages the site makes for somebody else

**R1. It says who made it.** An unclaimed page MUST say, where visitors see it, that the site made it and not the owner. It MUST NOT suggest that the owner works with the site or approved the page.

**R2. Only what is public and true.** An unclaimed page MUST only hold facts from a public source, and the site MUST store that source. It MUST NOT show private contact details, take orders or money, or use a review, price or number that the source doesn't have.

**R3. Its own words, and worth having.** The text of an unclaimed page MUST NOT be copied from the owner's site. The site MUST check before it adds a page that the thing exists and works, that it follows the site's rules, and that it isn't there already under the same address. The owner SHOULD be able to prove that it is theirs, so something that only stands on a page of a shop or a platform needs a claim link.

**R4. Not too many at once.** When pages are added without a person looking at each one, there MUST be a limit per day, some time between making and publishing in which the admin can leave one out, and a way to stop it all. What was left out is not picked again.

**R5. The owner gets a link.** Once an unclaimed page is live, the site MUST give a private link for its owner, with two choices: make it mine, or remove it. The link:

- MUST be impossible to guess, and work for one page only;
- MUST change nothing when it is opened, because chat apps open links to preview them. Only a press does;
- MUST stop working once the page is claimed, removed or a house page;
- MUST be possible to get again, and to replace when it went to the wrong person.

**R6. The site doesn't send it by itself.** The admin agent gets the link with a message to go with it. A person decides whether and where it is sent. It MUST only go to the owner, because whoever has it decides.

**R7. An owner without the link can come too.** The page MUST have a visible way to say "this is mine" and "remove this". Without the link, claiming needs proof, such as a tag on their website, a DNS record or a post from their account. The code they put there MUST be made for the account that claims: a code that everybody gets to see says that the site is right, not who is asking. Where no proof works, an admin can hand the page over with `transfer_page`.

**R8. Removing needs no account.** With the link, the page MUST be gone at once. Without it, the request MUST wait in the admin overview.

**R9. Removed stays removed.** A page its owner removed MUST NOT be added again, by an agent, an import or a person, under the same address or for the same thing. Only the owner can undo that, by adding it themselves. The site keeps no more than it needs to recognise it.

**R10. A claim hands over everything.** From that moment only the owner can change the page, take it down or delete it, and the site's right to edit it ends. Two claims at the same time MUST NOT both win, and a blocked account can't claim.

**R11. A new address needs new proof.** When an owner moves their page's link to another website, the site MUST ask for new proof. What they proved about the old one MUST NOT count for the new one.

**R12. Rewards wait for the owner.** What a page can earn, such as a followed link, a launch or a place in a ranking, only counts for an unclaimed page when the site says so. The site MUST NOT use such a page to show how many customers or members it has.

## House pages

**R13. A house page is marked.** On the page, and in every list where it stands between pages of others, visitors MUST be able to see that it belongs to the site. A small label such as "Sister product" is enough. It doesn't have to name a person.

**R14. No secret advantage.** A house page MUST NOT stand in a place that others earn or pay for: votes, rankings, awards, or a paid place that somebody else could have. Places kept for the site's own pages are fine, and so is an empty one. When there are more pages than places, they take turns.

**R15. The same rules.** A house page MUST pass the same checks as every other page, and visitors can report it.

**R16. Nobody's page is taken.** `make_house_page` works on every page. On a claimed page it MUST first ask the owner, on the site and not through an agent, and nothing changes until they say yes. The site MUST NOT mark something as its own that isn't.

## Before a page goes live

**R17. Somebody reads what it says.** The check of the HTML can't see a scam. Before a page goes live, the site MUST also check what it says and shows against its own rules, with a model or a person. When that check doesn't answer, the page waits. It MUST NOT go live unchecked.

**R18. Rules stop a page, taste doesn't.** The site MUST publish the rules a page can be refused for, and name the one it broke. Remarks about design or wording are advice, and never stop a page. A page that breaks a small rule, such as too many offers, can still be previewed. A page that deceives can't.

**R19. Limits on everything that costs.** Publishing, previewing, reporting, claiming and sending messages MUST have a limit per account and per visitor, also without an account. What costs the site money MUST have a limit per day for the whole site. When that is reached, new pages wait, visitors can still read everything, and the admin hears it.

**R20. No exceptions for the site's own people.** A page of somebody who runs the site MUST get the same tools, checks, limits and report link as every other page. What one page needs and the tools can't do MUST be built for everybody, or not at all.

## When something is wrong

**R21. Take down the page, not the rest.** Taking down an agent page MUST leave the listing, shop or account behind it as it is, on the site's default page. Where there is none, the address says that the page is offline.

**R22. Ask before you take down.** For a mistake that the owner can fix, the site SHOULD ask for that first, or hide the page until they changed it.

**R23. Down stays down.** The page that was taken down MUST NOT go live again as it was, from any account or agent. A changed version goes through every check again. For deceit, danger or a repeat, it MUST also wait for a look from the site.

**R24. Everything has a way back.** Taking down MUST keep the page, so that putting it back gives exactly the version that was there. Deleting for good is a different action, for what may not be kept.

**R25. The owner hears why.** When the site takes down or refuses a claimed page, or blocks its owner, it MUST tell the owner which rule it was about, why, whether a person or a program decided, what still works, and how to object. A person MUST look at an objection. The answer MUST reach the admin overview. The site MAY wait with telling the owner when the law or somebody's safety asks for it.

**R26. Reports are answered.** Reporting MUST work without an account. Every report MUST wait in the admin overview until somebody decides, and taking the page down settles the others about it. The page MUST NOT go offline because of the number of reports alone. Someone who left an address SHOULD hear what was decided.

**R27. Blocking stops the person, not only the page.** A blocked owner MUST NOT be able to publish, claim or add a page, with any agent they connected. Blocking MUST also work on an email address, and where the site has one on a business number, so a new account doesn't get around it. Putting a page back is refused while its owner is blocked. What is online stays, unless it is taken down too.

## Keeping it right

**R28. Dead things leave by themselves.** Where a page is about a website or product elsewhere, the site SHOULD check regularly whether that still works. It takes several failed checks on different days before a page leaves, because one failure or a refusal is no proof. It comes back by itself when it works again. When many fail at once, the fault is probably the site's own, and nothing leaves.

**R29. One page for one thing.** The admin MUST be able to merge two pages about the same thing. Reports, votes, purchases and history move along, and the old address leads to the page that stays.

**R30. Addresses keep working.** When a page gets a new address, the old one MUST lead to it, and nobody else can take it.

**R31. Keep no more than needed.** The site MUST NOT store the address of somebody who reports in a form that can be read back, MUST NOT show the owner who reported, and MUST have an end date for old previews, reports and checks. Deleting an account also deletes its pages and pictures.

## What every admin offers

**R32. The same actions, with the same names.** The app MUST offer these by the [Admin MCP Standard](admin.md). An agent that can run one site can then run them all.

| Action | Kind | Does |
| --- | --- | --- |
| `find_pages` | read | Every page, by words, state, online or not, and owner |
| `read_page` | read | One page: its state, address, all its text, links and pictures, its versions, reports and history |
| `read_reports` | read | Reports, open or decided, with what they are about |
| `close_report` | change | Decides that what was reported can stay, or asks the owner to fix it |
| `reopen_report` | change | Puts a report back in the list |
| `add_page` | risky | Adds one or more unclaimed pages. Each goes live with its design (R37), and then has a claim link and a message |
| `get_claim_link` | change | The claim link of an unclaimed page again. With `replace`, the old one stops working |
| `add_house_page` | risky | Adds a page of the site's own, which goes live with its design |
| `make_house_page` | risky | Makes an existing page a house page, in one step. On a claimed page, asks its owner |
| `end_house_page` | risky | Makes a house page an unclaimed one, with a claim link for whoever it belongs to |
| `edit_page` | change | Corrects the facts of an unclaimed or house page. Where its link leads needs a yes |
| `transfer_page` | risky | Gives a page to the account it belongs to, when no proof works |
| `merge_pages` | risky | Merges two pages about the same thing |
| `take_down_page` | change | Takes a page offline, with the rule it breaks |
| `put_back_page` | change | Puts back exactly what was there |
| `delete_page` | risky | Deletes a page and its versions for good |
| `block_owner` | risky | Stops an account, email address or business number from publishing, claiming and adding |
| `unblock_owner` | risky | Lets them in again |
| `read_log` | read | What was done, when and why |

`risky` and `change` are the least an app may ask. An app MAY ask for a yes more often, never less often.

A site that holds pages back for a look MUST also offer `read_waiting` (read), `approve_page` (risky) and `refuse_page` (risky).

**R33. The page is about something.** Where a page belongs to a listing, shop or game, the same action MUST accept the id of that thing, and the answer names both.

**R34. Making the design goes through the same door.** The admin adds the page and its facts. The HTML and CSS of an unclaimed or house page go through the same design tools and the same check as everybody's. An admin action MUST NOT take HTML that skips them.

**R35. The overview shows what waits.** It MUST count at least open reports, requests to remove or claim, answers from owners, and pages that wait for a look.

**R36. No page is out of reach.** Every page that visitors can open MUST be found by `find_pages` and work with `take_down_page`, also one made by an import, an older version of the site, or the site itself.

## Check a site

Do this in the app's own tests, against test data.

1. Compare the list of actions with R32: every name is there, with at least that kind.
2. Add a page. Open its claim link as a chat app would: nothing changes. Claim it, then try the link again, and try to edit the page as the site. Both are refused.
3. Add a page and remove it through the link, signed out. Add the same one again: refused.
4. Take a claimed page down. Its listing is still there. Publish the same page as its owner, and from another account: both refused. Put it back: it is the same version, to the letter.
5. Block an owner. Publish with an agent they connected before: refused.
6. Make an unclaimed page a house page: it is marked, on the page and in the lists. Do it to a claimed page: nothing changes before the owner's yes.
7. Take every address in the site's list of agent pages, and find each one with `find_pages`.
8. Add something without a design, with every tool that adds. The answer names the design tool, and the address gives a 404. Ask for the default page as an agent, and open the link without pressing: still a 404. Press it as the owner: it is there. Try the press as somebody else, or without signing in: refused.

## What this doesn't promise

- A claim link proves that somebody got the link, not who they are. Ask for proof before money or downloads.
- A source can be wrong, also when it is public. That is why removing has to be easy.
- These are the rules for the site's own conduct. The law can ask for more, such as the reasons and the way to object in the EU Digital Services Act.

## Versions

| Version | Date | Changes |
| --- | --- | --- |
| 0.2 | 26 December 2026 | The default page is behind a gate: R37 and R38 are new, and R5 follows them |
| 0.1 | 26 December 2026 | First draft |
