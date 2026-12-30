# pagebyagent and the Agent Page Standard 0.1

Checked on 30 December 2026 with pagebyagent 0.16.0. `test/standard.test.ts` runs the [test cases](tests/cases.json) with Shadow DOM and with scoped CSS.

**All 62 cases pass in both modes.** That covers what a library can check. A site that uses pagebyagent follows the standard only when it also does its own part, below.

## What the host does itself

| Requirement | What to do |
| --- | --- |
| 7.1 | Put `agentPageMeta()` in the `<head>` of every published agent page |
| 7.2 | Store `draft.disclosure` with the draft and pass it to `renderPage`. The tools already ask the agent for it |
| 7.3 | Serve `buildAgentPagesManifest()` at `/.well-known/agent-pages.json` |
| 7.4 | Ask whether a page may be listed, and keep that list |
| P2 | Wording, and what [the check on readable pages](#limits-of-the-check-on-readable-pages) cannot see. pagebyagent warns about the rest |
| H15 | Nothing, when you use `html` from `renderPage()`. Do you draw `rootHtml` or `bodyHtml` yourself? Put it in a box with `contain: paint`, or the page can still move things over your site |
| H16 | Give the adapter a `lookAtPage`, so that a real browser also checks the drawn page before it goes live. Look again later at pages that went live with `looked: false` |
| H18 | Send the header that `contentSecurityPolicy()` writes |
| H22, H23, H24 | Reporting, who may edit, and private previews |
| H26 | Give people a way to take a page down themselves. For going back, keep earlier versions and add `listVersions` and `getVersion` |
| H27 | Give the adapter a `beforePublish` that has a model or a person read the page. pagebyagent can't judge what a page says. Without one it logs a warning, and pages go live unread |
| H28 | Optional: when your site offers ephemeral pages (for a deal, pot or event), send `noindex`, keep them out of the sitemap, return `410 Gone` after expiry, and never reuse their address |

## Limits of the check on hidden content

Hidden text (H20) gives a warning, and a hidden protected part (H16) an error. There are two checks, and each sees what the other can't:

- **The HTML and CSS,** on every preview and publish. This follows what the rules do: hidden, see-through, unreadable, tiny, moved away, turned off, or under a layer that fills the same box. It does not know how large things are or where they end up.
- **A real browser,** only on publish, for a page with a protected part, when the site gives the adapter a `lookAtPage`. This is exact about what visitors see and can press of a part at four widths, whatever is in the way. It does not know what happens later or in another state, or whether the words are readable.

What the site draws in a protected slot also stands above what is around it (`z-index: 1`). `renderPage()` takes care of that, and a site that joins the parts of a page itself does it with `markPart()` and `liftCss()`. Something can only cover it when the page puts that higher, or when the part stands in a box that is drawn as one piece, such as one with `opacity` or `transform`.

`scripts/compare-with-browser.mjs` measures how well this works, with random pages in Chromium and Firefox:

| Random pages | Pages | Passed without a warning, though the button is lost | The same, with a warning | Refused, though the button is fine |
| --- | --- | --- | --- | --- |
| Blocks that are moved, stretched and painted over each other | 4,500 | 191 | 130 | 11 |
| The same with the browser as well, in Chromium | 4,500 | 14 | 4 | 13 |
| Rules that disagree about colours, on some screens, in dark mode, in layers and through variables | 4,500 | 0 | 3 | 575 |
| The same with `!important`, in Chromium | 3,000 | 0 | 6 | 439 |
| Rules of every kind at once: sizes, places, colours, layers, animations and values that a browser drops | 4,500 | 20 | 110 | 545 |

Lost means that visitors cannot see and press at least half of it, or cannot read its words. "Fine" is about the moments that were measured, while the check also counts other states, screens and browsers that the CSS asks about.

So a page that passes without a warning can still have a part that cannot be seen or read. For colours that is rare but not never. A second program that makes other random pages found 6 in 2,490: on one the words were gone, and on five their contrast was below 2. Two of those five had the warning `contrast-low`.

### What the check on the HTML and CSS can't see

It reads the HTML as a browser nests it. A protected part has to show in every state, on every screen and in every browser that the CSS asks about, and for text one of them is enough. A part also has to show while a visitor points at it, presses it or gets to it with the keyboard. When only its colours are lost at that moment, that is a warning (`protected-slot-hover`). What the site has around the page is not known, so the part also has to show with and without a rule that finds the page through it, such as `nav ~ div`. For a protected part it looks at the HTML that `resolveSlots` and `renderFallback` give at that moment, and at the styles in `baseCss`. It does not draw the page, so it does not see:

- text under another element;
- a protected part under something of which the size or the place depends on the layout, such as a wide picture or a block that is pulled up. A layer is only refused when it certainly lies over the part: it fills the box or the grid cell that they share. The same goes for a layer that grows by an animation, for shadows and outlines, for a layer that is only a picture and lets clicks through, for an element that a page puts behind a part with a negative `z-index`, and for what the site draws in its other slots;
- a protected part that falls outside a box that cuts it off, or past the end of the page, when that depends on the content: text or something large before it that fills a fixed height or pushes it out of a line or a row, a low `line-height`, a negative margin, a box that is as wide as what is in it, a place counted from the height of what is around it (`top: 100%`), vertical writing in a narrow box, or several moves that add up;
- how much of its words is left in a protected part that is made too narrow for them, such as with `text-overflow: ellipsis`. A part whose letters are made very large or put very far apart gets the warning `protected-slot-unsure`;
- a protected part in something that a visitor opens, such as a tab, a drawer or the next scene of a tour. That counts as shown;
- a protected part whose text gets the colour of a background that is not in the page's CSS or `baseCss`, or whose colours are worked out from another colour (`rgb(from …)`), and one with an image right behind its text. See-through text, and text in the colour of a known background, are refused on every screen and in every state that the CSS asks about, also when `color-mix()`, `light-dark()`, `mix-blend-mode` or `backdrop-filter` makes it so. When the page itself changed the colours and the result is not known, it gives the warning `protected-slot-unsure`;
- how high the text and images around a protected part are. A part that is moved up near the top of the page, or that takes itself out of a page with little else on it, gets the same warning when it may be cut off;
- a protected part that is out of sight or without colour for less than ten seconds, in an animation or a transition;
- text that your site draws in a part with `::before` or `::after`, and animations on those;
- the colours of text while a visitor selects it (`::selection`);
- text that is hard to read but not gone, such as pale grey on white. Text is refused when it has almost the colour of its background. More contrast than that, but too little, gives at most the warning `contrast-low`;
- whether a browser really draws a `backdrop-filter`. Text that can only be read because of one counts as readable;
- what pointing at something else does. A menu that opens over a part while a visitor points at the menu is normal;
- colours that the visitor's system puts in place of those of the page (`forced-colors`), other than what the page's own rules for it say, and anything that only Safari does: the check is compared with Chromium and Firefox;
- a part that the host draws differently later, with other elements or classes. The classes in `protectedClasses` and `styleHooks` are always protected;
- text whose size, place or opacity comes from `var()`, and text that a state, screen size, animation or behaviour can show. That counts as visible, to avoid false alarms.

A page on which too much depends on states and screen sizes to tell is refused, with what to use less of. So is a page that takes too much work to check, such as one with too many CSS rules for too many elements, or with too many combinations of `@media` conditions and attributes such as `[data-open]` (`page-too-complex`), or with a value that is too long to read (`css-value-too-long`): then these checks were not finished.

### What the browser can't see

`lookAtParts()` tries the words and controls in each protected part, at most 12 of them, at 320, 440, 1024 and 1920 pixels wide. Would a click land on them? And does the picture change there when they turn from black to white? A part passes when that holds for at least half of it, so one that is just under half covered gets through. It does not see:

- other widths, and anything that needs a hover, a click or a scroll. What moves in within three seconds has arrived, and what never stops moving is looked at in one moment;
- a protected part that is not open yet, such as one in a tab. That counts as shown here too;
- whether the words are readable. Their colour, a blur and how see-through they are is for the check on the CSS;
- something that moves by itself over the part and lets clicks through, such as a video, an animated picture or a 3D scene. That can count as a change in the picture;
- what lets clicks through and lies over a part, on a page with so many parts that they fill more than five screens;
- with `scoped-css`, whether a layer in the part comes from the site or from the page. That counts as the site's.

When the browser doesn't answer, the page goes live with the first check only, and the site hears it (`looked: false`).

## Limits of the check on readable pages

On preview and publish, pagebyagent also warns about broken HTML, dead links, placeholder text, links and buttons without a name, skipped headings, low contrast, tiny text, a focus outline that is taken away, and content that is wider than a phone. These are warnings, so they never refuse a page, with one exception: a link or button whose text has a contrast below 2 with its background is refused. The message names the CSS rule that decided the colour when it won from another one. What you draw in the slots counts too, when the page's colours make it hard to read. It reports only what is certain, so it does not see:

- contrast over an image or gradient, on a page that sets no background of its own (in its CSS or your `baseCss`), inside a `mix-blend-mode`, over a `backdrop-filter` that changes colours, or with a colour from `light-dark()`, `calc()`, `currentcolor` in a mix, or another colour (`rgb(from …)`);
- the browser's own colours for links, buttons and plain text on a page with a `color-scheme` other than `light`;
- colours that only a hover, another state or a screen size sets. Dark mode with `prefers-color-scheme: dark` is checked, and so are the themes that `[data-theme="dark"]` and `[data-theme="light"]` on the page's root give it;
- sizes and widths from `clamp()` or `calc()`, and long words or lines that make a box too wide;
- in the slots that the host draws, anything but contrast, and that only when `resolveSlots` draws them during the check.

All these checks run on preview and publish (`skipCardinalityChecks: false`), so pages that are already live keep rendering.

## Running a site

[Running a Site with Agent Pages](running.md) is mostly about the site itself. `pagebyagent/running` has the admin actions; how your pages are kept, and what visitors and owners see, stays yours.

| Rules | The package | Your site |
| --- | --- | --- |
| R1, R2, R3, R9 | Asks `checkNew` before anything is added, and shows your person what it found | Keep the owner and the house mark, name the source, and refuse what is there already or was removed |
| R4, R19 | At most 10 pages in one call | Limits per day |
| R5, R6 | Gives the link with its message, only for an unclaimed page that is online, and says that a person sends it | Make the link, let it change nothing until a press, and end it |
| R7, R8, R10, R11, R12 | `transfer_page`, for when no proof works. No admin action edits a claimed page | Claiming, proof, and removing without an account |
| R13, R14, R15 | Nothing | The mark, and where your own pages stand |
| R16 | Asks the owner of a claimed page, and changes nothing yet | Ask on the site, and act on the answer |
| R17, R18, R20 | The rules you publish are the only ones to choose from | Read what a page says before it goes live |
| R21, R24 | Takes down the design unless told otherwise, and has a separate action to delete | Keep what you take down, and draw the default page or say that it is offline |
| R22, R25, R26 | `close_report` with `ask_fix` needs the words for the owner | Tell the owner, and take in reports and objections |
| R23, R27 | Refuses to hand a page to somebody who is blocked | Refuse the same page again, and stop a blocked owner in every tool |
| R28, R30, R31 | Nothing | All of it |
| R29 | Asks first, and refuses a page merged with itself | Move everything along, and forward the old address |
| R32, R33, R34 | All of it, when `get` also finds a page by the id of its listing. `edit_page` takes only the facts you name: don't put HTML or CSS in them | |
| R35, R36 | Nothing | The overview, and a `find` that finds every page |
| R37, R38 | With `askForDefault`, a tool that only gives a link. The admin actions that add a page ask for its design, and give no claim link before it is online | The page with the button, only for who may edit it and signed in, a 404 until then, and the design as the next step in your own tools |

`test/running.test.ts` checks that the names and kinds are the ones in R32, and tries the refusals and the yes.
