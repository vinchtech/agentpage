# The films

| Film | Length | Story |
| --- | --- | --- |
| `film/` | 1:00 | Forms got simple because people had to fill them in. Agents fill them in now, so they can be complex again, and agent pages are the first of them |
| `film/directory/` | 2:15 | A pizza restaurant joins a directory where every page comes from one template. With agent pages it gets a page of its own, and the directory stays safe |

Each film is a web page. Every frame is drawn from the time alone, so it plays live in a browser and renders to video frame by frame.

```bash
npx serve film
```

Open the address it prints, with `/directory/` behind it for the second film. Add `?tall` for the 9:16 version.

## Change it

Both films have these files, the second one in `directory/`. What they share is in `lib/`.

| File | What is in it |
| --- | --- |
| `timeline.js` | All moments and captions. Picture and sound both follow it |
| `form.js` | First film only: the pizza form, 28 boxes and 124 fields |
| `directory/art.js`, `directory/site.css` | Second film only: the dishes, the street, and the look of the directory |
| `pages.mjs` | The agent pages. Runs them through the real check and writes `pages.js` (run `pnpm build` first) |
| `film.js` | Camera, pointer, caption bar and scenes |
| `music.mjs` | Composes `music.m4a`; no samples |
| `voice.mjs` | Puts the lines from `voice/` on the music and writes `sound.m4a`, the sound of the film |

The refused pages in both films show the real errors pagebyagent gives for them. The decision model in the second film is the directory's own check: pagebyagent has none built in, a site adds one with `beforePublish`. Its percentages are examples.

## Make the videos

Needs ffmpeg and Playwright.

```bash
npm i --no-save playwright && npx playwright install chromium-headless-shell
node film/pages.mjs && node film/music.mjs && node film/voice.mjs
node film/render.mjs
node film/render.mjs --tall
```

For the second film, run the scripts in `film/directory/` and render with `--film=directory`.

They end up in `film/out/`, which git ignores. `--at=12,30.5` makes stills of those seconds instead.

The voice is an AI voice, made with ElevenLabs.

The fonts are under the SIL Open Font License, see `fonts/LICENSES.txt`.
