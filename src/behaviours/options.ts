// What the value of each built-in behaviour may say, for the check and the design guide. Apart from the catalog, because
// that one goes to every visitor with the runtime, which has no use for this.
import { suggestBehaviour, type BehaviourContract, type BehaviourName } from "./manifest.js";

export interface BehaviourOptions extends Pick<BehaviourContract, "options" | "holds"> {
  /** What a value without a name (`""` in `options`) looks like, when only that works. */
  readonly plain?: RegExp;
  /** The runtime takes the whole value as one option, as it is written. */
  readonly whole?: true;
}

export const BUILT_IN_OPTIONS: Readonly<Record<BehaviourName, Omit<BehaviourOptions, "holds">>> = {
  tabs: { options: {} },
  accordion: { options: { multi: "several can be open at the same time" } },
  expand: { options: { "lines:": "lines that show at first, 1 to 20 (default 4)", "items:": "show this many of its children at first, 1 to 20, in place of lines" } },
  switch: { options: { "default:": "the state it starts in (default: that of the first button)" } },
  drawer: { options: {} },
  filter: { options: {} },
  sort: { options: {} },
  copy: { options: { "": "the text to copy" } },
  share: { options: {} },
  theme: { options: { "key:": "remember the visitor's choice under this name" } },
  estimate: { options: { "currency:": "what stands before the total" } },
  carousel: { options: { loop: "after the last slide comes the first" } },
  lightbox: { options: {} },
  zoom: { options: {} },
  "before-after": { options: {} },
  "hover-swap": { options: { "": "the address of the other image" } },
  "video-facade": { options: { "": "the address of the video or embed" } },
  hotspots: { options: {} },
  audio: { options: { "": "the address of the sound" } },
  reveal: { options: { up: "moves up into place", down: "moves down into place", left: "moves left into place", right: "moves right into place", fade: "fades in", scale: "grows into place" }, whole: true },
  "count-up": { options: {} },
  marquee: { options: { "ms:": "milliseconds for one round, at least 2000 (default 24000)" } },
  parallax: { options: { "": "how much it moves along with the scroll, -0.5 to 0.5 (default 0.2)" }, plain: /^[-+]?\.?\d/ },
  "scroll-progress": { options: { page: "follow the whole page, not this element" }, whole: true },
  typewriter: { options: { "": "the phrases to type, with | between them" } },
  tilt: { options: {} },
  spotlight: { options: {} },
  countdown: { options: { "": "the moment it counts down to, such as 2035-01-01T00:00:00Z" } },
  tour: { options: { "audio:": "the address of a sound that plays along" } },
  sprite: { options: { "": "how many frames the sheet has (default 12)" }, plain: /\d/ },
  pan: { options: {} },
  gaze: { options: { "": "how far the pupils move, 2 to 18 pixels (default 6)" }, plain: /^[-+]?\.?\d/ },
  dialogue: { options: {} },
  keys: { options: {} },
  weather: { options: { snow: "falling snow (default)", rain: "falling rain", leaves: "falling leaves", sparks: "falling sparks" } },
};

/** A setting as an agent writes it for a behaviour: `speed: 40ms`, `loop: true`. A phrase such as "Open: 9 to 5" is not one. */
const SETTING_RE = /^[a-z][a-z-]*\s*:\s*(?:-?[\d.]+\s*(?:ms|s|px|r?em|%|x)?|true|false|yes|no|on|off|infinite)$/;

/** The parts of a behaviour's value that it does nothing with, by name (`"speed:"`, `"slide-up"`). `value` is as the page wrote it. */
export function unknownOptions({ options, holds = {}, plain, whole }: BehaviourOptions, value: string): string[] {
  const kind = holds[""];
  // Words may say anything, and an address is checked as one.
  if (!options || (kind && kind !== "phrases")) return [];
  const known = new Set([...Object.keys(options), ...Object.keys(holds)].map((name) => name.toLowerCase()));
  const all = value.trim();
  // `data-b-tabs="true"` only says that it is on.
  if (!all || all === "true") return [];
  const unknown = all.split(";").flatMap((part) => {
    const written = part.trim();
    const colon = written.indexOf(":") + 1;
    const name = colon ? written.slice(0, colon).replace(/\s+:$/, ":") : written;
    if (!written || known.has(whole ? name : name.toLowerCase())) return [];
    if (kind) return SETTING_RE.test(written) ? [name] : [];
    if (known.has("") && (plain ? plain.test(written) : !/^[a-z][a-z-]*:$/i.test(name))) return [];
    return [name];
  });
  return unknown.length || !whole || known.has(all) ? unknown : [all];
}

/** The option an unknown one was meant to be: one of its own words (`slide-up`), or the closest name. */
export function suggestOption(unknown: string, options: Iterable<string>): string | null {
  const bare = (name: string) => name.replace(/:$/, "").toLowerCase();
  const names = [...options].filter(Boolean);
  const words = bare(unknown).split(/[^a-z0-9]+/);
  const nearest = names.find((name) => words.includes(bare(name)))?.replace(/:$/, "") ?? suggestBehaviour(bare(unknown), names.map(bare));
  return names.find((name) => nearest !== null && bare(name) === nearest.toLowerCase()) ?? null;
}
