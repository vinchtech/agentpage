// Minimal unopinionated base styles for `.ap-b-*` controls (injected first in the shadow root,
// or in the head of a page without one, so author stylesheets can freely restyle every control) plus EN/NL accessible UI strings.

export const BASE_CSS =
  // Filter, tabs and drawer hide with the hidden attribute; an author's display must not bring those back.
  "[hidden]{display:none!important}" +
  ".ap-b-tablist{display:flex;flex-wrap:wrap;gap:.5rem;margin-bottom:1rem}" +
  ".ap-b-tab{border:1px solid currentColor;background:transparent;color:inherit;border-radius:999px;padding:.4rem 1rem;cursor:pointer;font:inherit}" +
  ".ap-b-tab[aria-selected=true],.ap-b-filter[aria-pressed=true],.ap-b-sort[aria-pressed=true]{background:color-mix(in srgb,currentColor 14%,transparent);box-shadow:inset 0 0 0 1px currentColor;font-weight:600}" +
  ".ap-b-expand-btn,.ap-b-switch-btn,.ap-b-theme-toggle,.ap-b-filter,.ap-b-sort,.ap-b-zoom-btn,.ap-b-video-play{border:1px solid currentColor;background:transparent;color:inherit;border-radius:999px;padding:.35rem .85rem;cursor:pointer;font:inherit;line-height:1.2}" +
  ".ap-b-clamped{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:var(--ap-expand-lines,4);overflow:hidden}" +
  ".ap-b-expand-btn{margin-top:.65rem}" +
  ".ap-b-switch,.ap-b-filters{display:flex;flex-wrap:wrap;gap:.45rem;margin-bottom:1rem}" +
  ".ap-b-switch-btn[aria-pressed=true]{background:currentColor}.ap-b-switch-btn[aria-pressed=true]>span{filter:invert(1)}" +
  ".ap-b-track{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scroll-behavior:smooth;scrollbar-width:none}" +
  ".ap-b-track::-webkit-scrollbar{display:none}" +
  ".ap-b-track>*{flex:0 0 100%;scroll-snap-align:start}" +
  ".ap-b-carousel{position:relative}" +
  ".ap-b-prev,.ap-b-next{position:absolute;top:50%;transform:translateY(-50%);border:0;border-radius:999px;width:2.5rem;height:2.5rem;cursor:pointer;background:rgba(0,0,0,.55);color:#fff;font-size:1.25rem;line-height:1}" +
  ".ap-b-prev{left:.5rem}.ap-b-next{right:.5rem}" +
  // Small dots, each with 24px of its own to tap.
  ".ap-b-dots{display:flex;flex-wrap:wrap;gap:1rem;justify-content:center;margin-top:.75rem}" +
  ".ap-b-dot{position:relative;width:.6rem;height:.6rem;border-radius:999px;border:0;padding:0;cursor:pointer;color:inherit;background:currentColor;opacity:.3}" +
  ".ap-b-dot::after{content:\"\";position:absolute;inset:-.5rem}" +
  ".ap-b-dot[aria-current=true]{opacity:1}" +
  ".ap-b-before-after{position:relative;display:grid}.ap-b-before-after>*:not(input){grid-area:1/1;width:100%;height:auto}" +
  ".ap-b-range{position:absolute;inset:auto 0 .75rem;width:80%;margin:0 auto}" +
  ".ap-b-lightbox{max-width:92vw;max-height:92vh;padding:1rem;border:0;border-radius:.75rem;background:rgba(12,12,14,.94);color:#fff}" +
  ".ap-b-lightbox::backdrop{background:rgba(0,0,0,.75)}" +
  ".ap-b-lightbox img{max-width:85vw;max-height:76vh;display:block;margin:0 auto;object-fit:contain}" +
  ".ap-b-lightbox-trigger{cursor:zoom-in}" +
  ".ap-b-drawer{max-width:min(92vw,32rem);padding:1.25rem;border:1px solid rgba(128,128,128,.35);border-radius:.75rem}" +
  ".ap-b-audio-player{display:flex;flex-wrap:wrap;align-items:center;gap:.65rem;padding:.55rem .75rem;border:1px solid currentColor;border-radius:.5rem}" +
  ".ap-b-audio-toggle{border:1px solid currentColor;background:transparent;color:inherit;border-radius:999px;width:2.25rem;height:2.25rem;cursor:pointer;font:inherit;line-height:1;flex:none}" +
  ".ap-b-audio-range{flex:1 1 8rem;min-width:5rem;accent-color:currentColor}" +
  ".ap-b-audio-time{font-variant-numeric:tabular-nums;font-size:.85em;opacity:.85;white-space:nowrap}" +
  ".ap-b-hotspots{position:relative}" +
  ".ap-b-pin{position:absolute;transform:translate(-50%,-50%);width:2rem;height:2rem;border-radius:999px;border:2px solid currentColor;background:Canvas;color:CanvasText;cursor:pointer;font:inherit;font-size:.85rem;line-height:1;z-index:2}" +
  ".ap-b-pin[aria-expanded=true]{background:currentColor}.ap-b-pin[aria-expanded=true]>span{filter:invert(1)}" +
  ".ap-b-marquee-wrap{overflow:hidden}.ap-b-marquee{display:flex;width:max-content;animation:ap-marquee var(--ap-marquee-dur,24s) linear infinite}" +
  ".ap-b-marquee-wrap:hover .ap-b-marquee,.ap-b-marquee-wrap:focus-within .ap-b-marquee{animation-play-state:paused}" +
  "@keyframes ap-marquee{to{transform:translateX(-50%)}}" +
  ".ap-b-tour-controls{display:flex;flex-wrap:wrap;align-items:center;gap:.5rem;margin-bottom:1rem;position:relative;padding-bottom:.5rem}" +
  ".ap-b-tour-controls button{border:1px solid currentColor;background:transparent;color:inherit;border-radius:999px;padding:.35rem .75rem;cursor:pointer;font:inherit;line-height:1.2}" +
  ".ap-b-tour-progress{position:absolute;left:0;right:0;bottom:0;height:3px;background:currentColor;opacity:.25;transform-origin:left;transform:scaleX(var(--ap-tour-progress,0))}" +
  ".ap-b-tour-dial{width:1.25rem;height:1.25rem;flex:none}" +
  ".ap-b-tour-needle{transform-origin:12px 12px;transform:rotate(var(--ap-scene-turn,0deg))}" +
  ".ap-b-key-down{outline:2px solid currentColor;transform:translateY(1px)}" +
  ".ap-b-weather{position:absolute;inset:0;overflow:hidden;pointer-events:none}" +
  "@keyframes ap-weather-fall{to{transform:translate(36px,480px)}}" +
  "@media(prefers-reduced-motion:reduce){.ap-b-marquee{animation:none}.ap-b-tour-needle{transform:none}.ap-b-track{scroll-behavior:auto}}";

