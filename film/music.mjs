// Composes the soundtrack from timeline.js and writes music.m4a.
import { createSynth, F, G, Em, Am, Dm, PENTA } from "./lib/synth.mjs";
import { LENGTH, T, POP, popAt, CUT, cutAt, typing } from "./timeline.js";

const { kick, clap, hat, bass, keys, pluck, bell, pad, click, press, buzz, boom, sweep, drop, every, melody, groove, muzak, keystrokes, finish } = createSynth(LENGTH);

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

finish(new URL("music.m4a", import.meta.url));
