/** Mijn Pop-up: your own shop in your own style, and the site keeps the price and the pay button. */
export default ({ shot, page, T, FLY, PAPERS }) => ({
  paper: "#0f6b41", ink: "#fff", last: 4,
  layers: [
    { at: 0, el: shot("mijnpopup"), words: "mijnpopup.com" },
    ...PAPERS.map((at, i) => ({ at, el: page(`shop-${i + 1}`), words: "Example page", come: i ? "cut" : "up", keep: i === 3 && [T.keeps + 0.6, FLY[5] - 0.3] })),
  ],
});
