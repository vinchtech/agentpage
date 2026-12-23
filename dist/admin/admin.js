// An app's side of the contract: it lists its actions, and this guards every call the same way.
import { CONTRACT } from "./contract.js";
import { tidy } from "./tidy.js";
/** Something the agent can fix or tell its person. Any other error is reported as ours. */
export class Refusal extends Error {
    code;
    details;
    constructor(code, message, details) {
        super(message);
        this.code = code;
        this.details = details;
    }
}
class NeedsYes extends Error {
    question;
    about;
    constructor(question, about) {
        super("needs a yes");
        this.question = question;
        this.about = about;
    }
}
export function action(spec) {
    return spec;
}
const NAME = /^[a-z][a-z0-9_]{1,63}$/;
const MIN_REASON = 3;
const MAX_REASON = 1000;
/** Key order makes no difference, so a client that reorders the input on the retry still matches. */
function canonical(value) {
    if (value instanceof Date)
        return JSON.stringify(value);
    if (Array.isArray(value))
        return `[${value.map(canonical).join(",")}]`;
    if (value !== null && typeof value === "object") {
        const entries = Object.entries(value)
            .filter(([, item]) => item !== undefined)
            .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
        return `{${entries.map(([key, item]) => `${JSON.stringify(key)}:${canonical(item)}`).join(",")}}`;
    }
    return JSON.stringify(value) ?? "null";
}
export async function digest(value) {
    const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(canonical(value))));
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}
const refuse = (code, message, details) => ({
    status: "refused",
    error: { code, message, ...(details === undefined ? {} : { details: tidy(details) }) },
});
const describeInput = (item) => item.input["~standard"].jsonSchema.input({ target: "draft-2020-12" });
/** Names the schema doesn't know. Most schema libraries drop them silently, which hides a typo. */
function unknownFields(item, input) {
    const schema = describeInput(item);
    const { properties } = schema;
    if (typeof properties !== "object" || properties === null)
        return [];
    const extra = schema["additionalProperties"];
    if (extra !== undefined && extra !== false)
        return [];
    return Object.keys(input).filter((key) => !Object.hasOwn(properties, key));
}
export function createAdmin(spec) {
    const actions = new Map();
    for (const item of spec.actions) {
        if (!NAME.test(item.name))
            throw new Error(`pagebyagent/admin: "${item.name}" is not a valid action name`);
        if (actions.has(item.name))
            throw new Error(`pagebyagent/admin: two actions are called "${item.name}"`);
        // Found when the app starts, not when someone's data is gone.
        if (item.kind === "risky" && typeof item.ask !== "function")
            throw new Error(`pagebyagent/admin: "${item.name}" is risky, so it needs an ask`);
        actions.set(item.name, item);
    }
    const guarded = async (name, work) => {
        try {
            const { message, data } = await work();
            return { status: "ok", message, ...(data === undefined ? {} : { data: tidy(data) }) };
        }
        catch (error) {
            if (error instanceof NeedsYes)
                return { status: "ask", ask: { question: error.question, about: error.about } };
            if (error instanceof Refusal)
                return refuse(error.code, error.message, error.details);
            spec.onError(error, name);
            return refuse("failed", "Something broke in the app, and it was reported. Check what changed before you try again.");
        }
    };
    return {
        async describe() {
            const list = [...actions.values()].map((item) => ({
                name: item.name,
                title: item.title,
                description: item.description,
                kind: item.kind,
                input: describeInput(item),
            }));
            return { contract: CONTRACT, app: spec.app, about: spec.about, notes: spec.notes ?? "", actions: list };
        },
        async overview() {
            return guarded("overview", spec.overview);
        },
        async run(call) {
            if (call.contract !== CONTRACT)
                return refuse("wrong_contract", `This app speaks version ${CONTRACT} of the admin contract, not ${call.contract}.`);
            const item = actions.get(call.action);
            if (item === undefined)
                return refuse("unknown_action", `${spec.app} has no action "${call.action}".`);
            if (item.kind !== "read" && call.mode !== "change")
                return refuse("changes_something", `${item.name} changes something, so it isn't for reading.`);
            const reason = call.reason?.trim() ?? "";
            if (item.kind !== "read" && (reason.length < MIN_REASON || reason.length > MAX_REASON)) {
                return refuse("reason_required", "Say why, in a few words. It is kept in the audit log.");
            }
            return guarded(item.name, async () => {
                const unknown = unknownFields(item, call.input);
                if (unknown.length > 0)
                    throw new Refusal("bad_input", `${item.name} doesn't know: ${unknown.join(", ")}.`);
                const parsed = await item.input["~standard"].validate(call.input);
                if (parsed.issues !== undefined) {
                    throw new Refusal("bad_input", "The input doesn't fit.", parsed.issues.map(({ message, path }) => ({ message, path: path?.map(String).join(".") })));
                }
                const input = parsed.value;
                if (item.kind === "read")
                    return item.run(input, { kind: "read" });
                const confirm = async (question, about) => {
                    if (typeof question !== "string" || question.trim() === "")
                        throw new Error(`${item.name} asks nothing`);
                    const exact = await digest({ app: spec.app, action: item.name, input: call.input, reason, question, about });
                    if (call.confirmed !== exact)
                        throw new NeedsYes(question, exact);
                };
                if (item.kind === "change")
                    return item.run(input, { kind: "change", reason, confirm });
                const { question, about } = await item.ask(input, { reason });
                await confirm(question, about);
                return item.run(input, { kind: "risky", reason, about: about });
            });
        },
    };
}
//# sourceMappingURL=admin.js.map