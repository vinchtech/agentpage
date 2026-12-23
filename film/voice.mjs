// Puts the voice-over on the music and writes sound.m4a, the film's whole soundtrack (needs ffmpeg).
// The two recordings in voice/ hold all lines after each other; LINES says which part to say when.
import { spawnSync } from "node:child_process";
import { rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { LENGTH, T } from "./timeline.js";

const file = (n) => fileURLToPath(new URL(n, import.meta.url));
const TAKES = ["voice/opening.mp3", "voice/rest.mp3"];
/** [take, first and last second of the line in that recording (measured from the silences), when to say it in the film, the words, extra dB over loud music] */
export const LINES = [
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
const BEFORE = 0.04, AFTER = 0.1;

const ffmpeg = (args) => {
  const { status, stderr } = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-y", ...args], { encoding: "utf8" });
  if (status) throw new Error(stderr);
  return stderr;
};
const loudness = (path) => Number(ffmpeg(["-i", path, "-af", "ebur128", "-f", "null", "-"]).match(/Summary:[\s\S]*?I:\s+(-?[\d.]+) LUFS/)[1]);

const gains = TAKES.map((take) => -16 - loudness(file(take)));
const cuts = LINES.map(([take, from, to, at, , louder = 0], i) => {
  const next = LINES[i + 1]?.[0] === take ? LINES[i + 1][1] : Infinity;
  const a = Math.max(0, from - BEFORE), b = Math.min(to + AFTER, next - 0.02), ms = Math.round((at - (from - a)) * 1000);
  return `[${take + 1}:a]atrim=${a}:${b},asetpts=PTS-STARTPTS,aresample=48000,volume=${gains[take] + louder}dB,afade=t=in:d=0.02,afade=t=out:st=${b - a - 0.05}:d=0.05,adelay=${ms}:all=1[l${i}]`;
});
const graph = [
  ...cuts,
  `${LINES.map((_, i) => `[l${i}]`).join("")}amix=${LINES.length}:normalize=0:duration=longest,highpass=f=80,acompressor=threshold=0.12:ratio=2.5:attack=8:release=120:makeup=1.3,aformat=channel_layouts=stereo,apad=whole_dur=${LENGTH},asplit[voice][key]`,
  // The music steps back while someone talks.
  "[0:a]volume=-3dB[music];[music][key]sidechaincompress=threshold=0.02:ratio=6:attack=40:release=450[under]",
  `[under][voice]amix=2:normalize=0:duration=first,atrim=0:${LENGTH}[mix]`,
].join(";");
const inputs = ["music.m4a", ...TAKES].flatMap((n) => ["-i", file(n)]);
const mixed = file("mix.wav");
ffmpeg([...inputs, "-filter_complex", graph, "-map", "[mix]", "-ar", "48000", "-c:a", "pcm_f32le", mixed]);
ffmpeg(["-i", mixed, "-af", `volume=${-14 - loudness(mixed)}dB,aresample=192000,alimiter=limit=0.82:level=0:attack=3:release=60,aresample=48000`, "-c:a", "aac", "-b:a", "256k", file("sound.m4a")]);
rmSync(mixed);
