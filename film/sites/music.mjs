import { createSynth, F, G, Em, Am, Dm, PENTA } from "../lib/synth.mjs";
import { BONKS, CLAIMS, FIXES, FLY, LAND, LENGTH, OUT, PAPERS, T, typing } from "./timeline.js";

const { kick, clap, hat, bass, keys, pluck, bell, pad, press, boom, sweep, drop, every, melody, groove, muzak, keystrokes, finish } = createSynth(LENGTH);
const tiptoe = (from, to, g = 1) => every(from, to, 0.5, (t, i) => { bass(t, [45, 48, 44, 47, 43, 46, 42, 45][i % 8], 0.12, 0.9 * g); hat(t + 0.25, 0.8 * g); });

// ---- The wall fills up
LAND.forEach((t, i) => { pluck(t, PENTA[i % 6] + (i > 5 ? 12 : 0), 1.2, i % 2 ? 0.4 : -0.4); clap(t, i % 2 ? 0.5 : 0); });
groove(0, 4.5, [F, G], { claps: false, gain: 0.75 });
FLY.forEach((t) => sweep(t, 0.9, 0.55));
FLY.forEach((t, i) => bell(t + 0.95, PENTA[i % 6], 0.6));
// ---- 1. Elatage
groove(5.5, T.noMenu, [F, G, Em, Am], { gain: 0.8 });
press(T.pancakes);
[0, 0.25, 0.5, 0.75, 1, 1.25].forEach((d, i) => pluck(T.stack + d, PENTA[i], 1.1));
boom(T.noMenu, 0.5); // and then nothing: there is no menu
pluck(T.ramen, 76, 1.2); pluck(T.harry, 81, 1.2);
// ---- 2. Shippibility: a list has no tune
groove(18, T.list, [F, G], { gain: 0.75 });
muzak(T.list, T.own);
groove(T.own + 0.25, T.techno, [Dm, G], { arp: true, gain: 0.8 });
press(T.pirates); clap(T.pirates);
every(T.techno, FLY[2], 0.5, (t) => { kick(t, 1.05); hat(t + 0.25, 1.8, true); });
every(T.techno, FLY[2], 0.125, (t, i) => { if (i % 4) bass(t, [33, 33, 45, 33, 36, 33, 48, 31][i % 8], 0.1, t < T.looks ? 0.5 : 0.75); });
every(T.looks + 0.75, FLY[2], 0.25, (t, i) => pluck(t, [69, 72, 69, 75, 69, 72, 76, 75][i % 8], 1, i % 2 ? 0.6 : -0.6));
// ---- 3. Manolea: everybody says it, then somebody shows it
groove(33.5, T.anybody, [F, Em], { claps: false, gain: 0.7 });
CLAIMS.forEach((t) => press(t));
muzak(T.anybody, T.prove - 0.5);
sweep(T.prove - 0.3, 0.8, 0.8);
boom(T.prove + 0.5); pad(T.prove + 0.5, [41, 53, 57, 60, 64], 3.4, 1.3);
// ---- 4. Derivite
groove(45.5, T.one, [Am, Em], { claps: false, hats: false, gain: 0.65 });
sweep(T.one - 0.4, 0.5, 0.6);
groove(T.one, T.verified, [Am, F], { gain: 0.75 });
every(T.verified, FLY[4], 1, (t, i) => bass(t, [45, 41][i % 2], 0.6, 0.7));
[76, 81, 84].forEach((m, i) => bell(T.from + 0.2 + i * 0.08, m, 0.8));
// ---- 5. Mijn Pop-up
groove(59.5, FLY[5], [F, Dm, G, Am], { gain: 0.78 });
PAPERS.forEach((t, i) => { pluck(t, PENTA[i + 1], 1.6); pluck(t + 0.06, PENTA[i + 2] + 12, 1.3); });
[84, 88].forEach((m, i) => bell(T.keeps + 0.7 + i * 0.09, m, 0.8));
press(T.keeps + 1.75); bell(T.keeps + 1.8, 91, 0.6);
// ---- 6. Games AI Made
tiptoe(70.5, T.click - 0.25, 0.9);
press(T.click); sweep(T.click - 0.35, 0.4, 0.5);
groove(T.click + 0.25, FLY[6], [Am], { chord: false, arp: true, gain: 0.8 });
BONKS.forEach((t, i) => { drop(t, i); clap(t, 0.9); bell(t, 60 + i * 2, 0.5); });
// ---- 7. Peperbus: it starts to rain
groove(82, T.under, [G, Em], { gain: 0.75 });
press(T.under); clap(T.under);
every(T.under + 0.5, T.then, 0.125, (t, i) => pluck(t, PENTA[(i * 5 + (i >> 2)) % 6] + (i % 3 ? 12 : 0), 0.75, ((i * 7) % 9) / 4.5 - 1));
every(T.going, T.then, 1, (t, i) => { kick(t, 0.8); pad(t, [[50, 57, 62], [48, 55, 60]][i % 2], 1, 0.9); });
// ---- 8. The wall of shame
boom(T.then, 0.6);
tiptoe(T.wall + 0.25, FIXES[0], 0.95);
press(T.deleted); press(T.missing + 0.4);
FIXES.forEach((t, i) => { clap(t, 1.2); press(t); kick(t, 0.8); drop(t + 0.1, i); });
bell(T.comma + 1, 72, 0.9); // after the last word, one small sound
// ---- All together
sweep(OUT - 0.3, 1, 0.9);
groove(T.eight, T.template, [F], { kicks: false, claps: false, low: false, arp: true, gain: 0.6 });
groove(T.template, T.end - 0.25, [G, Em, Am], { arp: true, gain: 0.72 });
melody(T.look, 0.35);
[76, 79, 84].forEach((m, i) => bell(T.facts + 0.6 + i * 0.08, m, 0.8));
sweep(T.end - 0.6, 0.6, 0.8);
boom(T.end); pad(T.end, [41, 53, 57, 60, 64], 1.75, 1.4);
groove(T.end + 2, 125.5, [F, G], { claps: false, arp: true, gain: 0.75 });
keystrokes(typing.install, 0.8);
[60, 64, 67, 72].forEach((m) => { bell(125.5, m, 0.5); }); kick(125.5); keys(125.5, F, 0.9);

finish(new URL("music.m4a", import.meta.url));
