// The outer of a scene's two frames: trusted, and only there to hold the inner one, where the author's code runs.
// Its content security policy is what keeps that code in: no network but this folder, and since the policy covers the
// frames inside it too, the inner frame cannot take itself to another address either.
import { FRAME_INIT, FRAME_READY } from "../protocol.js";
const base = new URL("./", location.href).href.replace(/;/g, "%3B").replace(/,/g, "%2C");
const policy = [
    "default-src 'none'",
    `script-src 'unsafe-inline' 'unsafe-eval' ${base}`,
    "style-src 'unsafe-inline'",
    "img-src blob: data:",
    "media-src blob: data:",
    "font-src blob: data:",
    "connect-src blob: data:",
    "worker-src blob:",
    "frame-src 'none'",
    "form-action 'none'",
    "base-uri 'none'",
].join("; ");
const meta = document.createElement("meta");
meta.httpEquiv = "Content-Security-Policy";
meta.content = policy;
document.head.append(meta);
addEventListener("DOMContentLoaded", () => {
    const inner = document.createElement("iframe");
    inner.setAttribute("sandbox", "allow-scripts allow-pointer-lock");
    inner.style.colorScheme = "light";
    inner.srcdoc =
        '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light">' +
            "<style>html,body{margin:0;height:100%;overflow:hidden;background:transparent}canvas{display:block}</style>" +
            `<script src="${base.replace(/&/g, "&amp;").replace(/"/g, "&quot;")}inner.js"></script></head><body></body></html>`;
    addEventListener("message", (ev) => {
        if (ev.source === inner.contentWindow && ev.data === FRAME_READY)
            parent.postMessage(FRAME_READY, "*");
        else if (ev.source === parent && ev.data === FRAME_INIT && ev.ports[0])
            inner.contentWindow.postMessage(FRAME_INIT, "*", [ev.ports[0]]);
    });
    document.body.append(inner);
});
//# sourceMappingURL=frame.js.map