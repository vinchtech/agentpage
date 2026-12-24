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

Rules without a test page say “An agent checks”. That means a second agent, not the one that made the page or the site, and not a person. Each of those rules has the steps on its own page, such as [H24](/standard/0.1/H24).

Give it a browser, a test account and your code, and ask:

```text
Check my site against the Agent Page Standard: https://madebyagent.page/standard/0.1/whole.md
You did not build it, so don't assume anything works.
Each requirement has its steps under "How an agent checks it",
at an address such as https://madebyagent.page/standard/0.1/H24.md
Give me pass, fail or can't tell for each one, with what you saw.
Can't tell is not a pass.
Use only the test account, and change nothing else.
```

Your site follows the standard when it passes the tests and this check.

## What pagebyagent covers

pagebyagent passes all 62. Its [report](/standard/0.1/pagebyagent) also says what it can’t see. A report like that helps people more than a badge.

<!-- .buttons -->
[Look at the tests](/standard/0.1/tests "button first") [Check your site from outside](/check "button")
