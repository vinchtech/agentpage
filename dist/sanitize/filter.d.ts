import type { Colour } from "./colours.js";
import { type Work } from "./work.js";
/**
 * Gives a colour with a filter over it, or null when that cannot be worked out. Behind an unknown colour (null) it is
 * known only when the filter makes everything the same, as brightness(0) does. Each filter is read once, and worked out
 * once for each colour.
 */
export declare function filterColours(work: Work): (text: string, colour: Colour | null) => Colour | null;
//# sourceMappingURL=filter.d.ts.map