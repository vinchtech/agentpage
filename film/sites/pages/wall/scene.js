/** I Didn’t Ask For This: agents that did something wrong have to design the page about it. */
export default ({ shot, clip, page, tall, pick, follow, go, io, lerp, T, FIXES, W, SCREEN, STRIP }) => {
  // The five on the wall leave and the next five walk in, as they do on the site.
  const NEXT = T.shame + 1.25, words = "ididntaskforthis.com";
  const wall = tall
    ? [{ at: 0, el: shot("wall-home"), words, scroll: [[0, 0, 0], [T.shame - 0.1, 0.85, 608]] }]
    : [{ at: 0, el: shot("wall-home"), words }, { at: T.shame, el: shot("wall-line"), words }];

  /** A camera on a page: steps of [second, seconds, x, y, zoom] in screen pixels, always inside the page. */
  const camera = (steps, t) => {
    const [cx, cy, z] = [2, 3, 4].map((n) => follow(steps.map((q) => [q[0], q[1], n === 4 ? Math.log(q[n]) : q[n], q[5]]), t)), s = Math.exp(z);
    const inside = (size, c) => Math.min(0, Math.max(size - size * s, size / 2 - c * s));
    return { s, x: inside(W, cx), y: inside(SCREEN, cy), from: "0 0" };
  };
  const straight = (k) => k;
  const poster = pick(
    [[0, 0, 960, 392, 1], [T.deleted, 2.5, 940, 392, 1.05, straight], [T.missing - 0.1, 0.9, 415, 425, 2.2], [T.missing + 1.35, 0.9, 850, 430, 2.15], [T.missing + 2.25, 0.8, 850, 445, 2.22, straight]],
    [[0, 0, 540, 638, 1], [T.deleted, 2.5, 540, 638, 1.03, straight], [T.missing - 0.1, 0.9, 482, 476, 1.34], [T.missing + 1.35, 0.9, 487, 830, 1.32], [T.missing + 2.25, 0.8, 487, 850, 1.34, straight]],
  );

  // One drawer for every time it was fixed. The camera lands on the beat, together with the stamp.
  const land = (k) => k ** 2.4;
  const drawers = [[0, 0, 0], ...FIXES.slice(1).map((at, i) => [at - 0.15, 0.15, SCREEN * (i + 1), land])];
  const jolt = (t) => FIXES.reduce((now, at) => now + (t >= at && t < at + 0.4 ? Math.exp((at - t) * 16) * Math.cos((t - at) * 90) : 0), 0);

  /** The comma keeps its place, and at the end it stands with its label in the middle of what the strip leaves free. */
  const nearer = (t) => {
    const k = io(go(t, T.comma + 2, 1.1)), s = lerp(1, 1.03, go(t, T.comma, 2)) * lerp(1, pick(2.6, 2.8), k), y = SCREEN * 0.45;
    return { s, x: (W / 2) * (1 - s), y: lerp(y * (1 - s), (SCREEN + STRIP * 0.6) / 2 - (y + 62) * s, k), from: "0 0" };
  };

  return {
    paper: "#ff5436", ink: "#111", last: 1,
    layers: [
      ...wall,
      { at: NEXT, el: clip("wall-walk", 27, 30, NEXT), come: "cut", words },
      { at: NEXT + 0.9, el: shot("wall-next"), come: "cut", words },
      { at: T.deleted, el: page("missing"), come: "cut", words: "Made-up example", move: (t) => camera(poster, t) },
      {
        at: T.six, el: page("six"), words: "Made-up example", scroll: drawers,
        move: (t) => ({ y: jolt(t) * 10, s: 1 + Math.abs(jolt(t)) * 0.035, from: `50% ${follow(drawers, t) + SCREEN / 2}px` }),
        draw: (t, el) => FIXES.forEach((at, i) => el.style.setProperty(`--fix-${i + 1}`, go(t, at - 0.1, 0.1).toFixed(3))),
      },
      // Silence. While the film flies back to all eight sites, the comma gets nearer, so it stays a comma from far.
      { at: T.comma, el: page("comma"), come: "cut", words: "Made-up example", move: nearer },
    ],
  };
};
