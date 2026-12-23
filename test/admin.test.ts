import assert from "node:assert/strict";
import { test } from "vitest";
import { z } from "zod";
import { checkAdmin } from "../src/admin/check.js";
import { action, createAdmin, CONTRACT, Refusal, type AdminCall } from "../src/admin/index.js";

function shop() {
  const state = { price: 5, orders: new Map([["a", { total: 10, refunded: false }]]), reasons: [] as string[], errors: [] as string[] };
  const app = createAdmin({
    app: "shop",
    about: "A shop for tests.",
    overview: async () => ({ message: "One order." }),
    onError: (_error, name) => state.errors.push(name),
    actions: [
      action({
        name: "read_order",
        title: "Read an order",
        description: "One order by its id.",
        kind: "read",
        input: z.object({ id: z.string() }),
        run: async ({ id }) => {
          const order = state.orders.get(id);
          if (order === undefined) throw new Refusal("not_found", "No such order.");
          return { message: "Here it is.", data: { ...order, api_key: "k", sessionId: "s", note: null, at: new Date(0) } };
        },
      }),
      action({
        name: "set_price",
        title: "Set the price",
        description: "What everything costs from now on.",
        kind: "change",
        input: z.object({ price: z.number().default(1) }),
        run: async ({ price }, { reason }) => {
          state.price = price;
          state.reasons.push(reason);
          return { message: "Set." };
        },
      }),
      action({
        name: "refund",
        title: "Refund an order",
        description: "Pays an order back to the buyer.",
        kind: "risky",
        input: z.object({ id: z.string(), note: z.string().optional() }),
        run: async ({ id }, { confirm }) => {
          const order = state.orders.get(id);
          if (order === undefined) throw new Error("boom");
          await confirm(`Refund ${order.total}?`, order);
          order.refunded = true;
          return { message: "Refunded." };
        },
      }),
    ],
  });
  const run = (name: string, input: Record<string, unknown>, rest: Partial<AdminCall> = {}) =>
    app.run({ contract: CONTRACT, action: name, input, mode: "change", reason: "Because", ...rest });
  return { app, run, state };
}

const codeOf = (answer: Awaited<ReturnType<ReturnType<typeof shop>["run"]>>) => (answer.status === "refused" ? answer.error.code : answer.status);

test("a change needs the change mode, a reason and input that fits", async () => {
  const { run, state } = shop();
  assert.equal(codeOf(await run("set_price", { price: 9 }, { mode: "read" })), "changes_something");
  assert.equal(codeOf(await run("set_price", { price: 9 }, { reason: "  a " })), "reason_required");
  assert.equal(codeOf(await run("set_price", { price: "9" })), "bad_input");
  assert.equal(codeOf(await run("set_price", { prize: 9 })), "bad_input");
  assert.equal(codeOf(await run("set_price", { price: 9 }, { contract: 2 })), "wrong_contract");
  assert.equal(codeOf(await run("toString", {})), "unknown_action");
  assert.equal(state.price, 5);
  assert.equal(codeOf(await run("set_price", {})), "ok");
  assert.deepEqual([state.price, state.reasons], [1, ["Because"]]);
});

test("a risky action runs only on a yes to exactly this", async () => {
  const { run, state } = shop();
  const order = state.orders.get("a");
  assert.ok(order);
  const asked = await run("refund", { id: "a", note: "x" });
  assert.equal(asked.status, "ask");
  const confirmed = asked.status === "ask" ? asked.ask.about : "";

  assert.equal((await run("refund", { id: "a", note: "x" }, { confirmed: "yes" })).status, "ask");
  assert.equal((await run("refund", { id: "a", note: "y" }, { confirmed })).status, "ask");
  assert.equal((await run("refund", { id: "a", note: "x" }, { confirmed, reason: "Another reason" })).status, "ask");
  order.total = 11;
  assert.equal((await run("refund", { id: "a", note: "x" }, { confirmed })).status, "ask");
  assert.equal(order.refunded, false);

  order.total = 10;
  assert.equal((await run("refund", { note: "x", id: "a" }, { confirmed })).status, "ok");
  assert.equal(order.refunded, true);
});

test("secrets and errors stay inside", async () => {
  const { run, state } = shop();
  assert.deepEqual(await run("read_order", { id: "a" }, { mode: "read" }), {
    status: "ok",
    message: "Here it is.",
    data: { total: 10, refunded: false, at: "1970-01-01T00:00:00.000Z" },
  });
  assert.equal(codeOf(await run("read_order", { id: "b" })), "not_found");
  const broken = await run("refund", { id: "b" });
  assert.equal(codeOf(broken), "failed");
  assert.ok(!JSON.stringify(broken).includes("boom"));
  assert.deepEqual(state.errors, ["refund"]);
});

test("the check passes a good app and names what is wrong with a bad one", async () => {
  assert.deepEqual(await checkAdmin(shop().app, { risky: { refund: { id: "a" } } }), []);
  assert.match((await checkAdmin(shop().app, { risky: {} })).join("\n"), /refund: is risky, so give an example/);

  let wiped = 0;
  const bad = createAdmin({
    app: "bad",
    about: "Forgets to ask.",
    overview: async () => ({ message: "Fine." }),
    onError: () => undefined,
    actions: [
      action({
        name: "wipe",
        title: "Wipe",
        description: "Deletes everything there is.",
        kind: "risky",
        input: z.object({ password: z.string().optional() }),
        run: async () => {
          wiped += 1;
          return { message: "Gone." };
        },
      }),
    ],
  });
  const problems = (await checkAdmin(bad, { risky: { wipe: {} } })).join("\n");
  assert.match(problems, /wipe: is risky but didn't ask first/);
  assert.match(problems, /wipe: asks for "password"/);
  assert.ok(wiped > 0);
});
