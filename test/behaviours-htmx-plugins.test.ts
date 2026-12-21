// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CORE_BEHAVIOURS } from "../src/behaviours/bundles/core.js";
import { MOTION_BEHAVIOURS } from "../src/behaviours/bundles/motion.js";
import { createBehaviourRuntime } from "../src/behaviours/runtime.js";

describe("HTMX isolation, plugins, and lazy bundle ordering", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
    delete window.htmx;
    delete window.__agentpage;
    delete window.__agentpageQueue;
  });

  it("calls window.htmx.process() strictly on [data-slot-live='true'] wrappers, never author DOM", async () => {
    const processSpy = vi.fn();
    window.htmx = { process: processSpy };

    const host = document.createElement("div");
    const shadow = host.attachShadow({ mode: "open" });
    shadow.innerHTML = `
      <div id="author"><button hx-post="/evil">Untrusted</button></div>
      <div id="live" class="ap-slot-live" data-slot-live="true"><button hx-post="/vote">Safe</button></div>
    `;
    document.body.appendChild(host);

    const rt = createBehaviourRuntime({ reducedMotion: true });
    rt.registerMany(CORE_BEHAVIOURS);
    rt.mountRoot(shadow);

    expect(processSpy).toHaveBeenCalledTimes(1);
    expect(processSpy).toHaveBeenCalledWith(shadow.querySelector("#live"));
    expect(processSpy).not.toHaveBeenCalledWith(shadow);
    expect(processSpy).not.toHaveBeenCalledWith(shadow.querySelector("#author"));

    // Newly inserted nodes inside the live slot trigger HTMX process; author DOM mutations do not.
    const newLive = document.createElement("span");
    newLive.textContent = "Updated";
    shadow.querySelector("#live")!.appendChild(newLive);

    const newAuthor = document.createElement("span");
    newAuthor.textContent = "Author";
    shadow.querySelector("#author")!.appendChild(newAuthor);

    await Promise.resolve();
    expect(processSpy).toHaveBeenCalledWith(newLive);
    expect(processSpy).not.toHaveBeenCalledWith(newAuthor);
  });

  it("scrolls in-page links to the page's own ids, and leaves other links to the browser", () => {
    const host = document.createElement("div");
    const shadow = host.attachShadow({ mode: "open" });
    shadow.innerHTML = `<a id="in" href="#part"><b>Go</b></a><a id="out" href="#elsewhere">Out</a><details><summary>More</summary><p id="part">Here</p></details>`;
    document.body.appendChild(host);
    const part = shadow.querySelector<HTMLElement>("#part")!;
    const scroll = vi.fn();
    part.scrollIntoView = scroll;
    const runtime = createBehaviourRuntime();
    runtime.mountRoot(shadow, host);
    const click = (sel: string, init: MouseEventInit = {}) => {
      const ev = new MouseEvent("click", { bubbles: true, cancelable: true, composed: true, ...init });
      shadow.querySelector(sel)!.dispatchEvent(ev);
      return ev.defaultPrevented;
    };

    expect(click("#in b")).toBe(true);
    expect(scroll).toHaveBeenCalled();
    expect(shadow.querySelector("details")!.open).toBe(true);
    scroll.mockClear();
    expect(click("#in", { ctrlKey: true })).toBe(false);
    runtime.unmountRoot(shadow);
    expect(click("#in")).toBe(false);
    expect(scroll).not.toHaveBeenCalled();
    runtime.mountRoot(shadow, host);
    expect(click("#out")).toBe(false);
    expect(scroll).not.toHaveBeenCalled();
  });

  it("supports custom register() plugins and idempotent mounting when lazy bundles arrive later", () => {
    const host = document.createElement("div");
    const shadow = host.attachShadow({ mode: "open" });
    shadow.innerHTML = `
      <div id="auc" data-b-auction="min: 50">Bid</div>
      <div id="rev" data-b-reveal>Later</div>
    `;
    document.body.appendChild(host);

    const rt = createBehaviourRuntime({ reducedMotion: true });
    rt.registerMany(CORE_BEHAVIOURS);
    rt.mountRoot(shadow);

    // Not yet mounted because motion bundle hasn't arrived
    expect(shadow.querySelector("#rev")!.getAttribute("data-revealed")).toBeNull();

    const pluginInit = vi.fn((el: HTMLElement, raw: string) => {
      el.setAttribute("data-mounted-opt", raw);
    });
    rt.register("auction", pluginInit);
    rt.registerMany(MOTION_BEHAVIOURS);
    rt.mountRoot(shadow); // calling mountRoot again must stay idempotent

    expect(pluginInit).toHaveBeenCalledTimes(1);
    expect(shadow.querySelector("#auc")!.getAttribute("data-mounted-opt")).toBe("min: 50");
    expect(shadow.querySelector("#rev")!.getAttribute("data-revealed")).toBe("true");
  });
});
