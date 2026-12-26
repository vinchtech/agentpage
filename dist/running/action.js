// What an admin action is: who may run it follows from its kind.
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
export function action(spec) {
    return spec;
}
//# sourceMappingURL=action.js.map