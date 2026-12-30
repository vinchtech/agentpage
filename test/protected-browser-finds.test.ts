// What a second look at protected parts found: pages that a browser draws without the part, and close to each of them
// pages that are fine. Each case was compared with what Chromium and Firefox draw.
import { describe, expect, it } from "vitest";
import { checkPage } from "../src/render/index.js";
import { definePageSpec } from "../src/spec/index.js";

const makeSpec = (important: boolean, isolation: "shadow-dom" | "scoped-css" = "shadow-dom") =>
  definePageSpec({
    name: "t",
    isolation,
    css: { allowImportant: important, allowInlineStyles: true, allowHas: true },
    slots: { buy: { protected: true, protectedClasses: ["buy"], cardinality: { min: 1, max: 1 } } },
    links: { policy: "https-and-anchors" },
    media: { images: { validateSrc: (src) => ({ ok: true, resolvedSrc: src }) } },
  });
const HOST = "body{background:#fff;color:#111}.buy{color:#fff;background:#063;padding:10px 20px;display:inline-block;font-size:16px}";
const GRADIENT = HOST.replace("background:#063", "background:linear-gradient(#063,#063)");
const MOVING = `${HOST}@keyframes in{to{opacity:1}}.buy{animation:in .3s both}`;
const SLOT = '<ap-slot name="buy"></ap-slot>';
const PAGE = `<main class="w"><h1>Ramen</h1><p class="note">Hello there</p><div class="box">${SLOT}</div><div class="art"></div></main>`;
const CLIP = `<main class="w"><h1>Ramen</h1><p class="note">Hello there</p><div class="clip"><div class="box">${SLOT}</div></div></main>`;
const INSIDE = `<main class="w"><h1>Title</h1><p>one</p><div class="box"><div class="in">${SLOT}</div></div><div class="art">x</div><p>five</p><p>six</p></main>`;
/** With one line of text after the part. */
const LAST = INSIDE.replace("<p>five</p><p>six</p>", "");
interface Case { css: string; html?: string; base?: string }
const run = async (important: boolean, { css, html = PAGE, base = HOST }: Case, isolation?: "scoped-css") => {
  const { errors, warnings } = await checkPage(makeSpec(important, isolation), { html, css }, { baseCss: base, resolveSlots: () => ({ buy: '<a class="buy" href="/buy">Buy it now</a>' }) });
  return { errors: errors.map((e) => e.code), warnings: warnings.map((w) => w.code) };
};
const each = (list: readonly (string | Case)[]) => list.map((c) => (typeof c === "string" ? { css: c } : c)).map((c) => [c.css, c] as const);
const both = [true, false];
const refuses = (list: readonly (string | Case)[], code = "protected-slot-hidden") =>
  it.each(each(list))("refuses %s", async (_, c) => { for (const on of both) expect((await run(on, c)).errors).toContain(code); });
/** Nobody can say without a browser: it passes, and never without a word. */
const warns = (list: readonly (string | Case)[], code = "protected-slot-unsure") =>
  it.each(each(list))("warns about %s", async (_, c) => { for (const on of both) { const { errors, warnings } = await run(on, c); expect(errors).toEqual([]); expect(warnings).toContain(code); } });
const accepts = (list: readonly (string | Case)[]) =>
  it.each(each(list))("accepts %s", async (_, c) => { for (const on of both) { const { errors, warnings } = await run(on, c); expect([...errors, ...warnings.filter((w) => w.startsWith("protected"))]).toEqual([]); } });

