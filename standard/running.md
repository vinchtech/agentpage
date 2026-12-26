# Running a Site with Agent Pages

**Version 0.1, draft, 26 December 2026**

What a site with agent pages owes the people those pages are about, and what whoever runs the site must be able to do.

The [Agent Page Standard](README.md) says when a page is safe to publish. The [Admin MCP Standard](admin.md) says how an admin agent connects, and how it asks. This one says what every site with agent pages must offer on top of that, so that running one site works like running the next.

MUST, SHOULD and MAY have the meaning of [BCP 14](https://www.rfc-editor.org/info/bcp14) when written in capitals. Each requirement has a number that never changes or gets reused.

## Whose page it is

Every page is in exactly one of these three states. The site stores which one, and never guesses it from something else.

| State | Whose it is | Who may change it |
| --- | --- | --- |
| `unclaimed` | Somebody else's, and they haven't come yet. The site made it | The site |
| `claimed` | Its owner's | Only its owner |
| `house` | The site's own: a page about something that the people who run the site made or own | The site |

Whether a page is online is a separate thing: `live`, `off` by its owner, or `taken_down` by the site.

| From | To | How |
| --- | --- | --- |
| nothing | `unclaimed` | `add_page` |
| nothing | `house` | `add_house_page` |
| `unclaimed` | `claimed` | The owner uses the claim link, or proves that it is theirs |
| `unclaimed` | gone | The owner presses remove. No account needed |
| `unclaimed` | `house` | `make_house_page` |
| `claimed` | `house` | `make_house_page`, and then the owner's own yes |
| `house` | `unclaimed` | `end_house_page`, which gives a new claim link |

## Pages the site makes for somebody else

**R1. It says who made it.** An unclaimed page MUST say, where visitors see it, that the site made it and not the owner. It MUST NOT suggest that the owner works with the site or approved the page.

**R2. Only what is public and true.** An unclaimed page MUST only hold facts from a public source, and the site MUST store that source. It MUST NOT show private contact details, take orders or money, or use a review, price or number that the source doesn't have.

**R3. The owner gets a link.** Adding a page MUST give a private link for its owner, with two choices: make it mine, or remove it. The link:

- MUST be impossible to guess, and work for one page only;
- MUST change nothing when it is opened, because chat apps open links to preview them. Only a press does;
- MUST stop working once the page is claimed, removed or a house page;
- MUST be possible to get again, and to replace when it went to the wrong person.

**R4. The site doesn't send it by itself.** The admin agent gets the link with a message to go with it. A person decides whether and where it is sent. It MUST only go to the owner, because whoever has it decides.

**R5. An owner without the link can come too.** The page MUST have a visible way to say "this is mine" and "remove this". Without the link, claiming needs proof, such as a tag on their website or a post from their account.

**R6. Removing needs no account.** With the link, the page MUST be gone at once. Without it, the request MUST wait in the admin overview.

**R7. Removed stays removed.** A page its owner removed MUST NOT be added again, by an agent, an import or a person, under the same address or for the same thing. Only the owner can undo that. The site keeps no more than it needs to recognise it.

**R8. A claim hands over everything.** From that moment only the owner can change the page, take it down or delete it, and the site's right to edit it ends. Two claims at the same time MUST NOT both win.

## House pages

**R9. A house page is marked.** Visitors MUST be able to see that the page belongs to the people who run the site, in the page's own place and in every list it is in.

**R10. No secret advantage.** Where a list is a ranking, a vote or a paid place, a house page MUST NOT get a better place than its own result gives it. A place the site reserves for its own pages is fine when it says so.

**R11. The same rules.** A house page MUST pass the same checks as every other page, and visitors can report it.

**R12. Nobody's page is taken.** `make_house_page` works on every page. On a claimed page it MUST first ask the owner, on the site and not through an agent, and nothing changes until they say yes. The site MUST NOT mark something as its own that isn't.

## When something is wrong

**R13. Take down the page, not the rest.** Taking down an agent page MUST leave the listing, shop or account behind it as it is, on the site's plain layout. Where there is no plain layout, the address says that the page is offline.

**R14. Down stays down.** While a page is taken down, its owner and their agent MUST NOT be able to publish there without a look from the site. They can prepare a new version and ask for that look.

**R15. Everything has a way back.** Taking down MUST keep the page, so that putting it back gives exactly the version that was there. Deleting for good is a different action, for what may not be kept.

**R16. The owner hears why.** When the site takes down or refuses a claimed page, or blocks its owner, it MUST tell the owner which rule it was about, and how to answer. The answer MUST reach the admin overview. The site MAY wait with this when the law or somebody's safety asks for it.

**R17. Reports are answered.** Every report MUST wait in the admin overview until somebody decides. The page MUST NOT go offline because of the number of reports alone. Someone who left an address SHOULD hear what was decided.

**R18. Blocking stops the person, not only the page.** A blocked owner MUST NOT be able to publish, claim or add a page, with any agent they connected. What is online stays, unless it is taken down too.

## What every admin offers

**R19. The same actions, with the same names.** The app MUST offer these by the [Admin MCP Standard](admin.md). An agent that can run one site can then run them all.

| Action | Kind | Does |
| --- | --- | --- |
| `find_pages` | read | Every page, by words, state, online or not, and owner |
| `read_page` | read | One page: its state, address, all its text, links and pictures, its versions, reports and history |
| `read_reports` | read | Reports, open or decided, with what they are about |
| `close_report` | change | Decides that what was reported can stay |
| `reopen_report` | change | Puts a report back in the list |
| `add_page` | risky | Makes one or more unclaimed pages, and gives a claim link and a message for each |
| `get_claim_link` | change | The claim link of an unclaimed page again. With `replace`, the old one stops working |
| `add_house_page` | risky | Makes a page of the site's own |
| `make_house_page` | risky | Makes an existing page a house page. On a claimed page, asks its owner |
| `end_house_page` | risky | Makes a house page an unclaimed one, with a claim link for whoever it belongs to |
| `take_down_page` | change | Takes a page offline, with the rule it breaks |
| `put_back_page` | change | Puts back exactly what was there |
| `delete_page` | risky | Deletes a page and its versions for good |
| `block_owner` | risky | Stops somebody from publishing, claiming and adding |
| `unblock_owner` | risky | Lets them in again |
| `read_log` | read | What was done, when and why |

`risky` and `change` are the least an app may ask. An app MAY ask for a yes more often, never less often.

A site that holds pages back for a look MUST also offer `read_waiting` (read), `approve_page` (risky) and `refuse_page` (risky).

**R20. The page is about something.** Where a page belongs to a listing, shop or game, the same action MUST accept the id of that thing, and the answer names both.

**R21. Making the design goes through the same door.** The admin adds the page and its facts. The HTML and CSS of an unclaimed or house page go through the same design tools and the same check as everybody's. An admin action MUST NOT take HTML that skips them.

**R22. The overview shows what waits.** It MUST count at least open reports, requests to remove or claim, answers from owners, and pages that wait for a look.

**R23. No page is out of reach.** Every page that visitors can open MUST be found by `find_pages` and work with `take_down_page`, also one made by an import, an older version of the site, or the site itself.

## Check a site

Do this in the app's own tests, against test data.

1. Compare the list of actions with R19: every name is there, with at least that kind.
2. Add a page. Open its claim link as a chat app would: nothing changes. Claim it, then try the link again, and try to edit the page as the site. Both are refused.
3. Add a page and remove it through the link, signed out. Add the same one again: refused.
4. Take a claimed page down. Its listing is still there. Publish as its owner: refused. Put it back: it is the same version, to the letter.
5. Block an owner. Publish with an agent they connected before: refused.
6. Make an unclaimed page a house page: it is marked, on the page and in the lists. Do it to a claimed page: nothing changes before the owner's yes.
7. Take every address in the site's list of agent pages, and find each one with `find_pages`.

## What this doesn't promise

- A claim link proves that somebody got the link, not who they are. Ask for proof before money or downloads.
- A source can be wrong, also when it is public. That is why removing has to be easy.
- These are the rules for the site's own conduct. The law can ask for more, such as the reasons and the way to object in the EU Digital Services Act.

## Versions

| Version | Date | Changes |
| --- | --- | --- |
| 0.1 | 26 December 2026 | First draft |
