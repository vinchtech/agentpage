// Composes the soundtrack from timeline.js and writes music.m4a (needs ffmpeg). No samples: every sound is made here.
import { spawnSync } from "node:child_process";
import { writeFileSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { MELODY } from "./melody.js";
import { LENGTH, T, POP, popAt, CUT, cutAt, typing } from "./timeline.js";

const SR = 48000, N = Math.ceil(LENGTH * SR), TAU = Math.PI * 2;
const bus = () => [new Float32Array(N), new Float32Array(N)];
const music = bus(), drums = bus(), fx = bus(), wet = bus();
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 1073741823.5 - 1; };
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

function add(to, at, dur, fn, { gain = 1, pan = 0, send = 0 } = {}) {
  const from = Math.round(at * SR), len = Math.round(dur * SR);
  const l = gain * Math.cos(((pan + 1) * Math.PI) / 4) * 1.2, r = gain * Math.sin(((pan + 1) * Math.PI) / 4) * 1.2;
  for (let i = 0; i < len; i++) {
    const n = from + i;
    if (n < 0) continue;
    if (n >= N) break;
    const v = fn(i / SR) * Math.min(1, (len - i) / 200);
    to[0][n] += v * l; to[1][n] += v * r;
    if (send) { wet[0][n] += v * l * send; wet[1][n] += v * r * send; }
  }
}

// ---- instruments
const ducks = [];
const kick = (t, g = 1) => { ducks.push(t); add(drums, t, 0.32, (s) => Math.sin(TAU * (46 * s + 9 * (1 - Math.exp(-s * 32)))) * Math.exp(-s * 9) + (s < 0.004 ? rnd() * 0.4 : 0), { gain: 0.85 * g }); };
const clap = (t, g = 1) => { let lp = 0; add(drums, t, 0.22, (s) => { const n = rnd(); lp += (n - lp) * 0.35; const e = Math.exp(-s * 24) + [0.01, 0.021].reduce((a, d) => a + (s > d ? Math.exp(-(s - d) * 60) * 0.7 : 0), 0); return (n - lp) * e; }, { gain: 0.3 * g, send: 0.25 }); };
const hat = (t, g = 1, open = false) => { let a = 0; add(drums, t, open ? 0.2 : 0.05, (s) => { const n = rnd(), v = n - a; a = n; return v * Math.exp(-s * (open ? 16 : 80)); }, { gain: 0.1 * g, pan: 0.25 }); };
const bass = (t, m, d, g = 1) => { const f = hz(m); let lp = 0; add(music, t, d, (s) => { const p = (f * s) % 1, saw = 2 * p - 1; lp += (saw - lp) * (0.04 + 0.16 * Math.exp(-s * 14)); return (lp * 0.8 + Math.sin(TAU * f * s) * 0.6) * Math.min(1, s * 300) * Math.min(1, (d - s) * 60); }, { gain: 0.34 * g }); };
const keys = (t, notes, d, g = 1) => notes.forEach((m, i) => { const f = hz(m); add(music, t + i * 0.004, d, (s) => Math.sin(TAU * f * s + 1.7 * Math.exp(-s * 7) * Math.sin(TAU * f * 2 * s) + 0.5 * Math.exp(-s * 20) * Math.sin(TAU * f * 7 * s)) * Math.exp(-s * 2.6) * Math.min(1, s * 400) * Math.min(1, (d - s) * 40), { gain: 0.105 * g, pan: (i / notes.length - 0.4) * 0.8, send: 0.22 }); });
const pluck = (t, m, g = 1, pan = 0) => { const f = hz(m); add(music, t, 0.35, (s) => (Math.sin(TAU * f * s) + 0.4 * Math.sin(TAU * f * 3 * s) * Math.exp(-s * 20)) * Math.exp(-s * 13) * Math.min(1, s * 800), { gain: 0.13 * g, pan, send: 0.35 }); };
const bell = (t, m, g = 1) => { const f = hz(m); add(fx, t, 1.1, (s) => (Math.sin(TAU * f * s + 1.2 * Math.exp(-s * 6) * Math.sin(TAU * f * 3.5 * s)) + 0.35 * Math.sin(TAU * f * 2 * s)) * Math.exp(-s * 4.2) * Math.min(1, s * 900), { gain: 0.24 * g, send: 0.4 }); };
const pad = (t, notes, d, g = 1) => notes.forEach((m, i) => { const f = hz(m); add(music, t, d, (s) => { let v = 0; for (let h = 1; h < 6; h++) v += (Math.sin(TAU * f * h * 1.003 * s + i) + Math.sin(TAU * f * h * 0.997 * s)) / h ** 1.6; return v * Math.min(1, s * 14) * Math.exp(-s * 0.8) * Math.min(1, (d - s) * 5); }, { gain: 0.05 * g, pan: i % 2 ? 0.5 : -0.5, send: 0.4 }); });
// ---- effects
const click = (t, g = 1) => add(fx, t, 0.03, (s) => (rnd() * 0.5 + Math.sin(TAU * 2100 * s)) * Math.exp(-s * 260), { gain: 0.26 * g });
const press = (t) => { click(t, 1.4); click(t + 0.07, 0.8); };
const buzz = (t) => [0, 0.13].forEach((d) => add(fx, t + d, 0.1, (s) => Math.sign(Math.sin(TAU * 131 * s)) * 0.6 + Math.sign(Math.sin(TAU * 139 * s)) * 0.4, { gain: 0.17 }));
const boom = (t, g = 1) => { ducks.push(t); add(fx, t, 1.6, (s) => Math.sin(TAU * (34 * s + 5 * (1 - Math.exp(-s * 14)))) * Math.exp(-s * 2.6), { gain: 0.8 * g }); let lp = 0; add(fx, t, 0.9, (s) => { lp += (rnd() - lp) * 0.3 * Math.exp(-s * 5); return lp * Math.exp(-s * 5); }, { gain: 0.6 * g, send: 0.5 }); };
const sweep = (t, d, g = 1, up = true) => { let lp = 0, last = 0; add(fx, t, d, (s) => { const k = up ? s / d : 1 - s / d; const n = rnd(); lp += (n - lp) * (0.02 + 0.5 * k * k); const v = lp - last * 0.6; last = lp; return v * (up ? k * k : k); }, { gain: 0.5 * g, send: 0.2 }); };
const drop = (t, i) => add(fx, t, 0.3, (s) => Math.sin(TAU * (hz(76 - (i % 9) * 2) * (s - 1.5 * s * s))) * Math.exp(-s * 9), { gain: 0.16, pan: i % 2 ? 0.4 : -0.4, send: 0.2 });

