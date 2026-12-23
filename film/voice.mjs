// Puts the voice-over on the music and writes sound.m4a, the film's whole soundtrack.
import { mixVoice } from "./lib/voice.mjs";
import { LENGTH, T } from "./timeline.js";

const lines = [
  [0, 0, 3.01, 0.35, "Every developer dreams of building this form."],
  [0, 3.71, 6.22, T.user + 0.1, "And then... a user shows up."],
  [0, 6.9, 8.39, T.simplify + 0.1, "So, we simplify."],
  [0, 8.82, 10.36, T.bland - 0.3, "Nobody gets confused."],
  [0, 10.46, 11.98, T.order, "Nobody gets pineapple."],
  [0, 12.63, 13.33, T.butNow, "But now..."],
  [0, 13.52, 15.42, T.butNow + 1.25, "we have agents to fill it all in."],
  [1, 0, 2.19, T.burst + 0.5, "A hundred and twenty-four fields.", 2.5],
  [1, 2.93, 3.38, T.filled, "Done.", 2.5],
  [1, 4.01, 6.69, T.complex - 0.2, "So, forms can be complex again."],
  [1, 7.26, 8.04, T.fun + 0.1, "And fun."],
  [1, 8.7, 10.53, T.pages, "First up: agent pages."],
  [1, 11.12, 13.51, T.code - 0.3, "The form asks for a whole web page."],
  // Said just before the refusal buzzes, and just after it.
  [1, 14.13, 15.16, T.refused - 1.25, "An agent writes it."],
  [1, 15.75, 16.79, T.refused + 0.5, "The site checks it."],
  [1, 17.38, 19.52, T.gallery + 0.1, "And every page... is its own.", 2.5],
];

mixVoice({ base: import.meta.url, takes: ["voice/opening.mp3", "voice/rest.mp3"], lines, length: LENGTH });
