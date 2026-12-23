/** Attributes the runtime writes on a scene, for the page's CSS to react to (without `data-`). */
export const SCENE_STATE_ATTRS = ["scene-status", "scene-state"];
/**
 * A scene's box, 16:9 until the page's own CSS says otherwise (`:where` has no weight). The space comes from ::before
 * and not from aspect-ratio, which would win over `position:absolute;inset:0` on a scene behind other content.
 */
export function sceneCss(prefix) {
    const box = `:where([data-${prefix}-three])`;
    return (`${box}{display:block;position:relative;width:100%;overflow:hidden}` +
        `${box}::before{content:"";display:block;padding-top:56.25%}` +
        `${box}>iframe,${box}>[data-scene-poster]{position:absolute;inset:0;width:100%;height:100%;border:0}` +
        `${box}>[data-scene-poster]{object-fit:cover;transition:opacity .4s}` +
        `${box}[data-scene-status="ready"]>[data-scene-poster]{opacity:0;pointer-events:none}` +
        `${box}>[data-scene-fallback]{position:absolute;inset:0;display:grid;place-items:center;padding:1rem;margin:0;text-align:center}`);
}
//# sourceMappingURL=styles.js.map