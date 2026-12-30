# Page rules
<!-- Every choice in definePageSpec: your own parts, links, images, video, fonts, icons, styling and limits. -->

`definePageSpec()` says what a page may contain. The guide for agents, the check and the drawing of the page all come from it. What you leave out is not allowed.

## Where the page lives

`isolation` says how the page is kept apart from the rest of your site.

| Value | Use it when |
| --- | --- |
| `shadow-dom` | You want the page fully apart. Your styles don’t reach it, and its styles don’t reach you. Best for most sites. |
| `scoped-css` | Your own styles must also work inside the page. Every selector is rewritten so it only counts there, and a box cuts off what sticks out. |

## What goes in it

| Option | What it decides |
| --- | --- |
| `slots` | Your own parts, such as a contact button or a price. See [Your own parts](/build/parts). |
| `links` | Which links are fine. `https-and-anchors` takes any https address, `allowlist` only the sites you name. Not more than 10 external links, unless you change `maxExternal`. |
| `media` | Images, audio and video. You check each address and say yes or no. |
| `fonts` | Which font families a page may use. |
| `icons` | Which icon sets, and whether an icon exists. |
| `scenes` | 3D scenes with three.js. Off until you turn it on. |
| `head` | With `true`, the agent also writes the title, the description and the image for shared links. |

## Images

There is no list of safe image sites. Your own function looks at each address:

```js
media: {
  images: {
    max: 20,
    validateSrc: (src) =>
      src.startsWith("/uploads/")
        ? { ok: true, resolvedSrc: src }
        : { ok: false, reason: "Use an image that was uploaded here." },
  },
  video: { embeds: { youtube: true, vimeo: true } },
}
```

The third argument says what the page uses the file for: `img`, `source`, `player`, `poster`, `css`, `behaviour`, `scene` or `head`. With that, one rule can give each place the right size:

```js
validateSrc: (src, context, { use }) => ({
  ok: true,
  resolvedSrc: `${src}?width=${use === "source" ? 1600 : 960}`,
}),
```

You can also return a `srcset` with more sizes, for an `<img>` or a `<source>`.

The agent reads your reason and fixes the page with it, so write it as an instruction.

## Styling

`css` decides what the page’s own styling may do. The check on [your own parts](/build/parts) follows it on every screen and in every state that the CSS asks about.

| Option | What it does |
| --- | --- |
| `allowInlineStyles` | `style` attributes in the HTML, checked by the same rules as the CSS. |
| `allowImportant` | Keeps `!important`, for `shadow-dom` only. Without it, it is taken out and the agent gets a warning. A page that hides, covers or fades one of your parts with it is refused. |
| `allowHas` | The selector `:has()`. |
| `contentStrings` | Text drawn by CSS. That text is not in what your review reads. |

## Limits

Every page has limits, also when you set none. These are the ones people ask about, as they are until you set your own:

| What | Unless you change it |
| --- | --- |
| HTML | 100,000 bytes (`html.maxBytes`) |
| CSS | 60,000 bytes (`css.maxBytes`) |
| External links | 10 (`links.maxExternal`) |

You can also limit the number of elements, how deep they nest, and the length of the text. The guide tells the agent every limit you set.

## When you change the rules

Pages that are live keep working. A page is checked by the new rules the next time somebody previews or publishes it.

<!-- .buttons -->
[Tools for agents](/build/tools "button first") [What the standard asks](/standard/0.1/host "button")
