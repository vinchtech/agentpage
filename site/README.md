# madebyagent.page

The site of the Agent Page Standard. It is grey on purpose: the only colour comes from agent pages.

```sh
pnpm install
pnpm dev
pnpm test
```

- `scripts/build.ts` makes every page that is the same for everyone: from `../standard/`, `content/` and the made-up places of the films. It stops when a menu item or link leads nowhere, or when something is missing in `content/requirements/`. Each page also gets a Markdown version.
- `content/requirements/` has one file for each requirement, and `scripts/requirements.ts` reads it. It starts with what the requirement means. Then `## Example`, with at least one `### Breaks it: …` and one `### Follows it: …`; `## How to follow it`; `## With pagebyagent` where the package does something; `## Tests`, with a reason for every test page; `## Goes with`, for related requirements; and `## Check: small`, `medium` or `large`, with the steps for the agent that checks it, or `decision, medium` when a decision model goes first. A requirement without a test must have that last one.
- `src/index.ts` is the Cloudflare Worker for the rest: the checker, the directory and the search.
- `src/blog.ts` passes `/blog` and everything under it on to cmsfor.app, which makes and serves the blog in the look of this site. The posts and the look are changed there, never here.
- `src/sponsors.ts` puts the sponsors on the last line of the home page. The list is kept at cmsfor.app and moves on by itself. Without an answer, that line isn't there.
- `src/directory.ts` looks at the listed sites again, and takes the picture of their front page.

## The components

`src/components.ts` has every component once (the film player is in `src/films.ts`), and `src/style.css` one chapter for each. Use one of these before you make a new one. A page never has its own HTML for something in this list.

| To show | Use |
| --- | --- |
| The title of a page, or the start of a section | `head` |
| An action: as a link, or in a form or script. One per page is `first` | `button`, `press` |
| A choice out of a few: on the page itself, or each a page of its own | `radios`, `filters` |
| The page before and after | `pager` |
| Nothing found, and what to do now | `empty` |
| A verdict or a state. Never something to press | `label` |
| Things with a number or key, a title and a text: rules, findings, search results | `rows`. With `big` for keys of a few characters, such as H9: a rule with MUST gets a solid block, one with only SHOULD an outline, and one without these words just the big key. In Markdown that goes by itself |
| A name and what it means | `terms`. In Markdown: a table with two columns. Their names don't show, so the sentence above has to say what they are |
| The rule a page is about | `callout` |
| Three columns or more | In Markdown: a table |
| A few short texts next to each other | `columns` |
| Boxes next to each other: cards, pictures, tests | `cells` |
| Inside `cells`: a link with a picture or a text, or a test page or example | `card`, `picture`, `exampleCase` |
| Code, a command, or a small sample | `code` |
| A film | `player` in `src/films.ts` |

In Markdown, a comment above a block says what it is: `<!-- .steps -->`, `.columns`, `.pictures`, `.checklist`, `.buttons` or `.lead`. An unknown one, or one above the wrong kind of block, stops the build.

Three rules keep them one family. What you read is open: lines between rows, no box, and one width for the first column everywhere (`--key`), so lists under each other line up. What you use or open has a box. A solid block means that you are here, that it is the main action, or that something has to be done.

There are no inline styles or scripts, because the site doesn't allow them. Every page also works without JavaScript.

A change in the standard shows up here after the next build. Never copy its text into `content/`.

## Who gets in the directory

A site asks through the checker, and only gets in the queue when nothing has to be fixed. Then a person looks at it, because everyone sees the pictures:

```sh
pnpm directory
pnpm directory approve shops.example "Small shops, each with a page its owner’s agent designed."
pnpm directory refuse shops.example
```

One entry is one website, never a page of it. Our own sites need no check. `ours` puts one in, or changes its name and line:

```sh
pnpm directory ours games.example "Example Games" "Games made with AI, each on a page its maker’s agent designed."
```

The browser that takes the pictures can’t draw 3D. Give such a site a picture yourself, and it stays: `pnpm directory picture games.example front.jpg`.

`refuse` also takes a listed site out. Add `--local` for the database of `pnpm dev`. To run that look on your own computer, open `/cdn-cgi/local/scheduled`.

## Putting it live

```sh
pnpm run deploy
cf d1 list --name madebyagent
cf d1 migrations apply <the uuid from that list>
```

The first deploy makes the database and the storage for pictures. The directory and the search need the database update, so run it right after.
