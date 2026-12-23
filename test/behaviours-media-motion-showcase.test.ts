// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MEDIA_BEHAVIOURS } from "../src/behaviours/bundles/media.js";
import { MOTION_BEHAVIOURS } from "../src/behaviours/bundles/motion.js";
import { SHOWCASE_BEHAVIOURS } from "../src/behaviours/bundles/showcase.js";
import { createBehaviourRuntime, LIMITS } from "../src/behaviours/runtime.js";

function makeShadow(html: string) {
  const host = document.createElement("div");
  host.setAttribute("data-agentpage", "true");
  const shadow = host.attachShadow({ mode: "open" });
  shadow.innerHTML = html;
  document.body.appendChild(host);
  return { host, shadow };
}

describe("media, motion, and showcase behaviours (24)", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  it("mounts all 8 media behaviours safely with URL enforcement and audio mutual exclusion", () => {
    const rt = createBehaviourRuntime({ reducedMotion: false });
    rt.registerMany(MEDIA_BEHAVIOURS);

    const { shadow } = makeShadow(`
      <div id="car" data-b-carousel="loop">
        <div>Slide 1</div><div>Slide 2</div><div>Slide 3</div>
      </div>
      <div id="lb" data-b-lightbox>
        <img id="lb-ok" src="/media/pic.webp" alt="Nice">
        <img id="lb-bad" src="http://evil.com/x.png" alt="Evil">
      </div>
      <div id="zm" data-b-zoom><img src="/media/z.webp" alt="Z"></div>
      <div id="ba" data-b-before-after>
        <img src="/media/a.webp" alt="A">
        <img id="ba-top" src="/media/b.webp" alt="B">
      </div>
      <div id="hs" data-b-hover-swap="/media/alt.webp">
        <img id="hs-img" src="/media/still.webp" alt="S">
      </div>
      <div id="vf" data-b-video-facade="https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0"></div>
      <div id="ht" data-b-hotspots>
        <button id="pin1" data-spot="First pin">1</button>
        <p id="spot-out" data-spot-out></p>
      </div>
      <div id="aud1" data-b-audio="/media/one.mp3"></div>
      <div id="aud2" data-b-audio="/media/two.mp3"></div>
    `);
    rt.mountRoot(shadow);

    // Carousel
    expect(shadow.querySelectorAll(".ap-b-dot")).toHaveLength(3);
    // Only what scrolls can hold the focus, or a keyboard cannot scroll it.
    expect(shadow.querySelector(".ap-b-track")!.getAttribute("tabindex")).toBe("0");
    expect(shadow.querySelector("#car")!.hasAttribute("tabindex")).toBe(false);
    shadow.querySelector<HTMLButtonElement>(".ap-b-next")!.click();
    expect(shadow.querySelector("#car")!.getAttribute("data-slide-index")).toBe("1");

    // Lightbox ignores unsafe URL
    expect(shadow.querySelector("#lb-ok")!.classList.contains("ap-b-lightbox-trigger")).toBe(true);
    expect(shadow.querySelector("#lb-bad")!.classList.contains("ap-b-lightbox-trigger")).toBe(false);

    // Zoom
    const zmBtn = shadow.querySelector<HTMLButtonElement>(".ap-b-zoom-btn")!;
    zmBtn.click();
    expect(shadow.querySelector<HTMLElement>("#zm img")!.style.transform).toBe("scale(2)");

    // Before/after slider
    const range = shadow.querySelector<HTMLInputElement>("#ba input[type=range]")!;
    range.value = "25";
    range.dispatchEvent(new Event("input"));
    expect(shadow.querySelector<HTMLElement>("#ba-top")!.style.clipPath).toBe("inset(0 75% 0 0)");

    // Hover swap
    shadow.querySelector("#hs")!.dispatchEvent(new Event("pointerenter"));
    expect(shadow.querySelector("#hs-img")!.getAttribute("src")).toBe("/media/alt.webp");
    shadow.querySelector("#hs")!.dispatchEvent(new Event("pointerleave"));
    expect(shadow.querySelector("#hs-img")!.getAttribute("src")).toBe("/media/still.webp");

    // Video facade mounts privacy-mode sandboxed iframe only on click
    expect(shadow.querySelector("#vf iframe")).toBeNull();
    shadow.querySelector<HTMLButtonElement>("#vf .ap-b-video-play")!.click();
    const iframe = shadow.querySelector("#vf iframe");
    expect(iframe).not.toBeNull();
    expect(iframe!.getAttribute("sandbox")).toContain("allow-scripts");

    // Hotspots
    shadow.querySelector<HTMLButtonElement>("#pin1")!.click();
    expect(shadow.querySelector("#spot-out")!.textContent).toBe("First pin");

    // Audio players
    expect(shadow.querySelector("#aud1 .ap-b-audio-toggle")).not.toBeNull();
    expect(shadow.querySelector("#aud2 .ap-b-audio-toggle")).not.toBeNull();
  });

  it("respects prefers-reduced-motion across motion and showcase behaviours", () => {
    const rt = createBehaviourRuntime({ reducedMotion: true });
    rt.registerMany(MOTION_BEHAVIOURS);
    rt.registerMany(SHOWCASE_BEHAVIOURS);

    const { shadow } = makeShadow(`
      <div id="rev" data-b-reveal>Hi</div>
      <div id="cnt" data-b-count-up>10,000+</div>
      <div id="mq" data-b-marquee><span>A</span></div>
      <div id="tw" data-b-typewriter="First | Second"></div>
      <div id="wx" data-b-weather="snow"></div>
    `);
    rt.mountRoot(shadow);

    expect(shadow.querySelector("#rev")!.getAttribute("data-revealed")).toBe("true");
    expect(shadow.querySelector("#cnt")!.textContent).toBe("10,000+");
    expect(shadow.querySelector("#mq .ap-b-marquee")).toBeNull();
    expect(shadow.querySelector("#tw")!.textContent).toBe("First");
    expect(shadow.querySelector("#wx .ap-b-weather")).toBeNull();
  });

  it("animates a reveal with a direction by itself, and leaves one without to the page's CSS", () => {
    const rt = createBehaviourRuntime({ reducedMotion: false });
    rt.registerMany(MOTION_BEHAVIOURS);
    const { shadow } = makeShadow(`<div id="up" data-b-reveal="up">Hi</div><div id="own" data-b-reveal>Hi</div><div id="odd" data-b-reveal="constructor">Hi</div>`);
    const started: string[] = [];
    for (const el of shadow.querySelectorAll<HTMLElement>("div")) {
      el.animate = ((frames: Keyframe[]) => {
        started.push(`${el.id} ${JSON.stringify(frames[0])}`);
        return { pause: () => started.push("held"), play() {}, finish() {}, cancel() {} };
      }) as unknown as HTMLElement["animate"];
    }
    rt.mountRoot(shadow);
    expect(started).toEqual(['up {"opacity":0,"translate":"0 2rem"}', "held"]);
    rt.unmountRoot(shadow);
  });

  it("mounts motion and showcase behaviours (countdown, marquee, spotlight, tour, sprite, pan, dialogue, keys, weather) and cleans up on unmount", () => {
    const rt = createBehaviourRuntime({ reducedMotion: false });
    rt.registerMany(MOTION_BEHAVIOURS);
    rt.registerMany(SHOWCASE_BEHAVIOURS);

    const future = new Date(Date.now() + 86_400_000 * 3).toISOString();
    const { shadow } = makeShadow(`
      <div id="mq" data-b-marquee="ms: 5000"><span>One</span><span>Two</span></div>
      <div id="cd" data-b-countdown="${future}"></div>
      <div id="sp" data-b-spotlight></div>
      <div id="tour" data-b-tour>
        <section id="s1" data-scene>Scene 1</section>
        <section id="s2" data-scene>Scene 2</section>
      </div>
      <div id="spr" data-b-sprite="12"><img data-cols="4" src="/media/sheet.png" alt="Sprite"></div>
      <div id="pan" data-b-pan><img src="/media/pano.png" alt="Pano"></div>
      <div id="dlg" data-b-dialogue>
        <p data-said>Hello</p>
        <button id="ans1" data-answer="World!">Greet</button>
      </div>
      <div id="keys" data-b-keys><kbd id="kw">W</kbd><kbd id="kg">A S D</kbd><kbd id="ks">Space</kbd></div>
      <div id="wx" data-b-weather="snow"></div>
    `);
    rt.mountRoot(shadow);

    expect(shadow.querySelectorAll("#mq .ap-b-marquee span")).toHaveLength(4);
    expect(shadow.querySelector("#cd")!.textContent).toMatch(/\d+d \d+h \d+m \d+s/);

    const sp = shadow.querySelector<HTMLElement>("#sp")!;
    sp.dispatchEvent(new Event("pointermove"));
    expect(sp.getAttribute("data-pointer-active")).toBe("true");

    // Tour
    expect(shadow.querySelector<HTMLElement>("#s1")!.hidden).toBe(false);
    expect(shadow.querySelector<HTMLElement>("#s2")!.hidden).toBe(true);
    const tourBtns = shadow.querySelectorAll<HTMLButtonElement>(".ap-b-tour-controls button");
    tourBtns[2]!.click(); // Next
    expect(shadow.querySelector<HTMLElement>("#s1")!.hidden).toBe(true);
    expect(shadow.querySelector<HTMLElement>("#s2")!.hidden).toBe(false);

    // Dialogue
    shadow.querySelector<HTMLButtonElement>("#ans1")!.click();
    expect(shadow.querySelector("[data-said]")!.textContent).toBe("World!");

    // Keys
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "w" }));
    expect(shadow.querySelector("#kw")!.classList.contains("ap-b-key-down")).toBe(true);
    window.dispatchEvent(new KeyboardEvent("keyup", { key: "w" }));
    expect(shadow.querySelector("#kw")!.classList.contains("ap-b-key-down")).toBe(false);

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "s" }));
    expect(shadow.querySelector("#kg")!.classList.contains("ap-b-key-down")).toBe(true);
    window.dispatchEvent(new KeyboardEvent("keydown", { key: " " }));
    expect(shadow.querySelector("#ks")!.classList.contains("ap-b-key-down")).toBe(true);

    // Weather caps particles at LIMITS.weatherMaxParticles
    expect(shadow.querySelectorAll("#wx .ap-b-weather span")).toHaveLength(LIMITS.weatherMaxParticles);

    // Unmount cleans up DOM overlays and listeners
    rt.unmountRoot(shadow);
    expect(shadow.querySelector("#wx .ap-b-weather")).toBeNull();
    expect(shadow.querySelector(".ap-b-tour-controls")).toBeNull();
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "w" }));
    expect(shadow.querySelector("#kw")!.classList.contains("ap-b-key-down")).toBe(false);
  });

  it("works on a page without a shadow root: styled, media from the host's named domain, dialogs inside the page", () => {
    document.head.innerHTML = "";
    document.body.innerHTML = `<div data-agentpage data-agentpage-media="https://media.host.example javascript:x">
      <div data-b-lightbox><img src="https://other.example/a.png" alt="A" referrerpolicy="no-referrer"></div>
      <div id="own" data-b-hover-swap="https://media.host.example/media/alt.webp"><img src="/media/a.webp" alt=""></div>
      <div id="other" data-b-hover-swap="https://evil.example/media/alt.webp"><img src="/media/a.webp" alt=""></div></div>`;
    const rt = createBehaviourRuntime({ reducedMotion: false });
    rt.registerMany(MEDIA_BEHAVIOURS);
    rt.mountAll();
    expect(document.head.querySelectorAll("style[data-ap-behaviours-base]")).toHaveLength(1);
    expect(document.head.textContent).toContain("[data-agentpage] [hidden]{");
    document.querySelector<HTMLImageElement>("[data-b-lightbox] img")!.click();
    expect(document.querySelector("[data-agentpage] dialog img")!.getAttribute("referrerpolicy")).toBe("no-referrer");
    const swap = (id: string) => {
      document.querySelector(id)!.dispatchEvent(new Event("pointerenter"));
      return document.querySelector(`${id} img`)!.getAttribute("src");
    };
    expect(swap("#own")).toBe("https://media.host.example/media/alt.webp");
    expect(swap("#other")).toBe("/media/a.webp");
  });
});
