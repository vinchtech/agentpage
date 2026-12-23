# The films

| Film | Length | Story |
| --- | --- | --- |
| `film/` | 1:00 | Forms got simple because people had to fill them in. Agents fill them in now, so they can be complex again, and agent pages are the first of them |
| `film/directory/` | 2:35 | For people who run a directory: your template makes every restaurant look the same. Throw it out, keep only what has to be yours, and let their agents make the pages, safely |
| `film/sites/` | 2:07 | Eight websites where an agent designs the page, and what each of them gets out of it: Elatage, Shippibility, Manolea, Derivite, Mijn Pop-up, Games AI Made, Peperb.us and I Didn’t Ask For This |

Each film is a web page. Every frame is drawn from the time alone, so it plays live in a browser and renders to video frame by frame.

```bash
npx serve film
```

Open the address it prints, with `/directory/` or `/sites/` behind it for the other two. Add `?tall` for the 9:16 version.

## Change it

All films have these files, the second one in `directory/` and the third in `sites/`. What they share is in `lib/`.

| File | What is in it |
| --- | --- |
| `timeline.js` | All moments and captions. Picture and sound both follow it |
| `form.js` | First film only: the pizza form, 28 boxes and 124 fields |
| `directory/art.js`, `directory/site.css` | Second film only: the dishes, the street, and the look of the directory |
| `directory/pages/`, `directory/img/` | Second film only: the twelve restaurant pages, each in its own folder, and their pictures. `directory/spec.mjs` has the rules they are checked against |
| `directory/preview.mjs` | Checks one restaurant page and photographs it in every shape it is shown in |
| `sites/img/`, `sites/site.css` | Third film only: screenshots of the real websites, and the parts the four sites with example pages draw themselves |
| `pages.mjs` | The agent pages. Runs them through the real check and writes `pages.js` (run `pnpm build` first) |
| `film.js` | Camera, pointer, caption bar and scenes |
| `music.mjs` | Composes `music.m4a`; no samples |
| `voice.mjs` | Puts the lines from `voice/` on the music and writes `sound.m4a`, the sound of the film |

In the third film the strip above each page says what it is. An address means a screenshot of a page that is really online, from December 2026. Elatage was not open yet, and its restaurants are made up. Derivite, Mijn Pop-up, Games AI Made and Peperb.us show example pages that went through the real check, because makers had no pages there to show. The two confessions on the wall are examples of the site itself. Manolea has its own engine for its pages, not pagebyagent.

The refused pages in the first two films show the real errors pagebyagent gives for them. The decision model in the second film is the directory's own check: pagebyagent has none built in, a site adds one with `beforePublish`. Its percentages are examples.

## Make the videos

Needs ffmpeg and Playwright.

```bash
npm i --no-save playwright && npx playwright install chromium-headless-shell
node film/pages.mjs && node film/music.mjs && node film/voice.mjs
node film/render.mjs
node film/render.mjs --tall
```

For the other films, run the scripts in `film/directory/` or `film/sites/` and render with `--film=directory` or `--film=sites`.

They end up in `film/out/`, which git ignores. `--at=12,30.5` makes stills of those seconds instead.

The voice is an AI voice, made with ElevenLabs. The photographs in the restaurant pages were made with GPT Image 2.6 Sunburst; the restaurants and their addresses are made up.

The fonts are under the SIL Open Font License, see `fonts/LICENSES.txt`.
