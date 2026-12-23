/** Games AI Made: the page feels like the game, and its play button really plays. */
export default ({ shot, page, sheet, pick, back, go, W, SCREEN, T, BONKS }) => {
  const game = sheet("sheet");
  game.style.background = "#0b0a12";
  const LAMP = pick([960, 300], [540, 520]), CORD = LAMP[1];
  game.innerHTML = `<svg width="100%" height="100%" viewBox="0 0 ${W} ${SCREEN}"><defs><radialGradient id="light"><stop offset="0" stop-color="#ffd257"/><stop offset=".2" stop-color="#c98222" stop-opacity=".6"/><stop offset="1" stop-color="#0b0a12" stop-opacity="0"/></radialGradient></defs>
    <g class="lamp"><circle cx="${LAMP[0]}" cy="${LAMP[1]}" r="${pick(620, 700)}" fill="url(#light)"/><path d="M${LAMP[0]} -40V${LAMP[1] - 60}" stroke="#ffe9b0" stroke-width="9"/><ellipse cx="${LAMP[0]}" cy="${LAMP[1]}" rx="78" ry="94" fill="#fff6d0"/></g>
    <g class="flier"><g class="wl"><path d="M-4-8C-60-90-160-80-164-20s80 70 160 34z" fill="#e8dcc0"/><path d="M-4 14C-60 20-110 60-84 100s76-10 82-70z" fill="#c9b78f"/></g><g class="wr"><path d="M4-8C60-90 160-80 164-20S84 50 4 14z" fill="#e8dcc0"/><path d="M4 14C60 20 110 60 84 100S8 90 2 30z" fill="#c9b78f"/></g><ellipse rx="15" ry="52" fill="#4a3a20"/><circle cx="-7" cy="-44" r="6" fill="#fff"/><circle cx="7" cy="-44" r="6" fill="#fff"/></g>
    <text class="bonk" fill="#ffe9b0" font-family="Bungee" text-anchor="middle" font-size="${pick(120, 130)}">Bonk</text><text class="score" fill="#ffe9b0" font-family="Bungee" x="${pick(60, 50)}" y="${pick(110, 120)}" font-size="${pick(62, 64)}"></text></svg>`;
  const [lamp, flier, bonk, score] = [".lamp", ".flier", ".bonk", ".score"].map((s) => game.querySelector(s));
  function drawGame(t) {
    const hits = BONKS.filter((b) => t >= b).length, last = BONKS[hits - 1] ?? T.click + 0.1, next = BONKS[hits] ?? last + 1.4, k = go(t, last, next - last), side = hits % 2 ? 1 : -1;
    const swing = hits ? Math.sin((t - last) * 13) * 9 * Math.exp(-(t - last) * 2.2) * -side : 0;
    lamp.setAttribute("transform", `rotate(${swing} ${LAMP[0]} ${-CORD * 0.2})`);
    // Away from the lamp, and straight back into it. The first time it comes from below.
    const far = hits ? Math.sin(Math.PI * k) * pick(430, 300) * Math.min(1, (next - last) * 2) : (1 - k ** 2) * 520, turn = hits ? side * 0.35 + (hits % 3) * 0.3 - 0.2 : 1.2;
    const x = LAMP[0] + side * (Math.cos(turn) * far + 90), y = LAMP[1] + Math.sin(turn) * far + 60;
    flier.setAttribute("transform", `translate(${x} ${y}) rotate(${Math.atan2(LAMP[1] - y, LAMP[0] - x) * 57.3 + 90}) scale(${pick(1, 0.95)})`);
    const flap = 0.62 + 0.38 * Math.cos(t * 50);
    flier.children[0].setAttribute("transform", `scale(${flap} 1)`); flier.children[1].setAttribute("transform", `scale(${flap} 1)`);
    bonk.style.visibility = hits && t - last < 0.3 ? "inherit" : "hidden";
    bonk.setAttribute("transform", `translate(${LAMP[0] - side * pick(420, 250)} ${LAMP[1] + pick(-60, -190)}) rotate(${side * 9}) scale(${back(go(t, last, 0.15))})`);
    score.textContent = `Bonks ${hits}`;
  }
  return {
    paper: "#1557ff", ink: "#fff", last: 1,
    layers: [
      { at: 0, el: shot("games"), words: "gamesaimade.com" },
      { at: T.feels, el: page("moth"), words: "Example page" },
      { at: T.click + 0.1, el: game, words: "Example game", come: "cut", draw: drawGame },
    ],
  };
};
