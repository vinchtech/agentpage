export interface CuratedFontFace {
    readonly style: "normal" | "italic";
    readonly weight: string;
    readonly file: string;
}
export interface CuratedFont {
    readonly family: string;
    readonly category: "sans" | "serif" | "display" | "mono" | "handwriting";
    readonly pkg: string;
    readonly faces: readonly CuratedFontFace[];
}
export declare const CURATED_FONTS: readonly CuratedFont[];
export declare const CURATED_FONT_FAMILIES: ReadonlySet<string>;
export declare function lookupCuratedFont(familyOrKey: string): CuratedFont | null;
/** Generate `@font-face` CSS rules for the requested curated font families. */
export declare function buildFontFaceCss(families: readonly string[], options?: {
    basePath?: string;
}): string;
//# sourceMappingURL=fonts.d.ts.map