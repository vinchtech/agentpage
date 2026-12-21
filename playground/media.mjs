// Pictures and a sound drawn in code, so the playground needs no files and nobody's photos.
const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;

const scene = (name, sky, near, far) =>
  svg(1200, 600, `<rect width="1200" height="600" fill="${sky}"/><circle cx="930" cy="150" r="70" fill="#fff" opacity=".7"/><path d="M0 420 360 170 640 400 880 250 1200 430V600H0Z" fill="${far}"/><path d="M0 500Q300 390 620 490T1200 470V600H0Z" fill="${near}"/><text x="40" y="570" font-family="sans-serif" font-size="34" fill="#fff">${name}</text>`);

const FILES = {
  "clay.svg": () => scene("clay", "#e8c9b0", "#8c4a2f", "#b9724f"),
  "glaze.svg": () => scene("glaze", "#c4dde3", "#2c5f6e", "#5b93a3"),
  "kiln.svg": () => scene("kiln", "#f0c987", "#7a2e12", "#c2602a"),
  "hills.svg": () => scene("hills", "#cfe3ee", "#3f6b4a", "#7da287"),
  "before.svg": () => scene("before", "#d8d8d8", "#6b6b6b", "#9c9c9c"),
  "after.svg": () => scene("after", "#bfe0f5", "#2f7a4b", "#74b38a"),
  "panorama.svg": () =>
    svg(2400, 400, `<rect width="2400" height="400" fill="#cfe3ee"/>${Array.from({ length: 12 }, (_, i) => `<path d="M${i * 200} 400l100-${140 + (i % 4) * 40} 100 ${140 + (i % 4) * 40}Z" fill="hsl(${110 + i * 12} 30% 45%)"/><text x="${i * 200 + 85}" y="380" font-family="sans-serif" font-size="32" fill="#fff">${i + 1}</text>`).join("")}`),
  // 8 frames, 4 across: an arrow turning 45 degrees at a time.
  "sprite.svg": () =>
    svg(480, 240, Array.from({ length: 8 }, (_, i) => `<g transform="translate(${(i % 4) * 120 + 60} ${Math.floor(i / 4) * 120 + 60}) rotate(${i * 45})"><circle r="50" fill="#e5e5e5"/><path d="M0-38 18 0H7v34H-7V0h-11Z" fill="#333"/></g>`).join("")),
  "tone.wav": tone,
};

function tone() {
  const rate = 8000;
  const samples = rate * 2;
  const buf = Buffer.alloc(44 + samples);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + samples, 4);
  buf.write("WAVEfmt ", 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(1, 22); // mono
  buf.writeUInt32LE(rate, 24);
  buf.writeUInt32LE(rate, 28);
  buf.writeUInt16LE(1, 32);
  buf.writeUInt16LE(8, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(samples, 40);
  for (let i = 0; i < samples; i++) {
    const fade = Math.min(1, i / 400, (samples - i) / 4000);
    buf[44 + i] = 128 + Math.round(40 * fade * Math.sin((2 * Math.PI * 330 * i) / rate));
  }
  return buf;
}

export function mediaFile(name) {
  return Object.hasOwn(FILES, name) ? FILES[name]() : null;
}
