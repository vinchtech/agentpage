/** Mijn Pop-up: your own shop in your own style, and the site keeps the price and the pay button. */
export default ({ shot, page, T, FLY, PAPERS, pick, go, io }) => ({
  paper: "#0f6b41", ink: "#fff", last: 4,
  layers: [
    // From the market hall slowly towards the stall under the green awning.
    { at: 0, el: shot("mijnpopup-home"), words: "mijnpopup.com", move: (t) => ({ s: 1 + pick(0.07, 0.04) * io(go(t, FLY[4], 2.8)), from: pick("72% 0", "50% 0") }) },
    // Four wallpapers for one Gerald. Only the shop changes: the frogs, the price and the pay button stay where they are.
    ...PAPERS.map((at, i) => ({ at, el: page(`shop-${i + 1}`), words: "Example page", come: i ? "cut" : "up", keep: i === 3 && [T.keeps + 0.6, FLY[5] - 0.3] })),
  ],
});
