import { type Reader, type Scale } from "./values.js";
/** Four rows of four numbers. A point is a column, so the matrix on the left works last. */
export type Matrix = readonly number[];
export declare const UNMOVED: Matrix;
export declare const times: (a: Matrix, b: Matrix) => Matrix;
export declare const seenFrom: (distance: number) => Matrix;
/** What the four properties together do to a box of this size, seen from its middle. */
export declare function transformed(get: (prop: string) => string | undefined, width: number, height: number, scale: Scale, read: Reader): Matrix;
/** Where the middle of a box ends up, its size on the narrowest side against before, and whether it shows its back. */
export declare function seen(m: Matrix): {
    x: number;
    y: number;
    size: number;
    back: boolean;
};
/** How much of a box this clip-path leaves, from 0 to 1. What an SVG shape leaves is not known, so that counts as nothing. */
export declare function shareLeft(clip: string, width: number, height: number, scale: Scale, read: Reader): number;
//# sourceMappingURL=shapes.d.ts.map