# Changelog

Versions before 1.0 may change things you rely on. Those are under "When you update". Older versions are under [Releases](https://github.com/vinchtech/agentpage/releases).

## Unreleased

### Stricter

- **A link or button that cannot be read is refused:** `contrast-unreadable`, for text with a contrast below 2 with its background. Until now it only gave a warning. Where a screen size changes the colours it still does.
- **A protected part cannot be hidden with a mixed colour or a blend mode.** `color: color-mix(in srgb, #fff 99%, #111)` on a white page is refused like `#fff`, and so are `lab()`, `lch()`, `hwb()`, `color()` and `light-dark()` when they give the colour of the background. `mix-blend-mode` on or around the part is refused when it makes the text disappear, such as `lighten` with dark text on white.
- **Nor with a `backdrop-filter`.** It is refused when it leaves the text of a protected part unreadable, such as `brightness(0)` behind dark text, and so is a layer over the part that blurs or darkens it away. A blur behind readable text is fine. A thin see-through background no longer hides that the text has the colour of what is under it.

### Better

- **Contrast in your slots.** What `resolveSlots` and `renderFallback` draw is measured too, such as a count inside a button. Only what the page's CSS makes worse is reported, not what your own styles already do.
- **Contrast in themes.** `[data-theme="dark"]` and `[data-theme="light"]` on the page's root are measured, also in a `:not()`. Pages can use them when `css.attributeSelectorNames` allows it.
- **Contrast with `color-scheme`.** Such a page was skipped. Now only the browser's own colours are left out, and with `light` those count too.
- **Contrast with `color-mix()`,** `lab()`, `lch()`, `hwb()` and `color()` is measured. It was skipped.
- **No contrast message over a `backdrop-filter` that changes colours,** such as white text on glass that `brightness(.2)` makes dark.
- The message says which CSS rule decided the colour, and which one lost from it.

### Fixed

- In a shadow root `body a { … }` and `html a { … }` weighed as much as a class, so `body a { color: inherit }` won from `.button { color: #fff }`. They weigh what they do on an ordinary page now. `body { … }` on its own still goes before your base styles.
- `links.resolve` is asked once for each link. On preview and publish it was asked twice about links to a place on the page, so a resolver that counts went wrong.
- The check on readable pages reads your `baseCss` and `themeVars` as the browser does, and not as if they were the page's CSS.

### Admin MCP Standard 0.2

- **Apps only take signed calls** (A9), and quote text from strangers in their questions (A10).
- **The yes is given outside the agent** (S3, S4), such as with a passkey. A code or an answer through the client no longer counts.
- New: the `approval` tool, no key over an open connection (S10), and telling the person what ran (S11). The calls are now contract 2.

### When you update

- `pagebyagent/admin` and `pagebyagent/admin/check` are gone: this package is only about pages. The [Admin MCP Standard](https://github.com/vinchtech/agentpage/blob/main/standard/admin.md) stays here, and `pagebyagent` 0.9.0 is the last version with that code.
- Pass the colours of what you draw in `baseCss`, or a page may get a message about a part that has its own background.
- Pages with a `mix-blend-mode` or `backdrop-filter` around a protected part are looked at more closely, also `-webkit-backdrop-filter`, for older versions of Safari. An element with `isolation: isolate` around it keeps blending inside, as in the browser, but not a filter.
- The weight of `body a` also changes on live pages. A page that needed it to win from a class shows the class's colour now.
- If you translate the messages yourself: `contrast-unreadable` is new, and `contrast-low` has a `because`.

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
