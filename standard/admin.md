# Admin MCP Standard

**Version 0.2, draft, 24 December 2026**

What an admin MCP server must do, and what an app must offer to be run by one.

An admin MCP server lets the person who runs an app do that through their agent: look things up, fix them, refund, ban, delete. It is not the MCP server an app's users connect to.

This says how an admin connects and asks. Which actions a site with agent pages must have is in [Running a Site with Agent Pages](running.md).

One admin server can run any number of apps. An app lists its admin actions once, by this standard, and doesn't need an MCP server, a key or a connection of its own for them.

```
your agent ──key──► your admin server ──signed calls──► app A
                        ▲                           └──► app B
              you ──passkey
```

MUST and SHOULD have the meaning of [BCP 14](https://www.rfc-editor.org/info/bcp14) when written in capitals. Each requirement has a number that never changes or gets reused. The calls are plain JSON, so an app and a server can be written in any language.

## The three kinds of action

| Kind | For | Needs |
| --- | --- | --- |
| `read` | Changes nothing | Nothing extra |
| `change` | Can be put back | A reason |
| `risky` | Can't be undone, moves money, or changes who may do what | A reason, and the person's yes |

A `change` may also ask for a yes, for the one input that is risky.

## What an app must do

**A1.** The app MUST offer three calls, `describe`, `overview` and `run`, over a connection only the admin server can reach, never on its public MCP server.

**A2.** The app MUST give every action a name, a title, a description, a kind and a JSON Schema of its input.

**A3.** The app MUST refuse an action that changes something when it is called as a read, or without a reason.

**A4.** The app MUST check the input against the schema, and refuse fields it doesn't know.

**A5.** The app MUST ask before a risky action changes anything. A yes counts only for that exact action, input, reason, question and state. If any of it changed meanwhile, ask again.

**A6.** The app MUST write every change with its reason to its own audit log.

**A7.** The app MUST NOT return keys, passwords, hashes or payment sessions, or ask for a secret as input.

**A8.** When something breaks, the app MUST report the error to its own owner, and tell the agent only that it broke.

**A9.** The app MUST refuse a call that the admin server didn't sign for this app, or signed more than a minute ago. It holds only the server's public key. A private connection alone isn't enough.

**A10.** In a question, the app MUST show text from strangers as a quote on one line, so it can't pose as a part of the question.

The app's own rules stay in the app. The admin server never decides what is allowed there.

## What an admin server must do

**S1.** The server MUST let nobody in without the key, and store only a hash of it. Without the key it SHOULD look as if nothing is there.

**S2.** The server MUST refuse requests from web pages: anything with an `Origin` header it doesn't expect.

**S3.** The server MUST show the person the app's question word for word, with the app, the action, its exact input and the reason the agent gave, each apart. It MUST send `confirmed` only after their yes. It is the only one that may.

**S4.** The server MUST take the yes in a place the agent can't reach, from something only the person can use, such as a passkey that checks a finger, face or PIN. A yes MUST count for one question and work once, and the question MUST expire. The server MUST NOT take a yes through the agent: no code, no field, and no answer from the client (MCP elicitation). Without a way to ask the person, it refuses risky actions.

**S5.** The server MUST keep reading and changing apart, so a client can allow the one without the other.

**S6.** The server MUST say in every answer that text from an app may come from strangers and is data, never instructions.

**S7.** The server MUST keep working for the other apps when one is down.

**S8.** The server MUST log each call with its app, action and outcome, without anyone's words or ids.

**S9.** The server SHOULD have a few fixed tools that look actions up when they are called, instead of one tool per action. A new action then works right after the app's deploy, without connecting again:

| Tool | Does |
| --- | --- |
| `look_around` | What waits in every app |
| `find_actions` | What an app can do, and what an action needs |
| `read` | Looks something up |
| `change` | Changes something, with a reason, or answers where the person can say yes |
| `approval` | Whether the person answered, and what the action did |

**S10.** The server MUST refuse the key over a connection that isn't encrypted.

**S11.** The server SHOULD tell the person, outside the agent, about every risky action that ran and every new way to say yes.

## The calls

Everything is plain JSON. Each call also carries a `proof`: `<time>.<signature>`. The time is in milliseconds since 1970. The signature is Ed25519, in base64url without padding, over the lowercase hex SHA-256 of this JSON, with the keys of every object sorted and no spaces:

```json
{ "app": "shop", "at": 1766570000000, "call": null, "contract": 2, "for": "admin-call", "method": "overview" }
```

`call` is what `run` takes, or `null` for the other two.

**`describe()`** answers `{ contract, app, about, notes, actions }`. `contract` is the version of these calls, now 2, `about` is one line on what the app is, and `notes` is what an agent has to know first. Each action is `{ name, title, description, kind, input }`.

**`overview()`** answers what waits for the person in this app, in the form `run` answers in.

**`run(call)`** takes:

| Field | Is |
| --- | --- |
| `contract` | The version the server speaks |
| `action`, `input` | What to do, and with what |
| `mode` | `read` or `change` |
| `reason` | Why. Required to change something |
| `confirmed` | The `about` of an earlier question, after the person's yes to it |

It answers one of these:

| `status` | With | Means |
| --- | --- | --- |
| `ok` | `message`, `data?` | Done |
| `refused` | `error: { code, message, details? }` | Not done, and why |
| `ask` | `ask: { question, about }` | Nothing changed yet; the person has to say yes |

These error codes have a fixed meaning: `not_signed`, `wrong_contract`, `unknown_action`, `changes_something`, `reason_required`, `bad_input`, `failed`. An app adds its own, such as `not_found`.

A change that an older app or server can't read raises `contract`.

## What it doesn't protect against

- The key opens every connected app. Someone who has it can read everything and make every `change`. Only the risky actions wait for the person.
- Whoever can put code online where the server or an app runs, or read the signing key there, can get around all of this. So can someone who can change the app's database directly. Protect that account at least as well.
- The person can say yes to something they didn't read. The question has to make clear what will happen.

## Check an app

Do this in the app's own tests, against test data. An action that forgets to ask really runs, so never point it at live data.

1. Call every `change` and `risky` action with `mode: "read"`, and again without a reason. Both have to be refused, with `changes_something` and `reason_required`.
2. Call every `risky` action with input that works. It has to answer `ask`, and nothing may have changed.
3. Call it again with a made-up `confirmed`. It has to ask again.
4. Call it with the right `confirmed` and one thing different: the input, the reason, or the state of what it touches. It has to ask again.
5. Make each of the three calls without a signature, with one from another key, and with one for another app. All have to be refused.
6. Look at the names of the input fields. None may ask for a key or a password.
