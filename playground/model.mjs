// A small .glb made here: a crate, so the playground needs no model file.
const FACES = [
  [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]],
  [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
  [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]],
];

function crate() {
  const position = [];
  const normal = [];
  const index = [];
  for (const [n, u, v] of FACES) {
    const at = position.length / 3;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      position.push(...n.map((c, i) => c + a * u[i] + b * v[i]));
      normal.push(...n);
    }
    index.push(at, at + 1, at + 2, at, at + 2, at + 3);
  }
  const bin = Buffer.concat([Buffer.from(new Float32Array(position).buffer), Buffer.from(new Float32Array(normal).buffer), Buffer.from(new Uint16Array(index).buffer)]);
  const size = position.length * 4;
  const json = {
    asset: { version: "2.0" },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0, name: "Crate" }],
    materials: [{ pbrMetallicRoughness: { baseColorFactor: [0.55, 0.3, 0.12, 1], metallicFactor: 0, roughnessFactor: 0.7 } }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0, NORMAL: 1 }, indices: 2, material: 0 }] }],
    buffers: [{ byteLength: bin.length }],
    bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: size }, { buffer: 0, byteOffset: size, byteLength: size }, { buffer: 0, byteOffset: size * 2, byteLength: index.length * 2 }],
    accessors: [
      { bufferView: 0, componentType: 5126, count: position.length / 3, type: "VEC3", min: [-1, -1, -1], max: [1, 1, 1] },
      { bufferView: 1, componentType: 5126, count: normal.length / 3, type: "VEC3" },
      { bufferView: 2, componentType: 5123, count: index.length, type: "SCALAR" },
    ],
  };
  const pad = (b, fill) => Buffer.concat([b, Buffer.alloc((4 - (b.length % 4)) % 4, fill)]);
  const chunk = (type, data) => {
    const head = Buffer.alloc(8);
    head.writeUInt32LE(data.length, 0);
    head.write(type, 4, "latin1");
    return Buffer.concat([head, data]);
  };
  const body = Buffer.concat([chunk("JSON", pad(Buffer.from(JSON.stringify(json)), 0x20)), chunk("BIN\0", pad(bin, 0))]);
  const head = Buffer.alloc(12);
  head.write("glTF", 0, "latin1");
  head.writeUInt32LE(2, 4);
  head.writeUInt32LE(12 + body.length, 8);
  return Buffer.concat([head, body]);
}

export const modelFile = (name) => (name === "crate.glb" ? crate() : null);
