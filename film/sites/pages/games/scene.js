/** Games AI Made: the page feels like the game, and its play button really plays. */
export default ({ shot, page, pick, make, show_, clamp, lerp, io, out3, back, go, W, SCREEN, T, BONKS }) => {
  const START = T.click + 0.1, DEG = 180 / Math.PI, LAST = BONKS.at(-1);
  // The same places as in moth/page.css.
  const LAMP = pick([792, 312], [812, 304]), R = pick(202, 210), MOTH = pick([1290, 588], [500, 842]), SIZE = pick(392, 360), CORD = R * 3.4;
  // Where on the glass each bonk lands (degrees, 0 is right, 90 is below), how far back the moth goes after it, and how hard it was.
  const HITS = BONKS.map((at, i) => ({
    at, hard: [1, 0.95, 0.85, 0.6, 0.6, 0.75][i],
    angle: pick([29, -14, 16, -4, 26, 6], [120, 58, 98, 66, 84, 64])[i],
    back: pick([400, 340, 170, 120, 120, 60], [270, 230, 120, 95, 95, 50])[i],
    word: pick([[360, 340, -8], [350, 400, 5], [365, 320, -5], [345, 390, 7], [360, 330, -9], [350, 380, 4]], [[455, 185, -6], [625, 180, 5], [465, 178, -4], [615, 188, 7], [455, 185, -7], [615, 178, 4]])[i],
  }));
  const random = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

  // ---- the game is the page itself, with everything in it let loose
  const el = page("moth"), root = el.shadow, $ = (s) => root.querySelector(s), all = (s) => [...root.querySelectorAll(s)];
  const stage = $(".ap-page"), world = $(".world");
  const style = document.createElement("style");
  style.textContent = `
    .haze, .lamp, .ray, .cast, .hover, .wing { animation: none; }
    .lamp { transform-origin: 0 0; }
    .haze { scale: ${pick(1, 0.86)}; }
    .moth { translate: none; }
    canvas { position: absolute; left: 0; top: 0; width: 100%; height: 100%; }
    .word { position: absolute; left: 0; top: 0; font-size: ${pick(224, 205)}px; line-height: .86; white-space: pre; text-align: center; }
    .word b { display: block; font-weight: 400; translate: -50% -50%; color: #ffe7b4; text-shadow: 3px 1px 0 #fffbe6, -4px 2px 0 #7a4319, -8px 4px 0 #4d2811, -13px 6px 8px #0009, 0 0 60px #ffb24a66; }
    .worth { font-size: ${pick(182, 178)}px; }
    .score { position: absolute; left: ${pick(70, 55)}px; bottom: ${pick(36, 54)}px; display: flex; align-items: baseline; gap: .28em; font-size: ${pick(84, 78)}px; line-height: 1; color: #ffe3b0; }
    .score b { display: block; font-weight: 400; font-size: 1.7em; line-height: .8; font-variant-numeric: lining-nums; transform-origin: 0 80%; color: #fff3d0; }`;
  root.append(style);
  const words = [...HITS.map(() => "Bonk"), pick("Worth\nit.", "Worth it.")].map((text, i) => make(stage, i === HITS.length ? "word worth" : "word", `<b>${text}</b>`));
  const glare = make(world, "bloom"), canvas = make(stage, "sparks", `<canvas width="${W}" height="${SCREEN}"></canvas>`).firstChild, pen = canvas.getContext("2d");
  const score = make(stage, "score", "<span>Bonks</span><b></b>");
  const letters = ["m", "t", "h"].map((c, i) => ({ copies: all(`.${c}`), x: pick([-240, 130, 330], [-160, -120, 170])[i], up: pick([620, 900, 760], [700, 420, 520])[i], turn: pick([-95, 80, 130], [-80, -70, 95])[i] }));
  const falling = [...all(".words span"), $(".button")];

  /** Seconds since a bonk, for every bonk that has happened. */
  const past = (t) => HITS.filter((h) => t >= h.at).map((h) => ({ ...h, since: t - h.at }));

  /** The lamp hangs on its cord. Every bonk pushes it. */
  function lampAt(t) {
    const k = (t / 4) % 2, sway = lerp(0.8, -0.8, ((x) => x * x * (3 - 2 * x))(k > 1 ? 2 - k : k)) / DEG;
    let swing = sway, hop = 0;
    for (const { since, hard, angle } of past(t)) {
      const side = Math.cos(angle / DEG);
      swing += (side + (Math.abs(side) < 0.5 ? 0.45 * Math.sign(side || 1) : 0)) * 0.1 * hard * Math.sin(since * 6.3) * Math.exp(-since * 1.3);
      hop -= Math.sin(angle / DEG) * 26 * hard * Math.sin(since * 20) * Math.exp(-since * 6);
    }
    // A turn to the right (clockwise) moves the glass to the left.
    return { swing, x: LAMP[0] - Math.sin(swing) * CORD, y: LAMP[1] - CORD + Math.cos(swing) * CORD + hop };
  }

  /** The moth: straight at the glass, back, and again. */
  function mothAt(t, lamp) {
    const touch = R + SIZE * 0.17, done = past(t), last = done.at(-1), next = HITS[done.length];
    const place = (angle, r) => [lamp.x + Math.cos(angle / DEG) * r, lamp.y + Math.sin(angle / DEG) * r];
    const facing = (angle) => angle - 90;
    if (!last) {
      // It takes a small run-up first.
      const k = go(t, START, next.at - START), from = Math.hypot(MOTH[0] - LAMP[0], MOTH[1] - LAMP[1]);
      const r = k < 0.4 ? from + 55 * Math.sin((k / 0.4) * Math.PI * 0.5) : lerp(from + 55, touch, ((k - 0.4) / 0.6) ** 2.2);
      const [x, y] = place(next.angle, r);
      return { x, y, turn: facing(next.angle), flap: 26 + 30 * Math.sin(t * 95), size: 1, front: 0, speed: k };
    }
    if (next) {
      // It sticks to the glass for two frames: that is what makes it a bonk.
      const k = go(t, last.at + 0.034, next.at - last.at - 0.034), long = next.at - last.at > 0.4;
      const out = k < 0.45 ? out3(k / 0.45) : 1 - ((k - 0.45) / 0.55) ** 2.4;
      const angle = lerp(last.angle, next.angle, io(k)) + (long ? Math.sin(k * Math.PI) * pick(-14, last.angle > next.angle ? 34 : -34) : 0);
      const [x, y] = place(angle, touch + last.back * out);
      const spin = long ? 360 * out3(go(k, 0, 0.62)) * (last.angle > next.angle ? 1 : -1) : 26 * Math.sin(k * Math.PI * 2) * (next.angle > last.angle ? 1 : -1);
      return { x, y, turn: facing(angle) + spin, flap: 26 + 32 * Math.sin(t * 95), size: 1 + 0.08 * out, front: 0 };
    }
    // After the last one it stays: flat on the glass, and it slides down a little.
    const land = io(go(t, LAST + 0.12, 0.38)), slide = Math.max(0, t - LAST - 0.5), [x0, y0] = place(last.angle, touch + last.back * Math.sin(Math.PI * go(t, LAST + 0.034, 0.3)) ** 0.8);
    return {
      x: lerp(x0, lamp.x, land), y: lerp(y0, lamp.y - 6 + 22 * (1 - Math.exp(-slide * 1.6)), land),
      turn: lerp(facing(last.angle), 0, land) + lamp.swing * DEG * land + 14 * Math.sin((t - LAST) * 16) * (1 - land),
      flap: lerp(26 + 32 * Math.sin(t * 95), 8 + 13 * (1 - Math.cos(Math.max(0, t - LAST - 0.45) * 5)), land), size: 1 + 0.12 * Math.sin(Math.PI * land) - 0.06 * land, front: land,
    };
  }

  function draw(t) {
    const lamp = lampAt(t), moth = mothAt(t, lamp), done = past(t), hit = done.at(-1), since = hit ? hit.since : 9;
    const put = (node, x, y) => { node.style.left = `${x}px`; node.style.top = `${y}px`; };
    for (const [name, value] of Object.entries({ "--in": 1, "--keep": 0, "--lx": `${lamp.x}px`, "--ly": `${lamp.y}px`, "--mx": `${moth.x}px`, "--my": `${moth.y}px`, "--turn": `${moth.turn}deg` })) stage.style.setProperty(name, value);

    // The camera goes to the lamp, and every bonk shakes it.
    const k = io(go(t, START, 0.75)), zoom = lerp(1, pick(1.27, 1.2), k) + 0.012 * Math.max(0, t - START - 0.75);
    const shake = done.reduce((sum, h) => sum + h.hard * 15 * Math.exp(-h.since * 13) * Math.cos(h.since * 70), 0), way = (hit?.angle ?? 0) / DEG;
    const eye = [lerp(LAMP[0], pick(985, 540), k) - Math.cos(way) * shake, lerp(LAMP[1], pick(372, 590), k) - Math.sin(way) * shake];
    world.style.transformOrigin = "0 0";
    world.style.transform = `translate(${eye[0] - LAMP[0] * zoom}px,${eye[1] - LAMP[1] * zoom}px) scale(${zoom})`;
    all(".grass").forEach((g, i) => { g.style.translate = `0 ${pick(-30, -150) * k * (i ? 1 : 0.8)}px`; });

    // The filament does not like it either.
    const light = 1 + 0.55 * Math.exp(-since * 26) - 0.42 * Math.exp(-(((since - 0.085) / 0.03) ** 2));
    $(".lamp").style.rotate = `${lamp.swing * DEG}deg`;
    $(".lamp img").style.filter = `brightness(${Math.max(light, 0.78)})`;
    $(".haze").style.opacity = clamp(light * (1 - 0.18 * moth.front), 0, 1);
    $(".lamp .bloom").style.opacity = clamp(light, 0, 1);
    put(glare, lamp.x - R * 2.6, lamp.y - R * 2.6);
    glare.style.opacity = clamp(0.14 * moth.front + 0.7 * Math.exp(-since * 20), 0, 1);

    // The moth.
    const far = Math.hypot(moth.x - lamp.x, moth.y - lamp.y), squash = Math.exp(-since * 22) * (hit?.hard ?? 0);
    const hover = $(".hover"), [left, right] = all(".wing");
    hover.style.transform = `scale(${moth.size * (1 + 0.16 * squash)},${moth.size * (1 - 0.26 * squash)})`;
    hover.style.transformOrigin = "50% 41.7%";
    hover.style.filter = `brightness(${lerp(clamp(1.22 - far / 1500, 0.7, 1.2), 0.84, moth.front)}) saturate(${lerp(1, 1.3, moth.front)}) drop-shadow(0 0 ${14 * moth.front}px rgba(255,190,90,${0.9 * moth.front}))`;
    left.style.transform = `perspective(1100px) rotateY(${moth.flap}deg)`;
    right.style.transform = `perspective(1100px) rotateY(${-moth.flap}deg)`;
    all(".cast i").forEach((i) => { i.style.scale = `${Math.cos(moth.flap / DEG) * moth.size} ${moth.size}`; });

    // The words and the button drop at once, the three letters at the first bonk.
    falling.forEach((f, i) => {
      const s = Math.max(0, t - START - [0.05, 0.025, 0, 0][i]);
      f.style.transform = `translate(${[-20, 10, 30, 40][i] * s * 8}px,${-420 * s + 3800 * s * s}px) rotate(${[-9, 6, -5, 16][i] * s * 6}deg)`;
      f.style.visibility = s > 0.6 ? "hidden" : "";
    });
    const drop = Math.max(0, t - HITS[0].at);
    for (const { copies, x, up, turn } of letters) for (const c of copies) {
      c.style.transform = `translate(${x * drop}px,${-up * drop + 2600 * drop * drop}px) rotate(${turn * drop}deg)`;
      c.style.visibility = drop > 0.85 ? "hidden" : "";
    }

    // Bonk.
    words.forEach((word, i) => {
      const at = HITS[i]?.at ?? LAST + 0.3, until = i < HITS.length ? HITS[i + 1]?.at ?? LAST + 0.3 : 1e9, [x, y, turn] = HITS[i]?.word ?? pick([350, 300, -5], [540, 178, -4]);
      const age = t - at;
      show_(word, age >= 0 && t < until);
      word.style.transform = `translate(${x}px,${y}px) rotate(${turn + 3 * Math.sin(age * 26) * Math.exp(-age * 7)}deg) scale(${back(clamp(0.4 + age / 0.12))})`;
    });
    score.lastChild.textContent = done.length;
    score.style.transform = `translateY(${(1 - out3(go(t, START + 0.25, 0.3))) * 220}px)`;
    score.lastChild.style.transform = `scale(${1 + 0.38 * Math.exp(-since * 14)})`;

    drawDust(t, lamp, done, ([x, y]) => [(x - LAMP[0]) * zoom + eye[0], (y - LAMP[1]) * zoom + eye[1]], zoom);
  }

  /** What comes off a moth when it flies into something: scales, and the ring of the glass. */
  function drawDust(t, lamp, done, see, zoom) {
    pen.clearRect(0, 0, W, SCREEN);
    for (const [i, { at, since, angle, hard }] of done.entries()) {
      const a = angle / DEG, then = lampAt(at), from = [then.x + Math.cos(a) * R, then.y + Math.sin(a) * R];
      if (since < 0.3) {
        const [cx, cy] = see([lamp.x, lamp.y]), fade = (1 - since / 0.3) ** 2;
        pen.lineCap = "round";
        for (const [grow, wide, strong] of [[0, 9, 1], [40 + since * 420, 3, 0.5], [90 + since * 560, 2, 0.28]]) {
          pen.strokeStyle = `rgba(255,238,190,${fade * strong})`;
          pen.lineWidth = wide * zoom;
          pen.beginPath();
          pen.arc(cx, cy, (R - 4 + grow) * zoom, a - 0.42, a + 0.42);
          pen.stroke();
        }
      }
      for (let n = 0; n < 90; n++) {
        const r = (j) => random(i * 1000 + n * 7 + j), life = 0.7 + r(0) * 1.5;
        if (since > life) continue;
        const way = a + (r(1) - 0.5) * 2.7, speed = (170 + 1250 * r(2) ** 1.7) * hard, drag = 3.4 + r(3) * 2, puff = n < 9;
        const run = (speed * (puff ? 0.55 : 1) * (1 - Math.exp(-drag * since))) / drag;
        const x = from[0] + Math.cos(way) * run + Math.sin(since * 5 + n) * 7, y = from[1] + Math.sin(way) * run + 34 * since + 40 * since * since;
        const [sx, sy] = see([x, y]), near = clamp(1.25 - Math.hypot(x - lamp.x, y - lamp.y) / 760), fade = (1 - since / life) ** 1.3 * near;
        if (puff) {
          const size = (30 + 170 * out3(since / life)) * zoom, g = pen.createRadialGradient(sx, sy, 0, sx, sy, size);
          g.addColorStop(0, `rgba(255,205,130,${0.055 * fade})`);
          g.addColorStop(1, "rgba(255,190,110,0)");
          pen.fillStyle = g;
          pen.fillRect(sx - size, sy - size, size * 2, size * 2);
          continue;
        }
        const size = (1.2 + 3.4 * r(4) ** 2) * zoom, twist = since * (r(5) - 0.5) * 22 + n;
        pen.fillStyle = `rgba(${["255,236,190", "255,214,150", "236,170,150"][n % 3]},${Math.min(0.95, fade)})`;
        pen.beginPath();
        pen.ellipse(sx, sy, size * 1.7, Math.max(0.6, size * Math.abs(Math.cos(twist))), twist * 0.6, 0, 7);
        pen.fill();
      }
    }
  }

  return {
    paper: "#1746ff", ink: "#fff", last: 1,
    layers: [
      { at: 0, el: shot("games-home"), words: "gamesaimade.com", scroll: [[70, 1, 0], [T.studio - 0.1, 2, pick(1148, 1771), (k) => k * k * (3 - 2 * k)]] },
      { at: T.feels, el: page("moth"), words: "Example page" },
      { at: START, el, words: "Example game", come: "cut", draw },
    ],
  };
};
