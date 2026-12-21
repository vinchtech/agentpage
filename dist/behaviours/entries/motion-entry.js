import { MOTION_BEHAVIOURS } from "../bundles/motion.js";
if (typeof window !== "undefined") {
    if (window.__agentpage) {
        window.__agentpage.registerMany(MOTION_BEHAVIOURS);
    }
    else {
        (window.__agentpageQueue ??= []).push(MOTION_BEHAVIOURS);
    }
}
//# sourceMappingURL=motion-entry.js.map