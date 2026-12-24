/** Peperb.us: a visitor turns the column to the free spot, a poster is pasted there, and the rain in it keeps falling. */
const FRAMES = 36; // pictures of the column: 0 to 30 turn it, 31 to 35 lift the free spot
/** How far the column has turned in the first 31 pictures. They are closer together where it turns slowly. */
const TURNED = [0, 0.0155, 0.043, 0.0769, 0.1163, 0.1593, 0.2057, 0.2549, 0.3057, 0.3591, 0.4133, 0.47, 0.5262, 0.5838, 0.6423, 0.7, 0.759, 0.8175, 0.875, 0.9312, 0.9879, 1.042, 1.0954, 1.146, 1.1952, 1.2415, 1.2843, 1.3237, 1.3574, 1.3847, 1.4];
const LAST = TURNED.length - 1;

export default ({ shot, clip, page, make, lerp, io, go, show_, pick, W, T, SCREEN }) => {
  const rain = page("rain"), home = clip("peperbus-turn", FRAMES, 1, 0);
  const frames = [...home.children];
  // The papers and the letters above them once more, in a window on the column: there two pictures slide over each other,
  // so that the front stays sharp between them. The sides of the window are soft, because the edge of a column hardly moves.
  const [left, right, top, bottom, front] = pick([944, 1286, 116, 700, 290], [332, 744, 206, 858, 345]); // front: pixels for each step of TURNED
  const papers = make(home, ""), inside = frames.slice(0, LAST + 1).map((img) => papers.appendChild(img.cloneNode()));
  const soft = (right - left) * 0.2;
  Object.assign(papers.style, { position: "absolute", inset: "0 auto auto 0", width: `${W}px`, height: `${SCREEN}px`, clipPath: `inset(${top}px 0 ${SCREEN - bottom}px)`, maskImage: `linear-gradient(90deg, transparent ${left}px, #000 ${left + soft}px ${right - soft}px, transparent ${right}px)` });
  // The same moment as the last picture, much sharper, for when the camera comes close.
  const close = shot("peperbus-close").firstChild;
  Object.assign(close.style, { left: pick("711.44px", "0"), top: "0", width: pick("804.32px", "1080px") });
  home.append(close);

  /** Shows the picture at place `n`, and the next one through it in between. */
  const at = (n) => {
    const i = Math.min(FRAMES - 1, Math.floor(n)), k = n - i, turning = i < LAST && k > 0;
    frames.forEach((img, j) => { show_(img, j === i || (k > 0 && !turning && j === i + 1)); img.style.opacity = j === i ? 1 : k; });
    show_(papers, turning);
    const step = turning ? (TURNED[i + 1] - TURNED[i]) * front : 0;
    inside.forEach((img, j) => {
      show_(img, turning && (j === i || j === i + 1));
      img.style.opacity = j === i ? 1 : k;
      img.style.transform = `translateX(${j === i ? k * step : (k - 1) * step}px)`;
    });
    show_(close, n >= FRAMES - 1);
  };
  home.play = (t) => at(t < 40 ? LAST * go(t, 1, 4) : LAST * go(t, T.peperbus + 0.5, 1.75) + 5 * go(t, T.column + 0.9, 0.2));

  // The camera goes to the free spot, straight at it.
  const [X, Y, near] = pick([1112, 569, 3.2], [541, 706, 2.2]);
  const push = (t) => {
    const k = io(go(t, T.column + 0.5, 2.9)), s = Math.exp(k * Math.log(near));
    return { x: lerp(X, W / 2, k) - s * X, y: Math.max(SCREEN * (1 - s), lerp(Y, SCREEN / 2, k) - s * Y), s, from: "0 0" };
  };

  const last = SCREEN * (rain.screens - 1);
  return {
    paper: "#ffd400", ink: "#000", last: 1,
    layers: [
      { at: 0, el: home, words: "peperb.us", move: (t) => (t < 40 ? {} : push(t)) },
      { at: T.under, el: rain, words: "Example page", come: "paste", keep: [T.then - 1.1, T.then + 0.4], scroll: [[0, 0, 0], [T.going - 0.15, 3.1, last, (k) => lerp(k, io(k), 0.45)]] },
    ],
  };
};
