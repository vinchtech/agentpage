// 3D scenes for the playground, each showing one way a scene and its page work together.
const SETUP = `const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
document.body.append(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  draw();
}
addEventListener("resize", resize);`;

export const SCENE_SAMPLES = [
  {
    name: "hero",
    title: "Behind a heading",
    tip: "See-through, follows the pointer, in the page's own colour.",
    html: `<header class="hero">
  <ap-scene class="hero-scene" label="A shiny knot that turns towards the pointer" poster="media:hills">
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const draw = () => renderer.render(scene, camera);
${SETUP}
camera.position.z = 6;
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
const material = new THREE.MeshPhysicalMaterial({ color: page.color("--accent"), roughness: 0.2, clearcoat: 1 });
const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(1, 0.34, 200, 32), material);
knot.position.x = 1.6;
scene.add(knot);
page.on("colors", () => { material.color.set(page.color("--accent")); draw(); });
resize();
if (!page.reducedMotion) renderer.setAnimationLoop((t) => {
  knot.rotation.x += (-page.pointer.y * 0.6 - knot.rotation.x) * 0.06;
  knot.rotation.y = t / 4000 + page.pointer.x * 0.6;
  draw();
});
  </ap-scene>
  <h2>Shaped by hand</h2>
  <p>The heading is ordinary HTML in front of the scene.</p>
</header>`,
    css: `:root { --accent: oklch(0.62 0.19 35); }
.hero { position: relative; padding: 6rem 2rem; background: #f6efe6; color: #2b1d14; }
.hero-scene { position: absolute; inset: 0; }
.hero h2, .hero p { position: relative; margin: 0; max-width: 18rem; pointer-events: none; }
.hero h2 { font-size: 2.5rem; line-height: 1.1; }`,
  },
  {
    name: "configurator",
    title: "Buttons that change a model",
    tip: "A .glb of the site's, turned by dragging. Pressing the crate opens a text under it.",
    html: `<section>
  <ap-scene id="crate" class="crate" label="A wooden crate you can turn">
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const draw = () => renderer.render(scene, camera);
${SETUP}
camera.position.set(3, 2.4, 5);
scene.add(new THREE.HemisphereLight(0xffffff, 0x998877, 3));
const { scene: crate } = await new GLTFLoader().loadAsync("media:crate.glb");
scene.add(crate);
const material = crate.getObjectByName("Crate").material;
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableZoom = false;
controls.enablePan = false;
controls.addEventListener("change", draw);
page.on("message", (color) => { material.color.set(color); draw(); });
const ray = new THREE.Raycaster();
renderer.domElement.addEventListener("click", () => {
  ray.setFromCamera(page.pointer, camera);
  if (ray.intersectObject(crate).length) page.state = page.state === "open" ? "closed" : "open";
});
resize();
  </ap-scene>
  <p class="about">Pine, 40 cm, made to stack.</p>
  <p><button type="button" data-b-scene-send="crate: #8a4b1f">Oak</button> <button type="button" data-b-scene-send="crate: #2f6f4f">Green</button></p>
</section>`,
    css: `.crate { height: 360px; background: #eef1f4; }
.about { visibility: hidden; }
.crate[data-scene-state="open"] ~ .about { visibility: visible; }`,
  },
  {
    name: "scroll",
    title: "Driven by scrolling",
    tip: "The scene sticks while its section scrolls by. 3D letters and bloom.",
    html: `<section id="story" class="story">
  <ap-scene class="stage" track="story" label="The word Hello coming apart into its letters as you scroll">
import * as THREE from "three";
import { FontLoader } from "three/addons/loaders/FontLoader.js";
import { TextGeometry } from "three/addons/geometries/TextGeometry.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

const renderer = new THREE.WebGLRenderer({ antialias: true });
document.body.append(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color("#0b1020");
const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
camera.position.z = 9;
const font = await new FontLoader().loadAsync("three/fonts/helvetiker_bold.typeface.json");
const letters = [..."Hello"].map((letter, i) => {
  const geometry = new TextGeometry(letter, { font, size: 1.4, depth: 0.3, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03 });
  geometry.center();
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: "#7fd4ff", emissive: "#1677c9" }));
  scene.add(mesh);
  return { mesh, i };
});
scene.add(new THREE.DirectionalLight(0xffffff, 3));
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.5, 0.4, 0.6));
composer.addPass(new OutputPass());
function draw() {
  const p = page.reducedMotion ? 0 : page.scroll;
  for (const { mesh, i } of letters) {
    mesh.position.set((i - 2) * (1.2 + p), Math.sin(i * 2) * p * 2, 0);
    mesh.rotation.set(p * i, p * 3, 0);
  }
  composer.render();
}
function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  composer.setSize(innerWidth, innerHeight);
  draw();
}
addEventListener("resize", resize);
page.on("scroll", draw);
resize();
  </ap-scene>
</section>`,
    css: `.story { height: 220vh; }
.stage { position: sticky; top: 0; height: 100vh; }`,
  },
];
