// Structured diagnostic issues with pluggable locale formatting.
// Every sanitizer, validator, and edit error carries a stable `code`, optional `params`,
// and a default English `message`. Hosts may pass an `IssueFormatter` (e.g. `nlFormatter`
// from `pagebyagent/i18n/nl`) to localize messages without altering error codes.

export type IssueParams = Record<string, string | number>;

export type Issue = {
  line: number;
  column: number;
  code: string;
  params?: IssueParams;
  message: string;
};

export type IssueFormatter = (
  code: string,
  params: IssueParams | undefined,
  fallback: string,
) => string;

export function interpolateTemplate(template: string, params?: IssueParams): string {
  if (!params) return template;
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, key: string) => {
    const val = params[key];
    return val === undefined ? match : String(val);
  });
}

export function createIssue(
  code: string,
  line: number,
  column: number,
  fallback: string,
  params?: IssueParams,
): Issue {
  return params ? { line, column, code, params, message: interpolateTemplate(fallback, params) } : { line, column, code, message: fallback };
}

export function createDictionaryFormatter(dictionary: Readonly<Record<string, string>>): IssueFormatter {
  return (code, params, fallback) => {
    const tpl = dictionary[code];
    return tpl ? interpolateTemplate(tpl, params) : fallback;
  };
}

export function formatIssue(issue: Issue, formatter?: IssueFormatter): Issue {
  if (!formatter) return issue;
  return { ...issue, message: formatter(issue.code, issue.params, issue.message) };
}

export function formatIssues(issues: readonly Issue[], formatter?: IssueFormatter): Issue[] {
  if (!formatter) return [...issues];
  return issues.map((issue) => formatIssue(issue, formatter));
}