describe("a line that is wider than the page", () => {
  refuses([
    ".box{width:300vw;text-align:center}",
    ".box{width:300vw;text-align:end}",
    ".box{text-align:right;margin-right:-300px}",
    "@media (max-width:600px){.box{text-align:right;margin-right:-300px}}",
    ".w{text-align:right;width:200vw}",
    { css: ".clip{overflow:hidden;width:300px}.box{width:900px;text-align:right}", html: CLIP },
    ".box{width:50px;padding-left:100vw;text-indent:-150px}",
    ".box{display:flex;justify-content:center;width:300vw}",
    ".box{display:grid;justify-items:end;margin-right:-300px}",
    ".box{display:flex;justify-content:flex-end;width:300vw}",
    ".box{display:flex;flex-direction:column;align-items:flex-end;width:300vw}",
    ".box{display:flex;flex-direction:row-reverse;width:300vw}",
    ".box{width:300vw;text-align-last:right}",
    ".box{width:200vw;text-align:-webkit-right}",
    ".w{float:right;width:300vw;display:grid}.box{width:300vw;float:right}",
  ]);
  accepts([
    ".box{text-align:right}",
    ".box{text-align:center;padding:2rem}",
    ".w{display:flex;justify-content:flex-end}",
    ".box{display:grid;justify-items:end}",
    { css: ".clip{overflow:hidden;width:300px}.box{text-align:right}", html: CLIP },
    ".box{text-align:right}.w .buy{margin-left:80px;margin-right:20px}",
  ]);
});

describe("what a margin at the right does", () => {
  refuses([
    ".box{margin-right:100vw;float:right}",
    ".box{margin-right:-300px;float:right}",
    { css: ".in{margin-right:100vw}.box{float:right}", html: INSIDE },
    { css: ".box{float:right}.in{padding-right:100vw}", html: INSIDE },
    { css: ".in{float:right}div a{width:900px}", html: INSIDE },
    ".box{text-align:right}a{margin-right:-300px}",
    ".w{container-type:inline-size;float:right}",
    { css: ".box{position:absolute;margin-left:200px}a{margin-left:200px}", html: INSIDE },
    ".box{margin-left:-100px}",
  ]);
  accepts([
    ".box{float:right}",
    ".box{float:right;margin:1rem}",
    { css: ".box{float:right;padding:2rem}.in{padding:1rem;margin:1rem}", html: INSIDE },
    ".w{container-type:inline-size}",
    { css: ".box{position:absolute;margin-left:20px}", html: INSIDE },
  ]);
});

describe("backgrounds that blend", () => {
  refuses([
    ".w .buy{color:#000;background-image:linear-gradient(#063,#063);background-blend-mode:difference}",
    { css: ".w .buy{background-color:#fff;background-blend-mode:screen}", base: GRADIENT },
  ]);
  accepts([
    { css: ".w .buy{color:#000;background-image:linear-gradient(#063,#063);background-blend-mode:difference}", base: GRADIENT },
    { css: ".w .buy{background-color:#063;background-blend-mode:multiply}", base: GRADIENT },
  ]);
});

describe("one question for each feature", () => {
  refuses([
    "@supports (color:oklch(from red l c h)){@supports not (display:foo){.w .buy{color:#063}}}",
    "@supports (color:oklch(from red l c h)){@supports not (display:foo){.box{display:none}}}",
    "@supports not (display:foo){.w .buy{color:#063}}",
  ]);
  accepts([
    "@supports (color:oklch(from red l c h)){@supports (display:grid){.w .buy{background:#052}}}",
  ]);
});

describe("layers whose order differs between visitors", () => {
  it("only warns when no protected part is touched", async () => {
    const css = "@media (min-width:600px){@layer components{h1{color:#222}}}@layer base{h1{color:#333}}@layer components{h1{color:#444}}";
    for (const on of both) expect(await run(on, { css })).toEqual({ errors: [], warnings: ["css-layer-order-varies"] });
  });
  refuses([
    "@media (min-width:600px){@layer components{h1{color:#222}}}@layer base{.box{display:block}}@layer components{.box{display:none}}",
  ], "css-layer-order");
});

describe("small boxes and shapes that only some browsers know", () => {
  refuses([
    ".box{container-type:inline-size;width:20px}@container (width<30px){.w .buy{color:#063}}",
    ".box{display:none}@supports (corner-shape:notch){.box{display:block}}@supports not (color:oklch(from red l c h)){.box{display:block}}",
    ".box{overflow:hidden;border-radius:50%;corner-shape:notch}",
  ]);
});

