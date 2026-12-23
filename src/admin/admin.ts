// An app's side of the contract: it lists its actions, and this guards every call the same way.
import { CONTRACT, type ActionInfo, type AdminAnswer, type AdminApp, type AdminCall } from "./contract.js";
import { tidy } from "./tidy.js";

/** A schema that validates and can say what it wants (Standard Schema with JSON Schema): Zod 4.2 and up. */
export interface InputSchema<Output = unknown> {
  readonly "~standard": {
    readonly validate: (value: unknown) => SchemaResult<Output> | Promise<SchemaResult<Output>>;
    readonly jsonSchema: { readonly input: (options: { readonly target: "draft-2020-12" }) => Record<string, unknown> };
  };
}
type SchemaResult<Output> =
  | { readonly value: Output; readonly issues?: undefined }
  | { readonly issues: readonly { readonly message: string; readonly path?: readonly unknown[] | undefined }[] };

/** Something the agent can fix or tell its person. Any other error is reported as ours. */
export class Refusal extends Error {
  readonly code: string;
  readonly details: unknown;
  constructor(code: string, message: string, details?: unknown) {
    super(message);
    this.code = code;
    this.details = details;
  }
}

class NeedsYes extends Error {
  readonly question: string;
  readonly about: string;
  constructor(question: string, about: string) {
    super("needs a yes");
    this.question = question;
    this.about = about;
  }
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

export type Action =
  | (ActionBase<unknown> & { readonly kind: "read"; readonly run: (input: never, context: ReadContext) => Promise<Said> })
  | (ActionBase<unknown> & { readonly kind: "change"; readonly run: (input: never, context: ChangeContext) => Promise<Said> })
  | (ActionBase<unknown> & {
      readonly kind: "risky";
      readonly ask: (input: never, context: { readonly reason: string }) => Promise<Question>;
      readonly run: (input: never, context: RiskyContext<never>) => Promise<Said>;
    });

/** An action whose `run` gets the type its schema gives. A risky one also has `ask`, which changes nothing and goes first. */
export function action<Output>(spec: ActionBase<Output> & { readonly kind: "read"; readonly run: (input: Output, context: ReadContext) => Promise<Said> }): Action;
export function action<Output>(spec: ActionBase<Output> & { readonly kind: "change"; readonly run: (input: Output, context: ChangeContext) => Promise<Said> }): Action;
export function action<Output, About>(
  spec: ActionBase<Output> & {
    readonly kind: "risky";
    /** The question for the person. It is asked before `run`, every time: put it above `run`, so `about` gets its type. */
    readonly ask: (input: Output, context: { readonly reason: string }) => Promise<Question<About>>;
    readonly run: (input: Output, context: RiskyContext<About>) => Promise<Said>;
  },
): Action;
export function action(spec: object): Action {
  return spec as Action;
}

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

const NAME = /^[a-z][a-z0-9_]{1,63}$/;
const MIN_REASON = 3;
const MAX_REASON = 1000;

/** Key order makes no difference, so a client that reorders the input on the retry still matches. */
function canonical(value: unknown): string {
  if (value instanceof Date) return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value !== null && typeof value === "object") {
    const entries = Object.entries(value)
      .filter(([, item]) => item !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries.map(([key, item]) => `${JSON.stringify(key)}:${canonical(item)}`).join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}

export async function digest(value: unknown): Promise<string> {
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(canonical(value))));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

const refuse = (code: string, message: string, details?: unknown): AdminAnswer => ({
  status: "refused",
  error: { code, message, ...(details === undefined ? {} : { details: tidy(details) }) },
});

const describeInput = (item: Action): Record<string, unknown> => item.input["~standard"].jsonSchema.input({ target: "draft-2020-12" });

/** Names the schema doesn't know. Most schema libraries drop them silently, which hides a typo. */
function unknownFields(item: Action, input: Record<string, unknown>): string[] {
  const schema = describeInput(item);
  const { properties } = schema;
  if (typeof properties !== "object" || properties === null) return [];
  const extra = schema["additionalProperties"];
  if (extra !== undefined && extra !== false) return [];
  return Object.keys(input).filter((key) => !Object.hasOwn(properties, key));
}

export function createAdmin(spec: AdminSpec): AdminApp {
  const actions = new Map<string, Action>();
  for (const item of spec.actions) {
    if (!NAME.test(item.name)) throw new Error(`pagebyagent/admin: "${item.name}" is not a valid action name`);
    if (actions.has(item.name)) throw new Error(`pagebyagent/admin: two actions are called "${item.name}"`);
    // Found when the app starts, not when someone's data is gone.
    if (item.kind === "risky" && typeof item.ask !== "function") throw new Error(`pagebyagent/admin: "${item.name}" is risky, so it needs an ask`);
    actions.set(item.name, item);
  }

  const guarded = async (name: string, work: () => Promise<Said>): Promise<AdminAnswer> => {
    try {
      const { message, data } = await work();
      return { status: "ok", message, ...(data === undefined ? {} : { data: tidy(data) }) };
    } catch (error) {
      if (error instanceof NeedsYes) return { status: "ask", ask: { question: error.question, about: error.about } };
      if (error instanceof Refusal) return refuse(error.code, error.message, error.details);
      spec.onError(error, name);
      return refuse("failed", "Something broke in the app, and it was reported. Check what changed before you try again.");
    }
  };

  return {
    async describe() {
      const list: ActionInfo[] = [...actions.values()].map((item) => ({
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

    async run(call: AdminCall) {
      if (call.contract !== CONTRACT) return refuse("wrong_contract", `This app speaks version ${CONTRACT} of the admin contract, not ${call.contract}.`);
      const item = actions.get(call.action);
      if (item === undefined) return refuse("unknown_action", `${spec.app} has no action "${call.action}".`);
      if (item.kind !== "read" && call.mode !== "change") return refuse("changes_something", `${item.name} changes something, so it isn't for reading.`);

      const reason = call.reason?.trim() ?? "";
      if (item.kind !== "read" && (reason.length < MIN_REASON || reason.length > MAX_REASON)) {
        return refuse("reason_required", "Say why, in a few words. It is kept in the audit log.");
      }

      return guarded(item.name, async () => {
        const unknown = unknownFields(item, call.input);
        if (unknown.length > 0) throw new Refusal("bad_input", `${item.name} doesn't know: ${unknown.join(", ")}.`);
        const parsed = await item.input["~standard"].validate(call.input);
        if (parsed.issues !== undefined) {
          throw new Refusal("bad_input", "The input doesn't fit.", parsed.issues.map(({ message, path }) => ({ message, path: path?.map(String).join(".") })));
        }
        const input = parsed.value as never;
        if (item.kind === "read") return item.run(input, { kind: "read" });
        const confirm = async (question: string, about: unknown): Promise<void> => {
          if (typeof question !== "string" || question.trim() === "") throw new Error(`${item.name} asks nothing`);
          const exact = await digest({ app: spec.app, action: item.name, input: call.input, reason, question, about });
          if (call.confirmed !== exact) throw new NeedsYes(question, exact);
        };
        if (item.kind === "change") return item.run(input, { kind: "change", reason, confirm });
        const { question, about } = await item.ask(input, { reason });
        await confirm(question, about);
        return item.run(input, { kind: "risky", reason, about: about as never });
      });
    },
  };
}
