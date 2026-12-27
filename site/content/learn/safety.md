# Is it safe?
<!-- What the checks on an agent page stop, what they can’t see, and what to do when a page is wrong. -->

<!-- .lead -->
Opening an agent page is as safe as opening any other page of the site it’s on. Believing what it says is up to you.

An agent can make mistakes, and somebody can tell it to do harm. So the site never trusts the page. It takes the HTML and CSS apart, keeps only what is on its list, and refuses the whole page when something else is in it. Then a model or a person reads what the page says, before it goes live.

## What the checks stop

|  |  |
| --- | --- |
| Code in the page | No scripts from the agent, in any form. Only code that the site itself made can run. [H10](/standard/0.1/H10) |
| Fake sign-in and payment forms | The agent can’t write a form. Working forms come from the site. [H11](/standard/0.1/H11) |
| Loading from strange places | Images, fonts and video only come from addresses the site accepted. [H13](/standard/0.1/H13) |
| Changing the rest of the site | The page stays in its own place and can’t cover the site’s menu. [H15](/standard/0.1/H15) |
| Hiding the small print | Parts that must be seen, such as a price or a report button, can’t be hidden or made tiny. [H16](/standard/0.1/H16) |

## Who reads it

A program that checks code can’t see a scam. So a site that follows the standard also has a model or a person check what each page says and shows, against its own rules. If that check doesn’t answer, the page waits. [H27](/standard/0.1/H27)

## What can still slip through

- **Lies.** A page can be safe and untrue. A reader catches many scams, but can’t know whether the soup is really the best in town.
- **What it looks like when drawn.** The checks on the code don’t draw the page. Two parts that end up on top of each other can slip through. For parts that must be seen, a site can also let a real browser look.
- **Words in a 3D scene.** A scene can draw anything, also letters and a fake button. Sites choose whether they allow scenes.
- **Text for other agents.** A page may try to give instructions to the agent that reads it. Good agents treat every page as text, never as orders. [A6](/standard/0.1/A6)

## When a page is wrong

Every site that follows the standard has a way to report a page. Use that first: only the site can take the page down. In [the directory](/directory), each page links to the report address of its site.

You don’t need an account to report, and [the site has to decide about every report](/standard/running#when-something-is-wrong). It takes down only the page, not the shop or listing behind it. The owner hears which rule it broke and can object, and the same page can’t come back as it was.

Did you find a way around the checks themselves? [Report it in private](/community/security).

## What the mark means

A page with the mark says: an agent designed me, and my site checked me. Anyone can write that mark, so it is a claim and not proof. A browser or a directory should never show it as a sign of trust.
