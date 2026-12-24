/**
 * Shippibility: the harbour, then every product of the real list in one wall until they all look the same,
 * and then two of them on a page of their own.
 */
export default ({ shot, page, sheet, pick, between, go, lerp, clamp, back, io, out3, out5, T, W, SCREEN }) => {
  // The wall is made of photographs of the real cards: 1,210 of them wide, 1,216 tall. Everything is counted in cards.
  const { cols, near, mid, hi, start, end, target } = pick(
    { cols: 55, near: 5.2, mid: [23, 3, 21], hi: [30, 6, 7], start: [33.5, 7.55], end: [27.5, 10.95], target: [33.5, 8.5] },
    { cols: 32, near: 3.1, mid: [10, 6, 15], hi: [15, 10, 5], start: [17.5, 13], end: [16, 18.6], target: [17.5, 13.5] },
  );
  const TALL = 405 / 394, FAR = W / cols, NEAR = W / near;
  const list = sheet("sheet list"), wall = document.createElement("div");
  Object.assign(list.style, { background: "#fafafa", overflow: "hidden" });
  Object.assign(wall.style, { position: "absolute", left: 0, top: 0, width: `${W}px`, transformOrigin: "0 0" });
  list.append(wall);
  const sharp = [["lo", [0, 0, cols]], ["mid", mid], ["hi", hi]].map(([name, [x, y, n]]) => {
    const el = shot(`shippibility-list-${name}`);
    Object.assign(el.style, { position: "absolute", left: `${x * FAR}px`, top: `${y * FAR * TALL}px`, width: `${n * FAR}px` });
    wall.append(el);
    return el;
  });

  /** How large a card is and which point of the wall is in the middle of the screen. The zoom keeps one point in its place. */
  const far = (t) => {
    const k = io(go(t, T.list + 0.35, 1.9)), size = Math.exp(lerp(Math.log(NEAR), Math.log(FAR), k)), w = (1 / size - 1 / NEAR) / (1 / FAR - 1 / NEAR);
    return { size, x: lerp(start[0], end[0], w), y: lerp(start[1] + clamp((t - T.list + 0.25) / 1.2) * 0.5, end[1], w) };
  };
  const spot = ({ size, x, y }) => ({ x: W / 2 + (target[0] - x) * size, y: SCREEN / 2 + (target[1] - y) * size * TALL });
  /** The page starts as one small red card, waits a beat, and then comes all the way to the front. */
  const POP = T.own, LEAP = T.own + 0.3, LANDED = 25.75, TILE = pick(0.075, 0.13);
  const leap = (t) => go(t, LEAP, LANDED - LEAP) ** 2.6;
  const tile = (t) => (t < LEAP ? TILE * back(go(t, POP, 0.28)) : Math.exp(lerp(Math.log(TILE), 0, leap(t))));
  const drawList = (t) => {
    const v = far(t), dive = leap(t), p = spot(v), s = Math.exp(dive * Math.log(1 / TILE) * 0.62);
    const x = lerp(p.x, W / 2, dive), y = lerp(p.y, SCREEN / 2, dive), size = v.size * s;
    wall.style.transform = `translate(${x - target[0] * size}px,${y - target[1] * size * TALL}px) scale(${size / FAR})`;
    // The colour goes out of the list.
    const grey = io(go(t, T.alike - 0.05, 0.7));
    wall.style.filter = grey > 0 ? `grayscale(${grey}) contrast(${1 - 0.22 * grey}) brightness(${1 - 0.1 * grey})` : "";
    sharp[1].style.visibility = size > 60 ? "inherit" : "hidden";
    sharp[2].style.visibility = size > 110 ? "inherit" : "hidden";
  };
  const shake = (t, from, size) => { const k = (1 - go(t, from, 0.45)) ** 2; return t < from ? 0 : size * k * Math.sin((t - from) * 62); };

  return {
    paper: "#111", ink: "#fff", last: 2,
    layers: [
      { at: 0, el: shot("shippibility-home"), words: "shippibility.com",
        // Slowly past the search box, all the way to the otter.
        move: (t) => ({ s: Math.exp(lerp(0, Math.log(pick(2.18, 2.83)), io(go(t, 18.4, 3.6)))), from: pick("100% 92%", "100% 9.1%") }) },
      { at: T.list - 0.25, el: list, words: "shippibility.com", draw: drawList },
      { at: T.own, el: page("scuttlebutton"), words: "Example page", come: "over",
        move: (t) => {
          const hit = shake(t, LANDED, 9) + shake(t, 27, 10), s = tile(t) * (1 + (2.1 * Math.abs(hit)) / SCREEN), p = spot(far(T.own)), k = leap(t);
          return { s, x: lerp(p.x, W / 2, k) - (W / 2) * s, y: lerp(p.y, SCREEN / 2, k) - (SCREEN / 2) * s + hit, from: "0 0" };
        },
        draw: (t, el) => {
          el.style.boxShadow = t < LANDED ? "0 60px 160px 30px #000a" : "";
          el.style.setProperty("--in", t < T.own - 1 || t > 60 ? 1 : go(t, LANDED, 1).toFixed(4));
        } },
      { at: T.techno, el: page("wumm"), words: "Example page", come: "cut",
        // The first round builds the word, one lamp each step. The kick comes in with the beat after "looks like techno".
        draw: (t, el) => {
          const first = t < 30 && t > 20;
          el.style.setProperty("--run", first ? Math.floor((t - 28) / 0.125) + 1 : 99);
          el.style.setProperty("--kick", first ? (t >= T.looks ? 0.35 : 0) : 1);
        } },
    ],
  };
};
