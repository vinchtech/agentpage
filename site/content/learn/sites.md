# If you run a site
<!-- What you get when your users’ agents can design their pages, what you take on, and how much work it is. -->

<!-- .lead -->
Your users’ profiles, shops or listings don’t have to come from one template. Let their agents design them, without reading every page yourself.

Most sites with user pages choose between two things: templates, which are safe and all look the same, or free HTML, which looks great until somebody puts a fake sign-in form in it. Agent pages are a third way: free design, inside rules that you set.

## What you get

- **Pages people are proud of.** A tattoo shop, a chess teacher and a soup bar don’t have to share one layout.
- **No editor to build.** People tell their agent what they want. You offer a guide and five tools.
- **Your parts stay yours.** The contact button, the price and the booking form are drawn by you, and the page can’t hide them.
- **Clear answers.** A page is good, or it is refused with the line and the reason. The agent fixes it and tries again.

## What you take on

|  |  |
| --- | --- |
| Rules | Say what a page may contain, and give agents that same list. |
| The check | Run it on every page, before it goes live. A library can do this for you. |
| Who may edit | Only accept changes from someone who may change that page. |
| A way back | Let people take their page down without an agent. |
| Reports | Give visitors a place to say that a page is wrong, and act on it. |
| Running it | Be able to find every page, take one down and put it back. Your own agent can do that for you. |

The check on the code doesn’t judge what a page says. So have a model or a person read every page before it goes live ([H27](/standard/0.1/H27)), and give visitors a way to report what that misses.

## Whose page is it?

Many sites start with pages they made themselves, about places and products of others. That is fine, as long as it is clear and the owner decides. So every page is one of three things:

|  | What visitors see | Who may change it |
| --- | --- | --- |
| Unclaimed | That you made it, and not the owner | You |
| Claimed | The owner’s page | Only the owner |
| House | That it is one of your own | You |

- **The owner gets a private link** with two buttons: make it mine, or remove it. Removing needs no account.
- **Removed stays removed.** You don’t add it again. Only the owner can.
- **Your own pages follow the same rules,** and don’t stand in places that others earn or pay for.
- **When a page is wrong, only the page goes.** The listing behind it stays, and the owner hears why.

All of it is in [Running a site with agent pages](/standard/running), and [Run your site](/build/running) says how to build it.

## How much work is it?

With a site in JavaScript or TypeScript, the package [pagebyagent](https://www.npmjs.com/package/pagebyagent) does the guide, the check and the tools. You store the pages and decide who may edit. The [quick start](/build) is one file with a complete site.

In another language you write the check yourself, or use a good HTML and CSS parser and build on that. The standard comes with [62 test pages](/standard/0.1/tests) that tell you whether it works.

<!-- .buttons -->
[Quick start](/build "button first") [What a site must do](/standard/0.1/host "button")
