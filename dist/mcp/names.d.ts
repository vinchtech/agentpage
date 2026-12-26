export interface DesignToolNames {
    guide: string;
    get: string;
    preview: string;
    publish: string;
    remove: string;
    pages: string;
    images: string;
    default: string;
}
export declare const DEFAULT_TOOL_NAMES: Readonly<DesignToolNames>;
/** Merge explicit overrides and an optional prefix (e.g. `listing_`) into the final tool names. */
export declare function resolveToolNames(overrides?: Partial<DesignToolNames>, prefix?: string): DesignToolNames;
//# sourceMappingURL=names.d.ts.map