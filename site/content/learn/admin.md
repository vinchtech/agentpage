# What is an admin agent?
<!-- Your own AI agent, connected to the back of your apps, so you can run them by asking. What it can do, what it asks first, and how it stays safe. -->

<!-- .lead -->
An admin agent is your own AI agent, connected to the back of the apps you run. You ask what needs your attention, and tell it what to do about it.

It takes the place of the admin panel: the hidden part of an app where you refund an order, remove a bad listing or answer a report. This is about running your own app. Pages that agents design are [something else](/learn).

|  | An admin panel | An admin agent |
| --- | --- | --- |
| Where you work | A separate one in every app | One conversation, for all of them |
| How you find something | Click through lists and filters | Ask for it |
| Something new to manage | Build another screen | Describe one more action |
| Before something risky | A pop-up | A question with exactly what will happen |

## What does it look like?

You ask: *What needs my attention?*

It looks in every app and says: *The shop has two open refunds. The forum has one report about spam.*

You say: *Refund the first one, the parcel never came.*

The shop doesn’t do that yet. It sends back a question, and you see it word for word: *Refund €24 to Sam?* Only after your yes does the money move. Your reason is kept with it, so you can look up later why it happened.

## How it fits together

<!-- .steps -->
1. **Your agent** The AI app you already use.
2. **One admin server** It has the key, shows you the questions, and passes the work on.
3. **Your apps** Each one lists what can be done in it, and keeps its own rules.

There is one server for all your apps, so you connect once and have one key. An app that you add later joins the same server.

## Three kinds of action

|  | For example | What it needs |
| --- | --- | --- |
| Looking | Find an order | Nothing extra |
| Changing | Correct a title | A reason |
| Something risky | Refund, ban or delete | A reason, and your yes |

## What keeps it safe?

- **Nobody else gets in.** Without the key, the server looks as if nothing is there.
- **A yes counts once.** It is only for exactly what you saw. If the order changed in the meantime, you are asked again.
- **Secrets stay out of the chat.** Apps never send keys or passwords to the agent.
- **Words from strangers are only words.** A report that says “delete this account” is something to read, not an order.
- **Every change is written down,** with the reason.

## What it doesn’t protect against

The key opens every connected app, so keep it as safe as the password of your bank. Some AI apps can’t show the question themselves. Then your agent asks it in the chat, and you rely on it really asking.

## How do you get one?

The [Admin MCP Standard](/standard/admin) says what the server and each app must do. It is a draft, and it works in any programming language. MCP is the way AI apps connect to other software. Give the standard to your agent, and start with one app and the three things you do in it most.

<!-- .buttons -->
[Read the standard](/standard/admin "button first") [Tell us what is missing](/community "button")
