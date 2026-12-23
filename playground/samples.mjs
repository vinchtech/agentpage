// Made-up content for the playground: starter pages, and one small sample per behaviour.
// `{media}` stands for the host's media address, filled in when a sample is used.

export const STARTER_PAGES = {
  workshop: {
    title: "Pottery workshop",
    head: { title: "Pottery workshop: make your own bowl", description: "Shape, glaze and fire your own bowl in a small group. No experience needed.", image: "media:clay", imageAlt: "Clay on a wheel", lang: "en" },
    fonts: ["Fraunces", "Inter Tight"],
    html: `<header class="hero">
  <p class="kicker">Open every Saturday</p>
  <h1>Make a bowl you will use for years</h1>
  <p class="lead">Small groups, one wheel each, and a kiln that runs every week.</p>
  <a class="button" href="#dates">See the dates</a>
</header>
<section class="photos" data-b-carousel="loop">
  <img src="media:clay" alt="Clay on a wheel" width="1200" height="600">
  <img src="media:glaze" alt="Bowls being glazed" width="1200" height="600">
  <img src="media:kiln" alt="Shelves next to the kiln" width="1200" height="600">
</section>
<section id="dates">
  <h2><ap-icon name="lucide:calendar"></ap-icon> Next dates</h2>
  <host-updates>
    <article class="card">
      <h3><host-item-title></host-item-title></h3>
      <p><host-item-date></host-item-date></p>
      <a href="{url}">Read more</a>
    </article>
  </host-updates>
</section>
<section data-b-accordion>
  <h2>Good to know</h2>
  <details><summary>Do I need experience?</summary><p>No. Most people start here.</p></details>
  <details><summary>What should I wear?</summary><p>Clothes that may get dirty.</p></details>
</section>
<host-contact></host-contact>`,
    css: `:host { --clay: #9a3f1d; }
.ap-page { font-family: "Inter Tight", sans-serif; line-height: 1.6; color: #2b211c; background: #faf5ef; padding: clamp(1rem, 4vw, 3rem); }
h1, h2, h3 { font-family: Fraunces, serif; line-height: 1.1; }
h1 { font-size: clamp(2.2rem, 7vw, 4.5rem); max-width: 14ch; margin: 0 0 1rem; }
section { margin-top: 3rem; }
.kicker { color: var(--clay); font-weight: 600; }
.lead { font-size: 1.2rem; max-width: 45ch; }
.button { display: inline-block; background: var(--clay); color: #fff; padding: .8rem 1.4rem; border-radius: 999px; text-decoration: none; }
.photos img { display: block; width: 100%; height: auto; border-radius: 1rem; }
.host-updates { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); }
.card { background: #fff; border-radius: 1rem; padding: 1.25rem; }
.card h3 { margin: 0; }
details { border-top: 1px solid #d9c9bc; padding: 1rem 0; }
summary { cursor: pointer; font-weight: 600; }`,
  },
  "walking-club": {
    title: "Walking club",
    head: { title: "Walking club", description: "Walks through the hills, for anyone who likes company on the way.", image: "media:hills", imageAlt: "Hills", lang: "en" },
    fonts: [],
    html: `<h1>Sunday walks</h1>
<p>We meet at nine, walk about <strong data-b-count-up>12 km</strong>, and end with coffee.</p>
<div data-b-tabs>
  <div><button type="button" data-b-tab>Easy</button><button type="button" data-b-tab>Long</button></div>
  <div data-b-tab-panel><p>Flat paths, two hours, dogs welcome.</p></div>
  <div data-b-tab-panel><p>Hills, four hours, bring lunch.</p></div>
</div>
<img src="media:hills" alt="Hills in the morning" width="1200" height="600">
<host-contact></host-contact>`,
    css: `.ap-page { font-family: system-ui, sans-serif; line-height: 1.6; color: #10231a; background: #eef5ef; padding: 2rem; }
h1 { font-size: clamp(2rem, 6vw, 3.5rem); margin: 0 0 1rem; }
img { display: block; width: 100%; height: auto; margin: 2rem 0; border-radius: .5rem; }`,
  },
};

/** Refused on purpose, to see how errors look. */
export const BROKEN_DRAFT = {
  html: `<h1>Not allowed</h1>
<script>alert(1)</script>
<a href="javascript:alert(1)">Click</a>
<form><input name="password"></form>`,
  css: `h1 { position: fixed; }
.host-contact { display: none; }`,
};

const card = "border:1px solid #bbb;border-radius:.5rem;padding:1rem;";