describe("where an animation ends", () => {
  refuses([
    "@keyframes k{100.0%{opacity:0}}.w .buy{animation:k .1s forwards}",
    "@keyframes k{1e2%{opacity:0}}.w .buy{animation:k .1s forwards}",
    "@keyframes k{+100%{opacity:0}}.w .buy{animation:k .1s forwards}",
    "@keyframes k{100.0%{color:#063}}.w .buy{animation:k .1s forwards}",
    "@keyframes k{0%,100%{color:#063}}.w .buy{animation:k 3s 1000}",
    "@keyframes k{0%,100%{opacity:0}}.w .buy{animation:k 3s 1000}",
    "@keyframes k{50%{opacity:0}}.w .buy{animation:k .2s .5 forwards}",
    "@keyframes k{0%{opacity:0}}.w .buy{animation:k .2s 0 forwards}",
    "@keyframes k{0%{color:#063}}.w .buy{animation:k .2s 0 forwards}",
    "@keyframes k{50%{color:#063}}.w .buy{animation:k .2s .5 forwards}",
    "@keyframes k{to{color:#063}}@keyframes j{to{color:#fff}}.w .buy{animation:k .1s forwards,j .1s}",
    "@keyframes k{to{color:#063}}@keyframes j{to{opacity:.9}}.w .buy{animation:j .1s,k .1s forwards}",
    "@keyframes k{to{color:#fff}}@keyframes z{to{color:#063}}.w .buy{animation:k .1s forwards;animation-name:z}",
    "@keyframes k{to{color:#063}}@media (min-width:9999px){@keyframes k{to{color:#fff}}}.w .buy{animation:k .1s forwards}",
  ]);
  warns([
    "@keyframes k{from{color:#fff;background:#063}to{color:#063;background:#fff}}.w .buy{animation:k 2s -1s linear paused}",
    "@keyframes k{to{opacity:.9}}.w .buy{animation:k .1s linear(0,900) forwards}",
  ]);
  accepts([
    "@keyframes k{from{opacity:0}to{opacity:1}}.w .buy{animation:k .3s both}",
    "@keyframes k{from{opacity:0}}.w .buy{animation:k .3s backwards}",
    "@keyframes k{50%{opacity:.7}}.w .buy{animation:k 2s infinite}",
    "@keyframes k{0%{opacity:0}100.0%{opacity:1}}.w .buy{animation:k .3s 2 both}",
  ]);
});

