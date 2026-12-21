import { type IssueParams } from "./types.js";
/** Default English message templates keyed by stable issue code. */
export declare const EN_MESSAGES: Readonly<Record<string, string>>;
export declare const enFormatter: import("./types.js").IssueFormatter;
export declare function enMessage(code: string, params?: IssueParams): string;
//# sourceMappingURL=en.d.ts.map