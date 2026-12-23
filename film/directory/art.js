// The drawings: dishes for the pictures in the directory, and the street with the restaurants.
const dots = (list, r, c) => list.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join("");
const plate = (c = "#fff") => `<circle cx="185" cy="135" r="112" fill="${c}"/>`;
const DISHES = {
  pizza: ["#a9c7ff", `<circle cx="185" cy="135" r="116" fill="#e0a04a"/><circle cx="185" cy="135" r="98" fill="#ffe08a"/>${dots([[150, 90], [220, 100], [185, 145], [130, 160], [235, 175], [180, 205]], 17, "#e2231a")}<path d="M160 120q20-18 34 0q-16 16-34 0zM205 70q18-12 28 6q-18 10-28-6zM150 190q4-20 24-16q0 20-24 16z" fill="#0b7a4b"/>`],
  slice: ["#ffd93d", `<path d="M70 60Q185 10 300 60L185 250Z" fill="#ffe08a"/><path d="M58 66Q185 4 312 66L300 92Q185 36 70 92Z" fill="#e0a04a"/>${dots([[150, 110], [215, 112], [184, 165]], 18, "#e2231a")}`],
  sushi: ["#bfe3d2", `<rect x="50" y="196" width="270" height="22" rx="8" fill="#8a5a33"/>${[95, 185, 275].map((x) => `<rect x="${x - 36}" y="130" width="72" height="58" rx="20" fill="#fff"/><path d="M${x - 42} 140q42-46 84 0l-4 18h-76z" fill="#ff7a4d"/>`).join("")}`],
  roll: ["#ffc3d6", [[110, 90], [210, 80], [150, 185], [260, 175]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="48" fill="#16352b"/><circle cx="${x}" cy="${y}" r="37" fill="#fff"/><circle cx="${x}" cy="${y}" r="16" fill="#ff7a4d"/>`).join("")],
  steak: ["#ffd0b0", `<path d="M80 150Q70 60 170 60Q300 50 306 140Q300 225 200 215Q150 205 120 214Q84 210 80 150Z" fill="#fff0e0"/><path d="M98 148Q92 78 172 78Q284 70 288 142Q282 206 204 198Q154 188 126 196Q100 192 98 148Z" fill="#8f2a1a"/><path d="M130 110l130 70M160 90l110 60M112 140l90 50" stroke="#4a120a" stroke-width="10"/>`],
  fries: ["#a9c7ff", `${Array.from({ length: 9 }, (_, i) => `<rect x="${104 + i * 18}" y="${44 + ((i * 37) % 40)}" width="14" height="130" fill="#ffd93d" stroke="#d99a10" stroke-width="3"/>`).join("")}<path d="M88 130h194l-24 120h-146z" fill="#e2231a"/>`],
  soup: ["#cfe8c0", `${plate()}<circle cx="185" cy="135" r="92" fill="#f08a1c"/><path d="M185 135a14 14 0 1 1-16 16a34 34 0 1 0 40-40a60 60 0 1 0 44 78" fill="none" stroke="#ffe3b0" stroke-width="10" stroke-linecap="round"/>`],
  salad: ["#fff0a8", `${plate("#e9eef5")}${[0, 45, 90, 135, 180, 225, 270, 315].map((a, i) => `<path d="M185 135q40-30 0-84q-40 54 0 84z" transform="rotate(${a} 185 135)" fill="${i % 2 ? "#3f9b45" : "#7cc84a"}"/>`).join("")}${dots([[185, 135], [150, 170], [222, 110]], 15, "#e2231a")}`],
  noodles: ["#d9c6ff", `${plate("#e2231a")}<circle cx="185" cy="135" r="92" fill="#ffd98a"/><path d="M110 110q38-34 75 0t75 0M110 140q38-34 75 0t75 0M112 170q38-34 75 0t72 0" fill="none" stroke="#d98a1c" stroke-width="10"/><circle cx="215" cy="105" r="26" fill="#fff"/><circle cx="215" cy="105" r="12" fill="#ff9a1c"/>`],
};
export const dish = (name) => `<svg viewBox="0 0 370 285" preserveAspectRatio="xMidYMid slice"><rect width="370" height="285" fill="${DISHES[name][0]}"/>${DISHES[name][1]}</svg>`;

const INK = "#1d2bd1";
const GABLES = {
  step: "M0 0V-120H60V-190H130V-260H200V-320H300V-260H370V-190H440V-120H500V0Z",
  bell: "M0 0V-60Q120-70 130-190Q140-300 250-300Q360-300 370-190Q380-70 500-60V0Z",
  neck: "M0 0V-70H110V-240L250-320L390-240V-70H500V0Z",
  point: "M0 0L250-300L500 0Z",
};
/** One canal house, 500 wide, standing on y = 0. The shop on the ground floor is 420 high. */
function house({ x, colour, gable, sign, awning, food, fire }) {
  const windows = [-1010, -720].flatMap((y) => [60, 205, 350].map((wx) => `<rect x="${wx}" y="${y}" width="90" height="190" fill="#fff"/><path d="M${wx + 45} ${y}v190M${wx} ${y + 80}h90"/>`)).join("");
  const stripes = Array.from({ length: 10 }, (_, i) => `<path d="M${10 + i * 48} -330h48v70q-24 34-48 0z" fill="${i % 2 ? "#fff" : awning}"/>`).join("");
  const inside = fire
    ? `<path d="M50-40V-140a90 90 0 0 1 180 0v100z" fill="#7d0f05"/><path d="M72-40V-136a68 68 0 0 1 136 0v96z" fill="#2a0a05"/><g class="flame"><path d="M84-40q-6-44 26-74q2 24 20 30q-6-46 28-76q-2 40 26 56q10-12 6-28q24 44 14 92z" fill="#ff8a00" stroke="none"/><path d="M110-40q-2-28 18-44q2 16 16 20q0-28 18-44q2 34 20 44q8 12 4 24z" fill="#ffd93d" stroke="none"/></g>`
    : `<svg x="60" y="-196" width="180" height="140" viewBox="0 0 370 285"><rect width="370" height="285" fill="${DISHES[food][0]}"/>${DISHES[food][1]}</svg>`;
  return `<g transform="translate(${x} 0)" stroke="${INK}" stroke-width="9" stroke-linejoin="round"><rect y="-1080" width="500" height="1080" fill="${colour}"/><path d="${GABLES[gable]}" transform="translate(0 -1080)" fill="${colour}"/><circle cx="250" cy="-1150" r="34" fill="#fff"/>${windows}<rect x="0" y="-440" width="500" height="440" fill="#fff"/><rect x="0" y="-440" width="500" height="112" fill="${INK}"/><text x="250" y="-358" font-size="${sign.length > 9 ? 64 : 82}" fill="#fff" stroke="none">${sign}</text><rect x="30" y="-228" width="230" height="188" fill="#ffe9f0"/>${inside}<rect x="30" y="-228" width="230" height="188" fill="none"/><rect x="310" y="-228" width="150" height="228" fill="${awning}"/><circle cx="336" cy="-104" r="8" fill="#fff"/>${stripes}</g>`;
}
export const street = () => `${[
  { x: -1000, colour: "#ff8f6b", gable: "neck", sign: "Shizu", awning: "#2f8f7a", food: "sushi" },
  { x: -500, colour: "#a9c7ff", gable: "bell", sign: "Bull &amp; Bone", awning: "#111", food: "steak" },
  { x: 0, colour: "#ff4a26", gable: "step", sign: "Da Rosa", awning: "#e2231a", fire: true },
  { x: 500, colour: "#ffd93d", gable: "point", sign: "Just Soup", awning: "#f08a1c", food: "soup" },
  { x: 1000, colour: "#8fe3c4", gable: "bell", sign: "Midnight", awning: "#6a4bff", food: "noodles" },
  { x: -1500, colour: "#ffd93d", gable: "step", sign: "Stapel", awning: "#e0559a", food: "salad" },
  { x: 1500, colour: "#a9c7ff", gable: "neck", sign: "Noon", awning: "#3f9b45", food: "salad" },
].map(house).join("")}<path d="M-3000 0H3000V60H-3000Z" fill="#fff" stroke="${INK}" stroke-width="9"/><path d="M-3000 60H3000V900H-3000Z" fill="#7fb0ff"/>${[130, 210, 290].map((y, i) => `<path class="wave" d="M-3000 ${y}${"q50-26 100 0t100 0".repeat(30)}" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-dasharray="${160 + i * 60} ${120 + i * 50}"/>`).join("")}`;
