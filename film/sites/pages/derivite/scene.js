/** Derivite: a homepage where somebody brings you a coffee, then one page for one job, and the site says who is verified. */
export default ({ clip, page, pick, go, io, lerp, clamp, show_, T, FLY }) => {
  const COUNT = 36, FPS = 8;
  // The site's own film, 36 moments of it. The next picture fades in over the last, so the hand moves smoothly.
  const home = clip("derivite-home", COUNT, FPS, 0), pictures = [...home.children];
  home.play = (t) => {
    const start = t < 10 ? 0.4 : FLY[3] + 0.5, now = clamp((t - start) * FPS, 0, COUNT - 1), n = Math.floor(now);
    pictures.forEach((img, i) => { show_(img, i === n || i === n + 1); img.style.opacity = i > n ? now - n : 1; });
  };
  const B = pick(784, 1290);
  return {
    paper: "#4a1424", ink: "#e3b45c", last: 2,
    layers: [
      { at: 0, el: home, words: "derivite.nl", scroll: [[0, 0, pick(150, 235)], [FLY[3], 1, pick(70, 160)], [FLY[3] + 1, 4, pick(196, 340), (k) => k]], move: (t) => ({ s: t < 10 ? 1 : lerp(1, pick(1.04, 1.03), io(go(t, FLY[3] + 0.6, 4.6))), from: pick("40% 560px", "50% 1616px") }) },
      {
        at: T.one, el: page("job-1"), words: "Example page", come: "cut", keep: [T.from + 0.1, FLY[4] - 0.3],
        scroll: [[T.one, 0, 0], [53, 0.85, B]],
        move: (t) => ({ s: lerp(1, 1.03, io(go(t, 53.9, 4.4))), from: pick("100% 66%", "40% 88%") }),
      },
      // The camera has left; for the wide view at the end the same page fits one screen.
      { at: FLY[4] + 1.5, el: page("job-2"), words: "Example page", come: "cut" },
    ],
  };
};
