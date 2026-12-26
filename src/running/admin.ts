// Runs admin actions by the Admin MCP Standard (standard/admin.md, A2 to A8): it checks the input, wants a reason for
// every change, and asks the person before a risky one. How a call gets here, and how the person says yes, is the host's.
import { Refusal, type Action, type Said } from "./action.js";
import { digest } from "./digest.js";
import { tidy } from "./text.js";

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

export type AdminAnswer =
  | { readonly status: "ok"; readonly message: string; readonly data?: unknown }
  /** Show the person `question` word for word. `about` stands for this exact call and the page as it is now: keep it on your server. */
  | { readonly status: "ask"; readonly ask: { readonly question: string; readonly about: string } }
  | { readonly status: "refused"; readonly error: { readonly code: string; readonly message: string; readonly details?: unknown } };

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

class NeedsYes extends Error {
  readonly question: string;
  readonly about: string;
  constructor(question: string, about: string) {
    super("needs a yes");
    this.question = question;
    this.about = about;
  }
}

const NAME = /^[a-z][a-z0-9_]{1,63}$/;
const MIN_REASON = 3;
const MAX_REASON = 1000;

const refuse = (code: string, message: string, details?: unknown): AdminAnswer => ({
  status: "refused",
  error: { code, message, ...(details === undefined ? {} : { details: tidy(details) }) },
});

/** Names the schema doesn't know. Most schema libraries drop them silently, which hides a typo. */
function unknownFields(schema: Record<string, unknown>, input: Record<string, unknown>): string[] {
  const { properties, additionalProperties: extra } = schema;
  if (typeof properties !== "object" || properties === null) return [];
  if (extra !== undefined && extra !== false) return [];
  return Object.keys(input).filter((key) => !Object.hasOwn(properties, key));
}

/** `actions` are those of `pageActions()`, with any of your own made with `action()`. */
export function createAdmin(actions: readonly Action[], options: AdminOptions): Admin {
  const known = new Map<string, { item: Action; info: ActionInfo }>();
  for (const item of actions) {
    if (!NAME.test(item.name)) throw new TypeError(`createAdmin: "${item.name}" is not a valid action name.`);
    if (known.has(item.name)) throw new TypeError(`createAdmin: two actions are called "${item.name}".`);
    // Found when the site starts, not when someone's page is gone.
    if (item.kind === "risky" && typeof item.ask !== "function") throw new TypeError(`createAdmin: "${item.name}" is risky, so it needs an ask.`);
    const { name, title, description, kind } = item;
    known.set(name, { item, info: { name, title, description, kind, input: item.input["~standard"].jsonSchema.input({ target: "draft-2020-12" }) } });
  }

  const work = async (item: Action, info: ActionInfo, call: AdminCall, reason: string): Promise<Said> => {
    const given = call.input ?? {};
    const unknown = unknownFields(info.input, given);
    if (unknown.length > 0) throw new Refusal("bad_input", `${item.name} doesn't know: ${unknown.join(", ")}.`);
    const parsed = await item.input["~standard"].validate(given);
    if (parsed.issues !== undefined) {
      throw new Refusal("bad_input", "The input doesn't fit.", parsed.issues.map(({ message, path }) => ({ message, path: path?.map(String).join(".") })));
    }
    const input = parsed.value as never;
    if (item.kind === "read") return item.run(input, { kind: "read" });
    const confirm = async (question: string, about: unknown): Promise<void> => {
      if (typeof question !== "string" || question.trim() === "") throw new Error(`${item.name} asks nothing`);
      const exact = await digest({ site: options.site, action: item.name, input: given, reason, question, about });
      if (call.confirmed !== exact) throw new NeedsYes(question, exact);
    };
    if (item.kind === "change") return item.run(input, { kind: "change", reason, confirm });
    const { question, about } = await item.ask(input, { reason });
    await confirm(question, about);
    return item.run(input, { kind: "risky", reason, about: about as never });
  };

  return {
    actions: [...known.values()].map(({ info }) => info),
    async run(call) {
      const found = known.get(call.action);
      if (found === undefined) return refuse("unknown_action", "There is no such action here.");
      const { item, info } = found;
      const reason = call.reason?.trim() ?? "";
      if (item.kind !== "read") {
        if (call.mode !== "change") return refuse("changes_something", `${item.name} changes something, so it isn't for reading.`);
        if (reason.length < MIN_REASON || reason.length > MAX_REASON) return refuse("reason_required", "Say why, in a few words. It is kept in the audit log.");
      }
      try {
        const { message, data } = await work(item, info, call, reason);
        return { status: "ok", message, ...(data === undefined ? {} : { data: tidy(data) }) };
      } catch (error) {
        if (error instanceof NeedsYes) return { status: "ask", ask: { question: error.question, about: error.about } };
        if (error instanceof Refusal) return refuse(error.code, error.message, error.details);
        options.onError(error, item.name);
        return refuse("failed", "Something broke, and it was reported. Check what changed before you try again.");
      }
    },
  };
}