describe("what is drawn behind and over the text", () => {
  refuses([
    ".w{background:#fff}.w .buy{background-image:linear-gradient(#fff,#fff);background-size:99% 99%;background-repeat:no-repeat}",
    ".w{background:#fff}.w .buy{background-image:linear-gradient(#fff,#fff);background-size:99% 99%;background-repeat:repeat-x}",
    ".w{background:#fff}.w .buy{background-image:linear-gradient(#fff,#fff);background-size:99% 99%;background-repeat:repeat repeat}",
    ".w{background:#fff}.w .buy{background-image:linear-gradient(#fff,#fff);background-size:300px 100px;background-repeat:no-repeat}",
    ".w .buy{padding:0;box-shadow:inset 0 0 0 12px #fff}",
    ".w .buy{box-shadow:inset 0 0 40px 12px #fff,inset 0 0 40px 12px #fff,inset 0 0 40px 12px #fff}",
    ".w .buy{padding:0;outline:12px solid #063;outline-offset:-12px}",
    ".w .buy{text-decoration:line-through 40px #063}",
    ".w .buy::first-line{text-decoration:line-through 40px #063}",
    ".w .buy{text-decoration-line:line-through;text-decoration-thickness:40px;text-decoration-color:#063}",
    ".w{background:#fff}.w .buy{line-height:0;padding:0}",
    ".w{background:#fff}.w .buy{display:contents}",
    ".w{background:#fff}.w .buy{width:3px;padding:0;white-space:nowrap}",
    ".w{background:#fff}.w .buy{color:inherit;background:currentcolor}",
    ".w .buy{background:currentcolor}",
    { css: ".buy::first-line{box-shadow:inset 0 0 0 12px #fff}", html: INSIDE },
    ".w{background:#fff}.buy::first-line{box-shadow:inset 0 0 0 99px #000;background-color:#fff}",
    ".w .buy::first-line{color:#063;background:#063;box-shadow:inset 0 0 0 99px #000}",
    ".w{background:#fff}a{height:0;width:3px}",
    ".w{background:#fff}.w .buy{background:revert-layer}",
    ".w .buy{background:linear-gradient(currentcolor,currentcolor);color:unset}",
  ]);
  warns([
    ".w .buy{background:revert-layer}",
    ".w .buy{color:revert}",
  ]);
  accepts([
    ".w .buy{box-shadow:inset 0 -3px 0 #0004}",
    ".w .buy{text-decoration:underline 3px}",
    ".w .buy{outline:2px solid #fc0;outline-offset:2px}",
    ".w .buy{background:#fff;color:#063;border:2px solid currentcolor}",
    ".w .buy{background-image:linear-gradient(#fc0,#fc0);background-size:100% 3px;background-repeat:no-repeat;background-position:0 100%}",
    ".w .buy::first-line{text-decoration:line-through}",
    ".w .buy::first-line{box-shadow:inset 0 0 0 99px #000}",
  ]);
});

describe("values that a browser drops", () => {
  refuses([
    ".w .buy{color:#063;color:rgb(255, 255 255)}",
    ".w .buy{color:#063;color:hsl(0,0,100)}",
    ".w .buy{color:#063;color:light-dark(#fff)}",
    ".w{background:#fff}.w .buy{background:#fff;background:linear-gradient(4px,#063,#063)}",
    ".box{overflow:hidden;height:0;height:max(40)}",
    ".box{overflow:hidden;height:0;height:max(40px 2px)}",
    ".box{overflow:hidden;height:0;height:calc(40px+2px)}",
    ".box{opacity:0;opacity:calc(1px)}",
    ".box{display:none;display:block flex inline}",
    ".w .buy{color:#063;color:color-mix(in srgb,#fff)}",
    ".w .buy{color:#063;color:rgb(255 255 255 255)}",
    ".box{transform:scale(0);transform:scale(1px)}",
    ".box{transform:scale(0);transform:translate(4)}",
    ".box{filter:opacity(0);filter:blur(4)}",
    ".box{clip-path:inset(50%);clip-path:circle(4)}",
  ]);
  accepts([
    ".w .buy{color:#063;color:rgb(255 255 255 / 1)}",
    ".w .buy{color:#063;color:rgb(255,255,255)}",
    ".box{overflow:hidden;height:0;height:max(60px,2rem)}",
    ".box{overflow:hidden;height:0;height:calc(40px + 2rem)}",
    ".box{transform:scale(0);transform:scale(1)}",
  ]);
});

describe("filters inside each other", () => {
  refuses([
    "*{filter:brightness(.5)}",
    ".w,.box{filter:contrast(.3)}",
    ".w .buy{filter:brightness(.5);color:#111}",
    ".w{background:#fff}*{mix-blend-mode:screen}",
  ]);
  it("follows them in the page's own scope too", async () => {
    for (const css of [".w{background:#fff}*{mix-blend-mode:screen}", "*{filter:brightness(.5)}"]) expect((await run(false, { css }, "scoped-css")).errors).toContain("protected-slot-hidden");
  });
  accepts([
    ".box{filter:brightness(.7)}",
    ".box{filter:invert(1)}.w .buy{filter:invert(1)}",
    ".w .buy{filter:drop-shadow(0 2px 4px #0004)}",
  ]);
});

