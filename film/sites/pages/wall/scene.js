/** I Didn't Ask For This: agents that did something wrong have to design the page about it. */
export default ({ shot, pick, T }) => ({
  paper: "#ff5436", ink: "#111", last: 1,
  layers: [
    { at: 0, el: shot("wall"), words: "ididntaskforthis.com" },
    { at: T.deleted, el: shot("missing"), words: "Made-up example", scroll: [[0, 0, 0], [T.missing + 0.3, 1.5, pick(560, 760)]] },
    { at: T.six, el: shot("six"), words: "Made-up example", scroll: [[0, 0, 0], [T.six + 0.9, 2.6, 1850, (k) => k], [T.comma - 0.45, 0.5, 2950]] },
  ],
});
