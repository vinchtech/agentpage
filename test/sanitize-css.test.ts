import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BEHAVIOUR_BUNDLES, BEHAVIOUR_NAMES, behaviourStateAttrs } from "../src/behaviours/manifest.js";
import { sanitizeCss, sanitizeInlineStyle } from "../src/sanitize/css.js";
import { definePageSpec } from "../src/spec/index.js";

const shadowSpec = definePageSpec({
  name: "shadow-test",
  isolation: "shadow-dom",
  rootClass: "ls-design",
  slots: {
    vote: {
      tag: "shop-vote",
      protected: true,
      protectedClasses: ["shop-vote", "shop-vote-btn"],
    },
  },
  links: { policy: "https-and-anchors" },
  media: {
    images: {
      validateSrc: (src) =>
        /^\/media\/[a-z0-9._-]+$/i.test(src)
          ? { ok: true, resolvedSrc: src }
          : { ok: false, reason: "only /media/" },
    },
  },
  fonts: {
    allowedFamilies: new Set(["Inter", "Space Grotesk"]),
  },
  css: {
    allowContainerQueries: true,
    allowInlineStyles: true,
  },
});

const scopedSpec = definePageSpec({
  name: "blog",
  isolation: "scoped-css",
  rootClass: "c-post",
  spareLinkSelectorClass: "button",
  links: { policy: "https-and-anchors" },
  media: {
    images: {
      validateSrc: (src) =>
        src.startsWith("/media/") ? { ok: true, resolvedSrc: src } : { ok: false },
    },
  },
});

