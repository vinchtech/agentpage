import { type AdminApp } from "./contract.js";
/** A schema that validates and can say what it wants (Standard Schema with JSON Schema): Zod 4.2 and up. */
export interface InputSchema<Output = unknown> {
    readonly "~standard": {
        readonly validate: (value: unknown) => SchemaResult<Output> | Promise<SchemaResult<Output>>;
        readonly jsonSchema: {
            readonly input: (options: {
                readonly target: "draft-2020-12";
            }) => Record<string, unknown>;
        };
    };
}
type SchemaResult<Output> = {
    readonly value: Output;
    readonly issues?: undefined;
} | {
    readonly issues: readonly {
        readonly message: string;
        readonly path?: readonly unknown[] | undefined;
    }[];
};
/** Something the agent can fix or tell its person. Any other error is reported as ours. */
export declare class Refusal extends Error {
    readonly code: string;
    readonly details: unknown;
    constructor(code: string, message: string, details?: unknown);
}
export interface Said {
    readonly message: string;
    readonly data?: unknown;
}
export interface ReadContext {
    readonly kind: "read";
}
export interface ChangeContext {
    readonly kind: "change";
    /** Why, for the app's audit log. */
    readonly reason: string;
    /**
     * For the one input that is risky after all: call it before anything changes. Without the person's yes to exactly this
     * it stops the action. An action that always has to ask is `risky`.
     * `about` is the current state of what is touched, so a yes doesn't outlive a change to it.
     */
    readonly confirm: (question: string, about: unknown) => Promise<void>;
}
/** What the person has to say yes to. */
export interface Question<About = unknown> {
    /** Shown to the person word for word. */
    readonly question: string;
    /** The current state of what is touched, so a yes doesn't outlive a change to it. */
    readonly about: About;
}
export interface RiskyContext<About = unknown> {
    readonly kind: "risky";
    /** Why, for the app's audit log. */
    readonly reason: string;
    /** What `ask` found, and the person said yes to. */
    readonly about: About;
}
interface ActionBase<Output> {
    readonly name: string;
    readonly title: string;
    readonly description: string;
    readonly input: InputSchema<Output>;
}
export type Action = (ActionBase<unknown> & {
    readonly kind: "read";
    readonly run: (input: never, context: ReadContext) => Promise<Said>;
}) | (ActionBase<unknown> & {
    readonly kind: "change";
    readonly run: (input: never, context: ChangeContext) => Promise<Said>;
}) | (ActionBase<unknown> & {
    readonly kind: "risky";
    readonly ask: (input: never, context: {
        readonly reason: string;
    }) => Promise<Question>;
    readonly run: (input: never, context: RiskyContext<never>) => Promise<Said>;
});
/** An action whose `run` gets the type its schema gives. A risky one also has `ask`, which changes nothing and goes first. */
export declare function action<Output>(spec: ActionBase<Output> & {
    readonly kind: "read";
    readonly run: (input: Output, context: ReadContext) => Promise<Said>;
}): Action;
export declare function action<Output>(spec: ActionBase<Output> & {
    readonly kind: "change";
    readonly run: (input: Output, context: ChangeContext) => Promise<Said>;
}): Action;
export declare function action<Output, About>(spec: ActionBase<Output> & {
    readonly kind: "risky";
    /** The question for the person. It is asked before `run`, every time: put it above `run`, so `about` gets its type. */
    readonly ask: (input: Output, context: {
        readonly reason: string;
    }) => Promise<Question<About>>;
    readonly run: (input: Output, context: RiskyContext<About>) => Promise<Said>;
}): Action;
export interface AdminSpec {
    /** Short and stable: the name the admin server knows the app by. */
    readonly app: string;
    readonly about: string;
    readonly notes?: string;
    readonly overview: () => Promise<Said>;
    readonly actions: readonly Action[];
    /** An error that isn't a Refusal. The agent only hears that something broke. */
    readonly onError: (error: unknown, action: string) => void;
}
export declare function digest(value: unknown): Promise<string>;
export declare function createAdmin(spec: AdminSpec): AdminApp;
export {};
//# sourceMappingURL=admin.d.ts.map