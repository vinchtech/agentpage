// Does an app follow the standard? Run this in the app's own tests: it returns what is wrong.
import { CONTRACT, type AdminApp } from "./contract.js";
import { isPrivateField } from "./tidy.js";

export interface CheckOptions {
  /**
   * A working input per risky action, against test data. Each has to come back as a question. An
   * action without one is reported, so nobody forgets to ask.
   */
  readonly risky: Readonly<Record<string, Record<string, unknown>>>;
}

export async function checkAdmin(app: AdminApp, options: CheckOptions): Promise<string[]> {
  const problems: string[] = [];
  const description = await app.describe();
  const { actions } = description;
  if (description.contract !== CONTRACT) problems.push(`speaks contract ${description.contract}, not ${CONTRACT}`);
  if (description.about.trim() === "") problems.push("doesn't say what the app is");
  if (JSON.stringify(JSON.parse(JSON.stringify(description))) !== JSON.stringify(description)) problems.push("the description isn't plain JSON");

  const overview = await app.overview();
  if (overview.status !== "ok") problems.push(`overview: ${JSON.stringify(overview)}`);

  const unknown = await app.run({ contract: CONTRACT, action: "no_such_action", input: {}, mode: "change", reason: "Checking" });
  if (unknown.status !== "refused") problems.push("runs an action that doesn't exist");

  for (const { name, title, description: text, kind, input } of actions) {
    if (title.trim() === "" || text.trim().length < 10) problems.push(`${name}: say what it does`);
    if (input["type"] !== "object") problems.push(`${name}: the input has to be an object`);
    const fields = typeof input["properties"] === "object" && input["properties"] !== null ? Object.keys(input["properties"]) : [];
    for (const field of fields) {
      if (isPrivateField(field)) problems.push(`${name}: asks for "${field}", and a secret must not pass through a chat`);
      if (field === "reason" || field === "confirm_code") problems.push(`${name}: "${field}" belongs to the contract, not to the input`);
    }
    if (kind === "read") continue;

    const example = options.risky[name] ?? {};
    const call = { contract: CONTRACT, action: name, input: example };
    const asRead = await app.run({ ...call, mode: "read", reason: "Checking" });
    if (asRead.status !== "refused" || asRead.error.code !== "changes_something") problems.push(`${name}: runs as a read`);
    const noReason = await app.run({ ...call, mode: "change" });
    if (noReason.status !== "refused" || noReason.error.code !== "reason_required") problems.push(`${name}: runs without a reason`);
    if (kind !== "risky") continue;

    if (options.risky[name] === undefined) {
      problems.push(`${name}: is risky, so give an example that shows it asks first`);
      continue;
    }
    const asked = await app.run({ ...call, mode: "change", reason: "Checking" });
    if (asked.status !== "ask") problems.push(`${name}: is risky but didn't ask first: ${JSON.stringify(asked)}`);
    const forged = await app.run({ ...call, mode: "change", reason: "Checking", confirmed: "yes" });
    if (forged.status === "ok") problems.push(`${name}: takes a yes that belongs to something else`);
  }
  for (const name of Object.keys(options.risky)) {
    if (!actions.some((item) => item.name === name && item.kind === "risky")) problems.push(`${name}: has an example but is no risky action`);
  }
  return problems;
}
