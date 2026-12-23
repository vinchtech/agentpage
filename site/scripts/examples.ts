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
  faces: Face[];
}
interface Face {
  family: string;
  file: string;
  weight: string;
}
// The second film's pages say themselves what they look like and which fonts they use (film/directory/pages/).
const list: [slug: string, name: string, alt?: string, ...fonts: string[]][] = [
  ["rosa", "Da Rosa"],
  ["swim", "Cold Water Club", "White letters on teal waves", "big-shoulders-display"],
  ["honey", "Honey from roof 14", "Black and yellow hexagons", "anton"],
  ["synth", "Repairs by Ines", "Three rows of synthesizer knobs", "unbounded"],
  ["garden", "Noon"],
  ["herring", "Haring Harry"],
  ["taco", "Taco Lunes"],
  ["chess", "Lose better", "A green chessboard next to dark letters on cream", "abril-fatface"],
  ["sushi", "Shizu"],
  ["steak", "Bull & Bone"],
  ["soup", "Just Soup"],
  ["ramen", "Midnight"],
  ["pancake", "Stapel"],
  ["thali", "Eight bowls"],
  ["gelato", "Lick fast"],
  ["nomenu", "No menu"],
];

const FAMILIES: Record<string, [family: string, ...faces: [file: string, weight: string][]]> = {
  anton: ["Anton", ["anton-latin-400-normal", "400"]],
  "big-shoulders-display": ["Big Shoulders Display", ["big-shoulders-display-latin-wght-normal", "100 900"]],
  unbounded: ["Unbounded", ["unbounded-latin-wght-normal", "200 900"]],
  "abril-fatface": ["Abril Fatface", ["abril-fatface-latin-400-normal", "400"]],
};

const first = FIRST as Record<string, { css: string; body: string }>;
const second = SECOND as Record<string, { css: string; body: string; alt: string; fonts: Face[] }>;
export const examples: Example[] = list.map(([slug, name, alt, ...fonts]) => {
  const page = second[slug];
  if (page) return { slug, name, alt: page.alt, faces: page.fonts };
  return { slug, name, alt: alt!, faces: fonts.flatMap((f) => { const [family, ...files] = FAMILIES[f]!; return files.map(([file, weight]) => ({ family, file, weight })); }) };
});
const FILL = ":host{display:block}.fill{height:100%;container-type:size}.ap-page{height:100%;box-sizing:border-box}";
// The parts this site puts in a page. Nobody can book at a made-up place, so they lead to the note that says so.
const PART = '.site-book,.site-report{text-decoration:none;display:inline-block}a:focus-visible{outline:3px solid;outline-offset:3px}';
// These pages turn or wave without end. That stops for visitors who asked for less movement.
const STILL = "@media (prefers-reduced-motion:reduce){*{animation:none!important}}";

const pictured = (code: string) => code.replace(/\bimg\/([a-z0-9-]+\.webp)/g, "/examples/img/$1");

export function examplePage({ slug, name, alt, faces }: Example): string {
  const page = second[slug] ?? first[slug];
  if (!page) throw new Error(`There is no example called ${slug}.`);
  const css = `${second[slug] ? SECOND_SITE : BASE + FILL}${pictured(page.css)}${PART}${STILL}`;
  const body = pictured(page.body)
    .replaceAll("https://rosa.example/book", "#made-up")
    .replace(/<button class="site-(book|report)" type="button">([^<]*)<\/button>/g, '<a class="site-$1" href="#made-up">$2</a>');
  if (body.includes("<button") || /https?:/.test(body.replaceAll("http://www.w3.org", ""))) throw new Error(`The example ${slug} has a part or a link that leads nowhere.`);
  const fonts = faces.map((f) => `@font-face{font-family:"${f.family}";src:url(/fonts/${f.file}.woff2);font-weight:${f.weight};font-display:swap}`).join("");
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
<style>${raw(fonts)}html,body{height:100%;margin:0}body{display:flex;flex-direction:column;background:#c6c6c6;color:#000;font:16px/1.4 Arial,Helvetica,sans-serif}nav{display:flex;flex-wrap:wrap;gap:0 24px;align-items:center;justify-content:space-between;padding:6px 20px;border-bottom:1px solid #000}nav a{color:inherit;font-weight:700;padding:8px 0;text-underline-offset:3px}nav:target{background:#000;color:#fff}:focus-visible{outline:4px solid;outline-offset:-4px}@media(prefers-color-scheme:dark){nav{background:#2a2a2a;color:#dedede;border-color:#dedede}nav:target{background:#dedede;color:#000}}main{flex:1;min-height:420px;position:relative}main>div{position:absolute;inset:0}</style>
</head>
<body>
<nav id="made-up" aria-label="About this example"><span>This place is made up. The page is real.</span><a href="/examples">All examples</a></nav>
<main><div><template shadowrootmode="open"><style>${raw(css)}</style><div class="fill"><div class="ap-page" lang="en">${raw(body)}</div></div></template></div></main>
</body>
</html>
`.value
  );
}
export const fontFiles = [...new Set(examples.flatMap((e) => e.faces.map((f) => `${f.file}.woff2`)))];
/** The pictures in these pages, from film/directory/img/. */
export const pictureFiles = [...new Set(JSON.stringify(examples.map((e) => second[e.slug])).match(/(?<=\bimg\/)[a-z0-9-]+\.webp/g))];