/** behaviour name -> { html, css?, tip? } */
export const BEHAVIOUR_SAMPLES = {
  // core
  tabs: {
    html: `<div data-b-tabs><div><button type="button" data-b-tab>One</button><button type="button" data-b-tab>Two</button></div><p data-b-tab-panel>First panel</p><p data-b-tab-panel>Second panel</p></div>`,
    tip: "Click a tab, or use the arrow keys.",
  },
  accordion: {
    html: `<div data-b-accordion><details open><summary>First</summary><p>Opening another one closes this.</p></details><details><summary>Second</summary><p>Only one stays open.</p></details></div>`,
  },
  expand: {
    html: `<p data-b-expand="lines: 2" data-b-label-off="Read more" data-b-label-on="Read less">This text is longer than two lines, so it starts folded. The button below it opens the rest. It keeps going for a while, because a short text would fit and there would be nothing to fold away. That is all there is to it.</p>`,
  },
  switch: {
    html: `<div data-b-switch="default: month"><button type="button" data-b-switch-to="month"><span>Monthly</span></button> <button type="button" data-b-switch-to="year"><span>Yearly</span></button><p data-b-when="month">10 a month</p><p data-b-when="year">100 a year</p></div>`,
  },
  drawer: {
    html: `<div data-b-drawer><button type="button" data-b-drawer-trigger>Open the drawer</button><div role="dialog" aria-label="Drawer" hidden><p>Inside the drawer.</p><button type="button" data-b-drawer-close>Close</button></div></div>`,
    tip: "Escape closes it too.",
  },
  filter: {
    html: `<div data-b-filter><button type="button" data-b-filter-by="all">All</button> <button type="button" data-b-filter-by="red">Red</button> <button type="button" data-b-filter-by="blue">Blue</button><p><span data-b-filter-count></span> shown</p><ul><li data-b-tags="red">Apple</li><li data-b-tags="blue">Plum</li><li data-b-tags="red, blue">Marble</li></ul></div>`,
  },
  sort: {
    html: `<table data-b-sort><thead><tr><th>Name</th><th>Price</th></tr></thead><tbody><tr><td>Vase</td><td>40</td></tr><tr><td>Bowl</td><td>9</td></tr><tr><td>Mug</td><td>15</td></tr></tbody></table>`,
    css: `th,td{text-align:left;padding:.3rem 1rem .3rem 0}`,
    tip: "Click a column header.",
  },
  copy: {
    html: `<p><code>npm install example</code> <button type="button" data-b-copy data-b-copy-text="npm install example">Copy</button></p>`,
    css: `[data-copied]::after{content:"";display:inline-block;width:.5rem;height:.5rem;margin-left:.4rem;border-radius:50%;background:green}`,
    tip: "A green dot shows it was copied.",
  },
  share: {
    html: `<button type="button" data-b-share data-b-share-title="Example" data-b-share-text="Have a look">Share</button>`,
    css: `[data-copied]{outline:2px solid green}`,
    tip: "Opens the share sheet, or copies the link.",
  },
  theme: {
    html: `<div class="box" data-b-theme><button type="button" data-b-theme-toggle>Light or dark</button></div>`,
    css: `.box{${card}background:#fff;color:#111}.box[data-theme-active="dark"]{background:#111;color:#fff}`,
  },
  estimate: {
    html: `<div data-b-estimate="currency: €"><button type="button" data-b-option="250">Design</button> <button type="button" data-b-option="400">Build</button><p>Total: <strong data-b-total>0</strong></p></div>`,
    css: `[aria-pressed="true"]{outline:2px solid currentColor}`,
  },
  // media
  carousel: {
    html: `<div data-b-carousel="loop"><img src="media:clay" alt="Clay" width="600" height="300"><img src="media:glaze" alt="Glaze" width="600" height="300"><img src="media:kiln" alt="Kiln" width="600" height="300"></div>`,
    css: `img{width:100%;height:auto}`,
  },
  lightbox: {
    html: `<div data-b-lightbox><img src="media:clay" alt="Clay" data-b-caption="Clay on the wheel" width="160" height="80"> <img src="media:kiln" alt="Kiln" width="160" height="80"></div>`,
    css: `img{width:9rem;height:auto}`,
    tip: "Click an image; arrow keys move between them.",
  },
  zoom: {
    html: `<div class="frame"><img data-b-zoom src="media:hills" alt="Hills" width="600" height="300"></div>`,
    css: `.frame{overflow:hidden}img{display:block;width:100%;height:auto}`,
  },
  "before-after": {
    html: `<div data-b-before-after><img src="media:after" alt="After" width="600" height="300"><img src="media:before" alt="Before" width="600" height="300"></div>`,
    css: `img{width:100%;height:auto}`,
    tip: "Drag the slider.",
  },
  "hover-swap": {
    html: `<div data-b-hover-swap="{media}/after.svg"><img src="media:before" alt="Changes when you point at it" width="600" height="300"></div>`,
    css: `img{display:block;width:100%;height:auto}`,
    tip: "Point at the image.",
  },
  "video-facade": {
    html: `<div class="v" data-b-video-facade="https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ" title="Big Buck Bunny"><img src="media:hills" alt="" width="600" height="300"></div>`,
    css: `.v img{display:block;width:100%;height:auto}.v iframe{width:100%;aspect-ratio:16/9;border:0}`,
    tip: "Nothing loads from YouTube until you press the button.",
  },
  hotspots: {
    html: `<div data-b-hotspots><img src="media:hills" alt="Hills" width="600" height="300"><button type="button" class="p1" data-b-pin data-b-spot="The highest hill">1</button><button type="button" class="p2" data-b-pin data-b-spot="The village">2</button><p data-b-spot-out>Choose a number.</p></div>`,
    css: `img{display:block;width:100%;height:auto}.p1{left:30%;top:25%}.p2{left:65%;top:45%}`,
  },
  audio: {
    html: `<div data-b-audio="{media}/tone.wav" data-b-track-title="A short tone">A short tone </div>`,
  },
  // motion
  reveal: {
    html: `<p data-b-reveal="up">This came up by itself.</p><p class="r" data-b-reveal>This faded in with the page's own CSS.</p>`,
    css: `.r{opacity:0;translate:0 1rem;transition:opacity .8s,translate .8s}.r[data-revealed]{opacity:1;translate:0 0}`,
  },
  "count-up": { html: `<p class="n" data-b-count-up>1,250+</p>`, css: `.n{font-size:2.5rem;margin:0}` },
  marquee: {
    html: `<div data-b-marquee="ms: 12000"><span>Clay</span><span>Glaze</span><span>Kiln</span><span>Wheel</span><span>Workshop</span></div>`,
    css: `span{padding:0 1.5rem;font-size:1.4rem}`,
    tip: "Stops while you point at it.",
  },
  parallax: {
    html: `<div class="p" data-b-parallax="0.3"><span data-b-depth-layer>Far</span><span data-b-depth-layer>Middle</span><span data-b-depth-layer>Near</span></div>`,
    css: `.p{display:flex;gap:2rem;height:5rem;align-items:center;overflow:hidden}`,
    tip: "Scroll the page.",
  },
  "scroll-progress": {
    html: `<div class="s" data-b-scroll-progress><div class="bar"></div></div>`,
    css: `.s{border:1px solid #999}.bar{height:1rem;background:currentColor;transform-origin:left;transform:scaleX(var(--scroll-p))}`,
    tip: "Scroll the page. With data-b-scroll-progress=\"page\" it follows the whole page.",
  },
  typewriter: { html: `<p class="t" data-b-typewriter="Hello there!|This types itself|Then starts again"></p>`, css: `.t{font-family:monospace;min-height:1.6em}` },
  tilt: { html: `<div class="c" data-b-tilt>Move your pointer over this card</div>`, css: `.c{${card}padding:2rem;transition:transform .1s}` },
  spotlight: {
    html: `<div class="g" data-b-spotlight>Move your pointer here</div>`,
    css: `.g{padding:2rem;color:#fff;background:radial-gradient(8rem circle at var(--mx,50%) var(--my,50%),#777,#111)}`,
  },
  countdown: { html: `<p class="d" data-b-countdown="2035-01-01T00:00:00Z">1 January 2035</p>`, css: `.d{font-size:1.5rem;font-variant-numeric:tabular-nums}` },
  // showcase
  tour: {
    html: `<div data-b-tour><p data-b-scene>Scene one: the clay arrives.</p><p data-b-scene>Scene two: it goes on the wheel.</p><p data-b-scene>Scene three: into the kiln.</p></div>`,
  },
  sprite: {
    html: `<div data-b-sprite="8"><img src="media:sprite" data-b-cols="4" alt="An arrow turning round" width="120" height="120"></div>`,
    css: `img{display:block;width:120px;height:120px;object-fit:none}`,
    tip: "Drag to turn the arrow.",
  },
  pan: {
    html: `<div data-b-pan><img src="media:panorama" alt="A wide view" width="600" height="200"></div>`,
    css: `img{display:block;width:100%;height:10rem;object-fit:cover}`,
  },
  gaze: {
    html: `<div class="eyes" data-b-gaze="10"><span class="eye"><span class="pupil" data-b-pupil></span></span><span class="eye"><span class="pupil" data-b-pupil></span></span></div>`,
    css: `.eyes{display:flex;gap:1rem}.eye{display:grid;place-items:center;width:4rem;height:4rem;border:2px solid #111;border-radius:50%;background:#fff}.pupil{width:1.4rem;height:1.4rem;border-radius:50%;background:#111}`,
    tip: "The eyes follow your pointer.",
  },
  dialogue: {
    html: `<div data-b-dialogue><p data-b-said>Ask me something.</p><button type="button" data-b-answer="Every Saturday at ten.">When are you open?</button> <button type="button" data-b-answer="Next to the station.">Where are you?</button></div>`,
  },
  keys: {
    html: `<p data-b-keys><kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> <kbd>Space</kbd></p>`,
    css: `kbd{border:1px solid #999;border-radius:.3rem;padding:.3rem .7rem}`,
    tip: "Press these keys.",
  },
  weather: { html: `<div class="w" data-b-weather="snow">Snow</div>`, css: `.w{height:8rem;overflow:hidden;background:#223;color:#fff;padding:1rem}` },
};