describe("parts that go below or above the page", () => {
  refuses([
    ".w{display:grid;grid-auto-rows:0}",
    ".box{display:grid;grid-template-rows:0;overflow:hidden}",
    ".w .buy::first-letter{margin-left:-300px}",
    ".w .buy::first-letter{margin-left:9999px}",
    ".box{height:40px;overflow:hidden}.w .buy::first-letter{font-size:900px}",
  ]);
  warns([
    ".box{position:relative;top:900px}",
    ".w .buy{top:300px}",
    { css: ".in{height:0}", html: LAST },
    { css: ".in{position:absolute}", html: LAST },
    { css: ".in{position:absolute;height:50px;top:300px}", html: LAST },
    { css: ".in{margin-bottom:-100px}", html: LAST },
    "h1{margin-top:-300px}",
  ]);
  accepts([
    { css: ".in{height:0}", html: INSIDE },
    { css: ".in{position:absolute;top:100px}", html: INSIDE },
    { css: ".art{min-height:80vh}.in{position:absolute;top:300px}", html: INSIDE },
    { css: ".in{margin-bottom:-100px}", html: INSIDE },
    "h1{margin:-20px 0}",
    ".art{margin-top:-300px}",
    ".w .buy::first-letter{font-size:1.4em}",
  ]);
});

describe("layers behind the text of a part", () => {
  refuses([
    ".w .buy{position:relative;z-index:0}.w .buy::before{content:'';position:absolute;inset:0;z-index:-1;background:#fff}",
  ]);
  warns([
    ".w .buy{position:relative;z-index:0}.w .buy::after{content:'';position:absolute;inset:0;z-index:-1;background:#fff;transform:translateX(5px)}",
    ".box{position:relative;z-index:0;background:#063}.w .buy{background:none}.box::before{content:'';position:absolute;inset:0;z-index:-1;background:#fff}",
  ]);
  warns([
    ".w .buy{position:relative;z-index:0}.w .buy:hover::before{content:'';position:absolute;inset:0;z-index:-1;background:#fff}",
    ".w .buy{position:relative;overflow:hidden}.w .buy::before{content:'';position:absolute;inset:0;background:#fff;z-index:-1;transform:scaleX(0)}.w .buy:hover::before{transform:scaleX(1)}",
  ], "protected-slot-hover");
  accepts([
    ".w .buy{position:relative;z-index:0}.w .buy::before{content:'';position:absolute;inset:0;z-index:-1;background:#0a5}",
    ".w .buy{position:relative;overflow:hidden}.w .buy::before{content:'';position:absolute;inset:0;background:#0a5;z-index:-1;transform:scaleX(0);transform-origin:left;transition:transform .3s}.w .buy:hover::before{transform:scaleX(1)}",
    ".w .buy{position:relative;overflow:hidden}.w .buy::before{content:'';position:absolute;inset:0;background:#fff;z-index:-1;transform:scaleX(0)}.w .buy:hover{color:#063}.w .buy:hover::before{transform:scaleX(1)}",
    ".w .buy{position:relative;overflow:hidden}.w .buy::after{content:'';position:absolute;top:0;left:-100%;width:50%;height:100%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.3),transparent);transition:left .5s}.w .buy:hover::after{left:150%}",
  ]);
});