// ---- harmony
const F = [53, 57, 60, 64, 67], G = [55, 59, 62, 64, 69], Em = [52, 59, 62, 67, 71], Am = [57, 60, 64, 67, 71], Dm = [50, 57, 60, 65, 69];
const PENTA = [72, 74, 76, 79, 81, 84];
const every = (from, to, by, fn) => { for (let i = 0, t = from; t < to - 1e-6; t = from + ++i * by) fn(t, i); };
const melody = (t, g = 1, up = 0) => MELODY.forEach((n, i) => bell(t + i * 0.25, PENTA[n] + up, g));

function groove(from, to, chords, on = {}) {
  const { kicks = true, claps = true, hats = true, low = true, chord = true, arp = false, gain = 1 } = on;
  every(from, to, 0.5, (t, i) => {
    const c = chords[Math.floor(i / 4) % chords.length], root = c[0] - 12 > 43 ? c[0] - 24 : c[0] - 12;
    if (kicks) kick(t, gain);
    if (claps && i % 2) clap(t, gain);
    if (hats) { hat(t + 0.25, 1.3 * gain, i % 4 === 3); hat(t + 0.125, 0.5 * gain); hat(t + 0.375, 0.6 * gain); }
    if (low) { bass(t, root, 0.2, gain); bass(t + 0.25, root + (i % 4 === 2 ? 7 : 12), 0.13, gain * 0.8); if (i % 4 === 3) bass(t + 0.375, root + 10, 0.1, gain * 0.7); }
    if (chord) { if (i % 4 === 0) keys(t, c, 0.4, gain); if (i % 4 === 1) keys(t + 0.25, c, 0.3, gain * 0.9); if (i % 4 === 3) keys(t, c, 0.24, gain * 0.8); }
    if (arp) for (let k = 0; k < 4; k++) pluck(t + k * 0.125, c[(i * 4 + k * 2) % 5] + 12 + (k % 2) * 12, 0.7 * gain, k % 2 ? 0.5 : -0.5);
  });
}
const muzak = (from, to) => every(from, to, 0.5, (t, i) => add(music, t, 0.3, (s) => Math.sin(TAU * hz([72, 76, 79, 76][i % 4]) * s) * Math.exp(-s * 8) * Math.min(1, s * 300), { gain: 0.14 }));
const keystrokes = ({ at, every: by, text }, g = 0.6, skip = 1) => [...text].forEach((_, i) => i % skip === 0 && click(at + i * by, g * (0.75 + 0.25 * Math.abs(rnd()))));

