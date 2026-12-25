export interface Colour {
    /** 0 to 1, sRGB. */
    r: number;
    g: number;
    b: number;
    a: number;
}
/** light-dark() filled in for a visitor with dark or with light colours. */
export declare function lightDark(text: string, dark: boolean): string;
/** The colour this text is, or null for one that cannot be worked out here, such as currentcolor or one from calc(). */
export declare function parseColour(text: string, inside?: number): Colour | null;
/** `top` drawn over an opaque `under`. */
export declare function over(top: Colour, under: Colour): Colour;
/** WCAG contrast ratio of two opaque colours, 1 to 21. */
export declare function contrast(a: Colour, b: Colour): number;
export declare const toHex: ({ r, g, b }: Colour) => string;
/** The nearest shade of `text` that reaches this contrast, as hex. */
export declare function readable(text: Colour, background: Colour, needed: number): string;
//# sourceMappingURL=colours.d.ts.map