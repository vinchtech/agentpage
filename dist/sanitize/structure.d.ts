import type { IssueParams } from "../i18n/index.js";
export type StructureToken = {
    t: "start";
    name: string;
    attrs: readonly (readonly [string, string])[];
    selfClosing: boolean;
    pos: number;
} | {
    t: "end";
    name: string;
    pos: number;
} | {
    t: "text";
    text: string;
    pos: number;
};
export interface StructureFinding {
    pos: number;
    code: string;
    params?: IssueParams;
}
export interface StructureOptions {
    /** Whether the host draws this tag: a slot, an icon or a scene. */
    isHostTag: (tag: string) => boolean;
    iconTag: string;
    /** Start of a behaviour's attribute, such as `data-b-`. */
    behaviourAttrStart: string;
    /** Line of a position, for messages about two places. */
    lineOf: (pos: number) => number;
}
/** `ids` are the ids in the HTML; `anchors` the links to a place on the page. */
export declare function checkStructure(tokens: readonly StructureToken[], options: StructureOptions): {
    findings: StructureFinding[];
    ids: Set<string>;
    anchors: {
        id: string;
        pos: number;
    }[];
};
//# sourceMappingURL=structure.d.ts.map