// The contract between an app and the one admin server that runs it. Everything here crosses a
// Worker binding, so it is plain JSON. A change an older app or server can't read raises CONTRACT.

export const CONTRACT = 1;

/**
 * read: changes nothing. change: can be put back. risky: can't be undone, moves money, or changes
 * who may do what; it asks the person first.
 */
export type ActionKind = "read" | "change" | "risky";

export interface ActionInfo {
  readonly name: string;
  readonly title: string;
  readonly description: string;
  readonly kind: ActionKind;
  /** JSON Schema of the input. */
  readonly input: Record<string, unknown>;
}

export interface AdminDescription {
  readonly contract: number;
  readonly app: string;
  /** One line: what the app is. */
  readonly about: string;
  /** What an agent has to know before it touches this app. */
  readonly notes: string;
  readonly actions: readonly ActionInfo[];
}

export interface AdminCall {
  readonly contract: number;
  readonly action: string;
  readonly input: Record<string, unknown>;
  /** `read` never runs an action that changes something. */
  readonly mode: "read" | "change";
  /** Why. Required with mode `change`. */
  readonly reason?: string;
  /**
   * The `about` of an earlier `ask`, passed on only after the person said yes to its question. Only
   * the admin server may send it, and it never shows it to an agent as something to fill in.
   */
  readonly confirmed?: string;
}

export interface AdminError {
  readonly code: string;
  readonly message: string;
  readonly details?: unknown;
}

export interface AdminQuestion {
  /** Shown to the person word for word. */
  readonly question: string;
  /** A digest of the exact call and what it is about. The yes counts for nothing else. */
  readonly about: string;
}

export type AdminAnswer =
  | { readonly status: "ok"; readonly message: string; readonly data?: unknown }
  | { readonly status: "refused"; readonly error: AdminError }
  /** Nothing changed yet. */
  | { readonly status: "ask"; readonly ask: AdminQuestion };

/** What every app offers over its private binding. */
export interface AdminApp {
  describe(): Promise<AdminDescription>;
  /** What waits for the person in this app. */
  overview(): Promise<AdminAnswer>;
  run(call: AdminCall): Promise<AdminAnswer>;
}
