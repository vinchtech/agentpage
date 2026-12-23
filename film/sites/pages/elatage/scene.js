/** Elatage: every restaurant in Amsterdam dresses its own window. */
export default ({ shot, pick, T }) => ({
  paper: "#12372a", ink: "#ffc93c", last: 3,
  layers: [
    { at: 0, el: shot("elatage"), words: "Coming soon", scroll: pick([[0, 0, 0], [T.window - 0.5, 1.2, 640]], [[0, 0, 0], [T.window - 0.5, 1, 1010], [T.window + 0.7, 0.8, 2640]]) },
    { at: T.ramen, el: shot("ramen"), words: "Example restaurant" },
    { at: T.harry, el: shot("harry"), words: "Example restaurant" },
    { at: T.pancakes, el: shot("stapel"), words: "Example restaurant", scroll: [[0, 0, 0], [T.stack - 0.1, 1.6, pick(620, 960)]] },
    { at: T.noMenu, el: shot("nomenu"), words: "Example restaurant", scroll: [[0, 0, 0], [T.whole + 0.1, 0.9, pick(780, 0)]] },
  ],
});
