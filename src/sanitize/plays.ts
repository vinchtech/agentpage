// What an animation leaves an element with: where its last round stops, and whether it stays there.
import type { KeyFrame } from "./hidden.js";
import { listed, measure, pieces, type Reader } from "./values.js";

export const ANIMATION = ["animation", "animation-name", "animation-duration", "animation-delay", "animation-direction", "animation-iteration-count", "animation-fill-mode", "animation-play-state", "animation-timeline", "animation-timing-function"] as const;
/** The longest that an animation may keep a part out of sight, in ms. */
export const LAST = 10_000;

interface Written { name: string; duration: string; delay: string; direction: string; count: string; fill: string; state: string; easing: string }
export interface Play {
  name: string;
  /** Where the last round ends, from 0 to 1. */
  end: number;
  /** The element stays as it is there. */
  stays: boolean;
  /** It goes on for so long, or in such an order, that each of its frames counts. */
  goesOn: boolean;
  /** It can come to rest where no frame says what it looks like: halfway, or further than its last frame. */
  adrift: boolean;
}

const EASING = /^(?:linear|ease|ease-in|ease-out|ease-in-out|step-start|step-end|(?:cubic-bezier|steps|linear)\(.*)$/is;
const NONE: Written = { name: "none", duration: "0s", delay: "0s", direction: "normal", count: "1", fill: "none", state: "running", easing: "ease" };
/** Each of the animations in `animation`. */
const shorthand = (text: string): Written[] =>
  listed(text).map((one) => {
    const out = { ...NONE };
    let times = 0;
    const said = new Set<string>();
    /** A word that comes a second time is the name. */
    const once = (what: string): boolean => !said.has(what) && !!said.add(what);
    for (const t of pieces(one)) {
      const word = t.toLowerCase();
      if (/m?s$/.test(word) && /^[-+.\d]/.test(word)) out[times++ === 0 ? "duration" : "delay"] = word;
      else if (/^(?:calc|min|max|clamp|round|mod|rem|abs|sign)\(/.test(word)) {
        if (/\dm?s\b/.test(word)) out[times++ === 0 ? "duration" : "delay"] = word;
        else out.count = word;
      } else if (/^[-+.\d]/.test(word) || word === "infinite") out.count = word;
      else if (EASING.test(word) && once("easing")) out.easing = word;
      else if (/^(?:normal|reverse|alternate|alternate-reverse)$/.test(word) && once("direction")) out.direction = word;
      else if (/^(?:forwards|backwards|both)$/.test(word) && once("fill")) out.fill = word;
      else if (/^(?:running|paused)$/.test(word) && once("state")) out.state = word;
      else if (word !== "none") out.name = t.replace(/^["']|["']$/g, "");
    }
    return out;
  });

const number = (text: string): number => measure(text, { font: 16, width: 1280, height: 800, whole: null }) ?? Number.NaN;
const LONGHANDS = { name: "animation-name", duration: "animation-duration", delay: "animation-delay", direction: "animation-direction", count: "animation-iteration-count", fill: "animation-fill-mode", state: "animation-play-state", easing: "animation-timing-function" } as const;
const asked = {};
const lists = {};
const wide = /^(?:|inherit|initial|unset|revert|revert-layer)$/i;

/** linear() can end anywhere, and then the last frame is not what is left. */
const strays = (easing: string): boolean => {
  if (!/^linear\(/i.test(easing)) return false;
  const last = listed(easing.slice(easing.indexOf("(") + 1, -1)).at(-1)!;
  return Number(pieces(last).find((t) => /^[-+.\d][^%]*$/.test(t)) ?? 1) !== 1;
};

/** The animations that these properties give an element; `of` gives the text of one, or nothing. */
export function playsOf(of: (prop: string) => string | undefined, read: Reader): Play[] {
  const text = of("animation") ?? "";
  const given = wide.test(text) ? [] : read.text(asked, text, shorthand, 8);
  const own = Object.fromEntries(Object.entries(LONGHANDS).map(([key, prop]) => { const t = of(prop) ?? ""; return [key, wide.test(t) ? null : read.text(lists, t, listed)]; })) as Record<keyof Written, readonly string[] | null>;
  const names = own.name?.map((t) => t.replace(/^["']|["']$/g, "")) ?? given.map(({ name }) => name);
  const timeline = of("animation-timeline") ?? "";
  return names.flatMap((name, i) => {
    if (/^none$/i.test(name)) return [];
    const at = (key: keyof Written): string => { const list = own[key]; return (list ? list[i % list.length]! : (given[i % Math.max(1, given.length)] ?? NONE)[key]).toLowerCase(); };
    const [duration, delay, direction, state] = [number(at("duration")), number(at("delay")), at("direction"), at("state")];
    const count = at("count") === "infinite" ? Number.POSITIVE_INFINITY : number(at("count"));
    const [long, wait, rounds] = [duration || 0, delay || 0, Number.isNaN(count) ? 1 : Math.max(0, count)];
    const part = rounds % 1;
    const round = rounds === Number.POSITIVE_INFINITY ? 0 : Math.max(0, Math.ceil(rounds) - 1);
    const back = direction === "reverse" || (direction === "alternate" && round % 2 === 1) || (direction === "alternate-reverse" && round % 2 === 0);
    const to = rounds === 0 ? 0 : part || 1;
    const stays = /^(?:forwards|both)$/.test(at("fill")) || rounds === Number.POSITIVE_INFINITY;
    const goesOn = rounds === Number.POSITIVE_INFINITY || (long > 0 && long * rounds + wait > LAST) || wait > LAST || state === "paused" || direction !== "normal" || !/^(?:|auto|initial|unset|revert|inherit)$/i.test(timeline);
    return [{ name, end: back ? 1 - to : to, stays, goesOn, adrift: (stays && (strays(at("easing")) || (part > 0 && part < 1 && Number.isFinite(rounds)))) || (state === "paused" && wait < 0) }];
  });
}

/**
 * The frames that say what is left at this point: those that stand there, or the ones on both sides of it. One list for
 * each @keyframes with this name that can be the one that counts.
 */
export function framesAt(frames: readonly KeyFrame[], at: number): { exact: KeyFrame[][]; beside: KeyFrame[] } {
  const out = { exact: [] as KeyFrame[][], beside: [] as KeyFrame[] };
  for (const set of new Set(frames.map((f) => f.set))) {
    const mine = frames.filter((f) => f.set === set);
    const exact = mine.filter((f) => f.at.some((n) => Math.abs(n - at) < 1e-6));
    if (exact.length) { out.exact.push(exact); continue; }
    if (at === 0 || at === 1) continue;
    const places = mine.flatMap((f) => f.at);
    const [below, above] = [Math.max(...places.filter((n) => n < at)), Math.min(...places.filter((n) => n > at))];
    out.beside.push(...mine.filter((f) => f.at.includes(below) || f.at.includes(above)));
  }
  return out;
}
