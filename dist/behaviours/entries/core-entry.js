import { CORE_BEHAVIOURS } from "../bundles/core.js";
import { getGlobalRuntime } from "../runtime.js";
const runtime = getGlobalRuntime();
runtime.registerMany(CORE_BEHAVIOURS);
// Drain any lazy bundles that finished loading before core.
if (typeof window !== "undefined" && Array.isArray(window.__agentpageQueue)) {
    for (const entries of window.__agentpageQueue) {
        runtime.registerMany(entries);
    }
    window.__agentpageQueue.length = 0;
}
if (typeof document !== "undefined") {
    const run = () => runtime.mountAll(document);
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", run, { once: true });
    }
    else {
        run();
    }
}
//# sourceMappingURL=core-entry.js.map