export interface BehaviourStrings {
  readonly prev: string;
  readonly next: string;
  readonly slide: string;
  readonly compare: string;
  readonly play: string;
  readonly pause: string;
  readonly replay: string;
  readonly close: string;
  readonly copy: string;
  readonly copied: string;
  readonly share: string;
  readonly zoomIn: string;
  readonly zoomOut: string;
  readonly soundOn: string;
  readonly soundOff: string;
  readonly watchVideo: string;
  readonly themeToDark: string;
  readonly themeToLight: string;
  readonly filterAll: string;
  readonly expandMore: string;
  readonly expandLess: string;
  readonly seekAudio: string;
  readonly hotspotPoint: string;
  readonly turnAround: string;
  readonly panAround: string;
  readonly ended: string;
}

export const EN_STRINGS: BehaviourStrings = Object.freeze({
  prev: "Previous",
  next: "Next",
  slide: "Slide",
  compare: "Compare before and after",
  play: "Play",
  pause: "Pause",
  replay: "Replay",
  close: "Close",
  copy: "Copy",
  copied: "Copied",
  share: "Share",
  zoomIn: "Zoom in",
  zoomOut: "Zoom out",
  soundOn: "Turn sound on",
  soundOff: "Turn sound off",
  watchVideo: "Play video",
  themeToDark: "Switch to dark mode",
  themeToLight: "Switch to light mode",
  filterAll: "All",
  expandMore: "Read more",
  expandLess: "Show less",
  seekAudio: "Seek audio",
  hotspotPoint: "Detail point",
  turnAround: "Turn around",
  panAround: "Look around",
  ended: "Ended",
});

export const NL_STRINGS: BehaviourStrings = Object.freeze({
  prev: "Vorige",
  next: "Volgende",
  slide: "Dia",
  compare: "Vergelijk voor en na",
  play: "Afspelen",
  pause: "Pauzeren",
  replay: "Opnieuw afspelen",
  close: "Sluiten",
  copy: "Kopieer",
  copied: "Gekopieerd",
  share: "Deel",
  zoomIn: "Inzoomen",
  zoomOut: "Uitzoomen",
  soundOn: "Geluid aan",
  soundOff: "Geluid uit",
  watchVideo: "Video afspelen",
  themeToDark: "Schakel naar donkere modus",
  themeToLight: "Schakel naar lichte modus",
  filterAll: "Alles",
  expandMore: "Lees meer",
  expandLess: "Minder tonen",
  seekAudio: "Spoel audio",
  hotspotPoint: "Detailpunt",
  turnAround: "Ronddraaien",
  panAround: "Rondkijken",
  ended: "Afgelopen",
});

export function getBehaviourStrings(lang?: string | null): BehaviourStrings {
  return typeof lang === "string" && lang.toLowerCase().startsWith("nl") ? NL_STRINGS : EN_STRINGS;
}
