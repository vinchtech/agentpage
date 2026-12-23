/** Attributes the runtime writes on a scene, for the page's CSS to react to (without `data-`). */
export declare const SCENE_STATE_ATTRS: readonly ["scene-status", "scene-state"];
/**
 * A scene's box, 16:9 until the page's own CSS says otherwise (`:where` has no weight). The space comes from ::before
 * and not from aspect-ratio, which would win over `position:absolute;inset:0` on a scene behind other content.
 */
export declare function sceneCss(prefix: string): string;
//# sourceMappingURL=styles.d.ts.map