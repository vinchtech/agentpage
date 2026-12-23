// Puts spoken lines on the music. The recordings hold many lines after each other; `lines` says which part to say when.
import { spawnSync } from "node:child_process";
import { rmSync } from "node:fs";
import { fileURLToPath } from "node:url";

const BEFORE = 0.04, AFTER = 0.1;

const ffmpeg = (args) => {
  const { status, stderr } = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-y", ...args], { encoding: "utf8" });
  if (status) throw new Error(stderr);
  return stderr;
};
const loudness = (path) => Number(ffmpeg(["-i", path, "-af", "ebur128", "-f", "null", "-"]).match(/Summary:[\s\S]*?I:\s+(-?[\d.]+) LUFS/)[1]);

/** `lines`: [take, first and last second of the line in that recording (measured from the silences), when to say it in the film, the words, extra dB over loud music] */
export function mixVoice({ base, music = "music.m4a", takes, lines, length, out = "sound.m4a" }) {
  const file = (n) => fileURLToPath(new URL(n, base));
  const gains = takes.map((take) => -16 - loudness(file(take)));
  const cuts = lines.map(([take, from, to, at, , louder = 0], i) => {
    const next = lines[i + 1]?.[0] === take ? lines[i + 1][1] : Infinity;
    const a = Math.max(0, from - BEFORE), b = Math.min(to + AFTER, next - 0.02), ms = Math.round((at - (from - a)) * 1000);
    return `[${take + 1}:a]atrim=${a}:${b},asetpts=PTS-STARTPTS,aresample=48000,volume=${gains[take] + louder}dB,afade=t=in:d=0.02,afade=t=out:st=${b - a - 0.05}:d=0.05,adelay=${ms}:all=1[l${i}]`;
  });
  const graph = [
    ...cuts,
    `${lines.map((_, i) => `[l${i}]`).join("")}amix=${lines.length}:normalize=0:duration=longest,highpass=f=80,acompressor=threshold=0.12:ratio=2.5:attack=8:release=120:makeup=1.3,aformat=channel_layouts=stereo,apad=whole_dur=${length},asplit[voice][key]`,
    // The music steps back while someone talks.
    "[0:a]volume=-3dB[music];[music][key]sidechaincompress=threshold=0.02:ratio=6:attack=40:release=450[under]",
    `[under][voice]amix=2:normalize=0:duration=first,atrim=0:${length}[mix]`,
  ].join(";");
  const inputs = [music, ...takes].flatMap((n) => ["-i", file(n)]);
  const mixed = file(out).replace(/\.\w+$/, "-mix.wav");
  ffmpeg([...inputs, "-filter_complex", graph, "-map", "[mix]", "-ar", "48000", "-c:a", "pcm_f32le", mixed]);
  ffmpeg(["-i", mixed, "-af", `volume=${-14 - loudness(mixed)}dB,aresample=192000,alimiter=limit=0.82:level=0:attack=3:release=60,aresample=48000`, "-c:a", "aac", "-b:a", "256k", file(out)]);
  rmSync(mixed);
}
