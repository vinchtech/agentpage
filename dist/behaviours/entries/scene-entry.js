import { SCENE_BEHAVIOURS } from "../bundles/scene.js";
if (typeof window !== "undefined") {
    if (window.__agentpage) {
        window.__agentpage.registerMany(SCENE_BEHAVIOURS);
    }
    else {
        (window.__agentpageQueue ??= []).push(SCENE_BEHAVIOURS);
    }
}
//# sourceMappingURL=scene-entry.js.map