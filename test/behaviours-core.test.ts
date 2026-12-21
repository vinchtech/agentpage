// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CORE_BEHAVIOURS } from "../src/behaviours/bundles/core.js";
import { createBehaviourRuntime, parseOptsString } from "../src/behaviours/runtime.js";

function makeShadow(html: string, hostAttrs: Record<string, string> = {}) {
  const host = document.createElement("div");
  host.setAttribute("data-agentpage", "true");
  for (const [k, v] of Object.entries(hostAttrs)) host.setAttribute(k, v);
  const shadow = host.attachShadow({ mode: "open" });
  shadow.innerHTML = html;
  document.body.appendChild(host);
  return { host, shadow };
}

describe("parseOptsString", () => {
  it("parses flags and key-value pairs safely while blocking prototype keys", () => {
    const opts = parseOptsString("loop; lines: 5; __proto__: polluted; constructor: bad; prototype: nope");
    expect(opts.has("loop")).toBe(true);
    expect(opts.get("lines")).toBe("5");
    expect(opts.get("__proto__")).toBeUndefined();
    expect(opts.get("constructor")).toBeUndefined();
    expect(opts.get("prototype")).toBeUndefined();
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });
});

describe("core behaviours (11)", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
    sessionStorage.clear();
  });

  it("mounts tabs, accordion, expand, switch, and drawer inside Shadow DOM", () => {
    const rt = createBehaviourRuntime({ reducedMotion: true });
    rt.registerMany(CORE_BEHAVIOURS);

    const { shadow } = makeShadow(`
      <div data-b-tabs>
        <div>
          <button data-tab="a">Tab A</button>
          <button data-tab="b">Tab B</button>
        </div>
        <div data-tab-panel="a">Panel A</div>
        <div data-tab-panel="b">Panel B</div>
      </div>
      <div data-b-accordion>
        <details id="d1" open><summary>1</summary>One</details>
        <details id="d2"><summary>2</summary>Two</details>
      </div>
      <p id="clamp" data-b-expand="lines: 3">Long text</p>
      <div data-b-switch="default: monthly">
        <button id="sw-m" data-switch-to="monthly">Monthly</button>
        <button id="sw-y" data-switch-to="yearly">Yearly</button>
        <span id="w-m" data-when="monthly">$10</span>
        <span id="w-y" data-when="yearly">$99</span>
      </div>
      <div data-b-drawer>
        <button id="dr-open" data-drawer-trigger>Open</button>
        <dialog id="dr-dlg" hidden><button id="dr-close" data-drawer-close>Close</button></dialog>
      </div>
    `);
    rt.mountRoot(shadow);

    // Base stylesheet injected inside shadow root
    expect(shadow.querySelector("style[data-ap-behaviours-base]")).not.toBeNull();

    // Tabs
    const tabButtons = shadow.querySelectorAll<HTMLButtonElement>("[data-tab]");
    const tabPanels = shadow.querySelectorAll<HTMLElement>("[data-tab-panel]");
    expect(tabPanels[0]!.hidden).toBe(false);
    expect(tabPanels[1]!.hidden).toBe(true);
    tabButtons[1]!.click();
    expect(tabPanels[0]!.hidden).toBe(true);
    expect(tabPanels[1]!.hidden).toBe(false);
    expect(tabButtons[1]!.getAttribute("aria-selected")).toBe("true");

    // Accordion single-open
    const d1 = shadow.querySelector<HTMLDetailsElement>("#d1")!;
    const d2 = shadow.querySelector<HTMLDetailsElement>("#d2")!;
    d2.open = true;
    d2.dispatchEvent(new Event("toggle"));
    expect(d1.open).toBe(false);

    // Expand
    const clamp = shadow.querySelector<HTMLElement>("#clamp")!;
    expect(clamp.classList.contains("ap-b-clamped")).toBe(true);
    const expBtn = shadow.querySelector<HTMLButtonElement>(".ap-b-expand-btn")!;
    expBtn.click();
    expect(clamp.classList.contains("ap-b-clamped")).toBe(false);
    expect(expBtn.getAttribute("aria-expanded")).toBe("true");

    // Switch
    expect(shadow.querySelector<HTMLElement>("#w-m")!.hidden).toBe(false);
    expect(shadow.querySelector<HTMLElement>("#w-y")!.hidden).toBe(true);
    shadow.querySelector<HTMLButtonElement>("#sw-y")!.click();
    expect(shadow.querySelector<HTMLElement>("#w-m")!.hidden).toBe(true);
    expect(shadow.querySelector<HTMLElement>("#w-y")!.hidden).toBe(false);

    // Drawer
    const drDlg = shadow.querySelector<HTMLElement>("#dr-dlg")!;
    shadow.querySelector<HTMLButtonElement>("#dr-open")!.click();
    expect(drDlg.getAttribute("data-open")).toBe("true");
    shadow.querySelector<HTMLButtonElement>("#dr-close")!.click();
    expect(drDlg.hidden).toBe(true);
  });

  it("sorts cards by a value and filters on tags of several words", () => {
    const rt = createBehaviourRuntime({ reducedMotion: true });
    rt.registerMany(CORE_BEHAVIOURS);
    const { host, shadow } = makeShadow(`
      <div data-b-sort><button id="own" data-b-sort-by>Default</button><button id="desc" data-b-sort-by="price desc">Price</button>
        <div><i data-b-sort-values="price: 9.50">a</i><i>none</i><i data-b-sort-values="title: x">b</i><i data-b-sort-values="price: 100">c</i></div></div>
      <div data-b-filter><button id="strip" data-b-filter-by="suske en wiske">Strip</button>
        <p id="t1" data-b-tags="strip, suske en wiske">1</p><p id="t2" data-b-tags="strip">2</p></div>`);
    rt.mountRoot(shadow, host);
    const order = () => [...shadow.querySelectorAll("i[data-b-sort-values]")].map((e) => e.textContent).join("");
    shadow.querySelector<HTMLButtonElement>("#desc")!.click();
    expect(order()).toBe("cab");
    expect(shadow.querySelector("#desc")!.getAttribute("aria-pressed")).toBe("true");
    shadow.querySelector<HTMLButtonElement>("#own")!.click();
    expect(order()).toBe("abc");
    shadow.querySelector<HTMLButtonElement>("#strip")!.click();
    expect(shadow.querySelector<HTMLElement>("#t1")!.hidden).toBe(false);
    expect(shadow.querySelector<HTMLElement>("#t2")!.hidden).toBe(true);
  });

  it("mounts filter, sort, copy, share, theme, estimate, and legacy aliases", async () => {
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    const rt = createBehaviourRuntime({ reducedMotion: true });
    rt.registerMany(CORE_BEHAVIOURS);

    const { host, shadow } = makeShadow(
      `
      <div data-b-filter>
        <button data-filter="all">All</button>
        <button id="f-ui" data-filter="ui">UI</button>
        <span data-filter-count></span>
        <div id="i1" data-filter-item="ui">Item 1</div>
        <div id="i2" data-filter-item="api">Item 2</div>
      </div>
      <table data-b-sort>
        <thead><tr><th id="th-num">Count</th></tr></thead>
        <tbody>
          <tr><td>10</td></tr>
          <tr><td>2</td></tr>
          <tr><td>30</td></tr>
        </tbody>
      </table>
      <button id="cp" data-s-copy data-copy-text="hello world">Copy</button>
      <button id="sh" data-mp-share data-share-url="https://example.com/p">Share</button>
      <button id="th" data-m-theme="key: test">Theme</button>
      <div data-m-estimate="currency: $">
        <button id="opt1" data-option="100">A</button>
        <button id="opt2" data-option="250">B</button>
        <span id="tot" data-total></span>
      </div>
      <div data-g-fold>
        <button id="fold-btn">Toggle</button>
        <div id="fold-panel" data-fold-panel hidden>Hidden</div>
      </div>
      `,
      { "data-theme": "light" },
    );
    rt.mountRoot(shadow, host);

    // Filter
    shadow.querySelector<HTMLButtonElement>("#f-ui")!.click();
    expect(shadow.querySelector<HTMLElement>("#i1")!.hidden).toBe(false);
    expect(shadow.querySelector<HTMLElement>("#i2")!.hidden).toBe(true);
    expect(shadow.querySelector("[data-filter-count]")!.textContent).toBe("1");

    // Sort numeric
    shadow.querySelector<HTMLElement>("#th-num")!.click();
    const vals = [...shadow.querySelectorAll("tbody td")].map((td) => td.textContent);
    expect(vals).toEqual(["2", "10", "30"]);

    // Copy (legacy data-s-copy)
    shadow.querySelector<HTMLButtonElement>("#cp")!.click();
    await new Promise((r) => setTimeout(r, 0));
    expect(writeText).toHaveBeenCalledWith("hello world");
    expect(shadow.querySelector("#cp")!.getAttribute("data-copied")).toBe("true");

    // Share fallback (legacy data-mp-share)
    shadow.querySelector<HTMLButtonElement>("#sh")!.click();
    await new Promise((r) => setTimeout(r, 0));
    expect(writeText).toHaveBeenCalledWith("https://example.com/p");

    // Theme (legacy data-m-theme)
    expect(host.getAttribute("data-theme")).toBe("light");
    shadow.querySelector<HTMLButtonElement>("#th")!.click();
    expect(host.getAttribute("data-theme")).toBe("dark");
    expect(sessionStorage.getItem("ap-theme:test")).toBe("dark");

    // Estimate (legacy data-m-estimate)
    shadow.querySelector<HTMLButtonElement>("#opt1")!.click();
    shadow.querySelector<HTMLButtonElement>("#opt2")!.click();
    expect(shadow.querySelector("#tot")!.textContent).toBe("$ 350");

    // Legacy data-g-fold -> accordion
    shadow.querySelector<HTMLButtonElement>("#fold-btn")!.click();
    expect(shadow.querySelector<HTMLElement>("#fold-panel")!.hidden).toBe(false);
  });
});

