// The inner frame of a scene, where the author's three.js code runs. It has no origin and no network: modules come from
// this folder as scripts, and the page's files are handed over by the page. Everything here is within the author's
// reach, so nothing here is a safety measure; those are the sandbox and the policy in frame.ts.
import { FRAME_INIT, FRAME_READY } from "../protocol.js";
const base = document.currentScript.src.replace(/[^/]*$/, "");
// The policy has no say over WebRTC.
for (const name of ["RTCPeerConnection", "webkitRTCPeerConnection", "RTCDataChannel", "WebTransport"]) {
    try {
        delete window[name];
    }
    catch {
        /* stays */
    }
}
// Without an origin there is no storage; some addons read it while they load. This one forgets.
for (const name of ["localStorage", "sessionStorage"]) {
    const kept = new Map();
    const value = {
        getItem: (key) => kept.get(String(key)) ?? null,
        setItem: (key, v) => void kept.set(String(key), String(v)),
        removeItem: (key) => void kept.delete(String(key)),
        clear: () => kept.clear(),
        key: (i) => [...kept.keys()][i] ?? null,
        get length() {
            return kept.size;
        },
    };
    Object.defineProperty(window, name, { value, configurable: true });
}
// ---------- Modules ----------
const modules = new Map();
const loading = new Map();
function addScript(path) {
    return new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = base + path;
        s.onload = () => (s.remove(), resolve());
        s.onerror = () => reject(new Error(`Could not load ${path}`));
        document.head.append(s);
    });
}
function load(id) {
    let p = loading.get(id);
    if (!p) {
        p = addScript(`m/${id.replace(/\.js$/, "")}.js`).then(async () => {
            // Started, not awaited in a ring: a module's own promise is already in `loading`.
            const deps = modules.get(id).deps.filter((d) => !loading.has(d));
            await Promise.all(deps.map(load));
        });
        loading.set(id, p);
    }
    return p;
}
async function loadAll(ids) {
    if (ids.length)
        void load("three/build/three.core.js");
    await Promise.all(ids.map(load));
    // Everything asked for so far, also by another module at the same time.
    let count = 0;
    while (count !== loading.size) {
        count = loading.size;
        await Promise.all(loading.values());
    }
}
function requireModule(id) {
    const mod = modules.get(id);
    if (!mod)
        throw new Error(`The module "${id}" is not loaded.`);
    if (!mod.exports) {
        const module = { exports: {} };
        mod.exports = module.exports;
        mod.factory((name) => requireModule(mod.written[name] ?? name), module, module.exports);
        // Plain values from here on: reading a getter for every `Vector3` in a render loop costs.
        mod.exports = Object.defineProperty({ ...module.exports }, "__esModule", { value: true });
    }
    return mod.exports;
}
const files = new Map();
const builtin = new Map();
const builtinDone = new Map();
const BUILTIN = /(?:^|[/\\])(draco_decoder\.js|draco_wasm_wrapper\.js|draco_decoder\.wasm|basis_transcoder\.js|basis_transcoder\.wasm|helvetiker_(?:regular|bold)\.typeface\.json)(?:[?#].*)?$/;
const absolute = (url) => {
    try {
        return new URL(url, document.baseURI).href;
    }
    catch {
        return url;
    }
};
function addSlot(name) {
    let resolve;
    let reject;
    const blob = new Promise((res, rej) => ((resolve = res), (reject = rej)));
    blob.catch(() => undefined);
    files.set(name, { blob, resolve, reject });
    files.set(absolute(name), files.get(name));
}
/** The file behind an address in the code; null for blob: and data:, which the browser may load itself. */
function fileFor(url) {
    if (/^(?:blob|data):/i.test(url))
        return null;
    const known = files.get(url) ?? files.get(absolute(url));
    if (known)
        return known.blob;
    const name = BUILTIN.exec(url)?.[1];
    if (name) {
        let p = builtin.get(name);
        if (!p) {
            p = new Promise((resolve, reject) => {
                builtinDone.set(name, resolve);
                addScript(`f/${name}.js`).catch(reject);
            });
            builtin.set(name, p);
        }
        return p;
    }
    return Promise.reject(new Error(`"${url}" is not one of this scene's files. A scene has no network: write each file's full address in the code as one plain string.`));
}
const realFetch = window.fetch.bind(window);
window.fetch = async (input, init) => {
    const file = fileFor(input instanceof Request ? input.url : String(input));
    if (!file)
        return realFetch(input, init);
    const blob = await file;
    return new Response(blob, { status: 200, headers: { "content-type": blob.type || "application/octet-stream", "content-length": String(blob.size) } });
};
for (const proto of [HTMLImageElement.prototype, HTMLMediaElement.prototype]) {
    const own = Object.getOwnPropertyDescriptor(proto, "src");
    Object.defineProperty(proto, "src", {
        ...own,
        set(value) {
            const file = value ? fileFor(String(value)) : null;
            if (!file)
                return own.set.call(this, value);
            file.then((blob) => own.set.call(this, URL.createObjectURL(blob)), (err) => {
                report(err, false);
                this.dispatchEvent(new Event("error"));
            });
        },
    });
}
// ---------- Talking to the page ----------
let port = null;
let ready = false;
const say = (msg) => port?.postMessage(msg);
const seen = new Set();
function report(err, fatal) {
    const e = err;
    const message = String(e?.message ?? err).slice(0, 500);
    if (!fatal && (seen.has(message) || seen.size > 20))
        return;
    seen.add(message);
    const line = /scene\.js:(\d+)/.exec(e?.stack ?? "")?.[1];
    say({ t: "error", message, fatal, ...(line ? { line: Number(line) } : {}) });
}
addEventListener("error", (ev) => ev.message && report(ev.error ?? ev.message, !ready));
addEventListener("unhandledrejection", (ev) => report(ev.reason, false));
const listeners = { scroll: new Set(), pointer: new Set(), message: new Set(), colors: new Set(), motion: new Set() };
const tell = (topic, value) => listeners[topic].forEach((fn) => fn(value));
let colors = {};
let reducedMotion = false;
let scroll = 0;
let state = "";
const pointer = { x: 0, y: 0 };
const paint = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
/** Any CSS colour (oklch, color-mix, …) as #rrggbb, which THREE.Color takes. */
function toHex(css) {
    if (!paint || !css)
        return null;
    paint.clearRect(0, 0, 1, 1);
    paint.fillStyle = css;
    paint.fillRect(0, 0, 1, 1);
    const [r, g, b] = paint.getImageData(0, 0, 1, 1).data;
    return `#${[r, g, b].map((n) => n.toString(16).padStart(2, "0")).join("")}`;
}
/** What scene code gets of the page around it. */
const page = {
    get scroll() {
        return scroll;
    },
    pointer,
    get reducedMotion() {
        return reducedMotion;
    },
    get state() {
        return state;
    },
    set state(value) {
        state = String(value);
        say({ t: "state", value: state });
    },
    color: (name) => toHex(colors[name] ?? ""),
    on(topic, fn) {
        if (!listeners[topic])
            throw new Error(`page.on("${topic}"): use ${Object.keys(listeners).join(", ")}.`);
        listeners[topic].add(fn);
        return () => void listeners[topic].delete(fn);
    },
};
function setPointer(x, y) {
    if (x === pointer.x && y === pointer.y)
        return;
    pointer.x = x;
    pointer.y = y;
    tell("pointer", pointer);
}
// Over the scene the page around it does not see the pointer.
addEventListener("pointermove", (ev) => setPointer((ev.clientX / innerWidth) * 2 - 1, 1 - (ev.clientY / innerHeight) * 2), { capture: true, passive: true });
function receive(msg) {
    if (msg.t === "init") {
        colors = msg.colors;
        reducedMotion = msg.reducedMotion;
        scroll = msg.scroll;
        if (msg.pointer)
            Object.assign(pointer, msg.pointer);
        msg.files.forEach(addSlot);
        loadAll(msg.modules).then(() => {
            const s = document.createElement("script");
            // On one line, so the lines in errors are those of the author's code.
            s.textContent = `__scene.run(async(__require,__import,page)=>{"use strict";${msg.code}\n})\n//# sourceURL=scene.js`;
            document.head.append(s);
        }, (err) => report(err, true));
    }
    else if (msg.t === "file") {
        const slot = files.get(msg.name);
        if (msg.blob)
            slot?.resolve(msg.blob);
        else
            slot?.reject(new Error(msg.error ?? `Could not load ${msg.name}`));
    }
    else if (msg.t === "view") {
        if (msg.scroll !== scroll) {
            scroll = msg.scroll;
            tell("scroll", scroll);
        }
        if (msg.pointer)
            setPointer(msg.pointer.x, msg.pointer.y);
    }
    else if (msg.t === "colors") {
        colors = msg.colors;
        tell("colors", undefined);
    }
    else if (msg.t === "motion") {
        reducedMotion = msg.reducedMotion;
        tell("motion", reducedMotion);
    }
    else if (msg.t === "message")
        tell("message", msg.value);
    else if (msg.t === "ping")
        say({ t: "pong" });
}
window.__scene = {
    define(id, deps, written, factory) {
        modules.set(id, { deps, written, factory });
    },
    file(name, type, data, base64) {
        const body = base64 ? Uint8Array.from(atob(data), (c) => c.charCodeAt(0)) : data;
        builtinDone.get(name)?.(new Blob([body], { type }));
    },
    run(main) {
        const dynamic = async (id) => {
            await loadAll([id]);
            return requireModule(id);
        };
        main(requireModule, dynamic, page).then(() => {
            say({ t: "started" });
            // After a drawn frame, so the still image goes when there is something to see.
            requestAnimationFrame(() => requestAnimationFrame(() => {
                ready = true;
                say({ t: "ready" });
            }));
        }, (err) => report(err, true));
    },
};
addEventListener("message", (ev) => {
    if (port || ev.source !== parent || ev.data !== FRAME_INIT || !ev.ports[0])
        return;
    port = ev.ports[0];
    port.onmessage = (m) => receive(m.data);
});
parent.postMessage(FRAME_READY, "*");
//# sourceMappingURL=inner.js.map