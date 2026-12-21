import { SHOWCASE_BEHAVIOURS } from "../bundles/showcase.js";
if (typeof window !== "undefined") {
    if (window.__agentpage) {
        window.__agentpage.registerMany(SHOWCASE_BEHAVIOURS);
    }
    else {
        (window.__agentpageQueue ??= []).push(SHOWCASE_BEHAVIOURS);
    }
}
//# sourceMappingURL=showcase-entry.js.map