describe("sanitizeCss", () => {
  it("allows columns, line clamping, clipped text, masks and frames, with images only from the host", () => {
    const css = `.a{columns:2 200px;column-rule:1px solid red;font-variant-caps:small-caps;accent-color:red;border-image:linear-gradient(red,blue) 1}
      .b{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden}
      .c{-webkit-background-clip:text;-webkit-text-fill-color:transparent}
      .d{-webkit-mask:var(--shape);mask:var(--shape)} .e:checked,.e[disabled]{color:red}`;
    expect(sanitizeCss(css, shadowSpec).errors).toEqual([]);
    expect(sanitizeCss(".a{fill:url(#sky);stroke:url(#sky);clip-path:url(#cut);filter:url(#blur)}", shadowSpec).errors).toEqual([]);
    expect(sanitizeCss(".a{fill:url(/media/x.svg);filter:url(https://evil.test/f.svg#x)}", shadowSpec).errors).toHaveLength(2);
    expect(sanitizeCss(".shop-vote{clip-path:url(#cut)}", shadowSpec).errors).toHaveLength(1);
    const outside = sanitizeCss(".a{-webkit-mask-image:url(https://evil.test/x.png);border-image-source:url(https://evil.test/x.png)}", shadowSpec);
    expect(outside.errors).toHaveLength(2);
    expect(outside.css).not.toContain("evil.test");
  });

  // They stand beside the page there, so a rule without a name in it could lay one of them over the page.
  it("keeps the elements that hold the CSS out of sight in a shadow root", () => {
    const hides = "link,script,style{display:none!important}";
    expect(sanitizeCss(":first-child:not(h1){display:block;position:absolute;inset:0}", shadowSpec).css).toContain(hides);
    expect(sanitizeCss(".a{display:grid}*{margin:0}:first-child::before{display:block}[hidden]{display:none}", shadowSpec).css).not.toContain(hides);
    expect(sanitizeCss(":first-child{display:block}", scopedSpec).css).not.toContain(hides);
  });

  it("supports Shadow DOM :host custom props and rewrites html/body/:root", () => {
    const res = sanitizeCss(
      `:host { --brand: #123456; }
       body, :root { background: var(--brand); color: #111; }
       .hero { background-image: url(/media/bg.webp); font-family: "Inter", sans-serif; }
       @container (min-width: 500px) { .card { display: grid; } }
       @supports (display: grid) { .grid { display: grid; } }
       @keyframes fade { from { opacity: 0; } to { opacity: 1; } }`,
      shadowSpec,
    );
    expect(res.errors).toEqual([]);
    expect(res.css).toContain(":host{--brand:#123456}");
    expect(res.css).toContain(".ls-design");
    expect(res.css).not.toContain("body");
    expect(res.css).not.toContain(":root");
    expect(res.css).toContain("@container");
    expect(res.css).toContain("@supports");
    expect(res.css).toContain("@keyframes fade");
    expect(res.media).toEqual(["/media/bg.webp"]);
    expect(res.usedFonts).toEqual(["Inter"]);
  });

  it("keeps the weight of body and html in front of something else in a shadow root", () => {
    const css = (text: string) => sanitizeCss(text, shadowSpec).css;
    expect(css("body a,html > p{color:red}")).toBe(":where(.ls-design):not(a) a,:where(.ls-design):not(a)>p{color:red}");
    // On its own it goes before the host's `.ls-design { … }`, and :root and a class weigh what they always did.
    expect(css("body{color:red}")).toBe(".ls-design{color:red}");
    expect(css("body:hover,:root a,.ls-design a{color:red}")).toBe(".ls-design:hover,.ls-design a,.ls-design a{color:red}");
    const twice = sanitizeCss(css("body a{color:red}"), shadowSpec);
    expect(twice).toMatchObject({ errors: [], css: css("body a{color:red}") });
    const weight = (text: string) => sanitizeCss(text, shadowSpec).outline.rules[0]!.specificity;
    expect([weight("body a{color:red}"), weight("body .b{color:red}"), weight(".b{color:red}")]).toEqual([2, 101, 100]);
  });

  it("prefixes every selector in scoped-css mode and spares .button on bare links", () => {
    const res = sanitizeCss(
      `:scope { padding: 1rem; }
       h2 { color: #222; }
       a { color: #06c; }
       a.special { color: #f00; }`,
      scopedSpec,
    );
    expect(res.errors).toEqual([]);
    expect(res.css).toContain(".c-post{padding:1rem}");
    expect(res.css).toContain(".c-post h2{color:#222}");
    expect(res.css).toContain(".c-post a:where(:not(.button)){color:#06c}");
    expect(res.css).toContain(".c-post a.special{color:#f00}");
  });

  it("keeps the page's root where a scoped-css host puts it", () => {
    const refused = [
      ":scope { margin-top: -40px; }",
      ".c-post { position: relative; }",
      "body { transform: translateY(-9px); }",
      "html { overflow: visible; }",
      ".c-post:hover { display: none; }",
      ":scope { display: var(--d); }",
      ":scope.wide { inset-block-start: 0; }",
      ":scope { & + footer { color: red; } }",
    ];
    for (const css of refused) {
      const res = sanitizeCss(css, scopedSpec);
      expect([css, res.errors.length > 0]).toEqual([css, true]);
    }
    for (const css of [":scope + footer { color: red; }", ".c-post ~ * { color: red; }"]) {
      expect([css, sanitizeCss(css, scopedSpec).css]).toEqual([css, ""]);
    }
    const ok = sanitizeCss(":scope { --x: 1px; padding: 1rem; display: grid; } :scope > h2 { margin: 0; position: relative; }", scopedSpec);
    expect(ok.errors).toEqual([]);
    // Behind the prefix these can only match inside the page.
    expect(sanitizeCss(":is(:scope) { margin: 0; } :is(.c-post) + p { margin: 0; }", scopedSpec).css).toMatch(/^\.c-post :is\([^{]+\{margin:0\}\.c-post :is\([^{]+\{margin:0\}$/);
    const strict = definePageSpec({ name: "strict", isolation: "scoped-css", rootClass: "c-site", links: scopedSpec.links, media: scopedSpec.media, css: { rootRefusedProperties: /^(?:display|padding.*)$/ } });
    expect(sanitizeCss(":scope { display: grid; } :scope > p { display: grid; }", strict).errors.map((e) => e.code)).toEqual(["root-property"]);
  });

  it("keeps < in a query as written, and lets no text end the style element", () => {
    const res = sanitizeCss('@media (400px<=width<900px){.a{color:red}}@container (width < 30rem){.a{color:red}}.b{--x:"</style><!-- 1 < 2"}', shadowSpec);
    expect(res.errors).toEqual([]);
    expect(res.css).toMatch(/400px\s*<=\s*width\s*<\s*900px/);
    expect(res.css).toMatch(/\(width\s*<\s*30rem\)/);
    expect(res.css).toContain("1 < 2");
    expect(res.css).not.toMatch(/<[/!]/);
  });

  it("rejects @import, @font-face, @layer, disallowed fonts, and external urls", () => {
    const res = sanitizeCss(
      `@import url("https://evil.com/a.css");
       @font-face { font-family: Evil; src: url("/media/a.woff2"); }
       @layer base { .x { color: red; } }
       .x { font-family: "Evil Font"; background: url("https://evil.com/track.png"); }`,
      shadowSpec,
    );
    const codes = res.errors.map((e) => e.code);
    expect(codes).toContain("at-rule-not-allowed");
    expect(codes).toContain("font-not-allowed");
    expect(codes).toContain("url-not-allowed");
    expect(res.css).not.toContain("evil.com");
    expect(res.css).not.toContain("@import");
  });

  it("sanitizes inline style attributes when allowed", () => {
    const ok = sanitizeInlineStyle("color: #333; background: url(https://evil.com/x.png); position: fixed;", shadowSpec);
    expect(ok.css).toBe("color:#333");
    expect(ok.errors.some((e) => e.code === "url-not-allowed")).toBe(true);
    expect(ok.errors.some((e) => e.code === "position-not-allowed")).toBe(true);
  });

  it("strips !important with a warning and blocks large negative text-indent", () => {
    const res = sanitizeCss(`.x { color: red !important; text-indent: -9999px; }`, shadowSpec);
    expect(res.warnings.some((w) => w.code === "css-important-stripped")).toBe(true);
    expect(res.errors.some((e) => e.code === "hidden-text")).toBe(true);
    expect(res.css).toBe(".x{color:red}");
  });
});

describe("strict CSS options", () => {
  const strict = definePageSpec<{ hooks?: string[] }>({
    name: "strict",
    isolation: "shadow-dom",
    rootClass: "m-page",
    links: { policy: "https-and-anchors" },
    media: { images: { validateSrc: (src) => (/^img_[a-z0-9]+$/.test(src) ? { ok: true, resolvedSrc: `https://img.example/${src}` } : { ok: false }) } },
    css: {
      allowHas: false,
      contentStrings: false,
      refusedFunctions: ["attr", "env"],
      allowedPositions: ["static", "relative", "absolute"],
      urlsOnlyInImageProperties: true,
      attributeSelectorNames: /^(data-m-[a-z-]{2,30}|aria-[a-z]{2,30}|open|hidden|role|lang|dir)$/,
      hooks: (ctx) => ctx.hooks,
    },
  });
  const run = (css: string, hooks?: string[]) => sanitizeCss(css, strict, { context: { hooks } });
  const codes = (css: string, hooks?: string[]) => run(css, hooks).errors.map((e) => e.code);

  it("keeps ordinary free CSS", () => {
    const r = run(`.card:not(.x) h2::before { content: counter(step, decimal); } .hero { background: image-set("img_a1" 1x, url(img_b2) 2x); position: relative; }`);
    expect(r.errors).toEqual([]);
    expect(r.css).toContain(`image-set("https://img.example/img_a1"1x`);
    expect(r.css).toContain("https://img.example/img_b2");
  });

  it("refuses text, :has(), refused functions, sticky, stray urls and other attributes", () => {
    expect(codes(`.a::before { content: "Verified"; }`)).toEqual(["content-text-not-allowed"]);
    expect(codes(`.a::before { content: counter(x, "words"); }`)).toEqual(["content-text-not-allowed"]);
    expect(codes(`.a::before { content: attr(title); }`)).toEqual(["function-not-allowed"]);
    expect(codes(`.a { padding: env(safe-area-inset-top); }`)).toEqual(["function-not-allowed"]);
    expect(codes(`.a:has(img) { color: red; }`)).toEqual(["selector-has"]);
    expect(codes(`.a { position: sticky; }`)).toEqual(["position-not-allowed"]);
    expect(codes(`.a { border-color: url(img_a1); }`)).toEqual(["url-not-allowed"]);
    expect(codes(`a[href^="https://x"] { color: red; }`)).toEqual(["selector-attr"]);
    expect(codes(`[data-m-tab="1"] { color: red; }`)).toEqual([]);
    expect(codes(`.a { width: 300in; }`)).toEqual(["number-range"]);
  });

  it("hooks mode: only documented classes, starting at one of them", () => {
    const hooks = ["m-hero", "m-hero__title", "m-button"];
    expect(codes(`.m-hero .m-hero__title { color: red; } :host { --m-ink: #111; } .m-hero details[open] p { margin: 0; }`, hooks)).toEqual([]);
    expect(codes(`h1 { color: red; }`, hooks)).toEqual(["selector-not-hooked"]);
    expect(codes(`.m-hero .mine { color: red; }`, hooks)).toEqual(["selector-hook-class"]);
    expect(codes(`.m-hero #x { color: red; }`, hooks)).toEqual(["selector-id"]);
    expect(codes(`.m-hero [data-m-tab] { color: red; }`, hooks)).toEqual(["selector-attr"]);
    expect(codes(`body { color: red; }`, hooks)).toEqual(["selector-not-hooked"]);
    // Without hooks the same page is free CSS
    expect(codes(`h1 { color: red; } .mine { color: blue; }`)).toEqual([]);
  });
});

describe("strict defaults", () => {
  const bare = definePageSpec({
    name: "bare",
    isolation: "shadow-dom",
    behaviourPrefix: "m",
    links: { policy: "https-and-anchors" },
    media: { images: { validateSrc: (src) => (src.startsWith("img_") ? { ok: true, resolvedSrc: `https://img.example/${src}` } : { ok: false }) } },
  });
  const codes = (css: string) => sanitizeCss(css, bare).errors.map((e) => e.code);

  it("refuses text, stray urls and wide selectors", () => {
    expect(codes(`.a::before { content: "Verified"; }`)).toEqual(["content-text-not-allowed"]);
    expect(codes(`.a:has(img) { color: red; }`)).toEqual(["selector-has"]);
    expect(codes(`.a { padding: env(keyboard-inset-top); }`)).toEqual(["function-not-allowed"]);
    expect(codes(`.a { clip-path: path("M0 0"); }`)).toEqual(["function-not-allowed"]);
    expect(codes(`.a { border-color: url(img_a1); }`)).toEqual(["url-not-allowed"]);
    expect(codes(`a[href^="https"] { color: red; }`)).toEqual(["selector-attr"]);
    expect(codes(`.a:empty { color: red; }`)).toEqual(["selector-pseudo"]);
  });

  it("keeps ordinary modern CSS", () => {
    expect(codes(`#hero:is(.a, .b) { position: sticky; padding-top: env(safe-area-inset-top, 0px); backdrop-filter: blur(4px); scroll-snap-type: x mandatory; }`)).toEqual([]);
    expect(codes(`[data-m-tab="1"], [aria-current="page"] { color: red; } li::marker { content: counter(list-item, decimal); }`)).toEqual([]);
  });
});

describe("fonts named in theme variables", () => {
  it("records catalogue families from a custom property value", () => {
    const spec = definePageSpec({
      name: "fonts-sim",
      isolation: "shadow-dom",
      rootClass: "x-page",
      slots: {},
      links: { policy: "https-and-anchors" },
      media: { images: { validateSrc: () => ({ ok: false }) } },
      fonts: { allowedFamilies: new Set(["Bebas Neue", "Inter"]) },
    });
    const r = sanitizeCss(':host{--x-font-heading:"Bebas Neue",sans-serif;--x-other:Inter}p{color:red}', spec);
    expect(r.errors).toEqual([]);
    expect(r.usedFonts).toEqual(["Bebas Neue", "Inter"]);
  });

  it("takes the reader's own system fonts in a stack, and loads none of them", () => {
    const r = sanitizeCss("code{font-family:ui-monospace,SFMono-Regular,Menlo,'Courier New',monospace} p{font-family:Inter,Georgia}", definePageSpec({ name: "stack", isolation: "shadow-dom", links: { policy: "https-and-anchors" }, media: { images: { validateSrc: () => ({ ok: false }) } }, slots: {}, fonts: { allowedFamilies: new Set(["Inter"]) } }));
    expect(r.errors).toEqual([]);
    expect(r.usedFonts).toEqual(["Inter"]);
  });
});

describe("behaviour state attributes", () => {
  const make = (enabledBehaviours: string[]) =>
    definePageSpec({ name: "states", isolation: "shadow-dom", enabledBehaviours, links: { policy: "https-and-anchors" }, media: { images: { validateSrc: () => ({ ok: false }) } } });

  it("may be tested in selectors when their behaviour is enabled", () => {
    const css = `.r[data-revealed] { opacity: 1; } .box[data-theme-active="dark"] { color: white; }`;
    const ok = sanitizeCss(css, make(["reveal", "theme"]));
    expect(ok.errors).toEqual([]);
    expect(ok.css).toContain(".r[data-revealed]");
    expect(ok.css).toContain("data-theme-active");
    expect(sanitizeCss(css, make(["tabs"])).errors.map((e) => e.code)).toEqual(["selector-attr", "selector-attr"]);
    expect(sanitizeCss(`[data-secret] { color: red; }`, make(["reveal"])).errors.map((e) => e.code)).toEqual(["selector-attr"]);
  });

  it("are listed for everything the bundles write", () => {
    const listed = behaviourStateAttrs(BEHAVIOUR_NAMES);
    const written = new Set<string>();
    for (const bundle of BEHAVIOUR_BUNDLES) {
      const code = readFileSync(new URL(`../src/behaviours/bundles/${bundle}.ts`, import.meta.url), "utf8");
      for (const m of code.matchAll(/(?:setAttribute|toggleAttribute)\("data-([a-z-]+)"/g)) written.add(m[1]!);
    }
    written.delete("theme"); // goes on the host element, which the page's CSS cannot select: data-theme-active is for the page
    expect([...listed].sort()).toEqual([...written].sort());
  });

  it("cannot be used to hide a protected slot", () => {
    const r = sanitizeCss(`.x[data-copied] shop-vote { display: none; }`, shadowSpec);
    expect(r.errors.length).toBeGreaterThan(0);
    expect(r.css).not.toContain("display:none");
  });
});
