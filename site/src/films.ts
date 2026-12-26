import { html, type Html } from "./html.ts";

export interface Film {
  slug: string;
  name: string;
  about: string;
  length: string;
}

export const FILMS: Record<"directory" | "forms", Film> = {
  directory: { slug: "directory", name: "Same directory, different pages", about: "You run a directory, and your template makes every place look the same. Throw it out, and keep only what has to be yours.", length: "2:35" },
  forms: { slug: "forms", name: "Why forms got boring", about: "Forms and templates got simple because people had to fill them in. Now their agents do.", length: "1:00" },
};

/** The picture of a film, which plays it. Without JavaScript it opens the film. */
export const player = (film: Film): Html =>
  html`<a class="play" href="/films/${film.slug}.mp4"><img src="/films/${film.slug}.jpg" width="1280" height="720" loading="lazy" alt=""><span><i></i><b>Play the film: ${film.name}</b> ${film.length}</span></a>`;
