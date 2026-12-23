// Composes the soundtrack from timeline.js and writes music.m4a.
import { createSynth, F, G, Em, Am, Dm, PENTA } from "../lib/synth.mjs";
import { LENGTH, T, LAND, FALL, SHOUTS, typing, flipAt } from "./timeline.js";

const { kick, clap, hat, bass, keys, pluck, bell, pad, click, press, buzz, boom, sweep, drop, every, melody, groove, muzak, keystrokes, finish } = createSynth(LENGTH);
const tiptoe = (from, to, g = 1) => every(from, to, 0.5, (t, i) => { bass(t, [45, 48, 44, 47, 43, 46, 42, 45][i % 8], 0.12, 0.9 * g); hat(t + 0.25, 0.8 * g); });

// ---- 1. The city, your form and your template
groove(0, T.template, [F, G, Em, Am], { claps: true, gain: 0.8 });
SHOUTS.forEach(([t], i) => { clap(t, 0.8); pluck(t, PENTA[i % 3 + 2], 1.2); pluck(t + 0.1, PENTA[i % 3 + 3], 1.1); });
sweep(T.form - 0.35, 0.4, 0.5);
["name", "address", "menu0", "menu1", "menu2"].forEach((n) => keystrokes(typing[n], 0.7));
[0, 0.5].forEach((d) => press(T.pictures + d));
groove(T.template, T.nice, [F, G], { claps: false, arp: true, gain: 0.7 });
LAND.forEach((t, i) => bell(t, PENTA[i % 6] + (i > 5 ? 12 : 0), 0.55));
[72, 76, 79, 84].forEach((m, i) => bell(T.nice + i * 0.06, m, 0.7));
// ---- 2. The neighbours: with every same page the band loses a player
groove(T.neighbours, T.same1, [F, G], { gain: 0.8 });
groove(T.same1 + 0.25, T.same2, [Em], { claps: false, gain: 0.8 });
groove(T.same2, T.same3, [Am], { claps: false, chord: false, gain: 0.75 });
groove(T.same3, T.standOut, [Am], { claps: false, chord: false, low: false, hats: false, gain: 0.7 });
[T.same1, T.same2, T.same3].forEach((t, i) => { press(t); drop(t + 0.05, i * 2); });
[72, 76].forEach((m, i) => pluck(T.withSoup + i * 0.12, m, 1));
muzak(T.standOut, T.butNow - 1);
press(T.colour + 0.75); press(T.colour + 1.5);
every(T.mess, T.butNow - 1.5, 2, (t, i) => bass(t, [45, 43, 41][i % 3], 1.2, 0.7));
// ---- 3. But now
sweep(T.butNow - 0.6, 0.6, 0.8);
boom(T.butNow); pad(T.butNow, [41, 53, 57, 60, 64], 1.5, 1.5);
boom(T.agentPages, 0.9); pad(T.agentPages, [43, 55, 59, 62, 69], 2, 1.5);
FALL.forEach((t, i) => drop(t + 0.05, i));
// ---- 4. What stays yours, and the page that gets made
groove(T.keep, T.chat, [F, G], { claps: false, gain: 0.6 });
every(T.keep, T.booking - 0.5, 0.0625, (t) => click(t, 0.2));
[T.booking, T.report].forEach((t, i) => { press(t); [76, 83].forEach((m, k) => bell(t + 0.05 + k * 0.08, m + i * 3, 0.7)); });
[60, 64, 67, 72, 76].forEach((m, i) => pluck(T.theirs + 0.5 + i * 0.125, m, 0.7));
every(T.chat, T.send, 0.5, (t, i) => { kick(t, 0.45); [0, 0.125, 0.25, 0.375].forEach((d, k) => pluck(t + d, [57, 64, 67, 72][k] + (i % 2) * 12, 0.35 + i * 0.05, k % 2 ? 0.4 : -0.4)); });
keystrokes(typing.chat, 0.5, 3); press(T.send);
groove(T.send, T.zoom - 0.5, [F, G, Em, Am], { claps: false, arp: true, gain: 0.7 });
every(T.send + 1.2, T.zoom - 0.5, 0.0625, (t) => click(t, 0.22));
sweep(T.zoom - 0.7, 0.7, 0.8);
boom(T.zoom, 0.9);
groove(T.zoom, T.quiet - 0.5, [F, G, Em, Am], { gain: 0.95 });
// ---- 5. Quiet, not quiet, soup
[[0.25, 74], [1.25, 81], [2.25, 79], [3.25, 74], [4.25, 69]].forEach(([d, m]) => pluck(T.quiet + d, m, 1.3, 0.2));
boom(T.loud, 1); buzz(T.loud);
every(T.loud, T.soupPage, 0.25, (t, i) => { kick(t, i % 2 ? 0.6 : 1); bass(t, i % 4 === 3 ? 44 : 41, 0.16, 1.3); if (i % 2) clap(t, 0.9); });
groove(T.soupPage, T.design, [F, Dm, G, F], { claps: false, gain: 0.7 });
every(T.soupPage, T.design, 0.75, (t, i) => bell(t, [72, 76, 79, 76, 81, 79, 76][i % 7], 0.3));
groove(T.design, T.wait, [F, G], { arp: true, gain: 0.8 });
[0, 1, 2, 3].forEach((i) => { press(T.design + i * 0.25); bell(T.design + i * 0.25, [72, 76, 79, 84][i], 0.6); });
// ---- 6. Checked first
drop(T.wait, 8);
tiptoe(T.strangers, T.checked);
sweep(T.checked, 2.2, 0.35);
every(T.checked, T.checked + 2.2, 0.125, (t, i) => pluck(t, 60 + i, 0.5));
tiptoe(T.script, T.why, 0.9);
[T.refused1, T.refused2, T.refused3].forEach((t) => { boom(t, 0.55); buzz(t + 0.05); });
groove(T.why, T.model, [F, G], { claps: false, gain: 0.6 });
every(T.fix, T.fix + 0.6, 0.05, (t) => click(t, 0.5));
[76, 79, 84].forEach((m, i) => bell(T.passed + i * 0.07, m, 0.7));
// ---- 7. The decision model
every(T.model, T.same - 1, 2, (t, i) => { const c = [Am, F, Dm, G][i % 4]; keys(t, c, 1.6, 0.7); bass(t, c[0] - 12, 0.4, 0.8); bass(t + 1, c[0] - 12, 0.3, 0.6); });
every(T.model, T.same - 1, 0.5, (t) => hat(t + 0.25, 0.8));
[0, 0.4, 0.8].forEach((d) => { press(T.guidelines + d); every(T.fine + d, T.fine + d + 0.4, 0.05, (t, i) => pluck(t, 72 + i * 2, 0.35)); });
[79, 84].forEach((m, i) => bell(T.fine + 1.4 + i * 0.08, m, 0.8));
every(T.poison + 1.4, T.not - 0.3, 0.06, (t, i) => pluck(t, 70 - i, 0.5));
boom(T.not, 0.6); buzz(T.not + 0.05);
// ---- 8. The directory again
sweep(T.same - 0.6, 0.6, 0.7);
boom(T.same, 0.7);
groove(T.same, T.end - 0.5, [F, G, Em, Am], { arp: true });
for (let i = 0; i < 12; i++) bell(flipAt(i), PENTA[(i * 2) % 6] + (i > 5 ? 12 : 0), 0.55);
melody(T.nobody + 0.5, 0.5);
boom(T.people, 0.5);
sweep(T.end - 0.5, 0.5, 0.8);
boom(T.end); pad(T.end, [41, 53, 57, 60, 64], 1.6, 1.4);
boom(T.last, 0.8); pad(T.last, [43, 55, 59, 62, 69], 1.6, 1.3);
keystrokes(typing.install, 0.8);
pad(T.install + 0.25, [48, 55, 60, 64, 67, 72], 3.2, 1.5); bell(T.install + 0.25, 84, 0.6);

finish(new URL("music.m4a", import.meta.url));
