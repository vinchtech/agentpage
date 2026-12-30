# Changelog

Versions before 1.0 may change things you rely on. Those are under "When you update". Older versions are under [Releases](https://github.com/vinchtech/agentpage/releases).

## 0.16.0, 30 December 2026

**Does your site have protected parts? Then update.** A review of the check found ways to hide or fade such a part that it did not see, in pages that passed without an error. They also work on the versions before this one. Check your saved pages again with `checkPage()` after the update.

### New

- **A page can keep `!important`.** Set `css: { allowImportant: true }` with `isolation: "shadow-dom"`, and rules such as `.art-phone { display: none !important }` come out as they were written. The checks on hidden and covered parts, on faded parts, on hidden text and on contrast weigh it as browsers do: above styles in the HTML, above animations, and with layers the other way around. It is taken out with the new warning `css-important-not-here` where it could undo what your site does: in `:host` rules, `@keyframes` and layers named `ap-…`, with `revert-layer`, and on animations, transitions and `scroll-behavior`. The guide says all this to the agent.
- **The colours of a protected part are followed on every screen and in every state that the CSS asks about,** with and without that option. In light and in dark, through variables and layers, on its first line, while and after an animation runs, and for visitors who followed a link before. Text that gets the colour of its background in one of those is refused.
- **A warning for what only a browser can tell.** `protected-slot-unsure` names the rule that makes it unknown whether visitors see a protected part, such as a background that is not known or a page that may not be high enough. `protected-slot-hover` says that a part gets unreadable colours, or moves away, while a visitor points at it. Neither refuses the page.
- **A warning when layers change places.** `css-layer-order-varies` says that two layers do not come in the same order for every visitor, on a page where that touches no protected part.
- **`links.resolve` sees the link's other attributes.** Its third argument has them, checked and as they will be on the page: `resolve: (href, ctx, { attrs }) => …`. So a label such as `data-b-message` on a link can go into the attributes that your rule writes, without counting links. For an address in a behaviour, `behaviour` names the attribute it is in.
- **A behaviour of your own says how long its labels may be.** With `maxLabel: 300`, a label in its `labelAttrs` of up to 300 characters stays whole, and a longer one is refused with `label-too-long`. The guide names the longest text per label.
- **`validateSrc` knows what a file is for.** Its third argument says `use`: `img`, `source`, `player`, `poster`, `css`, `behaviour` (with the name of the attribute), `scene` or `head`. So one rule can answer with 1600 pixels for the source of a picture and with 960 for a poster.
- **A site that plays its clips itself can have every video ready for that.** With `media: { video: { attributes: "silent-loop" } }`, each `<video>` gets `muted loop playsinline`, whatever the agent wrote, and the guide says so.
- **A warning for a video that nobody can play.** Without `controls`, and without a behaviour on or around it that plays it, a `<video>` stays a still picture. The agent now hears that as `video-no-controls`, and the guide says how a video starts.

- **The guide lists the options of each behaviour, and an unknown one gets a warning.** `data-b-reveal="slide-up; delay: 80ms"` did nothing and nobody said so. Now the agent hears which part does nothing, which options there are, and which one it probably meant. `data-b-typewriter="speed: 40ms"` gets one too, because those words would be typed on the page. The page itself stays as it was written.
- **Your own behaviours can name their options.** With `options: { "speed:": "seconds for one round", soft: "a softer edge" }` in `customBehaviours`, they are in the guide and the check knows them. A behaviour that doesn't name any is not checked for it.

### Fixed

- **A protected part can no longer be hidden or faded in these ways.** The check now follows the CSS as browsers do where it did not:
  - conditions that hold for nobody no longer count, not for what a page says, and not for the order of its layers;
  - selectors with very many parts weigh what they weigh in a browser;
  - the parts of a shorthand such as `background` each keep their own weight;
  - lines around letters, backgrounds with several layers, inner shadows and outlines that lie over the words count for what is seen;
  - the first line and the first letter of a part are looked at apart, also for how large and how close together their letters are in a low box;
  - an animation counts for how it ends, and for all of it when it is long or goes on;
  - an animation is read as browsers read it: its percentages, its number of rounds, which of several animations wins, and what a page's own frames do in an animation of your site;
  - values that a browser drops, such as a colour or a length that is not written well, no longer count;
  - how backgrounds blend, filters inside each other, and backgrounds that are drawn only in part or run out of their box count for what is seen;
  - layers that CSS draws right behind the words of a part count as its background, and those over it count in every colour;
  - a part that is pushed off its own line or off a line wider than the page, or that falls past the end of a page without height, is gone;
  - hiding, covering or switching off a part while a visitor points at it, presses it or gets to it with the keyboard is refused.
- **The address in a `<source>` follows the rule for what it is in.** In a `<video>` that is `media.video`, in an `<audio>` it is `media.audio`, and in a `<picture>` it is `media.images`. It was always the rule for images.
- **A button whose hover fill slides in is fine.** A layer that a page draws in a part with `::before` or `::after` may be hidden or shrunk until a visitor points at it. That was refused.
- **`!important` is taken out however it is written.** Some ways of writing it stayed in the page's CSS without the checks seeing them.
- **A declaration with another word after the `!` is refused** with `css-invalid-value`. Browsers drop such a declaration, while the check counted it.
- **`!important` in layers of your own `baseCss`** counts in the order that browsers use, so the first layer wins.

### Better

- **A `srcset` that your rule returns is also written on a `<source>`,** as it was on an `<img>`. It takes the place of a single address. Did the agent write a list of sizes itself? Then that list stays.
- **No label is cut without a word.** A label has room for 120 characters, and the text of a scene for 200. What is longer was cut in silence; now the warning `label-cut` says so.

### When you update

- Pages that passed before can now be refused with `protected-slot-hidden`, `protected-slot-covered` or `protected-slot-disabled`, for the reasons under "Fixed". A page on which very many conditions decide how a part looks can get `protected-slot-conditions`.
- A page with a protected part whose layers get another order for some visitors is refused with `css-layer-order`. Name all layers in one line at the top, outside `@media` and `@supports`.
- Does your rule for images let videos or sound through for a `<source>`? Move that to `media.video.validateSrc` and `media.audio.validateSrc`.
- A selector with 100 or more ids, classes or names of elements is refused with `selector-too-complex`. What stands in `:is()` counts too.
- Does your site put code of its own in the place of a built-in behaviour, with `registerBehaviour()`? Name it in `customBehaviours`, with its `options`. Otherwise its options are checked, and explained in the guide, as those of the built-in one.
- Does your own script start every `<video>`? Set `attributes: "silent-loop"`, or your pages get the warning `video-no-controls`.
- Does your `validateSrc` return a `srcset`? It now also gets on `<source>`. Return it only for `use: "img"` when you don't want that.
- `links.resolve` is now called after the other attributes of the same link are checked. Links are still asked about once each, in their order.
- Do you have translations of your own? Add `css-layer-order`, `css-layer-order-varies`, `protected-slot-unsure`, `protected-slot-hover`, `css-important-not-here`, `label-cut`, `label-too-long`, `video-no-controls`, `behaviour-option-unknown`, `behaviour-option-nearest`, `behaviour-no-options` and `behaviour-option-typed`.

## 0.15.1, 29 December 2026

**Do pages on your site come from people or agents you don't know? Update soon.** A small page could keep the checks busy for minutes or use up the memory, and a colour with a very large number in it could hide a protected part or make `checkPage()` throw.

### Fixed

- **A colour with a very large number is read as browsers read it.** One such as `lch(100 0 1e999)` was not read at all, so a protected part in the colour of its background passed, and `hsl(1e999 1% 1%)` made `checkPage()` throw.
- **A gradient with ten or more variables next to each other counts.** A readable link on one was refused with `contrast-unreadable`.

### Better

- **The check on a whole page has a limit on its work and on what it keeps.** All checks that look at the page as a whole share it: on hidden parts, on what lies over them, on contrast and on text that visitors don't see. A page that goes over it is refused with `page-too-complex`, which says what to simplify. Rules, elements, `@media`, attributes such as `[data-open]`, variables, long values, long lists in a selector, protected parts and what your site draws in slots all count. A colour that is too deep to read counts as too complex. What the checks keep in memory for a page, such as which rules hold for which element, has a limit of its own with the same answer. Your own CSS mostly doesn't count as work, but what is kept for it does. Most pages use a small part of both, also drawings with a rule for each of hundreds of parts. What uses most are states around protected parts: several switches together with several rules such as `[data-open]` that move, show or hide things. Naming the element helps: `.plan[data-open]` instead of `[data-open]`. Pages that are already live keep rendering.
- **A value has a longest length,** counted with its variables filled in: 1,000 characters, 4,000 for sizes and distances and for lists of filters, transforms, fonts and grid tracks, 16,000 for masks, `clip-path`, custom properties and lists of animations and transitions, which are long when each property moves with a spring, and 24,000 for backgrounds, so that a drawing of 16 by 16 pixels fits in one. A list of shadows can be longer in `box-shadow` and `text-shadow` themselves, not in a custom property. A longer one that these checks would read is refused with `css-value-too-long`, which names the property and its line. Short CSS can get there too, when its variables are made of other variables. The data of a picture in a `url()` doesn't count, your own CSS only has this limit for variables that are filled in, and pages that are already live keep rendering.
- **Each value is read once,** also when many elements have it: the check on what lies over a protected part, on faded parts and on hidden text asks one reader, which keeps the answer.
- **A rule that hides several protected parts at once is named.** With `[data-tab-panel][hidden] { display: none }` around several of them the check gave up with `protected-slot-conditions`. Now it says which rule hides them.
- **A value in `@keyframes` that some browsers may drop,** or that is too long to tell, now counts when it hides a protected part. It used to be left out.
- **These checks do less work.** They only compare a selector with the elements that have its last name or its place, as in `:nth-child(3)`, and use what they found for one selector for others that start the same. What lies over a protected part is worked out from the conditions that matter to that part and that layer, not from all on the page, and a condition that only sets a colour, an animation that is `none` or another thing that says nothing about whether a part shows no longer counts. They read each variable, colour, container and list of grid columns once instead of for every element, and match a list in `:is()`, `:where()` or `:not()` once for all rules that have it. Elements that look the same are worked out together, and so are screens and states on which the same declarations win, or that come to the same for everything inside. A rule such as `[data-open] { opacity: 1; transform: none }`, a filter on many elements and a grid of cards that are the same cost little. Of all heights of the screen and sizes of a container on which the same rules hold they look at one, unless the page has lengths such as `vh` or `cqw`. A page with many breakpoints and states is checked faster.
- **Fewer pages are refused with `protected-slot-conditions`.** On some pages it was too much to tell whether a protected part always shows. Many of those can now be checked completely, and are accepted when it does.
- **Combinations of conditions are counted before they are made.** A page with very many of them gets `protected-slot-conditions` at once.
- **"On some screens" instead of "in some situations"** in more cases of `protected-slot-covered`: the message only looks at what makes a difference.
- **Themes that only change colours cost little.** Which colour a variable gets makes no difference to whether a part shows, and that now holds for every way to write one, such as `hsl()`, `oklch()`, `color-mix()` and names. It used to hold for hex only.
- **A scale of `color-mix()` colours is read,** up to 32 deep instead of 8, where each step is mixed from the one before. From two deep on a background like that was not judged at all, when it was in a variable: text on it that can't be read, also in a protected part, now gives an error. A readable link on a step that was too deep to read is no longer refused.
- **Variables that use each other in a circle have no value,** as in browsers.

### When you update

- Both limits are fixed. They don't grow when you raise `html.maxElements` or `css.maxBytes` in your spec.
- `page-too-complex` and `css-value-too-long` are errors, so `ok` is false. They mean that the checks on the whole page were not finished. Do you pick the errors you act on by their code? Add these two.
- Do you have translations of your own? Add `page-too-complex` and `css-value-too-long`.

## 0.15.0, 27 December 2026

### New

- **The standard asks that somebody reads a page before it goes live.** [H27](https://github.com/vinchtech/agentpage/blob/main/standard/README.md#review): a model or a person checks what it says and shows, and without an answer it waits. This was already R17 for running a site.
- **A warning when nobody does.** Without `beforePublish` in the adapter, `createDesignMcpTools()` logs it once. Do you review in another place? Set `reviewedElsewhere: true`.
- **The readme says [how to connect a model or a person](https://github.com/vinchtech/agentpage#somebody-reads-it-first),** and the quick start has the place for it.

### When you update

- No `beforePublish` yet? Pages still go live as before, but your site no longer follows the standard until something reads them.

## 0.14.0, 27 December 2026

Places where the package didn't follow the standard itself.

### Better

- **A page with `scoped-css` stays in its place.** `renderPage()` now puts it in a box with `contain: paint`, as it already did with a Shadow DOM. Before, a negative margin could move something over your site.
- **A link in a new tab always has `noopener`,** also when you write its `rel` yourself.
- **The agent hears what is left out of a video.** The new warning `video-settings` names it, such as `loop` or `controls`. An event handler or `srcdoc` on a video is now an error.
- **A wrong argument gets a clear answer.** With `registerDesignMcpTools()` it is `invalid` with the name of the field. Before, the MCP library answered in its own words, without a `status`. The older `@modelcontextprotocol/sdk` still does.
- **`publish_design` says that it can replace something** (`destructiveHint: true`), so apps can ask the person first.
- **Errors no longer say that something "was removed".** The page is refused, so nothing was. They now say what to do.

### When you update

- With `scoped-css`, `html` has one more `<div>` around the page. What sticks out of a page, or runs past its end, is now cut off, and the margins of a page no longer merge with yours. Do you draw `rootHtml` or `bodyHtml` yourself? Then [add the box yourself](https://github.com/vinchtech/agentpage#drawing-pages-without-renderpage).
- Some apps now ask the person before they run `publish_design`.
- `use_default_page` gives the explanation of `blocked` in `reason`, no longer in `message`.
- Do you have translations of your own? Add `video-settings`.

## 0.13.0, 26 December 2026

### New

- **A gate for your default page.** Agents often stopped at a site's default page instead of making one. Give the adapter `askForDefault`, and they get `use_default_page`: it needs the person's own words, puts nothing live, and gives a link where only the person can press. [How it works](https://github.com/vinchtech/agentpage#a-default-page-behind-a-gate). The standard asks for it in [R37 and R38](https://github.com/vinchtech/agentpage/blob/main/standard/running.md#the-default-page).

### Better

- **The admin actions say what is still missing.** `add_page` and `add_house_page` tell how many are online, and to make the design of the others now. A link for the owner comes once the page is online.
- **The skill `agent-pages-owner` puts a default page behind the gate,** also one you already have. Did you copy it into your repository? Copy it again.

### When you update

- Without `askForDefault` your users' tools stay the same.
- `add` in your `PageSite` gives `online: "waiting"` for a page without a design.

## 0.12.0, 26 December 2026

### New

- **What a site with agent pages needs to be run.** The new part of the standard, [Running a Site with Agent Pages](https://github.com/vinchtech/agentpage/blob/main/standard/running.md), has 36 rules: about pages you make for somebody else, the private link with which they claim or remove it, pages of your own, taking down and putting back, reports and blocking.
- **The admin actions for it: `pagebyagent/running`.** `pageActions(site)` gives the 19 actions the standard asks for, on top of your own database, and `createAdmin()` runs them: it checks the input, wants a reason for every change, and asks your person before what can't be undone. [How it works](https://github.com/vinchtech/agentpage#running-your-site).
- **A check for an admin you already have.** `missingPageActions(actions, holdsPages)` says which actions are missing or ask too little.
- **The standard comes with the package,** in `node_modules/pagebyagent/standard`, so an agent that builds your site can read it there.

### Better

- **The skill `agent-pages-owner` also covers running the site:** what to build, in which order, and what to test. Did you copy it into your repository? Copy it again.

### When you update

Nothing changes for pages, checks or tools you already have.

## 0.11.0, 25 December 2026

### New

- **You can make pages for listings that nobody has claimed yet.** Give the adapter a `siteOwner`: `isOwner(caller)` says whether this is you, and `unclaimed(target)` gives the page's context as long as nobody has claimed it. Your agent then uses the same tools and checks as everyone, and the right ends when someone claims the page. The hooks and `saveLive` get `bySiteOwner: true`. Without `siteOwner` nothing changes. [How it works](https://github.com/vinchtech/agentpage#pages-that-nobody-has-claimed-yet).
- **A skill for the agent that builds your site:** `skills/agent-pages-owner`, in the package. It keeps pages of customers and listings out of the code: they go through your MCP server into your database. It also says how to move pages that are already in the code.

## 0.10.0, 25 December 2026

### New

- **A real browser can have the last word.** The check reads HTML and CSS, and does not know how large anything is, so a wide picture with a `z-index` can still end up on your button. Give the adapter a `lookAtPage`, and publishing also asks a browser of yours, such as Cloudflare Browser Run or Playwright. `pagebyagent/look` has what you need: `openAt()` opens a page that is not live yet, and `lookAtParts()` looks at it. On two phones, a tablet and a desktop, visitors have to see at least half of every protected part and be able to press it. If not, the page goes back to the agent with the widths and what is in the way (`protected-slot-unseen`). When the browser doesn't answer, the page goes live, and `saveLive` gets `looked: false` with the reason in `lookError`, so that you can look again later. [How to connect one](https://github.com/vinchtech/agentpage#a-last-look-in-a-real-browser).
- **Protected parts stand above the page.** What you draw in a protected slot gets `position: relative` and `z-index: 1`, so a block that a page moves ends up behind your button instead of on it. Your own CSS wins from that. See "When you update".

### Stricter

- **A link or button that cannot be read is refused:** `contrast-unreadable`, for text with a contrast below 2 with its background. Until now it only gave a warning. Where a screen size changes the colours it still does.
- **A protected part cannot be hidden with a mixed colour or a blend mode.** `color: color-mix(in srgb, #fff 99%, #111)` on a white page is refused like `#fff`, and so are `lab()`, `lch()`, `hwb()`, `color()` and `light-dark()` when they give the colour of the background. `mix-blend-mode` on or around the part is refused when it makes the text disappear, such as `lighten` with dark text on white.
- **Nor with a `backdrop-filter`.** It is refused when it leaves the text of a protected part unreadable, such as `brightness(0)` behind dark text, and so is a layer over the part that blurs or darkens it away. A blur behind readable text is fine. A thin see-through background no longer hides that the text has the colour of what is under it.
- **A protected part has to show in every state, on every screen and in every browser.** A page could hide it on phones, until a hover or for one attribute, as long as some other rule showed it again, also a rule that never applies. A part that stands in two places, one for each screen size, is still fine. When too much depends on states and screen sizes to tell, the page is refused with `protected-slot-conditions`.
- **More ways to hide it are found:** in capitals, through `var()` or `calc()`, before a value that browsers skip (`display: none; display: bogus`), turned on its side, faded in two steps, clipped to a far corner, cut to a line, moved by a percentage, pushed out by a wide border, or with its letters squeezed into each other. CSS escapes in values are refused, except in text. The [standard](https://github.com/vinchtech/agentpage/blob/main/standard/agentpage.md) lists what the check can't see.
- **A layer over a protected part is found by the order in which a browser paints,** also when it is an earlier block, a `::before`, or a section that is put behind the page with the part in it. A part that the page leaves out, and that you draw above or below it, can't be covered either.
- **What your site has around the page counts as unknown.** `nav ~ div` and `:host > div` can find the page itself, and could hide, cover or fade a protected part without a message. The part now has to show with and without them. `* + * { margin-top: 1rem }` is still fine.
- **Your own styles excuse only what they do themselves.** With `button:disabled { opacity: .4 }` in `baseCss`, a page with `button { opacity: 0 }` passed.
- **The checks read the page as a browser nests it,** with what you draw in the slots: also lists and tables without end tags, or blocks in a `<p>`. A protected part in an `<svg>`, an `<rp>` or a second open `<details>` of a group is refused, because browsers never show it. `html-copied` refuses a page with so many open text tags that browsers would make it many times larger.
- **No protected slot where a behaviour puts something else,** such as in a typewriter, a countdown or a video facade (`protected-slot-replaced`).
- **No slot in an element that it ends** (`slot-misplaced`), such as one that draws a button and stands deeper in a `<button>`. What comes after it would fall out of the page.
- **Addresses in behaviours follow your rules for links and media:** the sound of `audio` and `tour`, the image of `hover-swap`, the video of `video-facade` and the address of `share`. They count in your limits, and are in `media`, `videos` and `links`. Any other behaviour value may not hold an address (`behaviour-value-address`).
- **Addresses are judged as a browser reads them.** `https:/x.nl`, `/\x.nl` and `ht<tab>tps://x.nl` all lead to x.nl, and passed as something else. Your own rules get the full address, and it is written in full. This holds for links, media, CSS, SVG paint and Markdown, where `checkMarkdownLinks()` now also finds reference links and links in HTML.
- **`image-set()` takes only addresses, types and gradients,** so no `var()`: that could load an image from anywhere.
- **CSS counters stay between -100 and 100** (`counter-value`) and draw digits or bullets, no letters, so a page can't draw an amount, a phone number or a word that is not in its text. `list-style: upper-alpha` still works.
- `mix-blend-mode` on the page's root is refused with `scoped-css`, because it changes what you draw inside it.
- An edit can't make a page longer than a million characters.

### Better

- **Fewer good pages are refused.** The check no longer guesses how high something is or where a block ends up. A layer over a protected part is only refused when that is certain: it is lifted above the part, and fills the box or the grid cell that they share. Everything else is for the browser.
- **Contrast in your slots.** What `resolveSlots` and `renderFallback` draw is measured too, such as a count inside a button. Only what the page's CSS makes worse is reported, not what your own styles already do.
- **Contrast in themes.** `[data-theme="dark"]` and `[data-theme="light"]` on the page's root are measured, also in a `:not()`. Pages can use them when `css.attributeSelectorNames` allows it.
- **Contrast with `color-scheme`.** Such a page was skipped. Now only the browser's own colours are left out, and with `light` those count too.
- **Contrast with `color-mix()`,** `lab()`, `lch()`, `hwb()` and `color()` is measured. It was skipped.
- **No contrast message over a `backdrop-filter` that changes colours,** such as white text on glass that `brightness(.2)` makes dark.
- **Each protected part is judged on what is behind that part.** White text on see-through white was refused in a dark block, when another part stood in a light one.
- The message says which CSS rule decided the colour, and which one lost from it.
- **`checkPage()`** in `pagebyagent/render` is the check that the design tools use, for apps that also save pages in another way. It takes the slots and styles you draw with.
- **`onePiece()`** in `pagebyagent/sanitize` makes one closed piece of HTML, for apps that join the `parts` of a page with their own elements. With protected parts they also need `markPart()` and `liftCss()`: see "When you update".
- **`renderInput` in the adapter** gives the shared CSS, theme and language that you draw pages with, so the check and the preview in the chat see the page that your visitors see.
- **All text for review.** `text` stopped at `html.maxText` without saying so. Now it is whole, with what a copy button copies and the numbers of a list. `searchText` is the first part of it, for search.
- **Your own behaviours** can say in `holds` which values are words or an address, and in `replaces` where they put something in the place of what the page wrote. The same checks then apply as for the built-in ones.
- **Pages made to be slow are not.** 300 KB of tags that never close took up to 50 seconds, and now a third of a second. Small pages with many variables, screen sizes or layers took up to a minute, and now a few seconds at most.
- The design guide writes your own prefix in the text about behaviours, and leaves out players for files that you don't take.
- `buildDesignGuide()` takes `checkPage: false`, for apps that only use `sanitizeHtml()` and `sanitizeCss()`. What those two don't find, such as text that can't be read, is then written as advice.

### Fixed

- **A page can't end the elements around it.** With an `<li>` in a `<div>` in an `<li>`, and other HTML that a browser nests in its own way, one end tag was left over. It closed the page's root or an element of your site, so what came after it moved or got lost, and the check looked at another page than your visitors got. The output of `sanitizeHtml()` and `renderPage()` is one closed piece now.
- In a shadow root, a page can no longer show the elements that hold the CSS. `:first-child { display: block }` drew their text, or laid one of them over the page.
- In a shadow root `body a { … }` and `html a { … }` weighed as much as a class, so `body a { color: inherit }` won from `.button { color: #fff }`. They weigh what they do on an ordinary page now. `body { … }` on its own still goes before your base styles.
- `links.resolve` is asked once for each link. On preview and publish it was asked twice about links to a place on the page, so a resolver that counts went wrong.
- The check on readable pages reads your `baseCss` and `themeVars` as the browser does, and not as if they were the page's CSS.
- `<` and `<=` in media and container queries work. They were written as an escape, so the rules inside never applied.
- `data-b-count-up` keeps the notation of the page: € 12,50 became € 1,250. Bold text and links in it stay too.
- An image address can't add rules of its own to the policy of `contentSecurityPolicy()`.
- `fieldsSchema` also checks fields that come from `edits`, a preview or an earlier version.
- Publishing works after more than 40 previews in a row. It was refused as if someone else had changed the page.
- All character names show as their character, such as `&Aring;` and `&scaron;`, and `&copy=` in an address stays as it is.
- Of two attributes with one name the first counts, as in a browser.
- On the site: a page or site that fails no longer stops the hourly run of the directory, and the checker reads large files in one go.

### Admin MCP Standard 0.2

- **Apps only take signed calls** (A9), and quote text from strangers in their questions (A10).
- **The yes is given outside the agent** (S3, S4), such as with a passkey. A code or an answer through the client no longer counts.
- New: the `approval` tool, no key over an open connection (S10), and telling the person what ran (S11). The calls are now contract 2.

### When you update

- `pagebyagent/admin` and `pagebyagent/admin/check` are gone: this package is only about pages. The [Admin MCP Standard](https://github.com/vinchtech/agentpage/blob/main/standard/admin.md) stays here, and `pagebyagent` 0.9.0 is the last version with that code.
- Pass the colours of what you draw in `baseCss`, or a page may get a message about a part that has its own background.
- **Protected parts have the attribute `data-ap-part`,** on the outermost elements that you draw, and the first rule in a page's CSS lifts them: `@layer ap-part { :where([data-ap-part]) { position: relative; z-index: 1 } }`. Pages that you store as HTML get it when they are drawn again. What to look at:
  - Your own CSS wins, also when it is in a layer. With `scoped-css` and your CSS before the page's, name this layer first: `@layer ap-part, theme, base, components, utilities;`.
  - What you place inside a part with `position: absolute` now goes by the part, such as a link that `::after` stretches over a whole card. Give the part `position: static` to keep it as it was.
  - A menu that opens from one part can end up under a later part. Give its part a higher `z-index`.
  - In pages that you already have, a sticky header or an open menu needs a `z-index` of 2 or more to stay in front of your part. With `scoped-css` that also goes for those of your own site.
  - Words that you draw without an element get a `<span>`. A `<dialog>` and an element with `popover` are left alone.
  - Does a script of yours replace that outermost element? Give the new one the attribute too.
- Pages with a `mix-blend-mode` or `backdrop-filter` around a protected part are looked at more closely, also `-webkit-backdrop-filter`, for older versions of Safari. An element with `isolation: isolate` around it keeps blending inside, as in the browser, but not a filter.
- The weight of `body a` also changes on live pages. A page that needed it to win from a class shows the class's colour now.
- If you translate the messages yourself: `contrast-unreadable` is new, and `contrast-low` has a `because`. Also new are `protected-slot-unseen`, `protected-slot-conditions`, `protected-slot-replaced`, `slot-misplaced`, `behaviour-value-address`, `counter-value` and `html-copied`. A bad `fill`, `stroke`, `clip-path` or `mask` in SVG gives `attr-invalid-value` instead of `attr-not-allowed`.
- **Live pages keep rendering.** Whether a protected part shows is only checked on preview and publish. What is left out of live pages at once: addresses in behaviours that your rules refuse, a behaviour that would replace a protected slot, `image-set()` with a `var()`, values with a CSS escape, and counters above 100 or in letters (`counter(x, upper-alpha)`). A protected slot in an `<svg>`, an `<rp>` or a second open `<details>` goes to its place above or below the page, and stays when it has none.
- Rules in a media query with `<` start to work on live pages.
- A page that was not one closed piece is written out as a browser nests it, so without a `<td>` or `<tr>` that is in no table. Other pages keep the HTML they had.
- **Do you join the `parts` of a page yourself?** Pass the result through `onePiece()`. Are there protected parts in it? Then also use `markPart()` and `liftCss()` from `pagebyagent/render`. The check counts on the lift, so without them a page can lay a block over your part and still pass. [How to do it](https://github.com/vinchtech/agentpage#drawing-pages-without-renderpage).
- Links and buttons that can't be read are no longer in `warnings` as `contrast-low`, but in `errors` as `contrast-unreadable`. Look for both.
- Pages that hide a part with `opacity: 0` and show it with an animation are refused when the animation is off for people who want less motion. Put the `opacity: 0` in the animation itself. A part that only shows from a certain width needs a second place for smaller screens. In a shadow root, a rule that hides one bare element next to another, such as `p + div { opacity: 0 }`, has to start with a class of the page.
- Do you save pages without the design tools? Call `checkPage()` there.
- Use `searchText` where you relied on `text` being short.
- `audio` and `video-facade` only work with a rule for those files (`media.audio`, `media.video`). Without it they are not in the guide or the list of behaviours either.
- `links.resolve` is also asked about the address of a share button.
- `fieldsSchema` has to accept what it returns, because stored fields go through it again.
- Two new dependencies on the server, `parse5` and `entities`. `entities` asks for Node 20.19 or newer. What an app loads grows by 80 to 90 KB compressed in all: `spec`, `sanitize` and `render` together go from about 140 to 225 KB, minified. Nothing changes in the browser.

## 0.9.0, 23 December 2026

### New

- **Vertical text:** `writing-mode` and `text-orientation` are allowed, for Japanese for example. The checks on protected parts and on width follow the direction of the text. `writing-mode` takes no `var()`, and long vertical text that would be cut off gives a warning.

### Stricter

- **Protected parts are checked as you draw them.** On preview and publish, the HTML from `resolveSlots` and `renderFallback` and the styles in `baseCss` now count. So a rule for ordinary elements, such as `a { visibility: hidden }`, `address { display: none }` or `a { color: #fff }` on a white page, is refused when it hides something in a protected slot. What your own styles keep out of sight or visible is left alone.
- `pointer-events: none` on or around the controls of a protected part is refused.
- The classes in `protectedClasses` may not be moved off the screen, or get the colour of what is behind them.
- The classes in `styleHooks` of a protected slot are protected too, with or without `protectedClasses`. A hook may be written with or without its dot.
- Hiding a protected part with `:first-child`, `:nth-child()`, `:is()`, `:not()`, `:link`, or with sizes and margins such as `block-size` and `margin-inline-start`, is found too.

Live pages keep rendering, but a rule that hides a class from `styleHooks` is taken out of them at once.

### Fixed

- `renderHead()` writes no `og:image` when there is no image. With `url` set it wrote an address that ends in `undefined`.

### When you update

- `renderPage()` now draws the slots and fallbacks before it checks the page, and not after.
- Pass the styles of your protected parts in `baseCss`, also with `scoped-css`. Then a part with a background of its own keeps the text colour that a page gives it.

## 0.8.0, 23 December 2026

### New

- **The Admin MCP Standard, 0.1 (draft)**, in [`standard/admin.md`](https://github.com/vinchtech/agentpage/blob/main/standard/admin.md): how the person who runs an app can run it through their agent. `pagebyagent/admin` helps you follow it and always asks the person before a risky action runs, and `pagebyagent/admin/check` checks a server. It stands apart from the page parts.
- **A skill for your users.** `buildDesignSkill()`, or `skill` in `createDesignMcpApp()`, writes an Agent Skill that tells someone's agent when to use your tools and how to make a good page with them.
- **Going back.** With `listVersions` and `getVersion` in the adapter, agents list earlier versions and bring one back through a preview.
- **Finding pages and images.** `listPages` and `listImages` in the adapter add two read-only tools.
- **Titles and shared links.** `head: true` in the spec lets the agent write the title, description, sharing image and language. `renderHead()` writes the tags.
- **`contentSecurityPolicy(page)`** writes a security header that allows what the page uses and forbids the rest.
- **Two people, one page.** Publishing a preview is refused when the live page changed after it was made, unless the agent sends `overwrite: true`.
- **Warnings about pages that are broken or hard to use:** text with too little contrast, tiny text, an outline that is taken away, parts wider than a phone, links to a place that isn't there, unclosed tags and skipped headings.
- **Newer CSS:** `@layer`, `@starting-style`, animations that follow the scroll, `text-box`, `corner-shape`, `interpolate-size` and more. `@property` stays refused, now with a message that says why.
- `renderPage()` also returns `media`, `links` and `videos`.
- A quick start that runs as it is, in the README and in `examples/`.

### Stricter

- A page that covers a protected part with something else is refused.
- So is an animation or slow transition that keeps a protected part out of sight, and a filter, mask, clip or text colour that makes it invisible.
- Links whose text names another site than the one they open are refused or give a warning. Characters that change the reading order are taken out.

Live pages keep rendering. These rules apply the next time a page is previewed or published.

### Fixed

- Every module loads on Cloudflare Workers and in browsers. Before, some needed Node.
- The carousel works with a keyboard and has larger buttons for touch. Its dots follow a swipe, and slides may be narrower than the carousel.
- `data-b-reveal="up"` (or down, left, right, fade, scale) now animates by itself, as the guide always said. Without a value it still only sets `data-revealed` for your own CSS.
- `data-b-scroll-progress="page"` follows the whole page. The guide now says what the version without a value measures.
- A page that is made again from full HTML keeps the title and description it had.
- When an edit doesn't match, the message says up to where it did.
- Changing only the fonts, the fields or the title of a live page no longer needs an edit of its HTML or CSS.

### When you update

- Store `meta.basedOn` with a preview and return it from `getPreview`. Without it, nobody is warned about newer work.
- If you use `head`, store `draft.head` with the rest of the draft.
- Types: `DesignToolNames` has `pages` and `images`, and `DraftSource` has `from_version`.
- If you translate the messages yourself, there are new codes. Dutch has them all.

## 0.7.0 and older

See [Releases](https://github.com/vinchtech/agentpage/releases).
