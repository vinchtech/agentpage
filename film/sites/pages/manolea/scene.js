/** Manolea: anybody can say it, here the page has to prove it. */
export default ({ shot, sheet, pick, back, go, lerp, show_, T, CLAIM, CLAIMS }) => {
  const claims = sheet("sheet");
  const said = CLAIMS.map((at, i) => {
    const p = document.createElement("p");
    p.textContent = CLAIM;
    p.style.cssText = "position:absolute;background:#fff;color:#3c3c43;border:2px solid #d3d3da;border-radius:14px;padding:.55em .8em;font:500 46px/1.2 system-ui,sans-serif;white-space:nowrap;transform-origin:0 0";
    claims.append(p);
    return { p, at, x: pick([120, 1130, 620, 160, 1180, 700, 1090], [60, 330, 130, 370, 80, 260, 160])[i], y: pick([70, 130, 250, 400, 360, 560, 620], [90, 250, 420, 590, 760, 930, 1090])[i] };
  });
  const draw = (t) => { for (const { p, at, x, y } of said) { show_(p, t >= at); p.style.transform = `translate(${x}px,${y}px) scale(${lerp(0.7, 1, back(go(t, at, 0.2)))})`; } };
  return {
    paper: "#ffe14d", ink: "#111", last: 2,
    layers: [
      { at: 0, el: shot("manolea"), words: "manolea.nl" },
      { at: T.anybody, el: claims, words: "manolea.nl", come: "over", draw },
      { at: T.prove + 0.5, el: shot("website"), words: "A maker on manolea.nl", scroll: [[0, 0, 0], [T.prove + 2.2, 1.4, pick(640, 520)]] },
    ],
  };
};