// ---- 1. The dream
groove(0, T.user, [F, G, Em, Am], { claps: true });
POP.forEach((_, i) => i >= 8 && pluck(popAt(i), PENTA[(i * 2) % 6] + (i % 3 === 0 ? 12 : 0), 1.1, i % 2 ? 0.4 : -0.4));
// ---- 2. The user: only a tiptoeing bass
every(T.user, T.closed, 0.5, (t, i) => { bass(t, [45, 48, 44, 47, 43, 46, 42, 45, 41, 44, 40, 43][i % 12], 0.12, 0.9); hat(t + 0.25, 0.8); });
[T.hydration, T.angle - 0.25, T.closed].forEach(press);
keystrokes(typing.hydration, 1); keystrokes(typing.angle, 1);
buzz(9); buzz(T.angle + 1);
sweep(T.closed + 0.08, 0.25, 0.9, false);
// ---- 3. Simplify: every few boxes the band loses a player
groove(T.simplify, 15.5, [F, G]);
groove(15.5, 16.5, [Em], { chord: false, claps: false });
groove(16.5, 17, [Am], { chord: false, claps: false, low: false, hats: false });
CUT.forEach((_, i) => drop(cutAt(i) + 0.05, i));
boom(T.bland, 0.35);
muzak(18, 20.5);
press(T.order - 0.65); press(T.order);
// ---- 4. But now
sweep(20.4, 0.6, 0.8);
boom(T.butNow); pad(T.butNow, [41, 53, 57, 60, 64], 1.3, 1.5);
boom(T.butNow + 1.25, 0.9); pad(T.butNow + 1.25, [43, 55, 59, 62, 69], 2.2, 1.5);
every(23, T.chat, 0.25, (t, i) => clap(t, 0.3 + i * 0.09));
every(T.chat, 27, 0.5, (t, i) => { kick(t, 0.5); [0, 0.125, 0.25, 0.375].forEach((d, k) => pluck(t + d, [57, 64, 67, 72][k] + (i % 2) * 12, 0.35 + i * 0.08, k % 2 ? 0.4 : -0.4)); });
keystrokes(typing.chat, 0.5, 3);
sweep(26, 1.25, 0.8); press(T.send);
// ---- 5. Everything
boom(T.burst, 0.8);
groove(T.burst, T.melody - 0.5, [F, G, Em, Am], { arp: true });
every(T.burst + 0.5, T.filled, 0.0625, (t, i) => pluck(t, PENTA[(i * 5) % 6] + 12, 0.3, Math.sin(i)));
groove(T.melody - 0.5, T.fun, [Dm, F], { chord: false, hats: false });
melody(T.melody, 1.25);
groove(T.fun, T.pages - 0.5, [F, G], { arp: true }); boom(T.fun, 0.5);
melody(T.fun, 0.7, 12);
sweep(T.pages - 0.6, 0.6, 0.7);
// ---- 6. Agent pages
boom(T.pages); pad(T.pages, [41, 53, 57, 60, 64, 67], 2.4, 1.6);
muzak(T.template, T.code);
boom(T.code, 0.4);
groove(T.code, T.refused, [Dm, F], { claps: false, chord: false, arp: true, gain: 0.85 });
every(T.code + 0.1, T.refused - 0.3, 0.0625, (t) => click(t, 0.22));
buzz(T.refused);
every(T.refused + 0.5, T.fixed, 0.25, (t) => hat(t, 1));
every(T.fixed, T.fixed + 0.3, 0.05, (t) => click(t, 0.8));
[76, 79, 84].forEach((m, i) => bell(T.published + i * 0.07, m, 0.9));
sweep(T.zoom - 0.1, 0.8, 0.9);
boom(T.gallery, 0.9);
groove(T.gallery, T.end, [F, G, Em], { arp: true });
melody(T.gallery, 0.9); melody(T.gallery + 2, 0.9); melody(T.gallery + 4, 0.6, 12);
[1, 2, 3, 4].forEach((i) => sweep(T.gallery + i - 0.12, 0.3, 0.5, false));
// ---- 7. The end
boom(T.end); pad(T.end, [41, 53, 57, 60, 64, 67], 2.2, 1.5);
groove(T.end + 1, T.end + 3, [G], { kicks: true, claps: false, chord: false, gain: 0.7 });
keystrokes(typing.install, 0.9);
melody(T.end + 2, 1.1);
boom(T.end + 4, 0.6); pad(T.end + 4, [48, 55, 60, 64, 67, 72], 1.0, 1.8); keys(T.end + 4, [60, 64, 67, 72], 1, 1.4);

