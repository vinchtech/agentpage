import { type Action } from "./action.js";
/** `read` changes nothing. `change` can be put back. `risky` can't, or changes who may do what, and asks the person first. */
export type ActionKind = Action["kind"];
export interface ActionInfo {
    readonly name: string;
    readonly title: string;
    readonly description: string;
    readonly kind: ActionKind;
    /** JSON Schema of the input. */
    readonly input: Record<string, unknown>;
}
export interface AdminCall {
    readonly action: string;
    readonly input?: Record<string, unknown> | undefined;
    /** `read` never runs an action that changes something, so a client can allow the one without the other. */
    readonly mode: "read" | "change";
    /** Why, for the audit log. Every change needs it. */
    readonly reason?: string | undefined;
    /**
     * The `about` of an earlier `ask`, after the person said yes to its question. Fill it in yourself, after a press the
     * agent can't make, such as a passkey. Never take it from the agent, and never show it `about`.
     */
    readonly confirmed?: string | undefined;
}
export type AdminAnswer = {
    readonly status: "ok";
    readonly message: string;
    readonly data?: unknown;
}
/** Show the person `question` word for word. `about` stands for this exact call and the page as it is now: keep it on your server. */
 | {
    readonly status: "ask";
    readonly ask: {
        readonly question: string;
        readonly about: string;
    };
} | {
    readonly status: "refused";
    readonly error: {
        readonly code: string;
        readonly message: string;
        readonly details?: unknown;
    };
};
export interface AdminOptions {
    /** Short and stable name of the site. A yes for one site counts for no other. */
    readonly site: string;
    /** An error that isn't a `Refusal`. The agent only hears that something broke, so report it to yourself here. */
    readonly onError: (error: unknown, action: string) => void;
}
export interface Admin {
    readonly actions: readonly ActionInfo[];
    /** Check who is calling before you call this: it doesn't know. */
    readonly run: (call: AdminCall) => Promise<AdminAnswer>;
}
/** `actions` are those of `pageActions()`, with any of your own made with `action()`. */
export declare function createAdmin(actions: readonly Action[], options: AdminOptions): Admin;
//# sourceMappingURL=admin.d.ts.map