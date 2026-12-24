# pagebyagent and the Agent Page Standard 0.1

Checked on 23 December 2026 with pagebyagent 0.9.0. `test/standard.test.ts` runs the [test cases](tests/cases.json) with Shadow DOM and with scoped CSS.

**All 62 cases pass in both modes.** That covers what a library can check. A site that uses pagebyagent follows the standard only when it also does its own part, below.

## What the host does itself

| Requirement | What to do |
| --- | --- |
| 7.1 | Put `agentPageMeta()` in the `<head>` of every published agent page |
| 7.2 | Store `draft.disclosure` with the draft and pass it to `renderPage`. The tools already ask the agent for it |
| 7.3 | Serve `buildAgentPagesManifest()` at `/.well-known/agent-pages.json` |
| 7.4 | Ask whether a page may be listed, and keep that list |
| P2 | Wording, and what [the check on readable pages](#limits-of-the-check-on-readable-pages) cannot see. pagebyagent warns about the rest |
| H18 | Send the header that `contentSecurityPolicy()` writes |
| H22, H23, H24 | Reporting, who may edit, and private previews |
| H26 | Give people a way to take a page down themselves. For going back, keep earlier versions and add `listVersions` and `getVersion` |

## Limits of the check on hidden content

pagebyagent works out from the HTML and CSS whether text (H20, a warning) or a protected part (H16, an error) is hidden, also by an element around it. It reads the HTML as a browser nests it. A protected part has to show in every state, on every screen and in every browser that the CSS asks about, and for text one of them is enough. What the site has around the page is not known, so the part also has to show with and without a rule that finds the page through it, such as `nav ~ div`. For a protected part it looks at the HTML that `resolveSlots` and `renderFallback` give at that moment, and at the styles in `baseCss`. It does not draw the page, so it does not see:

- text under another element;
- a protected part under a small layer: one with `position: absolute` that is less than 60% of the screen wide, or a block of less than 240 pixels. What lies over a part is worked out roughly, with one line for each piece of text and 150 pixels for a picture without a height;
- a protected part below the end of a box that cuts it off, because the content before it fills a fixed height. A page in a shadow root is cut off at its own end too. There a part that stands past the end is refused, but only when that is certain: not with a table, a slot or a picture without a height after it, and not on a page that asks how high the box around it is;
- a protected part in something that a visitor opens, such as a tab, a drawer or the next scene of a tour. That counts as shown;
- a protected part whose text gets the colour of a background that is not in the page's CSS or `baseCss`, whose colours come from `calc()` or from another colour (`rgb(from …)`), or that gets its colours only on some screens or in some state. See-through text, and text in the colour of a known background, are refused, also when `color-mix()`, `light-dark()`, `mix-blend-mode` or `backdrop-filter` makes it so;
- a part that the host draws differently later, with other elements or classes. The classes in `protectedClasses` and `styleHooks` are always protected;
- text whose size, place or opacity comes from `var()`, and text that a state, screen size, animation or behaviour can show. That counts as visible, to avoid false alarms.

A page on which too much depends on states and screen sizes to tell is refused, with what to use less of.

## Limits of the check on readable pages

On preview and publish, pagebyagent also warns about broken HTML, dead links, placeholder text, links and buttons without a name, skipped headings, low contrast, tiny text, a focus outline that is taken away, and content that is wider than a phone. These are warnings, so they never refuse a page, with one exception: a link or button whose text has a contrast below 2 with its background is refused. The message names the CSS rule that decided the colour when it won from another one. What you draw in the slots counts too, when the page's colours make it hard to read. It reports only what is certain, so it does not see:

- contrast over an image or gradient, on a page that sets no background of its own (in its CSS or your `baseCss`), inside a `mix-blend-mode`, over a `backdrop-filter` that changes colours, or with a colour from `light-dark()`, `calc()`, `currentcolor` in a mix, or another colour (`rgb(from …)`);
- the browser's own colours for links, buttons and plain text on a page with a `color-scheme` other than `light`;
- colours that only a hover, another state or a screen size sets. Dark mode with `prefers-color-scheme: dark` is checked, and so are the themes that `[data-theme="dark"]` and `[data-theme="light"]` on the page's root give it;
- sizes and widths from `clamp()` or `calc()`, and long words or lines that make a box too wide;
- in the slots that the host draws, anything but contrast, and that only when `resolveSlots` draws them during the check.

All these checks run on preview and publish (`skipCardinalityChecks: false`), so pages that are already live keep rendering.