describe("host-named prefix", () => {
  it("mounts data-<prefix>-* when the host element names its prefix", () => {
    document.body.innerHTML = "";
    const rt = createBehaviourRuntime({ reducedMotion: true });
    const seen: string[] = [];
    rt.register("probe", (el, _raw, ctx) => seen.push(`${el.textContent}:${ctx.prefix}`));
    const named = makeShadow(`<p data-dv-probe>named</p><p data-b-probe>canonical</p>`, { "data-agentpage-prefix": "dv" });
    const plain = makeShadow(`<p data-dv-probe>ignored</p>`);
    rt.mountRoot(named.shadow, named.host);
    rt.mountRoot(plain.shadow, plain.host);
    expect(seen).toEqual(["named:dv", "canonical:dv"]);
  });
});

describe("tabs without values", () => {
  it("pairs valueless tabs and panels by position", () => {
    document.body.innerHTML = "";
    const rt = createBehaviourRuntime({ reducedMotion: true });
    rt.registerMany(CORE_BEHAVIOURS);
    const { shadow, host } = makeShadow(`<div data-b-tabs><div><button data-b-tab>A</button><button data-b-tab>B</button></div><section data-b-tab-panel>1</section><section data-b-tab-panel>2</section></div>`);
    rt.mountRoot(shadow, host);
    const panels = Array.from(shadow.querySelectorAll<HTMLElement>("[data-b-tab-panel]"));
    expect(panels.map((p) => p.hidden)).toEqual([false, true]);
    shadow.querySelectorAll<HTMLElement>("[data-b-tab]")[1]!.click();
    expect(panels.map((p) => p.hidden)).toEqual([true, false]);
  });
});
