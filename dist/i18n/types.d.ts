export type IssueParams = Record<string, string | number>;
export type Issue = {
    line: number;
    column: number;
    code: string;
    params?: IssueParams;
    message: string;
};
export type IssueFormatter = (code: string, params: IssueParams | undefined, fallback: string) => string;
export declare function interpolateTemplate(template: string, params?: IssueParams): string;
export declare function createIssue(code: string, line: number, column: number, fallback: string, params?: IssueParams): Issue;
export declare function createDictionaryFormatter(dictionary: Readonly<Record<string, string>>): IssueFormatter;
export declare function formatIssue(issue: Issue, formatter?: IssueFormatter): Issue;
export declare function formatIssues(issues: readonly Issue[], formatter?: IssueFormatter): Issue[];
//# sourceMappingURL=types.d.ts.map