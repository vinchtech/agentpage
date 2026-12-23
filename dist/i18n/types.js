// Structured diagnostic issues with pluggable locale formatting.
// Every sanitizer, validator, and edit error carries a stable `code`, optional `params`,
// and a default English `message`. Hosts may pass an `IssueFormatter` (e.g. `nlFormatter`
// from `pagebyagent/i18n/nl`) to localize messages without altering error codes.
export function interpolateTemplate(template, params) {
    if (!params)
        return template;
    return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, key) => {
        const val = params[key];
        return val === undefined ? match : String(val);
    });
}
export function createIssue(code, line, column, fallback, params) {
    return params ? { line, column, code, params, message: interpolateTemplate(fallback, params) } : { line, column, code, message: fallback };
}
export function createDictionaryFormatter(dictionary) {
    return (code, params, fallback) => {
        const tpl = dictionary[code];
        return tpl ? interpolateTemplate(tpl, params) : fallback;
    };
}
export function formatIssue(issue, formatter) {
    if (!formatter)
        return issue;
    return { ...issue, message: formatter(issue.code, issue.params, issue.message) };
}
export function formatIssues(issues, formatter) {
    if (!formatter)
        return [...issues];
    return issues.map((issue) => formatIssue(issue, formatter));
}
//# sourceMappingURL=types.js.map