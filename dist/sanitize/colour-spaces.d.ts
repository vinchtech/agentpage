type Triple = [number, number, number];
interface Space {
    /** From its own three numbers to linear sRGB, and back. */
    into(v: Triple): Triple;
    from(v: Triple): Triple;
    /** Which of the three is an angle, and which one says how strong the colour is: without any, the angle means nothing. */
    hue?: number;
    strength?: (v: Triple) => number;
}
export declare const decode: (n: number) => number;
export declare const encode: (n: number) => number;
/** The spaces of `color()`. */
export declare const NAMED: ReadonlyMap<string, Space>;
export declare const SPACES: ReadonlyMap<string, Space>;
/** Three numbers of a space as sRGB, 0 to 1. What a screen cannot show is brought inside. */
export declare const toSrgb: (space: string, v: Triple) => Triple;
/** Two sRGB colours mixed in a space, with `share` of the second and their alphas, as color-mix() does it. */
export declare function mix(space: string, a: {
    v: Triple;
    alpha: number;
}, b: {
    v: Triple;
    alpha: number;
}, share: number, way: string): {
    v: Triple;
    alpha: number;
};
export {};
//# sourceMappingURL=colour-spaces.d.ts.map