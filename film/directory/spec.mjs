// What this made-up directory allows on a page, and how it reads one from its folder: pages/<name>/page.html, page.css and
// page.json ({ alt, fonts: [{ family, file, weight, license }] }, the files in ../fonts). Pictures are img/<name>-*.webp.
import { existsSync, readFileSync } from "node:fs";
import { definePageSpec, renderPage } from "../../dist/index.js";
import { BASE_CSS } from "../../dist/behaviours/index.js";

const here = (path) => new URL(path, import.meta.url);
export const NAMES = ["rosa", "sushi", "steak", "soup", "ramen", "pancake", "herring", "taco", "thali", "gelato", "nomenu", "garden"];
export const CLAIM = "<strong>Best pizza in town.</strong>";
export const SITE = BASE_CSS + readFileSync(here("site.css"), "utf8");
export const read = (name) => ({
  html: readFileSync(here(`pages/${name}/page.html`), "utf8").trimEnd(),
  css: readFileSync(here(`pages/${name}/page.css`), "utf8").trimEnd(),
  ...JSON.parse(readFileSync(here(`pages/${name}/page.json`), "utf8")),
});
export const face = ({ family, file, weight }, dir) => `@font-face { font-family: "${family}"; src: url(${dir}${file}.woff2); font-weight: ${weight}; }`;

const SLOTS = { book: `<button class="site-book" type="button">Book a table</button>`, report: `<button class="site-report" type="button">Report this page</button>` };
export const specFor = (fonts, min) => definePageSpec({
  name: "directory",
  isolation: "shadow-dom",
  enabledBundles: ["core"],
  slots: {
    book: { protected: true, cardinality: { min, max: 1 }, description: "The button to book a table. The site draws it." },
    report: { protected: true, cardinality: { min, max: 1 }, description: "The button to report the page. The site draws it." },
  },
  links: { policy: "https-and-anchors" },
  media: { images: { max: 12, validateSrc: (src) => (/^img\/[a-z0-9-]+\.webp$/.test(src) && existsSync(here(src)) ? { ok: true, resolvedSrc: src } : { ok: false, reason: "use img/<name>.webp, a picture that exists" }) } },
  fonts: { allowedFamilies: new Set(["Anton", ...fonts.map((f) => f.family)]), maxFonts: 3 },
});
/** `min`: how many of each of the site's buttons a page has to place. */
export const check = (page, min = 1) => renderPage(specFor(page.fonts ?? [], min), { html: page.html, css: page.css, fonts: page.fonts?.map((f) => f.family) }, { skipCardinalityChecks: false, baseCss: BASE_CSS, resolveSlots: (uses) => new Map(uses.map((u) => [u, SLOTS[u.name]])) });
