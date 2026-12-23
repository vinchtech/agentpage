// The pizza form: 28 boxes, each drawn as SVG from two numbers.
// f: how far it is filled in (0 empty, 1 done). d: how it dances, in beats (0 is still).
import { MELODY } from "./melody.js";

const U = 200;
export const INK = "var(--ink)";
const PAPER = "var(--paper)";
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const sway = (d, speed = 1, phase = 0) => (d ? Math.sin((d * speed + phase) * Math.PI) : 0);
const step = (d) => { const k = d - Math.floor(d); return Math.floor(d) + (1 - (1 - clamp(k * 3)) ** 3); };

const text = (x, y, s, size = 22, extra = "") => `<text x="${x}" y="${y}" font-size="${size}" ${extra}>${s}</text>`;
const mono = (x, y, s, size = 30, extra = "") => text(x, y, s, size, `class="m" ${extra}`);
const typed = (s, f) => s.slice(0, Math.round(s.length * clamp(f)));
const box = (x, y, w, h, extra = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" ${extra}/>`;
const knob = (x, y, r, k) => {
  const a = lerp(-135, 135, clamp(k));
  const ticks = Array.from({ length: 11 }, (_, i) => `<path d="M0 ${-r - 10}V${-r - 20}" transform="rotate(${-135 + i * 27})"/>`).join("");
  return `<g transform="translate(${x} ${y})">${ticks}<circle r="${r}" class="solid"/><path d="M0 ${-r * 0.25}V${-r * 0.85}" stroke="${PAPER}" stroke-width="${r / 5}" transform="rotate(${a})"/></g>`;
};
const slider = (x, y, w, k) => `<path d="M${x} ${y}H${x + w}"/><path d="M${x} ${y}H${x + w * clamp(k)}" stroke-width="14"/><circle cx="${x + w * clamp(k)}" cy="${y}" r="22" class="solid"/>`;

export const TOPPINGS = ["Mozzarella", "Basil", "Olives", "Pepperoni", "Pineapple", "Mushroom", "Red onion", "Chili"];
const NAMES = ["Ada", "Ben", "Tom", "Lou", "Mia", "Kid 1", "Kid 2", "Me"];
// One row per topping, one column per slice. Slice 3 is Tom's: no olives. Slices 6 and 7 are for the kids.
const ON = ["11111111", "11111001", "11011000", "10110001", "00000110", "01011000", "10001001", "01000001"];
const tick = (k, s) => 0.08 + 0.84 * ((s + hash(k * 8 + s) * 3) / 11);
const SLOTS = [[95, 0], [150, -13], [152, 13], [205, -15], [205, 1], [205, 16], [250, -8], [250, 9]];

const TOP = {
  Mozzarella: () => `<path d="M-30 4q-6-26 20-26t34 10q14 24-14 32t-40-16z" fill="#fff6dc"/>`,
  Basil: () => `<path d="M-26 4q18-34 54-8q-24 30-54 8z" fill="#00996b"/><path d="M-20 3q20-8 42-6" stroke="#04543c" stroke-width="3"/>`,
  Olives: () => `<circle r="13" fill="none" stroke="#26233f" stroke-width="11"/>`,
  Pepperoni: () => `<circle r="29" fill="#e2321a"/><circle cx="-9" cy="-7" r="4" fill="#ffb199"/><circle cx="9" cy="3" r="4" fill="#ffb199"/><circle cx="-5" cy="12" r="4" fill="#ffb199"/>`,
  Pineapple: () => `<path d="M-24-15L22-22L30 14L-14 22z" fill="#ffd000" stroke="#c98a00" stroke-width="4"/><path d="M-12-14L-4 18M6-16L14 14" stroke="#c98a00" stroke-width="3"/>`,
  Mushroom: () => `<path d="M-24 2q0-26 24-26t24 26q-10 6-16 0v20h-16v-20q-8 6-16 0z" fill="#d9c3a5" stroke="#8a6c4a" stroke-width="3"/>`,
  "Red onion": () => `<path d="M-24 12a24 24 0 0 1 48 0M-14 12a14 14 0 0 1 28 0" fill="none" stroke="#a3246f" stroke-width="6"/>`,
  Chili: () => `<path d="M-26-6q30 22 54-10q-8 34-40 28q-16-6-14-18z" fill="#c4110c"/>`,
};

export function pizza(cx, cy, scale, f, d = 0) {
  const on = smooth(f * 4);
  const spin = d ? step(d) * 45 : 0;
  let out = `<g transform="translate(${cx} ${cy}) scale(${scale}) rotate(${spin})">`;
  out += `<circle r="300" fill="#eba23f" opacity="${on}"/><circle r="300" fill="none"/>`;
  out += `<circle r="262" fill="#ff5a36" stroke="none" opacity="${on}"/><circle r="246" fill="#ffd668" stroke="none" opacity="${smooth(f * 4 - 0.6)}"/><circle r="262" fill="none" ${on > 0.5 ? 'stroke="none"' : 'stroke-dasharray="14 12"'}/>`;
  for (let i = 0; i < 26; i++) out += `<circle r="${5 + hash(i) * 9}" cx="${281 * Math.cos(i * 0.2417 * 1)}" cy="${281 * Math.sin(i * 0.2417 * 1)}" fill="#8a4a12" stroke="none" opacity="${on * 0.75}"/>`;
  for (let s = 0; s < 8; s++) out += `<path d="M0 0L${300 * Math.sin((s * Math.PI) / 4)} ${-300 * Math.cos((s * Math.PI) / 4)}" ${on > 0.5 ? 'stroke="#c9761f" stroke-width="5"' : ""}/>`;
  if (f > 0) for (let s = 0; s < 8; s++) {
    let slot = Math.floor(hash(s + 40) * 8);
    TOPPINGS.forEach((name, k) => {
      if (ON[k][s] !== "1") return;
      const count = name === "Pineapple" ? 4 : name === "Mozzarella" || name === "Olives" ? 2 : name === "Pepperoni" ? 2 : 1;
      for (let j = 0; j < count; j++) {
        const [r, a] = SLOTS[(slot += 3) % 8];
        const p = clamp((f - tick(k, s)) * 14 - j * 0.3);
        if (p <= 0) continue;
        const angle = ((s * 45 + 22.5 + a) * Math.PI) / 180;
        const grow = p < 1 ? 1 + (1 - p) * (1 - p) * 2.4 : 1 + 0.12 * Math.max(0, sway(d, 2, k * 0.3));
        out += `<g transform="translate(${(r * Math.sin(angle)).toFixed(1)} ${(-r * Math.cos(angle)).toFixed(1)}) rotate(${(hash(s * 9 + k * 3 + j) * 360).toFixed(0)}) scale(${grow.toFixed(3)})" stroke="none" opacity="${clamp(p * 3)}">${TOP[name]()}</g>`;
      }
    });
  }
  return `${out}</g>`;
}


const BOXES = {
  title: { n: 0, w: 5, h: 2, bg: "#ffd93d", draw: () => `<text x="30" y="190" font-size="124" class="big">Order a pizza</text>${text(36, 268, "124 fields. Every one of them matters.", 38)}<path d="M36 312H964" stroke-width="4"/>${text(36, 360, "Fill in all boxes. Use a pen if you must.", 26)}` },
  close: { n: 0, w: 1, h: 1, bg: "#ff6a4a", draw: (f, d, u) => `${u.press ? box(0, 0, 200, 200, 'class="solid"') : ""}<path d="M60 60L140 140M140 60L60 140" stroke-width="16" ${u.press ? `stroke="${PAPER}"` : ""}/>` },
  pizza: { n: 0, w: 4, h: 4, bg: "#a9c7ff", label: "Your pizza, live", draw: (f, d) => pizza(400, 420, 1.1, f, d) },
  toppings: {
    n: 64, w: 4, h: 4, bg: "#fff", label: "Toppings, per slice",
    draw: (f, d) => {
      let out = "";
      for (let s = 0; s < 8; s++) out += mono(252 + s * 67, 100, s + 1, 24, 'text-anchor="middle"');
      TOPPINGS.forEach((name, k) => {
        out += text(24, 158 + k * 80, name, 30);
        for (let s = 0; s < 8; s++) {
          const x = 230 + s * 67, y = 126 + k * 80;
          const p = ON[k][s] === "1" ? clamp((f - tick(k, s)) * 14) : 0;
          const wave = d ? 0.5 + 0.5 * sway(d, 1, (s + k) * 0.25) : 0;
          out += box(x, y, 44, 44, 'stroke-width="4"');
          if (p > 0) out += `<g transform="translate(${x + 22} ${y + 22}) scale(${p * (1 + wave * 0.2)})">${box(-22, -22, 44, 44, 'class="solid"')}<path d="M-12 0L-3 10L13-10" stroke="#fff" stroke-width="7"/></g>`;
        }
      });
      return out;
    },
  },
  oven: {
    n: 4, w: 3, h: 2, bg: "#ff8a5c", label: "Oven temperature curve",
    draw: (f, d) => {
      const g = smooth(f);
      const y = [lerp(300, 330, g), lerp(300, 90, g), lerp(300, 120, g), lerp(300, 240, g)].map((v, i) => v + sway(d, 1, i * 0.5) * 34 * (d ? 1 : 0));
      const x = [40, 200, 380, 560];
      let out = "";
      for (let i = 0; i < 9; i++) out += `<path d="M${40 + i * 65} 70V350" stroke-width="1.5"/>`;
      for (let i = 0; i < 5; i++) out += `<path d="M40 ${70 + i * 70}H560" stroke-width="1.5"/>`;
      out += `<path d="M${x[0]} ${y[0]}C${x[1]} ${y[1]} ${x[2]} ${y[2]} ${x[3]} ${y[3]}" stroke-width="12"/><path d="M${x[0]} ${y[0]}L${x[1]} ${y[1]}M${x[2]} ${y[2]}L${x[3]} ${y[3]}" stroke-width="3"/>`;
      x.forEach((v, i) => (out += i % 3 ? box(v - 15, y[i] - 15, 30, 30, 'class="solid"') : `<circle cx="${v}" cy="${y[i]}" r="17" class="solid"/>`));
      return out + mono(560, 42, `${Math.round(lerp(200, 485, g))} °C`, 28, 'text-anchor="end"');
    },
  },
  heat: {
    n: 8, w: 3, h: 2, bg: "#ffd93d", label: "Chili heat, per slice",
    draw: (f, d) => {
      const goal = [0.35, 0.9, 0.2, 0.6, 0.45, 0.02, 0.02, 1];
      return goal.map((v, i) => {
        const k = clamp(lerp(0, v, smooth(f * 2 - i * 0.12)) + (d ? 0.32 * sway(d, 1, i * 0.25) : 0));
        const x = 60 + i * 69, y = lerp(320, 90, k);
        return `<path d="M${x} 84V326"/><path d="M${x} ${y}V326" stroke-width="16"/>${box(x - 24, y - 13, 48, 26, 'class="solid"')}${mono(x, 372, i + 1, 24, 'text-anchor="middle"')}`;
      }).join("");
    },
  },
  clock: {
    n: 2, w: 2, h: 2, bg: "#8fe3b4", label: "Deliver between",
    draw: (f, d) => {
      const a = lerp(0, 210, smooth(f)) + (d ? step(d) * 30 : 0), w = lerp(4, 24, smooth(f));
      const at = (deg, r) => `${200 + r * Math.sin((deg * Math.PI) / 180)} ${220 + r * -Math.cos((deg * Math.PI) / 180)}`;
      let out = `<path d="M200 220L${at(a, 138)}A138 138 0 0 1 ${at(a + w, 138)}Z" class="solid"/><circle cx="200" cy="220" r="138" fill="none"/>`;
      for (let i = 0; i < 12; i++) out += `<path d="M${at(i * 30, 138)}L${at(i * 30, i % 3 ? 122 : 108)}"/>`;
      return out + mono(200, 388, typed("19:02 to 19:09", f * 1.4), 22, 'text-anchor="middle"');
    },
  },
  hydration: {
    n: 1, w: 2, h: 1, bg: "#fff", label: "Dough hydration, %",
    draw: (f, d, u) => {
      const s = u.hydration ?? typed("68", f * 2);
      return `${u.hydrationError ? box(20, 58, 220, 76, 'class="wrong"') : box(20, 58, 220, 76, u.focus === "hydration" ? 'stroke-width="9"' : "")}${mono(38, 112, s + (u.focus === "hydration" && u.blink ? "|" : ""), 40)}${u.hydrationError ? `<text x="20" y="172" font-size="28" class="err">Must be a number.</text>` : text(20, 170, "50 to 90", 24)}${knob(318, 108, 44, (s === "68" ? 0.45 : 0) + (d ? 0.3 + 0.3 * sway(d) : 0))}`;
    },
  },
  angle: {
    n: 1, w: 2, h: 1, bg: "#ffb3cb", label: "Cutting angle",
    draw: (f, d, u) => {
      const s = u.angle ?? typed("45°", f * 2);
      const a = ((s === "45°" ? 45 : 20) + (d ? 25 * sway(d) : 0)) * (Math.PI / 180);
      return `${u.angleError ? box(20, 58, 250, 76, 'class="wrong"') : box(20, 58, 250, 76, u.focus === "angle" ? 'stroke-width="9"' : "")}${mono(36, 110, s + (u.focus === "angle" && u.blink ? "|" : ""), 38)}${u.angleError ? `<text x="20" y="172" font-size="28" class="err">Must be an angle.</text>` : text(20, 170, "In degrees, clockwise", 24)}<path d="M290 150H380M290 150L${290 + 92 * Math.cos(a)} ${150 - 92 * Math.sin(a)}" stroke-width="8"/>`;
    },
  },
  moon: {
    n: 1, w: 1, h: 1, bg: "#1d2bd1", label: "Moon", dark: true,
    draw: (f, d) => {
      const k = lerp(-50, 34, smooth(f)) + (d ? 60 * sway(d, 0.5) : 0);
      return `<circle cx="100" cy="116" r="54" class="solid"/><path d="M100 62a54 54 0 0 1 0 108a${Math.abs(k).toFixed(1)} 54 0 0 ${k > 0 ? 1 : 0} 0-108z" fill="${PAPER}"/><circle cx="100" cy="116" r="54" fill="none"/>`;
    },
  },
  droop: {
    n: 1, w: 2, h: 2, bg: "#8fe3b4", label: "Droop of a held slice",
    draw: (f, d) => {
      const a = lerp(0, 46, smooth(f)) + (d ? 16 * sway(d) : 0);
      const r = (a * Math.PI) / 180, x = 90 + 250 * Math.cos(r), y = 170 + 250 * Math.sin(r);
      const mx = 90 + 150, my = 170 + 8;
      return `<path d="M90 170H370" stroke-dasharray="10 10" stroke-width="3"/><path d="M90 158Q${mx} ${my - 20} ${x} ${y}Q${mx} ${my + 18} 90 192Z" fill="${f > 0.2 ? "#ffd668" : PAPER}" stroke-width="7"/>${[0.28, 0.5, 0.72].map((q) => { const px = (1 - q) ** 2 * 90 + 2 * q * (1 - q) * mx + q * q * x, py = (1 - q) ** 2 * 158 + 2 * q * (1 - q) * (my - 20) + q * q * y; return `<circle cx="${px}" cy="${py}" r="${20 - q * 9}" fill="${f > 0.2 ? "#e2321a" : PAPER}"/>`; }).join("")}<circle cx="74" cy="172" r="42" fill="${f > 0.2 ? "#eba23f" : PAPER}" stroke-width="7"/><path d="M${90 + 200 * 1} 170A200 200 0 0 1 ${90 + 200 * Math.cos(r)} ${170 + 200 * Math.sin(r)}" stroke-width="3"/>${mono(24, 372, `${Math.round(a)}°`, 40)}`;
    },
  },
  blister: {
    n: 1, w: 2, h: 2, bg: "#ff8a5c", label: "Crust blister map",
    draw: (f, d) => {
      let out = "";
      for (let y = 0; y < 9; y++) for (let x = 0; x < 10; x++) {
        const v = 0.5 + 0.5 * Math.sin(x * 0.9 + y * 0.5 + (d ? d * 2 : 0)) * Math.cos(y * 0.8 - x * 0.3);
        out += `<circle cx="${38 + x * 36}" cy="${78 + y * 36}" r="${lerp(4, 4 + v * 15, smooth(f * 1.6 - (x + y) * 0.03)).toFixed(1)}" class="solid"/>`;
      }
      return out;
    },
  },
  map: {
    n: 2, w: 3, h: 3, bg: "#fff", label: "Route for the courier",
    draw: (f, d) => {
      const pts = [[70, 520], [70, 380], [230, 380], [230, 250], [400, 250], [400, 140], [530, 140]];
      let out = `<path d="M-10 460Q180 400 300 460T620 380V440Q460 500 300 520T-10 520Z" fill="#a9c7ff" stroke="none" opacity="${smooth(f * 3)}"/>`;
      for (const v of [70, 230, 400, 530]) out += `<path d="M${v} 60V590" stroke-width="3"/>`;
      for (const v of [140, 250, 380, 520]) out += `<path d="M10 ${v}H590" stroke-width="3"/>`;
      for (const [x, y, w, h] of [[92, 160, 116, 70], [252, 270, 126, 90], [422, 160, 88, 70], [92, 400, 116, 100], [422, 270, 88, 90], [252, 70, 126, 50]]) out += box(x, y, w, h, 'stroke-width="2"');
      const total = 960, k = d ? (d / 4) % 1 : smooth(f);
      out += `<path d="M${pts.map((p) => p.join(" ")).join("L")}" stroke-width="16" stroke="#ff4a26" stroke-dasharray="${total}" stroke-dashoffset="${total * (1 - smooth(f))}"/>`;
      let left = k * 960, at = pts[0];
      for (let i = 1; i < pts.length; i++) {
        const len = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        if (left <= len) { at = [lerp(pts[i - 1][0], pts[i][0], left / len), lerp(pts[i - 1][1], pts[i][1], left / len)]; break; }
        left -= len; at = pts[i];
      }
      return `${out}<circle cx="530" cy="140" r="26" fill="${PAPER}" stroke-width="10"/><circle cx="${at[0]}" cy="${at[1]}" r="26" class="solid"/>`;
    },
  },
  who: {
    n: 8, w: 3, h: 2, bg: "#ffb3cb", label: "Who gets which slice",
    draw: (f) => NAMES.map((name, i) => {
      const x = i < 4 ? 58 : 338, y = 64 + (i % 4) * 82;
      return `${mono(x - 36, y + 44, i + 1, 24)}${box(x, y, 236, 64)}${mono(x + 16, y + 43, typed(name, f * 3 - i * 0.22), 30)}`;
    }).join(""),
  },
  note: { n: 1, w: 3, h: 1, bg: "#ffd93d", label: "Text on the box", draw: (f) => `${box(20, 62, 560, 96)}${mono(40, 124, typed("Happy Tuesday, Tom", f * 1.3), 40)}` },
  allergies: {
    n: 6, w: 3, h: 1, bg: "#a9c7ff", label: "Leave out",
    draw: (f, d) => ["Nuts", "Fish", "Egg", "Soy", "Celery", "Lupin"].map((name, i) => {
      const x = 20 + (i % 3) * 190, y = 56 + Math.floor(i / 3) * 68;
      const on = d ? (Math.floor(d * 2) + i) % 3 === 0 : [1, 0, 0, 1, 0, 1][i] && f > 0.3 + i * 0.08;
      return `${box(x, y, 176, 54, on ? 'class="solid"' : "")}${text(x + 88, y + 37, name, 30, `text-anchor="middle" ${on ? `style="fill:${PAPER}"` : ""}`)}`;
    }).join(""),
  },
  ferment: {
    n: 1, w: 3, h: 1, bg: "#8fe3b4", label: "Hours of rising",
    draw: (f, d) => {
      let out = "";
      for (let i = 0; i <= 48; i++) out += `<path d="M${30 + i * 11.2} 130V${i % 12 ? (i % 4 ? 116 : 104) : 84}" stroke-width="3"/>`;
      const k = clamp(lerp(0, 0.75, smooth(f)) + (d ? 0.2 * sway(d, 0.5) : 0));
      return `${out}<path d="M${30 + k * 537} 136l-22 38h44z" class="solid"/>${mono(570, 42, `${Math.round(k * 96)} h`, 28, 'text-anchor="end"')}`;
    },
  },
  melody: {
    n: 8, w: 4, h: 2, bg: "#ffd93d", label: "Doorbell melody",
    draw: (f, d) => {
      let out = "";
      const now = d ? Math.floor(d * 2) % 8 : -1;
      for (let x = 0; x < 8; x++) {
        if (x === now) out += box(30 + x * 93, 64, 90, 306, `fill="${PAPER}" stroke="none"`);
        for (let y = 0; y < 6; y++) out += box(34 + x * 93, 68 + y * 50, 82, 42, 'stroke-width="2.5"');
        const y = 5 - Math.round(lerp(0, MELODY[x], clamp(f * 3 - x * 0.2)));
        out += box(34 + x * 93 - (x === now ? 6 : 0), 68 + y * 50 - (x === now ? 6 : 0), x === now ? 94 : 82, x === now ? 54 : 42, x === now ? 'fill="#ff4a26" stroke="none"' : 'class="solid"');
      }
      return out;
    },
  },
  flour: {
    n: 3, w: 2, h: 2, bg: "#fff", label: "Flour blend, adds up to 100",
    draw: (f, d) => {
      const g = smooth(f), wob = d ? 0.16 * sway(d) : 0;
      const v = [lerp(1 / 3, 0.62, g) + wob, lerp(1 / 3, 0.25, g) - wob / 2, lerp(1 / 3, 0.13, g) - wob / 2];
      return ["Wheat", "Spelt", "Rye"].map((name, i) => `${text(28, 96 + i * 105, name, 30)}${mono(372, 96 + i * 105, `${Math.round(v[i] * 100)}`, 28, 'text-anchor="end"')}${slider(40, 132 + i * 105, 320, v[i])}`).join("");
    },
  },
  swirl: {
    n: 2, w: 2, h: 2, bg: "#ff6a4a", label: "Sauce swirl",
    draw: (f, d) => {
      const turns = lerp(1.2, 5, smooth(f));
      let path = "";
      for (let i = 0; i <= 140; i++) {
        const k = i / 140, a = k * turns * Math.PI * 2 + (d ? step(d) * 0.8 : 0), r = 138 * k;
        path += `${i ? "L" : "M"}${(200 + r * Math.cos(a)).toFixed(1)} ${(222 + r * Math.sin(a)).toFixed(1)}`;
      }
      return `<path d="${path}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>`;
    },
  },
  cheese: {
    n: 4, w: 2, h: 2, bg: "#a9c7ff", label: "Order of the cheese",
    draw: (f, d) => {
      const names = ["Fior di latte", "Pecorino", "Smoked", "More of it"], from = [2, 0, 3, 1];
      const shift = d ? step(d / 2) : 0;
      return names.map((name, i) => {
        const goal = (i + shift) % 4;
        const y = 66 + lerp(from[i], goal, smooth(f * 1.5)) * 80;
        return `<g transform="translate(24 ${y})">${box(0, 0, 352, 66, `fill="${PAPER}"`)}<path d="M20 24H44M20 34H44M20 44H44" stroke-width="4"/>${text(62, 45, name, 32)}</g>`;
      }).join("");
    },
  },
  shape: {
    n: 1, w: 2, h: 1, bg: "#ffb3cb", label: "Shape",
    draw: (f, d) => {
      const pick = d ? Math.floor(d) % 4 : f > 0.4 ? 0 : -1;
      const shapes = [`<circle r="28"/>`, box(-27, -27, 54, 54), `<path d="M0 30C-50-4-26-38 0-14C26-38 50-4 0 30z"/>`, `<path d="M0-34L10-10L35-9L15 8L22 32L0 18L-22 32L-15 8L-35-9L-10-10z"/>`];
      return shapes.map((s, i) => `<g transform="translate(${64 + i * 91} 118)">${box(-40, -48, 80, 96, i === pick ? 'class="solid"' : 'stroke-width="3"')}<g ${i === pick ? `stroke="${PAPER}"` : ""}>${s}</g></g>`).join("");
    },
  },
  size: {
    n: 1, w: 2, h: 1, bg: "#fff", label: "Diameter",
    draw: (f, d) => { const k = clamp(lerp(0.1, 0.55, smooth(f)) + (d ? 0.3 * sway(d) : 0)); return `${slider(44, 118, 312, k)}${mono(372, 42, `${(20 + k * 24).toFixed(1)} cm`, 26, 'text-anchor="end"')}`; },
  },
  color: {
    n: 1, w: 2, h: 1, bg: "#ffd93d", label: "Colour of the box",
    draw: (f, d) => {
      const pick = d ? Math.floor(d * 2) % 5 : f > 0.4 ? 1 : -1;
      return ["#ff4a26", "#00996b", "#ffd93d", "#1d2bd1", "#ffffff"].map((c, i) => `<circle cx="${52 + i * 74}" cy="116" r="${i === pick ? 35 : 27}" fill="${f > 0.1 ? c : PAPER}" stroke-width="${i === pick ? 11 : 4}"/>`).join("");
    },
  },
  tip: {
    n: 1, w: 2, h: 1, bg: "#8fe3b4", label: "Tip for the oven",
    draw: (f, d) => { const k = clamp(lerp(0, 0.6, smooth(f)) + (d ? 0.3 * sway(d, 1, 0.5) : 0)); return `${slider(44, 118, 312, k)}${mono(372, 42, `${(k * 5).toFixed(2)}`, 26, 'text-anchor="end"')}`; },
  },
  basil: {
    n: 1, w: 1, h: 1, bg: "#fff", label: "Basil last",
    draw: (f, d) => { const k = d ? 0.5 + 0.5 * Math.sign(sway(d, 1, 0.01)) : smooth(f * 3 - 1); return `<rect x="38" y="84" width="124" height="66" rx="33" ${k > 0.5 ? 'class="solid"' : ""}/><circle cx="${lerp(71, 129, k)}" cy="117" r="23" fill="${k > 0.5 ? PAPER : INK}"/>`; },
  },
  smoke: { n: 1, w: 1, h: 1, bg: "#ff8a5c", label: "Smoke", draw: (f, d) => knob(100, 122, 42, lerp(0, 0.7, smooth(f)) + (d ? 0.3 * sway(d, 1, 0.3) : 0)) },
  order: { n: 0, w: 2, h: 1, bg: "#1d2bd1", dark: true, draw: () => `<text x="200" y="128" font-size="82" class="big" text-anchor="middle">Order</text>` },
};

const WIDE = {
  title: [0, 0], oven: [5, 0], heat: [8, 0], clock: [11, 0], hydration: [13, 0], close: [15, 0], angle: [13, 1], moon: [15, 1],
  toppings: [0, 2], droop: [4, 2], blister: [4, 4], pizza: [6, 2], map: [10, 2], allergies: [10, 5], who: [13, 2], note: [13, 4], ferment: [13, 5],
  melody: [0, 6], flour: [4, 6], swirl: [6, 6], cheese: [8, 6], shape: [10, 6], size: [10, 7], color: [12, 6], tip: [12, 7], basil: [14, 6], smoke: [15, 6], order: [14, 7],
};
const TALL = {
  title: [0, 0], angle: [5, 0], close: [7, 0], hydration: [5, 1], moon: [7, 1], pizza: [0, 2], toppings: [4, 2], oven: [0, 6], heat: [3, 6], clock: [6, 6],
  map: [0, 8], droop: [3, 8], who: [5, 8], note: [3, 10], basil: [6, 10], smoke: [7, 10], allergies: [0, 11], ferment: [3, 11], shape: [6, 11],
  melody: [0, 12], blister: [4, 12], flour: [6, 12], swirl: [0, 14], cheese: [2, 14], size: [4, 14], color: [4, 15], tip: [6, 14], order: [6, 15],
};

export const FIELDS = Object.values(BOXES).reduce((sum, b) => sum + b.n, 0);
if (FIELDS !== 124) throw new Error(`The title says 124 fields, the form has ${FIELDS}`);

/** Builds the form into `world`. `draw(id, state)` places and paints one box. */
export function createForm(world, tall) {
  const places = tall ? TALL : WIDE;
  const size = tall ? { w: 8 * U, h: 16 * U } : { w: 16 * U, h: 8 * U };
  const boxes = new Map();
  for (const [id, def] of Object.entries(BOXES)) {
    const [c, r] = places[id];
    const el = document.createElement("div");
    el.className = "box";
    const rect = { x: c * U, y: r * U, w: def.w * U, h: def.h * U };
    el.style.cssText = `left:${rect.x - 3}px;top:${rect.y - 3}px;width:${rect.w + 6}px;height:${rect.h + 6}px`;
    el.innerHTML = `<i></i><svg viewBox="-3 -3 ${rect.w + 6} ${rect.h + 6}"></svg>`;
    world.append(el);
    boxes.set(id, { id, def, rect, cx: rect.x + rect.w / 2, cy: rect.y + rect.h / 2, el, flood: el.firstChild, svg: el.lastChild, last: "" });
  }
  const draw = (id, { x = 0, y = 0, scale = 1, turn = 0, fill = 0, flood = fill, dance = 0, strike = 0, user = {} }) => {
    const b = boxes.get(id);
    b.el.style.visibility = scale < 0.01 ? "hidden" : "visible";
    if (scale < 0.01) return;
    b.el.style.transform = x || y || turn || scale !== 1 ? `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) rotate(${turn.toFixed(2)}deg) scale(${scale.toFixed(4)})` : "none";
    const color = smooth(flood * 5);
    b.flood.style.cssText = `background:${b.def.bg};transform:scaleY(${color.toFixed(4)})`;
    b.el.classList.toggle("dark", Boolean(b.def.dark) && color > 0.5);
    const html = `${b.def.label ? text(16, 38, b.def.label, 25, 'class="label"') : ""}${b.def.draw(fill, dance, user)}${strike > 0 ? `<path d="M0 ${b.rect.h}L${b.rect.w * strike} ${b.rect.h * (1 - strike)}" stroke="#ff4a26" stroke-width="16"/>` : ""}`;
    if (html !== b.last) b.svg.innerHTML = b.last = html;
  };
  return { boxes, draw, size };
}
