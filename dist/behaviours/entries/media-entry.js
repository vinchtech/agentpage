import { MEDIA_BEHAVIOURS } from "../bundles/media.js";
if (typeof window !== "undefined") {
    if (window.__agentpage) {
        window.__agentpage.registerMany(MEDIA_BEHAVIOURS);
    }
    else {
        (window.__agentpageQueue ??= []).push(MEDIA_BEHAVIOURS);
    }
}
//# sourceMappingURL=media-entry.js.map