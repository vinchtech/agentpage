/** Elatage: every restaurant in Amsterdam dresses its own window. First a walk along the real street, then into four windows. */
export default ({ shot, page, tall, pick, io, out3, lerp, go, W, SCREEN, T }) => {
  /** A camera over a picture as wide as the screen: follows [at, seconds, x, y, zoom, easing] steps, x and y are the middle of what you see. */
  const walk = (steps) => (t) => {
    const [x, y, s] = steps.reduce((now, [at, d, x, y, s, ease = io]) => (t < at ? now : [x, y, Math.log(s)].map((v, i) => lerp(now[i], v, ease(go(t, at, d))))), [steps[0][2], steps[0][3], 0]);
    const z = Math.exp(s);
    return { x: W / 2 - x * z, y: SCREEN / 2 - y * z, s: z, from: "0 0" };
  };
  const line = (k) => k, faster = (k) => k ** 3;
  // From far the row of houses, up close the page from its top, then down to the houses, along the windows and into the last one.
  const street = tall
    ? walk([[0, 0, 540, 1238, 1], [4.4, 1.1, 540, 638, 1], [6.75, 0.9, 540, 1238, 1], [7.95, 0.65, 330, 1130, 1.62], [8.6, 0.6, 750, 1130, 1.62], [9.2, 0.55, 750, 2090, 1.62], [9.68, 0.34, 795, 2130, 3.4, faster]])
    : walk([[0, 0, 960, 1022, 1], [4.4, 1.1, 960, 392, 1], [6.75, 0.9, 960, 1022, 1], [7.95, 0.65, 640, 1012, 1.5], [8.5, 1.25, 1280, 1012, 1.5, line], [9.62, 0.4, 1641, 1040, 3.2, faster]]);
  const near = pick([1008, 470, 2.1], [738, 740, 1.65]);
  return {
    paper: "#12372a", ink: "#ffc93c", last: 2,
    layers: [
      { at: 0, el: shot("elatage-home"), words: "Coming soon", move: street },
      { at: T.ramen, el: page("ramen"), come: "cut", words: "Example restaurant" },
      { at: T.harry, el: page("herring"), come: "cut", words: "Example restaurant", move: (t) => ({ s: 1 + 0.05 * (1 - out3(go(t, T.harry, 0.7))) }) },
      { at: T.pancakes, el: page("pancakes"), words: "Example restaurant", scroll: [[0, 0, 0], [T.stack - 0.15, 1.6, pick(3180, 3326) - SCREEN]] },
      // So close that there is only silver. Then the camera steps back, and that was the whole page.
      { at: T.noMenu, el: page("nomenu"), come: "cut", words: "Example restaurant", move: (t) => {
        const back = io(go(t, T.whole - 0.1, 1.1));
        return { x: (W / 2 - near[0]) * (1 - back), s: lerp(near[2] * (1 - 0.03 * go(t, T.noMenu, 1)), 1, back), from: `${near[0]}px ${near[1]}px` };
      } },
    ],
  };
};
