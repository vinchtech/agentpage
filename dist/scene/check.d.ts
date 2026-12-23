import type { IssueParams } from "../i18n/index.js";
export interface SceneIssue {
    /** Position in the scene code. */
    at: number;
    code: string;
    params?: IssueParams;
}
export interface SceneCheckOptions {
    /** The host's answer for an address in the code: where it is, why it is refused, or null when no rule knows it. */
    resolveFile: (written: string, isFile: boolean) => {
        url: string;
    } | {
        reason: string;
    } | null;
    transformText: (text: string) => string;
    maxFiles: number;
}
export interface SceneCheckResult {
    errors: SceneIssue[];
    warnings: SceneIssue[];
    code: string;
    modules: string[];
    files: [string, string][];
    colors: string[];
    /** Texts in the code that read like something shown to visitors. */
    texts: string[];
}
export declare function checkScene(source: string, options: SceneCheckOptions): SceneCheckResult;
//# sourceMappingURL=check.d.ts.map