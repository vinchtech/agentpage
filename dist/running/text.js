/** Never shown to a model: keys, passwords, proofs, hashes and payment sessions. */
const PRIVATE_FIELD = /(^|_)(token|secret|password|passphrase|api_?key|private_?key)$|hash$|session_?id$/i;
/** An answer has to fit in a chat. Texts stay as long as the app gives them while they do. */
const MAX_ANSWER = 60_000;
const LONGEST_TEXT = [20_000, 8000, 2000];
const snake = (key) => key.replace(/([a-z0-9])([A-Z])/g, "$1_$2");
const isPrivateField = (key) => PRIVATE_FIELD.test(snake(key));
function plain(value, longest) {
    if (typeof value === "string") {
        return value.length > longest ? `${value.slice(0, longest)}… [${value.length - longest} more characters]` : value;
    }
    if (typeof value === "bigint")
        return value.toString();
    if (value instanceof Date)
        return value.toISOString();
    if (value instanceof Map)
        return plain(Object.fromEntries(value), longest);
    if (Array.isArray(value) || value instanceof Set)
        return Array.from(value, (item) => plain(item, longest));
    if (value !== null && typeof value === "object") {
        return Object.fromEntries(Object.entries(value)
            .filter(([key, item]) => item !== null && item !== undefined && !isPrivateField(key))
            .map(([key, item]) => [key, plain(item, longest)]));
    }
    return value;
}
/** Plain JSON without private fields and empty values. Texts are cut only when the answer gets too long, and say so. */
export function tidy(value) {
    let answer;
    for (const longest of LONGEST_TEXT) {
        answer = plain(value, longest);
        if (String(JSON.stringify(answer)).length <= MAX_ANSWER)
            break;
    }
    return answer;
}
/**
 * Someone else's words inside a question: on one line, in quotes and not too long, so they can't look
 * like a part of the question. Control characters and marks that turn text around are left out.
 */
export function quote(text, max = 120) {
    const line = text.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\s]+/gu, " ").replace(/[“”„‟"]/g, "'").trim();
    const letters = [...line];
    return `“${letters.length > max ? `${letters.slice(0, max).join("")}…` : line}”`;
}
//# sourceMappingURL=text.js.map