// ---- mix: the music dips under every kick, plus a small room
const duck = new Float32Array(N).fill(1);
for (const t of ducks) for (let i = Math.max(0, Math.round(t * SR)), s = 0; s < 0.24 * SR && i + s < N; s++) duck[i + s] = Math.min(duck[i + s], 0.35 + 0.65 * (s / (0.24 * SR)) ** 1.3);
const room = bus();
wet.forEach((input, c) => {
  for (const [ms, fb] of [[29.7, 0.77], [37.1, 0.75], [41.1, 0.73], [43.7, 0.71]]) {
    const len = Math.round(((ms + c * 0.9) * SR) / 1000), line = new Float32Array(len);
    let lp = 0;
    for (let i = 0, p = 0; i < N; i++, p = (p + 1) % len) { const v = line[p]; lp += (v - lp) * 0.45; line[p] = input[i] + lp * fb; room[c][i] += v * 0.22; }
  }
});
let peak = 0;
const mix = [0, 1].map((c) => { const out = new Float32Array(N); for (let i = 0; i < N; i++) { out[i] = Math.tanh((music[c][i] * duck[i] + drums[c][i] * 0.8 + fx[c][i] + room[c][i] * (0.5 + 0.5 * duck[i])) * 1.15); peak = Math.max(peak, Math.abs(out[i])); } return out; });
const wav = Buffer.alloc(44 + N * 4);
wav.write("RIFF", 0); wav.writeUInt32LE(36 + N * 4, 4); wav.write("WAVEfmt ", 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(2, 22); wav.writeUInt32LE(SR, 24); wav.writeUInt32LE(SR * 4, 28); wav.writeUInt16LE(4, 32); wav.writeUInt16LE(16, 34); wav.write("data", 36); wav.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) { const fade = Math.min(1, (N - i) / (0.25 * SR)); for (const c of [0, 1]) wav.writeInt16LE(Math.round((mix[c][i] / peak) * 0.92 * fade * 32767), 44 + i * 4 + c * 2); }
const file = (n) => fileURLToPath(new URL(n, import.meta.url));
writeFileSync(file("music.wav"), wav);
const { status } = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-i", file("music.wav"), "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", "48000", "-c:a", "aac", "-b:a", "192k", file("music.m4a")], { stdio: "inherit" });
rmSync(file("music.wav"));
process.exit(status);
