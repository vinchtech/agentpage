/** Derivite: one page for one job, and the site says who is verified. */
export default ({ shot, page, T, FLY }) => ({
  paper: "#4a1424", ink: "#e3b45c", last: 1,
  layers: [
    { at: 0, el: shot("derivite"), words: "derivite.nl" },
    { at: T.one, el: page("job"), words: "Example page", keep: [T.from + 0.1, FLY[4] - 0.3] },
  ],
});
