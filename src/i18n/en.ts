import { createDictionaryFormatter, interpolateTemplate, type IssueParams } from "./types.js";

/** Default English message templates keyed by stable issue code. */
export const EN_MESSAGES: Readonly<Record<string, string>> = {
  // HTML limits & structure
  "html-too-large": "The HTML is larger than the maximum of {max} bytes.",
  "html-too-many-elements": "Too many elements (maximum {max}).",
  "html-too-deep": "Elements are nested too deeply (maximum {max} levels).",
  "html-too-many-errors": "More than {max} HTML errors; stopping error output here.",
  "html-too-many-warnings": "More than {max} HTML warnings; stopping warning output here.",
  "html-text-too-long": "Visible text exceeds the maximum of {max} characters.",
  "html-h1-count": "A page should preferably have exactly one <h1> (currently {count}).",

  // HTML elements & attributes
  "element-not-allowed": "The element <{tag}> is not allowed and was removed.",
  "svg-outside-svg": "SVG element <{tag}> is only allowed inside <svg>.",
  "html-inside-svg": "HTML element <{tag}> is not allowed inside <svg>.",
  "attr-not-allowed": "The attribute \"{attr}\" on <{tag}> is not allowed and was removed.",
  "attr-event-handler": "Event handler \"{attr}\" on <{tag}> is not allowed (no JavaScript).",
  "attr-htmx": "HTMX attribute \"{attr}\" on <{tag}> is not allowed in author HTML.",
  "attr-inline-style-disallowed": "Inline style attributes are not allowed; put styles in the stylesheet.",
  "attr-invalid-value": "The value of \"{attr}\" on <{tag}> is invalid ({reason}).",
  "attr-too-long": "The value of \"{attr}\" on <{tag}> exceeds {max} characters.",
  "attr-id-invalid": "Invalid id \"{value}\" (use letters, digits, - and _, starting with a letter; some names are taken by the site itself).",
  "attr-class-invalid": "Invalid class \"{value}\" dropped.",
  "attr-media-invalid": "The media source on <{tag}> is not allowed ({reason}).",
  "attr-media-limit": "Too many {kind} assets (maximum {max}).",
  "image-alt": "<img> has no alt. Say what the image shows, or write alt=\"\" when it is only decoration.",
  "text-hidden": "Visitors cannot see this text ({reason}), but software can read it. Show it, remove it, or use alt or aria-label for text meant for screen readers.",
  "text-trick-character": "This has invisible characters that change the reading order or hide text. They were removed; type the text again without them.",
  "disclosure-invalid": "ai-disclosure is \"human-only\", \"ai-assisted\" or \"ai-autonomous\".",
  "disclosure-dropped": "The text changed, so \"{value}\" no longer holds and was left out. Send disclosure again for the new text.",
  "attr-src-missing": "<{tag}> has no valid src and was removed.",

  // Links & videos
  "link-needs-item": "href=\"{url}\" is the link to the current item; it only works inside a list template (or on a page about one item).",
  "link-item-whole": "{url} must be the whole href, not part of it.",
  "link-invalid": "The link href \"{href}\" is not allowed ({reason}).",
  "link-domain-not-allowed": "External link domain \"{href}\" is not in the allowlist.",
  "link-text-mismatch": "The link says {shown} but opens {goesTo}. Make the text say where the link goes.",
  "link-too-many": "Too many distinct external links (maximum {max}).",
  "link-required-anchor-missing": "Required link \"{href}\" must appear at least {min} time(s).",
  "video-not-allowed": "Only supported video embeds (YouTube/Vimeo) are allowed in <iframe>.",
  "video-too-many": "Too many video embeds (maximum {max}).",

  // Icons & slots
  "icon-invalid": "Invalid icon name \"{name}\". Use \"set:icon\" (e.g. lucide:rocket).",
  "icon-unknown": "Unknown icon \"{name}\".",
  "icon-size-invalid": "Icon size \"{size}\" is invalid: use a pixel number (20) or a length such as 1.5em.",
  "icon-set-not-allowed": "Icon set \"{set}\" is not allowed.",
  "icon-too-many": "Too many icons (maximum {max}).",
  "slot-unclosed": "<{tag}> has no </{tag}>. It was closed where it stands; write <{tag} …></{tag}>.",
  "slot-unknown": "Unknown slot \"{name}\".",
  "slot-attr-invalid": "Invalid attribute \"{attr}\" on slot \"{name}\": {reason}",
  "slot-missing": "Required slot \"{name}\" must appear at least {min} time(s) (currently {count}).",
  "slot-not-drawn": "The site drew nothing for its slot \"{name}\". That is a fault of the site, not of the page: leave the slot where it is and tell the person.",
  "slot-too-many": "Slot \"{name}\" may appear at most {max} time(s) (currently {count}).",
  "slot-attr-unknown": "Slot \"{name}\" has no attribute \"{attr}\"; it was left out.",
  "slot-in-template": "Slot \"{name}\" is not allowed inside a repeated template; place it outside.",
  "slot-needs-item": "Slot \"{name}\" shows part of one item; place it inside a list template (or on a page about one item).",
  "slot-twice": "Slot \"{name}\" appears more than once; only the first counts.",

  // Behaviours
  "behaviour-unknown": "Unknown behaviour \"{attr}\".{suggestion}",
  "behaviour-disabled": "Behaviour \"{name}\" is not enabled for this page.",
  "behaviour-value-invalid": "The value of \"{attr}\" is not allowed.",
  "behaviour-limit": "Too many behaviour attributes (maximum {max}).",

  // 3D scenes
  "scene-not-enabled": "3D scenes are not available on this page: {found} was refused.",
  "scene-tag": "{found} is not allowed. Put three.js code in <{tag} label=\"what it shows\">…</{tag}>, without a <script> or <canvas>.",
  "scene-label": "<{tag}> needs a label that says what the scene shows, for people who cannot see it.",
  "scene-empty": "<{tag}> has no code. Write the three.js code between the tags.",
  "scene-unclosed": "<{tag}> has no </{tag}>.",
  "scene-in-template": "<{tag}> is not allowed inside a repeated template; place it outside.",
  "scene-too-many": "Too many 3D scenes (maximum {max}).",
  "scene-too-long": "The code of a scene may be at most {max} characters.",
  "scene-too-many-files": "A scene may load at most {max} files.",
  "scene-syntax": "The scene code has a syntax error: {reason}.",
  "scene-module-unknown": "A scene cannot import \"{name}\". Use \"three\", \"three/webgpu\", \"three/tsl\" or \"three/addons/…\".{suggestion}",
  "scene-name-unknown": "three.js {version} has no \"{name}\" in \"{module}\".{suggestion}",
  "scene-import-dynamic": "import() in a scene takes one plain string.",
  "scene-import-meta": "import.meta does not exist in a scene.",
  "scene-export": "A scene is not imported by anything: remove the export.",
  "scene-file-refused": "The scene cannot load \"{url}\" ({reason}).",
  "scene-file-built": "This address is put together while the scene runs, so the file cannot be handed to it. Write each full address as one plain string.",
  "scene-reduced-motion": "The scene moves for everyone. Check page.reducedMotion and draw a still image when it is true.",
  "scene-scroll-trap": "These controls take the scroll wheel, so visitors get stuck on the scene. Set controls.enableZoom = false.",

  // Inline styles & CSS general
  "css-too-large": "The stylesheet exceeds the maximum of {max} bytes.",
  "css-parse-error": "Could not parse this CSS syntax.",
  "css-too-many-rules": "Too many CSS rules (maximum {max}).",
  "css-too-many-declarations": "Too many CSS declarations (maximum {max}).",
  "css-too-many-errors": "More than {max} CSS errors; stopping error output here.",
  "css-too-many-warnings": "More than {max} CSS warnings; stopping warning output here.",
  "css-escape-not-allowed": "CSS escapes are not allowed in {where}.",
  "css-important-stripped": "!important on \"{prop}\" was removed.",
  "css-important-many": "Lots of !important declarations ({count}). Prefer cleaner specificity.",
  "css-invalid-value": "Declaration \"{prop}\" has an invalid CSS value.",
  "css-empty-rule": "Rule has no remaining valid declarations and was dropped.",

  // At-rules
  "at-rule-not-allowed": "@{name} is not allowed.",
  "at-rule-too-deep": "Nested at-rules may be at most {max} levels deep.",
  "media-query-not-allowed": "This @media query is not allowed ({reason}).",
  "container-query-not-allowed": "This @container query is not allowed ({reason}).",
  "supports-not-allowed": "This @supports condition is not allowed.",
  "keyframes-nested": "Put @keyframes at the top level, not inside @media, @container, or @supports.",
  "keyframes-name": "Give @keyframes a plain name (letters, digits, - and _).",
  "keyframes-invalid": "Only from, to, or percentages are allowed inside @keyframes.",

  // Selectors
  "too-many-selectors": "At most {max} selectors per rule.",
  "selector-too-complex": "This selector is too complex (maximum {compounds} parts / {simples} simple selectors).",
  "selector-combinator": "The combinator \"{combinator}\" is not allowed.",
  "selector-host": "{reason}",
  "root-property": "{prop} is not allowed on the page's root: the root stays where the site puts it. Style an element inside it instead.",
  "selector-not-scoped": "This selector is not allowed. Start with a valid element, class, id, or :host/:scope.",
  "selector-element": "Selecting element <{tag}> is not allowed.",
  "selector-class": "Invalid class selector \".{name}\".",
  "selector-id": "Invalid id selector \"#{name}\".",
  "selector-attr": "Attribute selector [{name}] is not allowed.",
  "selector-pseudo": "Pseudo-class or pseudo-element \"{name}\" is not allowed.",
  "selector-universal": "\"*\" is not allowed inside :not().",

  // Properties, values & security
  "property-not-allowed": "Property \"{prop}\" is not allowed.",
  "host-custom-prop-only": ":host may only set CSS custom properties (--*).",
  "function-not-allowed": "Function \"{name}()\" is not allowed.",
  "var-not-allowed": "var() is not allowed in \"{prop}\".",
  "url-not-allowed": "url() value \"{url}\" is not allowed ({reason}).",
  "string-not-allowed": "Strings are not allowed in \"{prop}\".",
  "string-too-long": "String exceeds {max} characters.",
  "position-not-allowed": "position: {value} is not allowed (fixed positioning is blocked).",
  "z-index-range": "z-index must be between -{max} and {max}.",
  "z-index-invalid": "Invalid z-index value.",
  "number-range": "Numeric value in \"{prop}\" is outside the allowed range.",
  "font-not-allowed": "Font family \"{family}\" is not in the allowed font catalogue.",
  "font-too-many": "At most {max} font families per page.",
  "hidden-text": "Large negative text-indent is not allowed.",
  "selector-has": "The :has() selector is not allowed.",
  "selector-hook-class": "\".{name}\" is not one of the page's documented classes. Use the listed classes.",
  "selector-not-hooked": "Start every selector at one of the page's documented classes (like {hooks}) or :host.",
  "content-text-not-allowed": "content may not draw text: use none, normal, \"\", a quote keyword or one counter() with a digit or bullet style.",
  "video-autoplay": "Videos start when the visitor clicks: autoplay was left out.",
  "video-title": "Give every video a title that says what it shows.",
  "link-contact": "Email and phone links are not part of a page ({href}). {hint}",
  "markdown-link": "Markdown line {line}: {url} is not on the page. The markdown links only to addresses the page itself links to.",
  "markdown-contact": "Markdown line {line}: email and phone links are not part of a page, not in the markdown either. {hint}",
  "data-attribute-dropped": "{attr} does nothing and was left out. Behaviours use data-{prefix}-….",
  "content-not-allowed": "This content value is not allowed.",

  // Protected slot anti-hiding
  "protected-slot-hidden": "Cannot hide protected slot with {reason}.",
  "protected-slot-covered": "{layer} lies over a protected slot{where}. Put it behind the content with z-index: -1, make it smaller, or give the slot's container position: relative and a higher z-index. A see-through decoration may stay on top with pointer-events: none.",
  "protected-slot-disabled": "Cannot disable pointer interaction on protected slot.",
  "protected-slot-var": "var() is not allowed in \"{prop}\" on a protected slot.",

  // Broken or unfinished HTML
  "html-broken-tag": "{what}, so what follows is read as part of it.",
  "html-end-unmatched": "</{tag}> closes nothing: there is no open <{tag}> here. Remove it, or add the start tag.",
  "html-unclosed": "<{tag}> is not closed before {by}. Add </{tag}> where it should end.",
  "html-block-in-p": "A <p> cannot hold a <{tag}>: the browser ends the paragraph first, so its styles stop here. Use a <div> instead of the <p>.",
  "html-nested": "<{tag}> cannot stand inside <{outer}>: browsers move it out or cannot tell which one was clicked. Put them next to each other.",
  "html-table-part": "<{tag}> only works inside a <table>; browsers leave the tag out here.",
  "html-moved-from-table": "{found} stands directly in <{parent}>, so the browser moves it above the table. Put it in a <td>.",
  "attr-twice": "<{tag}> has two {attr} attributes; browsers use only the first. Put both values in one.",
  "id-twice": "The id \"{id}\" is already used in line {line}. Give each element its own id.",
  "link-dead": "This link goes nowhere (href=\"#\"). Give it an address, or an #id on this page.",
  "link-anchor-missing": "Nothing on the page has the id \"{id}\", so this link does nothing.",
  "text-placeholder": "\"{text}\" looks like placeholder text. Replace it with the real text.",

  // Readable and usable for everyone
  "name-missing": "<{tag}> has no name, so a screen reader cannot say what it does. Add text, an aria-label, or an alt or label on the picture in it.",
  "heading-skipped": "<{tag}> follows <{before}> in line {line} and skips a level. Use <{use}> and set its size in the CSS.",
  "contrast-low": "The text in {element} is hard to read{where}: {text} on {background} has a contrast of {ratio}, and it needs {needed}. {use} would be enough.",
  "text-tiny": "The text in {element} is {size}px. Make it at least 12px.",
  "focus-invisible": "Line {line} of the CSS takes the outline away, so people who use a keyboard cannot see that {element} has the focus. Add a :focus-visible rule with a clear outline.",
  "wider-than-phone": "{element} does not fit on a phone: {what}. What sticks out is cut off or makes the page scroll sideways. {fix}",
};

export const enFormatter = createDictionaryFormatter(EN_MESSAGES);

export function enMessage(code: string, params?: IssueParams): string {
  const tpl = EN_MESSAGES[code];
  return tpl ? interpolateTemplate(tpl, params) : code;
}
