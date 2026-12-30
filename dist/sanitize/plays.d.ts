import type { KeyFrame } from "./hidden.js";
import { type Reader } from "./values.js";
export declare const ANIMATION: readonly ["animation", "animation-name", "animation-duration", "animation-delay", "animation-direction", "animation-iteration-count", "animation-fill-mode", "animation-play-state", "animation-timeline", "animation-timing-function"];
/** The longest that an animation may keep a part out of sight, in ms. */
export declare const LAST = 10000;
export interface Play {
    name: string;
    /** Where the last round ends, from 0 to 1. */
    end: number;
    /** The element stays as it is there. */
    stays: boolean;
    /** It goes on for so long, or in such an order, that each of its frames counts. */
    goesOn: boolean;
    /** It can come to rest where no frame says what it looks like: halfway, or further than its last frame. */
    adrift: boolean;
}
/** The animations that these properties give an element; `of` gives the text of one, or nothing. */
export declare function playsOf(of: (prop: string) => string | undefined, read: Reader): Play[];
/**
 * The frames that say what is left at this point: those that stand there, or the ones on both sides of it. One list for
 * each @keyframes with this name that can be the one that counts.
 */
export declare function framesAt(frames: readonly KeyFrame[], at: number): {
    exact: KeyFrame[][];
    beside: KeyFrame[];
};
//# sourceMappingURL=plays.d.ts.map