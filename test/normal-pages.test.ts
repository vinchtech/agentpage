// Pages as people design them, with a protected part in them. They have to stay accepted, and no check on protected
// parts may say a word about them: a check that refuses or warns about one of these is too strict.
import { describe, expect, it } from "vitest";
import { checkPage } from "../src/render/index.js";
import { definePageSpec } from "../src/spec/index.js";

const SLOT = '<ap-slot name="buy"></ap-slot>';
const HERO = `<main class="w"><header class="hero"><img src="/a.png" alt="Bowl" width="900" height="500"><div class="copy"><h1>Ramen</h1><p>Slow broth, fresh noodles.</p><div class="box">${SLOT}</div></div></header><section class="grid"><article class="card"><h2>One</h2><p>Text about one.</p></article><article class="card"><h2>Two</h2><p>Text about two.</p></article><article class="card"><h2>Three</h2><p>Text about three.</p></article></section><footer><p>Open daily</p></footer></main>`;
const BAR = `<main class="w"><section><h1>Ramen</h1><p>Text here</p><p>More text here</p><p>Even more</p></section><div class="bar"><span>From 12</span>${SLOT}</div></main>`;
const HOST = "body{background:#fff;color:#111}.buy{color:#fff;background:#063;padding:10px 20px;display:inline-block;font-size:16px}";
const spec = (isolation: "shadow-dom" | "scoped-css") =>
  definePageSpec({
    name: "t",
    isolation,
    css: { allowInlineStyles: true, allowHas: true },
    slots: { buy: { protected: true, protectedClasses: ["buy"], cardinality: { min: 1, max: 1 } } },
    links: { policy: "https-and-anchors" },
    media: { images: { validateSrc: (src) => ({ ok: true, resolvedSrc: src }) } },
  });

