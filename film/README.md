# The film

A one minute film: forms got simple because people had to fill them in. Agents fill them in now, so they can be complex again, and agent pages are the first of them.

It is a web page. Every frame is drawn from the time alone, so it plays live in a browser and renders to video frame by frame.

```bash
npx serve film
```

Open the address it prints, or add `?tall` for the 9:16 version.

## Change it

| File | What is in it |
| --- | --- |
| `timeline.js` | All moments and captions. Picture and sound both follow it |
| `form.js` | The pizza form: 28 boxes, 124 fields |
| `pages.mjs` | The agent pages. Runs them through the real check and writes `pages.js` (run `pnpm build` first) |
| `film.js` | Camera, pointer, caption bar and scenes |
| `music.mjs` | Composes `music.m4a`; no samples |
| `voice.mjs` | Puts the lines from `voice/` on the music and writes `sound.m4a`, the sound of the film |

The refused draft in the film shows the real error pagebyagent gives for it.

## Make the videos

Needs ffmpeg and Playwright.

```bash
npm i --no-save playwright && npx playwright install chromium-headless-shell
node film/pages.mjs && node film/music.mjs && node film/voice.mjs
node film/render.mjs
node film/render.mjs --tall
```

They end up in `film/out/`, which git ignores. `--at=12,30.5` makes stills of those seconds instead.

The voice is an AI voice, made with ElevenLabs.

The fonts are under the SIL Open Font License, see `fonts/LICENSES.txt`.
