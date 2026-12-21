import { createDictionaryFormatter } from "./types.js";

/** Dutch message dictionary for AgentPage issue codes (used by Manolea, Mijn Pop-up, Derivite). */
export const NL_MESSAGES: Readonly<Record<string, string>> = {
  // HTML limits & structure
  "html-too-large": "De HTML is groter dan het maximum van {max} bytes.",
  "html-too-many-elements": "Te veel elementen (maximaal {max}).",
  "html-too-deep": "Elementen zijn te diep genest (maximaal {max} niveaus).",
  "html-too-many-errors": "Meer dan {max} HTML-fouten; verdere meldingen zijn weggelaten.",
  "html-too-many-warnings": "Meer dan {max} HTML-waarschuwingen; verdere meldingen zijn weggelaten.",
  "html-text-too-long": "De zichtbare tekst is langer dan het maximum van {max} tekens.",
  "html-h1-count": "Een pagina heeft bij voorkeur precies één <h1> (nu {count}).",

  // HTML elements & attributes
  "element-not-allowed": "Het element <{tag}> is niet toegestaan en is verwijderd.",
  "svg-outside-svg": "Het SVG-element <{tag}> mag alleen binnen <svg> staan.",
  "html-inside-svg": "Het HTML-element <{tag}> mag niet binnen <svg> staan.",
  "attr-not-allowed": "Het attribuut \"{attr}\" op <{tag}> is niet toegestaan en is verwijderd.",
  "attr-event-handler": "Event handler \"{attr}\" op <{tag}> is niet toegestaan (geen JavaScript).",
  "attr-htmx": "Het HTMX-attribuut \"{attr}\" op <{tag}> is niet toegestaan in eigen HTML.",
  "attr-inline-style-disallowed": "Inline style-attributen zijn niet toegestaan; zet stijlen in de stylesheet.",
  "attr-invalid-value": "De waarde van \"{attr}\" op <{tag}> is ongeldig ({reason}).",
  "attr-too-long": "De waarde van \"{attr}\" op <{tag}> is langer dan {max} tekens.",
  "attr-id-invalid": "Ongeldig id \"{value}\" (gebruik letters, cijfers, - en _, beginnend met een letter; sommige namen gebruikt de site zelf).",
  "attr-class-invalid": "Ongeldige klasse \"{value}\" verwijderd.",
  "attr-media-invalid": "De mediabron op <{tag}> is niet toegestaan ({reason}).",
  "attr-media-limit": "Te veel {kind}-bestanden (maximaal {max}).",
  "attr-src-missing": "<{tag}> heeft geen geldige src en is verwijderd.",

  // Links & videos
  "link-needs-item": "href=\"{url}\" is de link naar het huidige item; dat werkt alleen binnen het sjabloon van een lijst (of op een pagina over één item).",
  "link-item-whole": "{url} moet de hele href zijn, niet een deel ervan.",
  "link-invalid": "De link href \"{href}\" is niet toegestaan ({reason}).",
  "link-not-single-destination": "Externe link \"{href}\" moet verwijzen naar de officiële product-URL.",
  "link-domain-not-allowed": "Het domein van \"{href}\" staat niet op de toegestane lijst.",
  "link-too-many": "Te veel verschillende externe links (maximaal {max}).",
  "link-required-anchor-missing": "De verplichte link \"{href}\" moet minimaal {min} keer voorkomen.",
  "video-not-allowed": "Alleen ondersteunde video-embeds (YouTube/Vimeo) zijn toegestaan in <iframe>.",
  "video-too-many": "Te veel video-embeds (maximaal {max}).",

  // Icons & slots
  "icon-invalid": "Ongeldige icoonnaam \"{name}\". Gebruik \"set:icon\" (bijv. lucide:rocket).",
  "icon-unknown": "Onbekend icoon \"{name}\".",
  "icon-size-invalid": "Icoongrootte \"{size}\" klopt niet: gebruik een getal in pixels (20) of een lengte zoals 1.5em.",
  "icon-set-not-allowed": "De iconenset \"{set}\" is niet toegestaan.",
  "icon-too-many": "Te veel iconen (maximaal {max}).",
  "slot-unclosed": "<{tag}> heeft geen </{tag}>. Hij is daar gesloten; schrijf <{tag} …></{tag}>.",
  "slot-unknown": "Onbekend slot \"{name}\".",
  "slot-attr-invalid": "Ongeldig attribuut \"{attr}\" op slot \"{name}\": {reason}",
  "slot-missing": "Het verplichte slot \"{name}\" moet minimaal {min} keer voorkomen (nu {count}).",
  "slot-too-many": "Het slot \"{name}\" mag maximaal {max} keer voorkomen (nu {count}).",
  "slot-attr-unknown": "Het slot \"{name}\" heeft geen attribuut \"{attr}\"; het is weggelaten.",
  "slot-in-template": "Het slot \"{name}\" mag niet binnen een herhaald sjabloon staan; zet het erbuiten.",
  "slot-needs-item": "Het slot \"{name}\" toont een deel van één item; zet het binnen het sjabloon van een lijst (of op een pagina over één item).",
  "slot-twice": "Het slot \"{name}\" staat er vaker dan één keer; alleen de eerste telt.",

  // Behaviours
  "behaviour-unknown": "Onbekend gedrag \"{attr}\".{suggestion}",
  "behaviour-disabled": "Het gedrag \"{name}\" is op deze pagina niet ingeschakeld.",
  "behaviour-value-invalid": "De waarde van \"{attr}\" is niet toegestaan.",
  "behaviour-limit": "Te veel gedragsattributen (maximaal {max}).",

  // Inline styles & CSS general
  "css-too-large": "De stylesheet is groter dan het maximum van {max} bytes.",
  "css-parse-error": "Deze CSS kan niet worden gelezen.",
  "css-too-many-rules": "Te veel CSS-regels (maximaal {max}).",
  "css-too-many-declarations": "Te veel CSS-declaraties (maximaal {max}).",
  "css-too-many-errors": "Meer dan {max} CSS-fouten; verdere meldingen zijn weggelaten.",
  "css-too-many-warnings": "Meer dan {max} CSS-waarschuwingen; verdere meldingen zijn weggelaten.",
  "css-escape-not-allowed": "CSS-escapes zijn niet toegestaan in {where}.",
  "css-important-stripped": "!important op \"{prop}\" is verwijderd.",
  "css-important-many": "Veel !important-declaraties ({count}). Gebruik liever eenvoudigere selectors.",
  "css-invalid-value": "Declaratie \"{prop}\" heeft een ongeldige CSS-waarde.",
  "css-empty-rule": "Regel heeft geen geldige declaraties meer en is verwijderd.",

  // At-rules
  "at-rule-not-allowed": "@{name} is niet toegestaan.",
  "at-rule-too-deep": "Geneste @-regels mogen maximaal {max} niveaus diep zijn.",
  "media-query-not-allowed": "Deze @media-query is niet toegestaan ({reason}).",
  "container-query-not-allowed": "Deze @container-query is niet toegestaan ({reason}).",
  "supports-not-allowed": "Deze @supports-voorwaarde is niet toegestaan.",
  "keyframes-nested": "Zet @keyframes bovenaan, niet binnen @media, @container of @supports.",
  "keyframes-name": "Geef @keyframes een gewone naam (letters, cijfers, - en _).",
  "keyframes-invalid": "Gebruik in @keyframes alleen from, to of percentages.",

  // Selectors
  "too-many-selectors": "Maximaal {max} selectors per regel.",
  "selector-too-complex": "Deze selector is te complex (maximaal {compounds} delen / {simples} simpele selectors).",
  "selector-combinator": "De combinator \"{combinator}\" is niet toegestaan.",
  "selector-host": "{reason}",
  "root-property": "{prop} mag niet op de pagina zelf: die blijft staan waar de site hem zet. Geef een element erin deze stijl.",
  "selector-not-scoped": "Deze selector is niet toegestaan. Begin met een geldig element, klasse, id of :host/:scope.",
  "selector-element": "Het selecteren van element <{tag}> is niet toegestaan.",
  "selector-class": "Ongeldige klasseselector \".{name}\".",
  "selector-id": "Ongeldige id-selector \"#{name}\".",
  "selector-attr": "Attribuutselector [{name}] is niet toegestaan.",
  "selector-pseudo": "Pseudo-klasse of pseudo-element \"{name}\" is niet toegestaan.",
  "selector-universal": "\"*\" is niet toegestaan binnen :not().",

  // Properties, values & security
  "property-not-allowed": "De eigenschap \"{prop}\" is niet toegestaan.",
  "host-custom-prop-only": ":host mag alleen CSS-variabelen (--*) instellen.",
  "function-not-allowed": "De functie \"{name}()\" is niet toegestaan.",
  "var-not-allowed": "var() is niet toegestaan in \"{prop}\".",
  "url-not-allowed": "De url()-waarde \"{url}\" is niet toegestaan ({reason}).",
  "string-not-allowed": "Tekststrings zijn niet toegestaan in \"{prop}\".",
  "string-too-long": "De string is langer dan {max} tekens.",
  "position-not-allowed": "position: {value} is niet toegestaan (fixed positionering is geblokkeerd).",
  "z-index-range": "z-index moet tussen -{max} en {max} liggen.",
  "z-index-invalid": "Ongeldige z-index-waarde.",
  "number-range": "Numerieke waarde in \"{prop}\" valt buiten het toegestane bereik.",
  "font-not-allowed": "Het lettertype \"{family}\" staat niet in de toegestane lettertypelijst.",
  "font-too-many": "Maximaal {max} lettertypen per pagina.",
  "hidden-text": "Een grote negatieve text-indent is niet toegestaan.",
  "selector-has": "De selector :has() is niet toegestaan.",
  "selector-hook-class": "\".{name}\" is geen vaste klasse van de pagina. Gebruik de klassen uit de lijst.",
  "selector-not-hooked": "Begin elke selector bij een vaste klasse van de pagina (zoals {hooks}) of bij :host.",
  "content-text-not-allowed": "content mag geen tekst tonen: gebruik none, normal, \"\", een aanhalingsteken-sleutelwoord of één counter() met cijfers of opsommingstekens.",
  "video-autoplay": "Video's starten pas als de bezoeker erop klikt: autoplay is weggelaten.",
  "video-title": "Geef elke video een title die zegt wat erin te zien is.",
  "link-contact": "Links naar e-mail en telefoon horen niet op een pagina ({href}). {hint}",
  "markdown-link": "Markdown regel {line}: {url} staat niet op de pagina. De markdown linkt alleen naar adressen waar de pagina zelf naar linkt.",
  "markdown-contact": "Markdown regel {line}: e-mail en telefoon horen niet op een pagina, ook niet in de markdown. {hint}",
  "data-attribute-dropped": "{attr} doet niets en is weggelaten. Gedragingen gebruiken data-{prefix}-….",
  "content-not-allowed": "Deze content-waarde is niet toegestaan.",

  // Protected slot anti-hiding
  "protected-slot-hidden": "Een beschermd slot mag niet verborgen worden ({reason}).",
  "protected-slot-disabled": "Interactie op een beschermd slot mag niet worden uitgeschakeld.",
  "protected-slot-var": "var() is niet toegestaan in \"{prop}\" op een beschermd slot.",
};

/** Issue formatter translating standard AgentPage issue codes into Dutch. */
export const nlFormatter = createDictionaryFormatter(NL_MESSAGES);