const PAGES: readonly (string | { css: string; html: string })[] = [
  ".hero{display:grid;grid-template-columns:1fr 1fr;gap:2rem}@media (max-width:700px){.hero{grid-template-columns:1fr}}.w .buy{border-radius:99px}.w .buy:hover{background:#085;transform:translateY(-2px);box-shadow:0 8px 20px #0003}",
  ".hero{position:relative}.hero img{width:100%;height:60vh;object-fit:cover;filter:brightness(.6)}.copy{position:absolute;left:5%;bottom:10%;color:#fff}",
  ".hero{display:grid}.hero img,.copy{grid-area:1/1}.hero img{width:100%;height:100%;object-fit:cover}.copy{align-self:end;padding:2rem;color:#fff;background:linear-gradient(transparent,#000c)}",
  ":host{--bg:#fff;--ink:#111;--acc:#063}@media (prefers-color-scheme:dark){.w{--bg:#111;--ink:#eee;--acc:#7f9}}.w{background:var(--bg);color:var(--ink)}.w .buy{background:var(--acc);color:var(--bg)}",
  ".w{--bg:light-dark(#fff,#111);--ink:light-dark(#111,#eee);color-scheme:light dark;background:var(--bg);color:var(--ink)}.w .buy{background:var(--ink);color:var(--bg)}",
  { css: ".bar{position:sticky;bottom:0;display:flex;justify-content:space-between;align-items:center;padding:12px;background:#fff;border-top:1px solid #ddd;z-index:5}", html: BAR },
  { css: ".bar{position:sticky;top:0;z-index:10;background:rgb(255 255 255/.8);backdrop-filter:blur(12px);display:flex;gap:1rem;padding:1rem}", html: BAR },
  "@layer reset,base,theme;@layer reset{*{margin:0;box-sizing:border-box}}@layer base{h1{font-size:clamp(2rem,6vw,5rem)}.box{margin-top:2rem}}@layer theme{.w{background:#fdf6e3;color:#222}.w .buy{background:#b00;color:#fff}}",
  ".w{container-type:inline-size}.grid{display:grid;gap:1rem}@container (min-width:600px){.grid{grid-template-columns:repeat(3,1fr)}.hero{display:flex}}.w .buy{font-size:clamp(1rem,2cqi,1.4rem)}",
  ".w{background:linear-gradient(135deg,#1a1a40,#5a189a);color:#fff;padding:4rem 1rem}.w .buy{background:linear-gradient(90deg,#ff9e00,#ff6d00);color:#111}",
  "@keyframes up{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}.copy>*{animation:up .6s both}.box{animation-delay:.3s}",
  "@keyframes pulse{0%,100%{box-shadow:0 0 0 0 #0636}50%{box-shadow:0 0 0 12px #0630}}.w .buy{animation:pulse 2s infinite}@media (prefers-reduced-motion:reduce){.w .buy{animation:none}}",
  "@keyframes shine{to{background-position:200% 0}}.w .buy{background:linear-gradient(90deg,#063,#0a6,#063) 0 0/200% 100%;animation:shine 3s linear infinite}",
  "@keyframes rise{from{opacity:.0;translate:0 40px}to{opacity:1;translate:0 0}}@supports (animation-timeline:view()){.card{animation:rise linear both;animation-timeline:view();animation-range:entry 0% entry 80%}}",
  ".hero img{width:100%;height:auto;margin-bottom:-120px}.copy{position:relative;background:#fff;width:min(90%,40rem);margin:0 auto;padding:2rem;border-radius:1rem;box-shadow:0 20px 60px #0002}",
  ".w .buy{background:#fff;color:#063;border:2px solid #063}.w .buy:hover{background:#063;color:#fff}.w .buy:focus-visible{outline:3px solid #fc0;outline-offset:3px}.w .buy:active{scale:.97}",
  ".w .buy{position:relative;overflow:hidden;isolation:isolate}.w .buy::before{content:'';position:absolute;inset:0;background:#0a5;z-index:-1;transform:scaleX(0);transform-origin:left;transition:transform .3s}.w .buy:hover::before{transform:scaleX(1)}",
  ".w .buy{background-image:linear-gradient(#fc0,#fc0);background-size:0 3px;background-position:0 100%;background-repeat:no-repeat;transition:background-size .3s}.w .buy:hover{background-size:100% 3px}",
  "h1{background:linear-gradient(90deg,#063,#0a6);-webkit-background-clip:text;background-clip:text;color:transparent}.copy p{color:#444}",
  ".w{color:#eee;background:#111 radial-gradient(circle at 20% 0,#333,#111)}.card{background:#1c1c1c;border:1px solid #333;padding:1rem;border-radius:12px}.w .buy{background:#e8ff59;color:#111;font-weight:700}.w .buy:visited{color:#111}",
  ".box{margin:2rem 0;text-align:center}@media (min-width:900px){.box{text-align:left}}.w .buy{width:100%;max-width:320px;text-align:center}",
  ".hero{min-height:100vh;display:flex;align-items:center;justify-content:center;text-align:center;background:url(/a.png) center/cover;color:#fff}.hero img{display:none}",
  ".w{max-width:70rem;margin:0 auto;padding:clamp(1rem,4vw,4rem)}.hero{margin-inline:calc(50% - 50vw);padding:5rem calc(50vw - 50%);background:#063;color:#fff}.w .buy{background:#fff;color:#063}",
  ".w .buy{box-shadow:inset 0 -3px 0 #0004,0 6px 0 #042;text-transform:uppercase;letter-spacing:.08em}.w .buy:active{translate:0 4px;box-shadow:inset 0 -1px 0 #0004}",
  ".card{transition:transform .3s,box-shadow .3s}.card:hover{transform:translateY(-6px) rotate(-1deg)}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:1.5rem}.box{display:inline-flex;gap:.5rem}",
  ".grid{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;gap:1rem}.card{flex:0 0 80%;scroll-snap-align:start}",
  ".hero{clip-path:polygon(0 0,100% 0,100% 92%,0 100%);padding:3rem 1rem 6rem;background:#fc0}.w .buy{background:#111;color:#fff}",
  ".hero img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-1}.hero{position:relative;isolation:isolate;padding:6rem 2rem;color:#fff}.hero::before{content:'';position:absolute;inset:0;background:#0008;z-index:-1}",
  ".copy{columns:2 20rem}.w p::first-letter{font-size:3em;float:left}.w .buy{writing-mode:horizontal-tb}",
  ".w .buy{border:0;border-radius:0;background:none;color:#063;text-decoration:underline;padding:0}.w{background:#fff}",
  "@media (min-width:600px){@layer wide{.box{padding:2rem}}}@layer small{.box{padding:1rem}}",
  "@supports (backdrop-filter:blur(1px)){@layer fx{.copy{backdrop-filter:blur(4px)}}}@layer base{.copy{padding:1rem}}@layer fx{.box{padding:1rem}}",
  ".w{padding-bottom:6rem}.box{position:sticky;bottom:1rem;text-align:right}",
  ".hero{perspective:900px}.hero img{transform:rotateY(-12deg)}.copy{transform:translateZ(20px)}",
  ".w{background:#0b0c10;color:#c5c6c7}.w .buy{background:transparent;border:1px solid #66fcf1;color:#66fcf1}.w .buy:hover{background:#66fcf1;color:#0b0c10}",
  "@media (forced-colors:active){.w .buy{border:1px solid ButtonText;background:ButtonFace;color:ButtonText}}@media (prefers-contrast:more){.w .buy{background:#000;color:#fff}}",
  "@keyframes blink{50%{opacity:.6}}.w .buy{animation:blink 1.2s 3}.box{text-align:center;margin-top:-2rem}",
  ".hero{position:relative;min-height:80vh}.copy{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);text-align:center}",
  "@keyframes glow{from{filter:brightness(1)}to{filter:brightness(1.3)}}.w .buy{animation:glow 1s infinite alternate}.w .buy:hover{filter:brightness(1.1)}",
  ".w .buy{background-color:#0a5;background-image:radial-gradient(circle at 30% 20%,#fff4,transparent 60%)}",
  ".copy{background:#fffd;mix-blend-mode:normal;padding:2rem}.hero img{mix-blend-mode:multiply}.hero{background:#fc0}",
];

describe.each(["shadow-dom", "scoped-css"] as const)("normal pages, %s", (isolation) => {
  it.each(PAGES.map((p) => (typeof p === "string" ? { css: p, html: HERO } : p)).filter((p) => isolation === "shadow-dom" || !p.css.includes(":host")).map((p) => [p.css, p.html]))("accepts %s", async (css, html) => {
    const { errors, warnings } = await checkPage(spec(isolation), { html, css }, { baseCss: HOST, resolveSlots: () => ({ buy: '<a class="buy" href="/buy">Buy it now</a>' }) });
    expect(errors.map((e) => `${e.code}: ${e.message}`)).toEqual([]);
    expect(warnings.filter((w) => w.code.startsWith("protected")).map((w) => `${w.code}: ${w.message}`)).toEqual([]);
  });
});
