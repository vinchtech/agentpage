# Your own parts
<!-- Put your own contact form, price or booking button in a page an agent designed, and make sure visitors always see it. -->

The agent writes the page, but some things have to come from you: a form that works, a price that is right, a button to report the page. The agent gives such a part a place. You draw it.

## Name the part

```js
slots: {
  book: {
    protected: true,
    cardinality: { min: 1, max: 1 },
    description: "The booking button. Opens your calendar.",
    styleHooks: [".book"],
  },
  reviews: {
    description: "The three newest reviews.",
  },
}
```

| Field | What it does |
| --- | --- |
| `description` | Tells the agent what it is, so it finds a good place for it. |
| `cardinality` | How often it must and may be there. |
| `protected` | The page can’t hide it, shrink it, cover it or turn it off. |
| `styleHooks` | Classes in your HTML that the agent may give a style. |

## The agent places it

```html
<section class="come">
  <h2>Eleven tables. Be quick.</h2>
  <ap-slot name="book"></ap-slot>
</section>
```

## You draw it

Your function gets all the parts on the page at once, so one question to your database is enough:

```js
resolveSlots: (parts) =>
  new Map(parts.map((part) => [part, drawPart(part.name)])),
```

What you return goes in the page as it is, so escape names and other text from people yourself.

## What “protected” stops

A page is refused when it leaves the part out, or hides it: with `display: none`, see-through, tiny, in the colour of its background, under a large layer, or in a closed fold. The [seven test pages for H16](/standard/0.1/H16) show the usual tricks.

That goes for every screen and every state that the page’s CSS asks about: on a phone, in dark mode, after an animation, and while a visitor points at the part. Where only a browser can tell, the agent gets a warning that names the rule.

Your part also stands above what is around it, so a block that the page moves ends up behind it.

The check reads the code and doesn’t draw the page, so it doesn’t know how large anything is. A wide picture that the page puts in front can still end up on your part. [Connect a browser](https://github.com/vinchtech/agentpage#a-last-look-in-a-real-browser), and that looks at every page with such a part before it goes live: on a phone and on a desktop, visitors have to see it and be able to press it. [What each of the two can’t see](/standard/0.1/pagebyagent) is in the report.
