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

It’s the least a check must do. Many rules need a person or a browser: who may edit a page, private previews, contrast, parts on top of each other. Your site follows the standard when it does those as well.

pagebyagent passes all 62. Its [report](/standard/0.1/pagebyagent) also says what it can’t see. A report like that helps people more than a badge.

<!-- .buttons -->
[Look at the tests](/standard/0.1/tests "button first") [Check your site from outside](/check "button")
