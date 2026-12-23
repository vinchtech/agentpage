/** Peperb.us: under the poster the exhibition keeps going. */
export default ({ shot, page, lerp, io, T, SCREEN }) => {
  const rain = page("rain");
  return {
    paper: "#ffd400", ink: "#000", last: 1,
    layers: [
      { at: 0, el: shot("peperbus"), words: "peperb.us" },
      { at: T.under, el: rain, words: "Example page", come: "paste", keep: [T.then - 1.1, T.then + 0.3], scroll: [[0, 0, 0], [T.going - 0.1, 3.2, SCREEN * (rain.screens - 1), (k) => lerp(k, io(k), 0.6)]] },
    ],
  };
};
