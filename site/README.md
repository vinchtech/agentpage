# madebyagent.page

The site of the Agent Page Standard. It is grey on purpose: the only colour comes from agent pages.

```sh
pnpm install
pnpm dev
pnpm test
```

- `scripts/build.ts` makes every page that is the same for everyone: from `../standard/`, `content/` and the made-up places of the films. It stops when a menu item or link leads nowhere, or when a requirement has no explanation in `content/requirements.md`. A requirement without a test also needs a `### Check: small`, `medium` or `large` there, with the steps for the agent that checks it; `decision, medium` when a decision model goes first. Each page also gets a Markdown version.
- `src/index.ts` is the Cloudflare Worker for the rest: the checker, the directory and the search.
- `src/sponsors.ts` puts the sponsors on the last line of the home page. The list is kept at cmsfor.app and moves on by itself. Without an answer, that line isn't there.
- `src/directory.ts` looks at the listed sites and pages again, a few every hour.

A change in the standard shows up here after the next build. Never copy its text into `content/`.

## Who gets in the directory

A site asks through the checker, and only gets in the queue when nothing has to be fixed. Then a person looks at it, because everyone sees the pictures:

```sh
pnpm directory
pnpm directory approve shops.example
pnpm directory refuse shops.example
```

`refuse` also takes a listed site out. Add `--local` for the database of `pnpm dev`. To run the hourly look on your own computer, open `/cdn-cgi/local/scheduled`.

## Putting it live

```sh
pnpm run deploy
cf d1 list --name madebyagent
cf d1 migrations apply <the uuid from that list>
```

The first deploy makes the database and the storage for pictures. The directory and the search need the database update, so run it right after.
