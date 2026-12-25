import type { Colour } from "./colours.js";
/**
 * This colour with the filter over it, or null when that cannot be worked out. Behind an unknown colour (null) it is
 * known only when the filter makes everything the same, as brightness(0) does.
 */
export declare function filterColour(text: string, colour: Colour | null): Colour | null;
//# sourceMappingURL=filter.d.ts.map