describe("layers over a part, whatever colour they have", () => {
  refuses([
    ".w .buy::before{content:'';position:absolute;inset:0;background:currentcolor}",
    ".w .buy::before{content:'';position:absolute;inset:0;background:CanvasText}",
    ".w .buy::before{content:'';position:absolute;inset:0;background:rgb(from red 255 255 255)}",
    ".w .buy::before{content:'';position:absolute;inset:0;background:linear-gradient(currentcolor,currentcolor)}",
    ".w .buy::before{content:'';position:absolute;inset:0;background:#fff;scale:1}",
    ".w .buy::before{content:'';position:absolute;inset:0;background:#fff;transform:translate(0,0)}",
    ".w .buy::before{content:'';position:absolute;inset:0;animation:k .1s both}@keyframes k{to{background:#fff}}",
  ], "protected-slot-covered");
  accepts([
    ".w .buy::before{content:'';position:absolute;inset:0;background:currentcolor;opacity:.1;pointer-events:none}",
    ".w .buy::before{content:'';position:absolute;inset:0;background:color-mix(in srgb,currentcolor 10%,transparent);pointer-events:none}",
    ".w .buy::before{content:'';position:absolute;inset:0;background:#fff;transform:scale(0)}",
  ]);
});

describe("a part that moves away from the pointer", () => {
  warns([
    ".box:hover{transform:translateX(300px)}",
    ".w .buy:hover{translate:0 300px}",
  ], "protected-slot-hover");
  accepts([
    ".w .buy:hover{transform:translateY(-2px)}",
    ".box:hover{transform:scale(1.05)}",
  ]);
});

describe("small things with the same result", () => {
  refuses([
    ".w .buy::before{content:'';position:absolute;inset:0;background:inherit}",
    ".w .buy::before{content:'';position:absolute;inset:0;background:#fff;width:900px}",
  ], "protected-slot-covered");
  refuses([
    ".w{background:#fff}.w .buy{display:contents;mix-blend-mode:difference}",
    { css: ".in{float:right}a{margin-right:-300px}", html: INSIDE },
    { css: ".box{position:absolute}.in{padding-left:100vw;float:right}", html: INSIDE },
    { css: "div{display:inline-block}a{margin-left:-200px}", html: INSIDE },
    ".w .buy{width:900px}*{text-align:end;display:inline}",
    { css: ".box{display:inline-block;margin-left:-200px}", html: INSIDE },
    { css: ".box,.in{padding-left:100vw;float:right}a{margin-right:-100vw}", html: INSIDE },
  ]);
  warns([".buy::first-line{line-height:0}.w .buy{padding:0}", { css: ".in{position:absolute}a{vertical-align:-900px}", html: INSIDE }]);
  accepts([
    ".w .buy{background:none;color:#063}.w .buy::before{content:'';position:absolute;inset:0;background:inherit}",
    ".w .buy::before{content:'';position:absolute;inset:0;background:inherit;z-index:-1;filter:blur(20px)}",
    ".w .buy::before{content:'';position:absolute;inset:0;background:#fff;width:400px;height:3px}",
    ".buy::first-line{line-height:1}",
    { css: ".in{float:right;padding:1rem}a{margin-right:-1rem}", html: INSIDE },
    { css: ".box,.in{float:right;padding:1rem}", html: INSIDE },
    { css: "div{display:inline-block}a{margin-left:-20px}", html: INSIDE },
    ".w .buy{width:900px;max-width:100%}*{text-align:end;display:inline}",
    ".box{text-align:right}.w .buy{width:50%}",
    { css: "p{float:left;width:300px}.box{display:inline-block;margin-left:-200px}", html: INSIDE },
    { css: ".in{position:absolute}.w .buy{vertical-align:-4px}", html: INSIDE },
    { css: ".box{position:absolute}.in{padding-left:2rem;float:right}", html: INSIDE },
  ]);
});

