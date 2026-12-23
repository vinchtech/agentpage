export declare function withoutTrickCharacters(text: string): string;
export interface LinkMismatch {
    shown: string;
    goesTo: string;
    /** The whole text is a written-out address, so there is no innocent reading. */
    certain: boolean;
}
/** Whether the text of a link names another site than the one it opens. */
export declare function linkMismatch(text: string, host: string): LinkMismatch | null;
//# sourceMappingURL=deceptive.d.ts.map