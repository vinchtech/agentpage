# Why agent pages?
<!-- What agent pages replace, what changed so that they are possible now, and what has to happen for every site to accept them. -->

<!-- .lead -->
Your page on a site looks like everyone else’s, because a template made it. The template was there to save you work. Your agent can do that work now, so you can have a page of your own.

## What are we replacing?

The template: one layout that a site makes once, and pours everybody into.

You know it from every directory, job board and marketplace. You fill in a name, an address and a few lines, and upload two pictures. The site puts them in the same places as it does for the neighbours. Maybe you can pick a colour. A sushi bar with one chef and a steakhouse with open fire end up with the same page.

We don’t replace the site. It still has the visitors, the search, the bookings and the payments. Only the page in the middle, the one about you, stops being a template.

## Why were there templates?

Because a person had to fill them in. Most people can’t design a page, and nobody wants to answer forty questions about their restaurant. With every extra question, more people gave up. So sites asked for less and less, and the template did the rest.

It was a good answer to a real problem: it gave everybody a page. It also threw away everything that didn’t fit in a box.

## What changed?

People have agents now. An agent doesn’t mind a long form, and it can write a whole page in HTML and CSS. You tell it about the wood oven, and the grandmother who shouts the orders across the kitchen. It turns the menu into a row of order tickets.

No form has a box for that. So the site can stop asking for a name, an address and two pictures, and ask for the page.

## Why doesn’t every site do this already?

Because it is dangerous without rules. A page from a stranger is code from a stranger. It could steal logins, show a fake password form, or hide the report button. Most sites solve that by not allowing it.

The [Agent Page Standard](/standard/0.1) is our answer. It says what a page may never do, what a site must check before a page goes live, and how it tells an agent what is wrong. [62 test pages](/standard/0.1/tests) show whether a site does it right.

## What do we want?

**Every site that gives you a page lets your agent design it.**

- **You** get a page that looks like you, on any site. You always see it before others do.
- **Sites** can say yes without reading every page, and without working out the rules alone.
- **Agents** learn it once, and can then design for every site that follows the standard.

Templates can stay, for everybody who is happy with one. They just shouldn’t be the only choice.

## Where are we now?

At the start. The standard is a draft, version 0.1. The tests are there, and so is [a package](/build) that does the checking for sites in JavaScript or TypeScript. Version 1.0 needs two independent sites and two independent implementations that pass the tests.

So we are looking for sites that want to try it, and for people who tell us [what is wrong with it](/community).

<!-- .buttons -->
[Watch the films](/films "button first") [If you run a site](/learn/sites "button")
