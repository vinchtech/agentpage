// How the film reads one website from its folder, and the rules its example pages are checked against.
// pages/<site>/scene.js            what the film shows of this site, and when
// pages/<site>/slots.json, .css    the parts the site draws itself inside a page: { "price": "<span class=\"keep …\">…</span>" }
// pages/<site>/<page>/page.html, page.css, page.json: { alt, fonts: [{ family, file, weight }], screens: { wide, tall }, variants }
//   screens: how many screens long the page is. variants: 3 adds variant-1.css to variant-3.css, one page for each.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { definePageSpec, renderPage } from "../../dist/index.js";
import { BASE_CSS } from "../../dist/behaviours/index.js";

const here = (path) => new URL(path, import.meta.url);
const text = (path, otherwise = "") => (existsSync(here(path)) ? readFileSync(here(path), "utf8").trimEnd() : otherwise);
export const SITES = ["elatage", "shippibility", "manolea", "derivite", "mijnpopup", "games", "peperbus", "wall"];
export const face = ({ family, file, weight }) => `@font-face { font-family: "${family}"; src: url(../fonts/${file}.woff2); font-weight: ${weight}; }`;

/** Everything the film needs of one site, or the reasons why a page is refused. */
export async function build(site) {
  const slots = JSON.parse(text(`pages/${site}/slots.json`, "{}")), pages = {}, problems = [], faces = new Set();
  for (const name of readdirSync(here(`pages/${site}`), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort()) {
    const at = `pages/${site}/${name}`, { alt, fonts = [], screens = {}, variants = 0 } = JSON.parse(text(`${at}/page.json`));
    const spec = definePageSpec({
      name: site,
      isolation: "shadow-dom",
      enabledBundles: ["core"],
      slots: Object.fromEntries(Object.keys(slots).map((slot) => [slot, { protected: true, cardinality: { max: 1 }, description: `The site draws this: ${slot}.` }])),
      links: { policy: "https-and-anchors" },
      media: { images: { max: 16, validateSrc: (src) => (/^img\/[a-z0-9-]+\.webp$/.test(src) && existsSync(here(src)) ? { ok: true, resolvedSrc: src } : { ok: false, reason: "use img/<name>.webp, a picture that exists" }) } },
      fonts: { allowedFamilies: new Set(["Archivo", ...fonts.map((f) => f.family)]), maxFonts: 4 },
    });
    fonts.forEach((f) => faces.add(face(f)));
    for (let v = variants ? 1 : 0; v <= variants; v++) {
      const css = text(`${at}/page.css`) + (v ? `\n${text(`${at}/variant-${v}.css`)}` : ""), id = v ? `${name}-${v}` : name;
      const result = await renderPage(spec, { html: text(`${at}/page.html`), css, fonts: fonts.map((f) => f.family) }, { skipCardinalityChecks: false, baseCss: BASE_CSS, resolveSlots: (uses) => new Map(uses.map((u) => [u, slots[u.name]])) });
      problems.push(...result.errors.map((p) => ({ page: id, bad: true, ...p })), ...result.warnings.map((p) => ({ page: id, ...p })));
      pages[id] = { css: result.css, body: result.bodyHtml, alt, screens: { wide: 1, tall: 1, ...screens } };
    }
  }
  const style = BASE_CSS + text("site.css") + "\n" + text(`pages/${site}/slots.css`);
  return { pages, problems, style, faces: [...faces].join("\n"), pictures: [...new Set((JSON.stringify(pages) + style).match(/img\/[a-z0-9-]+\.webp/g))] };
}
