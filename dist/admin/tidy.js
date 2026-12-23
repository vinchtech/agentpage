/** Never shown to a model: keys, passwords, proofs, hashes and payment sessions. */
const PRIVATE_FIELD = /(^|_)(token|secret|password|passphrase|api_?key|private_?key)$|hash$|session_?id$/i;
const MAX_TEXT = 2000;
const snake = (key) => key.replace(/([a-z0-9])([A-Z])/g, "$1_$2");
export const isPrivateField = (key) => PRIVATE_FIELD.test(snake(key));
/** Plain JSON without private fields and empty values, with very long texts cut. */
export function tidy(value) {
    if (typeof value === "string") {
        return value.length > MAX_TEXT ? `${value.slice(0, MAX_TEXT)}… [${value.length - MAX_TEXT} more characters]` : value;
    }
    if (typeof value === "bigint")
        return value.toString();
    if (value instanceof Date)
        return value.toISOString();
    if (Array.isArray(value))
        return value.map(tidy);
    if (value !== null && typeof value === "object") {
        return Object.fromEntries(Object.entries(value)
            .filter(([key, item]) => item !== null && item !== undefined && !isPrivateField(key))
            .map(([key, item]) => [key, tidy(item)]));
    }
    return value;
}
//# sourceMappingURL=tidy.js.map