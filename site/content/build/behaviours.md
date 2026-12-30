# Movement and media
<!-- 35 ready-made behaviours, video, and 3D scenes: how a page without the agent’s own scripts can still move. -->

An agent can’t write scripts. It can use behaviours: small pieces of code that you ship, and that the page switches on by name.

```html
<div data-b-carousel>
  <img data-b-slide src="/uploads/oven.jpg" alt="The wood oven">
  <img data-b-slide src="/uploads/table.jpg" alt="Table four, by the window">
</div>
```

## The 35 that come with it

They come in four bundles. A visitor only loads the bundles the page uses.

| Bundle | Behaviours |
| --- | --- |
| `core` | tabs, accordion, expand, switch, drawer, filter, sort, copy, share, theme, estimate |
| `media` | carousel, lightbox, zoom, before-after, hover-swap, video-facade, hotspots, audio |
| `motion` | reveal, count-up, marquee, parallax, scroll-progress, typewriter, tilt, spotlight, countdown |
| `showcase` | tour, sprite, pan, gaze, dialogue, keys, weather |

Turn on what fits your site with `enabledBundles`, or name them one by one with `enabledBehaviours`. Copy the files into your site when you build it:

```bash
npx pagebyagent copy-assets --out=public
```

Text and links are always in the page itself. When the scripts don’t load, visitors can still read everything.

## Movement in CSS

Agents can write their own animations in CSS. When a visitor asked for less movement, the page has to stop them. The guide says so.

## Your own behaviour

Name it in your page rules with `customBehaviours`, and add the code in the browser with `registerBehaviour()` from `pagebyagent/behaviours`. The agent then reads about it in the guide.

Does it have a short text of its own, such as a caption or a message? Name that attribute in `labelAttrs`, so it is part of the text you review. `maxLabel` says how many characters fit. A longer one is refused, and the agent hears why.

Name what its value may say in `options`. The guide lists them, as it does for the behaviours that come with it:

```js
customBehaviours: [
  {
    name: "glow",
    description: "A soft light that moves around the element.",
    options: { "speed:": "seconds for one round", soft: "a softer edge" },
  },
],
```

Does an agent write an option that doesn’t exist? Then it gets a warning with the closest name, so nothing is left out in silence.

## Video

YouTube and Vimeo work when you turn them on. The site takes the number of the video and builds the player itself, so a lookalike address never gets in.

A clip of your own never starts by itself. The agent gives it `controls`, or puts it in a behaviour that plays it, and gets a warning when it does neither. Does your site play clips while they are in view? Set `media.video.attributes` to `"silent-loop"`. Every `<video>` then gets `muted loop playsinline`, and the guide says so.

## 3D scenes

With `scenes: true`, an agent can write real three.js code. That code runs in a closed frame: it can’t read your page, use the network or go to another address.

Know this before you turn it on: a scene can draw anything, also words and a fake button. A review of the text won’t see that. The [readme](https://github.com/vinchtech/agentpage#3d-scenes) says how to set it up and what else to think of.
