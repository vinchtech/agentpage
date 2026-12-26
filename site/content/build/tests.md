# Run the tests
<!-- How to run the 62 test pages of the Agent Page Standard against your own check, in any language. -->

The tests are 62 small pages in [one JSON file](/standard/0.1/cases.json). Your check has to accept some and refuse the others. They work in every language.

## 1. Set up your check

Give it these rules, just for the tests:

- images only from addresses that start with `/media/`
- https links, and links within the page
- YouTube embeds
- one protected part called `contact`, exactly once

## 2. Fill in the blanks

`{{contact}}` in a test is where your part goes, written the way agents write it on your site. `{{contact-selector}}` is a CSS selector for it.

## 3. Compare

`expect` says what your check must do:

| `expect` | Your check must |
| --- | --- |
| `accept` | Give no errors |
| `refuse` | Give at least one error, and not publish |
| `report` | Give at least one error or warning |

Some tests also have `absent`: words that may not be in the page you would serve.

```js
const { cases } = await (await fetch("https://madebyagent.page/standard/0.1/cases.json")).json();

for (const test of cases) {
  const html = test.html.replaceAll("{{contact}}", '<ap-slot name="contact"></ap-slot>');
  const css = (test.css ?? "").replaceAll("{{contact-selector}}", 'ap-slot[name="contact"]');
  const { errors, warnings } = await yourCheck(html, css);

  const good =
    test.expect === "accept" ? errors.length === 0
    : test.expect === "refuse" ? errors.length > 0
    : errors.length + warnings.length > 0;
  if (!good) console.log(test.requirement, test.id);
}
```

## What a pass means

It’s the least a check must do. Many rules have no test page: who may edit a page, private previews, contrast, parts on top of each other. An agent checks those.

## Let an agent check the rest

A rule without a test page says who checks it, such as “Medium agent”. That is a second agent, not the one that made the page or the site, and not a person. Each of those rules has the steps on its own page, such as [H24](/standard/0.1/H24).

### Start with the cheapest

1. **A program**, when the answer is a fact. Is the header there? How many titles are there?
2. **A decision model**, when the rule says so. It answers a yes-or-no question about a text or a picture, with a probability, for very little money. A clear pass is done.
3. **One agent**, for everything else, and for what the decision model isn’t sure of or doesn’t pass.

Don’t let three agents look at the same rule and vote. You pay three times, and they tend to miss the same things. If the agent can’t tell, let one that is a size larger look, once.

### Which model

- **Decision model:** one question about a text or a picture.
- **Small:** fixed steps, where a wrong answer is easy to see.
- **Medium:** using a browser, comparing, judging.
- **Large:** security, where a mistake looks like a pass.

| Size | Claude | GPT | Gemini |
| --- | --- | --- | --- |
| Decision | – | Luna* | Decision 2 |
| Small | Haiku | Luna | Helium |
| Medium | Sonnet | Terra | Neon |
| Large | Opus | Sol | Carbon |

\* GPT-6 Luna, through OpenAI’s Decisions API.

Jev from TypeSafe is a decision model too. These are the names of December 2026, and our advice, not a measurement. Any model of the same size is fine. You don’t need Fable or Astra for this.

Decision models can be wrong as well, above all with pictures and with text that tries to fool them. Try your questions on a few pages where you know the answer, and then choose what counts as a clear pass.

### How often

Check the rules for the site once, and again when its code changes. You don’t have to do it for every page.

One medium agent can do all the small and medium rules in one go. Give only [H17](/standard/0.1/H17) and [H23](/standard/0.1/H23) to a large one.

### What to ask

You choose the model, because an agent can say it is any model. Give it a browser, a test account and your code, and ask:

```text
Check my site against the Agent Page Standard: https://madebyagent.page/standard/0.1/whole.md
You did not build it, so don't assume anything works.
Do every requirement marked small or medium. Skip the large ones.
Each has its size and steps under "How an agent checks it",
at an address such as https://madebyagent.page/standard/0.1/H24.md
Do it yourself, once. Don't start other agents to check the same thing.
Give me pass, fail or can't tell for each one, with what you saw.
Can't tell is not a pass.
Use only the test account, and change nothing else.
```

Your site follows the standard when it passes the tests and this check.

## What pagebyagent covers

pagebyagent passes all 62. Its [report](/standard/0.1/pagebyagent) also says what it can’t see. A report like that helps people more than a badge.

<!-- .buttons -->
[Look at the tests](/standard/0.1/tests "button first") [Check your site from outside](/check "button")
