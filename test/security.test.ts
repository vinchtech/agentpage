import { parseFragment, type DefaultTreeAdapterTypes as Tree } from "parse5";
import { describe, expect, it } from "vitest";
import { BEHAVIOUR_CATALOG, type BehaviourContract } from "../src/behaviours/manifest.js";
import { renderPage } from "../src/render/index.js";
import { sanitizeCss } from "../src/sanitize/css.js";
import { sanitizeHtml } from "../src/sanitize/html.js";
import { onePiece } from "../src/sanitize/index.js";
import { definePageSpec } from "../src/spec/index.js";

const securedSpec = definePageSpec({
  name: "security-test",
  isolation: "shadow-dom",
  rootClass: "ap-page",
  slots: {
    vote: {
      tag: "shop-vote",
      protected: true,
      protectedClasses: ["shop-vote", "shop-vote-btn", "shop-vote-count"],
      interactive: "htmx",
    },
  },
  links: { policy: "https-and-anchors" },
  media: {
    images: {
      validateSrc: (src) => (src.startsWith("/media/") ? { ok: true, resolvedSrc: src } : { ok: false }),
    },
  },
});

describe("security boundaries", () => {
  it("judges an address as a browser reads it, wherever it stands", async () => {
    const asked: string[] = [];
    const spec = definePageSpec({
      name: "t",
      isolation: "shadow-dom",
      enabledBundles: ["core"],
      links: { policy: "https-and-anchors", allowRelativePaths: true, resolve: (href) => (asked.push(href), /evil/.test(href) ? { refuse: "not a site we link to" } : undefined) },
      media: { images: { validateSrc: (s) => (s.startsWith("/") && !s.startsWith("//") ? { ok: true, resolvedSrc: s } : { ok: false, reason: "own images only" }) } },
    });
    const places: Record<string, (address: string) => { html: string; css?: string }> = {
      link: (a) => ({ html: `<a href="${a}">x</a>` }),
      "share button": (a) => ({ html: `<button data-b-share data-b-share-url="${a}">x</button>` }),
      image: (a) => ({ html: `<img src="${a}" alt="x">` }),
      background: (a) => ({ html: "<p>x</p>", css: `p{background:url("${a.replace("&#9;", "\t").replace("\\", "\\\\")}")}` }),
    };
    for (const [place, write] of Object.entries(places)) {
      for (const address of ["https:/evil.example/x", "https:evil.example/x", "ht&#9;tps://evil.example/x", "/\\evil.example/x", "/&#9;/evil.example/x", "//evil.example/x"]) {
        expect((await renderPage(spec, { css: "", ...write(address) })).errors, `${place}: ${address}`).not.toEqual([]);
      }
      expect((await renderPage(spec, { css: "", ...write("/own.png") })).errors, place).toEqual([]);
    }
    expect(new Set(asked)).toEqual(new Set(["https://evil.example/x", "/own.png"]));
  });

  it("lets no address into CSS or SVG paint that it can't read", async () => {
    for (const css of ['.a{--u:"https://evil.example/a.png";background-image:image-set(var(--u) 1x)}', '.a{background-image:image-set("https://evil.example/a.png" 1x)}', ".a{background:u\\72l(https://evil.example/a.png)}"]) {
      const { css: out, errors } = sanitizeCss(css, securedSpec);
      expect(errors.length, css).toBeGreaterThan(0);
      expect(out, css).not.toMatch(/image-set|u\\72l|url\(/);
    }
    for (const paint of ["u\\72l(https://evil.example/a.svg#x)", "url(https://evil.example/a.svg#x", "url(https://evil.example/a.svg#x)"]) {
      const { html, errors } = sanitizeHtml(`<svg viewBox="0 0 1 1"><rect fill="${paint}" mask="${paint}" width="1" height="1"/></svg>`, securedSpec);
      expect(errors.length, paint).toBeGreaterThan(0);
      expect(html, paint).not.toContain("evil");
    }
    expect(sanitizeHtml('<svg viewBox="0 0 1 1"><rect fill="url(#x)" width="1" height="1"/></svg>', securedSpec).errors).toEqual([]);
  });

  it("holds an address in a behaviour to the site's rule for that kind of file", async () => {
    const own = { validateSrc: (s: string) => (s.startsWith("/media/mine") ? { ok: true as const, resolvedSrc: s } : { ok: false as const, reason: "only your own" }) };
    const spec = definePageSpec({ name: "t", isolation: "shadow-dom", enabledBundles: ["media", "showcase"], links: { policy: "https-and-anchors" }, media: { images: own, audio: { max: 1, ...own }, video: { ...own, embeds: { youtube: true, max: 1 } } } });
    const places: Record<string, (a: string) => string> = {
      "webp": (a) => `<div data-b-hover-swap="${a}"><img src="/media/mine.webp" alt="x"></div>`,
      "mp3": (a) => `<div data-b-audio="${a}"></div>`,
      "mp4": (a) => `<div data-b-video-facade="${a}"></div>`,
      "ogg": (a) => `<div data-b-tour="auto; audio: ${a}"><div data-b-scene>one</div></div>`,
    };
    for (const [type, write] of Object.entries(places)) {
      const run = async (a: string) => (await renderPage(spec, { html: write(a), css: "" })).errors.length;
      expect(await run(`/media/mine.${type}`), type).toBe(0);
      expect(await run(`/media/theirs.${type}`), type).toBe(1);
    }
    expect((await renderPage(spec, { html: '<div data-b-video-facade="https://player.vimeo.com/video/12345678"></div>', css: "" })).errors).toHaveLength(1);
    // One that no contract names is refused, whatever the behaviour would do with it.
    for (const html of ['<div data-b-carousel="to: https://evil.example/a.webp">x</div>', '<div data-b-tour="x: //evil.example/a.ogg"><div data-b-scene>one</div></div>', '<div data-b-hotspots><button data-b-pin="javascript:alert(1)">1</button></div>']) {
      const r = await renderPage(spec, { html, css: "" });
      expect(r.errors.map((e) => e.code), html).toEqual(["behaviour-value-address"]);
      expect(r.html, html).not.toMatch(/evil|javascript/);
    }
  });

  it("refuses a protected part where a behaviour puts something else", async () => {
    const spec = definePageSpec({ name: "t", isolation: "shadow-dom", enabledBundles: ["core", "media", "motion", "showcase"], links: { policy: "https-and-anchors" }, slots: { buy: { protected: true } }, media: { images: { validateSrc: () => ({ ok: false }) }, video: { embeds: { youtube: true } } }, customBehaviours: [{ name: "ticker", replaces: ["", "now"], childAttrs: ["now"] }] });
    const SLOT = '<ap-slot name="buy"></ap-slot>';
    const run = async (html: string) => (await renderPage(spec, { html, css: "" }, { skipCardinalityChecks: false, resolveSlots: () => ({ buy: "<a>Buy</a>" }) })).errors.length;
    let places = 0;
    for (const [name, { replaces }] of [...Object.entries(BEHAVIOUR_CATALOG as Record<string, BehaviourContract>), ["ticker", { replaces: ["", "now"] }] as const]) {
      for (const part of replaces ?? []) {
        places++;
        const at = part === "" ? `<div data-b-${name}="x"><b>${SLOT}</b></div>` : part === "<p>" ? `<div data-b-${name}><p>${SLOT}</p></div>` : `<div data-b-${name}><div data-b-${part}>${SLOT}</div></div>`;
        expect(await run(at), `${name} ${part}`).toBeGreaterThan(0);
      }
    }
    expect(places).toBeGreaterThan(8);
    expect(await run(`<div data-b-dialogue><button data-b-answer="Hi">Hello?</button><p>Ask away</p><p>${SLOT}</p></div>`)).toBe(0);
  });

  it("checks every address in the srcset of a <source> like the src of an <img>", () => {
    const run = (srcset: string) => sanitizeHtml(`<picture><source srcset="${srcset}"><img src="/media/a.png"></picture>`, securedSpec);
    for (const bad of [
      "https://evil.test/a.webp",
      "/media/a.webp 1x, https://evil.test/a.webp 2x",
      "/media/a.webp,https://evil.test/a.webp",
      "/media/a.webp https://evil.test/a.webp",
      "&#104;ttps://evil.test/a.webp",
      "//evil.test/a.webp",
      "",
    ]) {
      const res = run(bad);
      expect(res.errors.map((e) => e.code)).toEqual(["attr-media-invalid"]);
      expect(res.html).not.toContain("srcset");
    }
    const good = run("/media/a.webp 480w,\n /media/b.webp 960w");
    expect(good.errors).toEqual([]);
    expect(good.html).toContain('srcset="/media/a.webp 480w, /media/b.webp 960w"');
    expect(good.media).toEqual(["/media/a.webp", "/media/b.webp", "/media/a.png"]);
  });

  it("strips script, event handlers, javascript/vbscript/data links, and entity-encoded XSS", () => {
    const res = sanitizeHtml(
      `<script>alert(1)</script>
       <img src="/media/a.png" onerror="alert(2)">
       <a href="java&#x09;script:alert(3)">x</a>
       <a href="vbscript:msgbox(1)">y</a>
       <a href="data:text/html,<script>alert(4)</script>">z</a>
       <shop-vote></shop-vote>`,
      securedSpec,
    );
    expect(res.html).not.toContain("<script");
    expect(res.html).not.toContain("alert(1)");
    expect(res.html).not.toContain("onerror");
    expect(res.html).not.toContain("javascript");
    expect(res.html).not.toContain("vbscript");
    expect(res.html).not.toContain("data:text/html");
    expect(res.errors.some((e) => e.code === "attr-event-handler")).toBe(true);
    expect(res.errors.some((e) => e.code === "link-invalid")).toBe(true);
  });

  /** Whether a browser leaves the site around this HTML as it is. */
  const staysInPlace = (html: string): boolean => {
    const [site, ...rest] = parseFragment(`<section><div>${html}</div><footer>x</footer></section>`).childNodes;
    return rest.length === 0 && (site as Tree.Element).childNodes.map((n) => n.nodeName).join() === "div,footer";
  };

  it("keeps a page from ending the elements around it", () => {
    const TAGS = "div div li li dd dt ul dl p button a b h2 table tr td caption section svg summary".split(" ");
    let seed = 7;
    const next = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
    const random = () =>
      Array.from({ length: 4 + next(16) }, () => {
        const tag = TAGS[next(TAGS.length)];
        return next(5) > 2 ? `</${tag}>` : next(6) ? `<${tag}>` : 'x<ap-slot name="vote"></ap-slot>';
      }).join("");
    const pages = ["<ul><li><div><li></div></div></ul>", "<dl><dd><div>a<dt>b</div></div></dl>", "<ul><li><div><table><li>a</table></div></ul>", ...Array.from({ length: 600 }, random)];
    for (const page of pages) {
      const { html, parts } = sanitizeHtml(page, securedSpec, { skipCardinalityChecks: true });
      expect(staysInPlace(html), page).toBe(true);
      expect(staysInPlace(parts.map((p) => (p.kind === "html" ? p.html : "<i>1</i>")).join("")), page).toBe(true);
    }
  });

  it("makes one closed piece of what a host puts together, and leaves all other HTML as it is", () => {
    const button = "<button><div><button>Buy</button></div></button><p>After</p>";
    expect(staysInPlace(button)).toBe(false);
    expect(staysInPlace(onePiece(button))).toBe(true);
    expect(onePiece(button)).toContain("<p>After</p>");
    for (const html of ["<p>a<br>b</p>", "<table><tr><td>1</td></tr></table>", "<P CLASS=a>x</P>", "<ul><li>a<li>b</ul>", '<a title="1 < 2">x</a>\n']) expect(onePiece(html)).toBe(html);
  });

  it("prevents </template> breakout in HTML and attributes", () => {
    const res = sanitizeHtml(
      `<template shadowrootmode="open"><script>alert(1)</script></template>
       <div title="</template><script>alert(2)</script>">Safe</div>
       <shop-vote></shop-vote>`,
      securedSpec,
    );
    expect(res.html).not.toContain("</template>");
    expect(res.html).not.toContain("<script>");
    expect(res.html).toContain("&lt;/template&gt;");
  });

  it("prevents </style> breakout via CSS \\3c escape decoding", () => {
    // Custom properties take strings; content can't draw text at all by default.
    const res = sanitizeCss(`.x { --label: "\\3c/style><script>alert(1)</script>"; }`, securedSpec);
    expect(res.css).not.toMatch(/<[/!]/);
    expect(res.css).toContain("\\3c /style>");
  });

  it("locks down :host to custom properties only and bans position: fixed", () => {
    const res = sanitizeCss(
      `:host { contain: none !important; position: fixed; z-index: 9999; --ok: #000; }
       .overlay { position: fixed; inset: 0; }`,
      securedSpec,
    );
    expect(res.errors.some((e) => e.code === "host-custom-prop-only")).toBe(true);
    expect(res.errors.some((e) => e.code === "position-not-allowed")).toBe(true);
    expect(res.css).toContain(":host{--ok:#000}");
    expect(res.css).not.toContain("contain:none");
    expect(res.css).not.toContain("position:fixed");
  });

  it("blocks every CSS hiding and var() smuggling bypass on protected slots", () => {
    const attacks = [
      `.shop-vote { display: none; }`,
      `.shop-vote-btn { visibility: hidden; }`,
      `shop-vote { visibility: collapse; }`,
      `.shop-vote { opacity: 0.1; }`,
      `.shop-vote { pointer-events: none; }`,
      `.shop-vote { transform: scale(0); }`,
      `.shop-vote { transform: scaleX(0.1); }`,
      `.shop-vote { scale: 0; }`,
      `.shop-vote { width: 0; }`,
      `.shop-vote { max-height: 0px; }`,
      `.shop-vote { font-size: 0; }`,
      `.shop-vote { font-size: 4px; }`,
      `.shop-vote { clip-path: inset(100%); }`,
      `[name="vote"] { display: none; }`,
      `.shop-vote { opacity: var(--hide); }`,
      `.shop-vote { transform: var(--shrink); }`,
      `.shop-vote { width: var(--zero); }`,
      `.shop-vote { font-size: var(--tiny); }`,
      `.shop-vote { overflow: var(--clip); }`,
    ];

    for (const css of attacks) {
      const res = sanitizeCss(css, securedSpec);
      expect(res.errors.length, `expected error for: ${css}`).toBeGreaterThan(0);
      expect(res.css, `expected rule dropped for: ${css}`).toBe("");
    }

    // Legitimate styling on protected slot passes cleanly.
    const ok = sanitizeCss(`.shop-vote { opacity: 0.9; font-size: 14px; color: #fff; background: #111; padding: 8px 12px; }`, securedSpec);
    expect(ok.errors).toEqual([]);
    expect(ok.css).toContain(".shop-vote{opacity:0.9");
  });

  it("strips hx-* from author HTML while preserving server-rendered hx-* inside [data-slot-live]", async () => {
    const rendered = await renderPage(
      securedSpec,
      {
        html: `<button hx-post="/steal" data-hx-get="/leak">Bad</button><shop-vote></shop-vote>`,
      },
      {
        resolveSlots: () => ({
          vote: `<form hx-post="/api/vote" hx-swap="outerHTML"><button>Upvote</button></form>`,
        }),
      },
    );
    expect(rendered.errors.some((e) => e.code === "attr-htmx")).toBe(true);
    expect(rendered.bodyHtml).not.toContain("/steal");
    expect(rendered.bodyHtml).not.toContain("/leak");
    expect(rendered.bodyHtml).toContain('data-slot-live="true"');
    expect(rendered.bodyHtml).toContain('hx-post="/api/vote"');
  });

  it("applies transformText blind redaction across text nodes, alt, title, aria-label, toc, and extracted text", async () => {
    const redact = (t: string) => t.replace(/\bAlice Smith\b/g, "Candidate 042").replace(/\bAdyen\b/g, "Confidential Fintech");
    const rendered = await renderPage(
      securedSpec,
      {
        html: `<h1 title="CV of Alice Smith">Alice Smith at Adyen</h1>
               <img src="/media/portrait.webp" alt="Photo of Alice Smith" aria-label="Alice Smith">
               <p>Worked at Adyen for 5 years.</p>
               <shop-vote></shop-vote>`,
      },
      {
        transformText: redact,
      },
    );

    expect(rendered.bodyHtml).not.toContain("Alice Smith");
    expect(rendered.bodyHtml).not.toContain("Adyen");
    expect(rendered.text).not.toContain("Alice Smith");
    expect(rendered.text).not.toContain("Adyen");
    expect(rendered.toc[0]?.text).toBe("Candidate 042 at Confidential Fintech");
    expect(rendered.bodyHtml).toContain("Candidate 042");
    expect(rendered.bodyHtml).toContain("Confidential Fintech");
  });
});
