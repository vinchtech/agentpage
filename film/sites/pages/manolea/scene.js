/** Manolea: anybody can say it. They all do, until the site is buried. Then somebody draws a curtain. */
import pile from "./pile.js";

export default ({ clip, page, sheet, tall, pick, go, io, out3, lerp, clamp, show_, W, SCREEN, T, CLAIM, CLAIMS }) => {
  const OPEN = T.prove + 0.25;
  /** What lies there shakes when more comes down, harder every time. */
  const shake = (t) => CLAIMS.reduce((sum, at, i) => sum + (t > at ? Math.exp((at - t) * 16) * Math.cos((t - at) * 60) * (3 + i) : 0), 0);

  // Three heaps behind each other, and how many of each come down on each beat. The seventh beat brings the rest.
  const heaps = pile[tall ? "tall" : "wide"], claims = sheet("sheet");
  const waves = { deep: [0, 0, 0, 2, 4, 9], back: [0, 0, 1, 2, 5, 8], front: [1, 1, 2, 3, 5, 6] };
  const paper = { deep: "#dcdce1", back: "#ececf0", front: "#fff" };
  claims.style.zIndex = 1; // the curtain takes them along, so they stay above the page that comes
  const said = Object.keys(waves).flatMap((heap) => heaps[heap].map(([x, y, r], n) => {
    let beat = 0, first = 0;
    while (beat < 6 && n >= first + waves[heap][beat]) first += waves[heap][beat++];
    const el = document.createElement("p");
    el.textContent = CLAIM;
    el.style.cssText = `position:absolute;left:-299px;top:-46px;width:598px;height:92px;border-radius:18px;background:${paper[heap]};border:2px solid #cfcfd6;box-shadow:0 5px 12px #0003;color:#5b5b63;font:500 45px/86px system-ui,sans-serif;text-align:center;white-space:nowrap`;
    claims.append(el);
    return { el, x, y, r, at: CLAIMS[beat] + Math.min(0.3, (n - first) * 0.035) + (heap === "front" ? 0 : 0.03) };
  }));
  /** The edge of the page's curtain, as in its page.css. */
  const edge = (t) => { const shut = 1 - out3(go(t, OPEN, 1.4)); return pick(278 * (1 + shut * 6.2), 74 * (1 + shut * 14)); };
  const draw = (t) => {
    const knock = shake(t);
    for (const { el, x, y, r, at } of said) {
      const fall = clamp((t - at + 0.3) / 0.3) ** 2, since = Math.max(0, t - at), lies = fall === 1;
      const swept = Math.max(0, t - OPEN - clamp(1 - x / W) * 0.09), left = Math.min(x, edge(t) + 180) - 900 * swept;
      const bounce = lies ? Math.exp(-since * 14) * Math.abs(Math.sin(since * 26)) * 16 : 0;
      show_(el, fall > 0);
      el.style.transform = `translate(${left}px,${y - (1 - fall) * (y + 160) - bounce + (lies ? knock : 0) + 10500 * swept ** 2}px) rotate(${lerp(r * 0.3 - 3, r, fall) - 130 * swept}deg)`;
    }
  };

  // The homepage: its own film plays behind the headline, while the camera comes so close that only the bar above it leaves the picture.
  return {
    paper: "#ffe14d", ink: "#111", last: 2,
    layers: [
      { at: 0, el: clip("manolea-home", 36, 36 / 2.959, 0), words: "manolea.nl", move: (t) => ({ s: lerp(1, pick(1.045, 1), io(go(t, T.manolea, 4))), y: Math.abs(shake(t)) * 0.5, from: `50% ${SCREEN}px` }) },
      { at: T.anybody - 0.3, el: claims, words: "manolea.nl", come: "over", draw },
      { at: OPEN, el: page("maker"), words: "Example page", come: "cut" },
    ],
  };
};
