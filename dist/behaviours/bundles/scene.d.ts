import type { BehaviourFn } from "../runtime.js";
declare global {
    interface Window {
        /** Address of the folder with `frame.html`, when the bundle itself is inlined and cannot tell. */
        __agentpageScene?: string;
    }
}
export declare const scene: BehaviourFn;
export declare const SCENE_BEHAVIOURS: Readonly<Record<string, BehaviourFn>>;
//# sourceMappingURL=scene.d.ts.map