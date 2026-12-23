/** Shippibility: in a list every product looks the same, on its own page it doesn't. */
export default ({ shot, pick, between, go, out3, T, FLY }) => ({
  paper: "#111", ink: "#fff", last: 2,
  layers: [
    { at: 0, el: shot("shippibility"), words: "shippibility.com" },
    { at: T.list - 0.25, el: shot("products"), words: "shippibility.com", scroll: [[0, 0, 0], [T.list, 3.6, pick(1150, 2600), (k) => k]],
      // The colour goes out of the list.
      draw: (t, el) => { el.style.filter = between(t, T.list - 0.5, T.pirates + 0.6) ? `grayscale(${go(t, T.list + 0.2, 1.2)})` : ""; } },
    { at: T.pirates - 0.1, el: shot("nakama"), words: "shippibility.com/nakama-ui", scroll: [[0, 0, 0], [T.pirates + 0.9, 1.4, pick(330, 520)]] },
    { at: T.techno, el: shot("techno"), words: "shippibility.com/technomachina", scroll: [[0, 0, 0], [T.looks - 0.25, 1, pick(400, 520)]],
      // It dances on the beat.
      move: (t) => ({ s: between(t, T.looks, FLY[2] + 0.2) ? 1 + 0.03 * (1 - out3(((t - T.looks + 0.25) % 0.5) / 0.4)) : 1 }) },
  ],
});
