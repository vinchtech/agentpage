// The made-up places from the films, as real agent pages: their HTML and CSS went through pagebyagent (film/pages.mjs and
// film/directory/pages.mjs), and here they get their own address.

import { BASE, PAGES as FIRST } from "../../film/pages.js";
import { PAGES as SECOND, SITE as SECOND_SITE } from "../../film/directory/pages.js";
import { html, raw } from "../src/html.ts";

interface Example {
  slug: string;
  name: string;
  /** What it shows, for people who can't see the picture. */
  alt: string;
  fonts: string[];
}
const list: [slug: string, name: string, alt: string, ...fonts: string[]][] = [
  ["rosa", "Da Rosa", "Big cream letters on red, above half a pizza", "anton", "space-mono"],
  ["swim", "Cold Water Club", "White letters on teal waves", "big-shoulders-display"],
  ["honey", "Honey from roof 14", "Black and yellow hexagons", "anton"],
  ["synth", "Repairs by Ines", "Three rows of synthesizer knobs", "unbounded"],
  ["garden", "Picked at noon", "Green leaves around a yellow circle", "fraunces"],
  ["herring", "Haring Harry", "A pale fish on blue stripes", "big-shoulders-display"],
  ["taco", "Taco Lunes", "Teal, yellow and pink zigzags", "bungee"],
  ["chess", "Lose better", "A green chessboard next to dark letters on cream", "abril-fatface"],
  ["sushi", "Shizu", "One piece of salmon sushi on pale green", "shippori-mincho"],
  ["steak", "Bull & Bone", "Huge white letters in front of flames", "rubik-mono-one"],
  ["soup", "Just Soup", "A bowl of orange soup, seen from above, on green", "fraunces"],
  ["ramen", "Midnight", "Pink neon letters over purple noodles", "monoton", "unbounded"],
  ["pancake", "Stapel", "A stack of pancakes on pink", "pacifico"],
  ["thali", "Eight bowls", "Eight small bowls in a circle on dark red", "abril-fatface"],
  ["gelato", "Lick fast", "Coloured circles on purple", "unbounded"],
  ["nomenu", "No menu", "Black letters on white, and nothing else", "anton"],
];
export const examples: Example[] = list.map(([slug, name, alt, ...fonts]) => ({ slug, name, alt, fonts }));

const FAMILIES: Record<string, [family: string, ...faces: [file: string, weight: string][]]> = {
  anton: ["Anton", ["anton-latin-400-normal", "400"]],
  "space-mono": ["Space Mono", ["space-mono-latin-700-normal", "700"]],
  "big-shoulders-display": ["Big Shoulders Display", ["big-shoulders-display-latin-wght-normal", "100 900"]],
  unbounded: ["Unbounded", ["unbounded-latin-wght-normal", "200 900"]],
  fraunces: ["Fraunces", ["fraunces-latin-soft-normal", "100 900"]],
  bungee: ["Bungee", ["bungee-latin-400-normal", "400"]],
  "abril-fatface": ["Abril Fatface", ["abril-fatface-latin-400-normal", "400"]],
  "shippori-mincho": ["Shippori Mincho", ["shippori-mincho-latin-400-normal", "400"], ["shippori-mincho-latin-800-normal", "800"]],
  "rubik-mono-one": ["Rubik Mono One", ["rubik-mono-one-latin-400-normal", "400"]],
  monoton: ["Monoton", ["monoton-latin-400-normal", "400"]],
  pacifico: ["Pacifico", ["pacifico-latin-400-normal", "400"]],
};

const first = FIRST as Record<string, { css: string; body: string }>;
const second = SECOND as Record<string, { css: string; body: string }>;
const FILL = ":host{display:block}.fill{height:100%;container-type:size}.ap-page{height:100%;box-sizing:border-box}";
// The parts this site puts in a page. Nobody can book at a made-up place, so they lead to the note that says so.
const PART = '.site-book,.site-report{text-decoration:none;display:inline-block}a:focus-visible{outline:3px solid;outline-offset:3px}';
// These pages turn or wave without end. That stops for visitors who asked for less movement.
const STILL = "@media (prefers-reduced-motion:reduce){*{animation:none!important}}";

export function examplePage({ slug, name, alt, fonts }: Example): string {
  const page = first[slug] ?? second[slug];
  if (!page) throw new Error(`There is no example called ${slug}.`);
  const css = `${first[slug] ? BASE + FILL : SECOND_SITE}${page.css.replace("#00b8a0", "#00917d")}${PART}${STILL}`;
  // The film's teal is too light under white letters for P2 of the standard, so this one is darker.
  if (slug === "taco" && !page.css.includes("#00b8a0")) throw new Error("The teal of Taco Lunes changed.");
  const body = page.body
    .replaceAll("https://rosa.example/book", "#made-up")
    .replace(/<button class="site-(book|report)" type="button">([^<]*)<\/button>/g, '<a class="site-$1" href="#made-up">$2</a>');
  if (body.includes("<button") || /https?:/.test(body.replaceAll("http://www.w3.org", ""))) throw new Error(`The example ${slug} has a part or a link that leads nowhere.`);
  const faces = fonts.flatMap((f) => FAMILIES[f]!.slice(1).map((face) => `@font-face{font-family:"${FAMILIES[f]![0]}";src:url(/fonts/${face[0]}.woff2);font-weight:${face[1]};font-display:swap}`)).join("");
  return (
    "<!doctype html>\n" +
    html`<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${name}, an example of an agent page</title>
<meta name="description" content="A made-up place with a real agent page. ${alt}.">
<meta name="agent-page" content="0.1">
<meta name="robots" content="noindex">
<meta property="og:image" content="https://madebyagent.page/examples/${slug}.jpg">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<style>${raw(faces)}html,body{height:100%;margin:0}body{display:flex;flex-direction:column;background:#c6c6c6;color:#000;font:16px/1.4 Arial,Helvetica,sans-serif}nav{display:flex;flex-wrap:wrap;gap:0 24px;align-items:center;justify-content:space-between;padding:6px 20px;border-bottom:1px solid #000}nav a{color:inherit;font-weight:700;padding:8px 0;text-underline-offset:3px}nav:target{background:#000;color:#fff}:focus-visible{outline:4px solid;outline-offset:-4px}@media(prefers-color-scheme:dark){nav{background:#2a2a2a;color:#dedede;border-color:#dedede}nav:target{background:#dedede;color:#000}}main{flex:1;min-height:420px;position:relative}main>div{position:absolute;inset:0}</style>
</head>
<body>
<nav id="made-up" aria-label="About this example"><span>This place is made up. The page is real.</span><a href="/examples">All examples</a></nav>
<main><div><template shadowrootmode="open"><style>${raw(css)}</style><div class="fill"><div class="ap-page" lang="en">${raw(body)}</div></div></template></div></main>
</body>
</html>
`.value
  );
}
export const fontFiles = [...new Set(examples.flatMap((e) => e.fonts.flatMap((f) => FAMILIES[f]!.slice(1).map((face) => `${face[0]}.woff2`))))];