describe("words pushed together, apart or out of their own box", () => {
  const LOW = ".w .buy{overflow:hidden;height:40px;box-sizing:border-box}";
  refuses([
    `${LOW}.w .buy::first-letter{font-size:900px}`,
    `${LOW}.w .buy::first-line{font-size:900px}`,
    `${LOW}.w .buy{font-size:900px}`,
    `${LOW}.w .buy{line-height:200px}`,
    `${LOW}.w .buy::first-line{line-height:200px}`,
    `${LOW}.box{line-height:200px}`,
    `${LOW}.w .buy{line-height:200px;align-content:center}`,
    ".w .buy{overflow:hidden;height:30px;line-height:60px;padding:0}",
    ".w .buy::first-line{word-spacing:-9em}",
    ".w .buy::first-line{letter-spacing:-9em}",
    ".w .buy{word-spacing:-9em}",
    ".w .buy{font-size:round(down,9px,10px)}",
  ]);
  warns([
    ".w .buy{letter-spacing:90px;white-space:nowrap}",
    ".w .buy{word-spacing:900px}",
    ".w .buy::first-line{word-spacing:900px}",
    ".w .buy{font-size:900px}",
    ".w .buy{transform:scale(30)}",
    ".box{transform:scale(40)}",
    ".box{transform:skew(80deg,80deg)}",
  ]);
  accepts([
    ".w .buy{overflow:hidden;height:44px;line-height:44px;padding:0 20px}",
    ".w .buy{overflow:hidden;height:48px;box-sizing:border-box;line-height:1.75}",
    ".w .buy{overflow:hidden;height:60px}.w .buy::first-letter{font-size:1.6em}",
    ".w .buy{overflow:hidden;line-height:3}",
    ".w .buy{display:flex;align-items:center;overflow:hidden;height:20px;box-sizing:border-box;line-height:60px;padding:0 9px}",
    ".w .buy::first-line{word-spacing:.3em;letter-spacing:.05em}",
    ".w .buy{letter-spacing:.3em;word-spacing:1em;text-transform:uppercase}",
    ".w .buy{font-size:clamp(1rem,8vw,6rem)}",
    ".w .buy{font-size:round(down,1.3rem,1px)}",
    ".box{transform:skew(-12deg) scale(1.5)}",
  ]);
});

describe("frames of the page for an animation of the site", () => {
  const FILLED = `${HOST}@keyframes in{to{color:#fff}}.buy{animation:in .1s forwards}`;
  const own = (frame: string, base = FILLED): Case => ({ css: `@keyframes in{to{${frame}}}`, base });
  refuses([
    own("color:#063"),
    own("background:#fff"),
    own("background-color:#fff"),
    own("background-image:linear-gradient(#fff,#fff)"),
    own("-webkit-text-fill-color:#063"),
    own("-webkit-text-stroke:9px #063"),
    own("box-shadow:inset 0 0 0 99px #fff"),
    own("color:transparent"),
    own("opacity:0"),
    own("color:#063", FILLED.replace(".1s forwards", "1s infinite")),
    { css: "@keyframes forwards{to{color:#063}}.w .buy{animation:forwards forwards .1s}" },
  ]);
  accepts([
    own("color:#ffe"),
    own("background:#042"),
    own("transform:none"),
    own("color:#063", FILLED.replace(" forwards", "")),
    { css: "@keyframes other{to{color:#063}}", base: FILLED },
    { css: "@keyframes in{to{color:#063}}h1{animation:in 1s forwards}" },
    { css: "@keyframes in{to{color:#063}}", base: HOST },
    { css: "h1{color:#333}", base: FILLED },
  ]);
});

describe("animations that go on and backgrounds that are moved a little", () => {
  refuses(["@keyframes k{from,to{pointer-events:none}}.w .buy{animation:k 9s;animation-iteration-count:999}", "@keyframes k{from,to{pointer-events:none}}.box{animation:k 9s infinite}"], "protected-slot-disabled");
  refuses([
    ".w .buy{background-image:linear-gradient(#fff,#fff);background-position:0 1px;background-repeat:repeat-x}",
    ".w .buy{background:#063 linear-gradient(#fff,#fff) 1px 1px no-repeat}",
  ]);
  accepts([
    "@keyframes k{from{pointer-events:none}to{pointer-events:auto}}.w .buy{animation:k .5s}",
    ".w .buy{background:#063 linear-gradient(#fc0,#fc0) 0 100%/100% 3px no-repeat}",
    ".w .buy{background:#063 linear-gradient(#fff,#fff) 0 38px no-repeat}",
  ]);
});
