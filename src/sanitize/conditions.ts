// When a rule of the page holds: always, never, or for some visitors only.
//
// What differs between visitors and moments is a question: how wide the screen is, whether they like dark colours,
// whether a box is ticked. A situation has one answer to each. The check on protected parts looks at the page in every
// situation that makes a difference, so a rule that seems to show a part again in one that nobody is in counts for nothing.
import type { CssNodePlain } from "css-tree";
import { ABSOLUTE_UNITS, isKnown, valueText } from "./values.js";
import { KEPT, toKeep, Work } from "./work.js";

type PlainNode = CssNodePlain & Record<string, unknown>;

export type Answer = string | number;

export interface Question {
  about: string;
  /** The answers that make a difference to this one. */
  answers: readonly Answer[];
  yes: (answer: Answer) => boolean;
  /** For what a visitor or a script can change: how it is in the page as it is written. */
  now?: Answer;
}
/** The answers to a question that make a difference, and the one that goes for the page as it is written. */
export interface Choice {
  answers: readonly Answer[];
  now?: Answer;
}

export type Condition = boolean | Question | { not: Condition } | { all: readonly Condition[] } | { any: readonly Condition[] };
export type Situation = ReadonlyMap<string, Answer>;

export const not = (c: Condition): Condition => (typeof c === "boolean" ? !c : { not: c });
export function all(...list: readonly Condition[]): Condition {
  const open = [...new Set(list.flatMap((c) => (typeof c === "object" && "all" in c ? c.all : [c])))].filter((c) => c !== true);
  return open.includes(false) ? false : open.length > 1 ? { all: open } : (open[0] ?? true);
}
export function any(...list: readonly Condition[]): Condition {
  const open = [...new Set(list.flatMap((c) => (typeof c === "object" && "any" in c ? c.any : [c])))].filter((c) => c !== false);
  return open.includes(true) ? true : open.length > 1 ? { any: open } : (open[0] ?? false);
}
/** Something that can be so and not so, and that the page alone does not tell. */
export const maybe = (about: string, now?: "yes" | "no"): Question => ({ about, answers: ["yes", "no"], yes: (a) => a === "yes", ...(now ? { now } : {}) });

export function holds(c: Condition, s: Situation): boolean {
  if (typeof c === "boolean") return c;
  if ("about" in c) return c.yes(s.get(c.about)!);
  if ("not" in c) return !holds(c.not, s);
  return "all" in c ? c.all.every((x) => holds(x, s)) : c.any.some((x) => holds(x, s));
}

/** What is left of a condition once the questions that have an `answer` are gone from it. */
function given(c: Condition, answer: (q: Question) => Answer | undefined): Condition {
  if (typeof c === "boolean") return c;
  if ("about" in c) {
    const a = answer(c);
    return a === undefined ? c : c.yes(a);
  }
  if ("not" in c) return not(given(c.not, answer));
  return "all" in c ? all(...c.all.map((x) => given(x, answer))) : any(...c.any.map((x) => given(x, answer)));
}
export function questionsIn(c: Condition, into: Question[] = []): Question[] {
  if (typeof c === "boolean") return into;
  if ("about" in c) into.push(c);
  else for (const x of partsOf(c)) questionsIn(x, into);
  return into;
}

const partsOf = (c: Exclude<Condition, boolean | Question>): readonly Condition[] => ("not" in c ? [c.not] : "all" in c ? c.all : c.any);
const sizes = new WeakMap<object, number>();
/** How many questions and conditions there are in this one, also inside each other: what going through all of it costs. */
export function sizeOf(c: Condition): number {
  if (typeof c === "boolean" || "about" in c) return 1;
  let size = sizes.get(c);
  if (size === undefined) sizes.set(c, (size = partsOf(c).reduce((sum, x) => sum + sizeOf(x), 1)));
  return size;
}
const counts = new WeakMap<object, number>();
/** How many questionsIn() finds. */
export function countQuestions(c: Condition): number {
  if (typeof c === "boolean") return 0;
  if ("about" in c) return 1;
  let count = counts.get(c);
  if (count === undefined) counts.set(c, (count = partsOf(c).reduce((sum, x) => sum + countQuestions(x), 0)));
  return count;
}

/** What a visitor does to a protected part, as a question. */
export const VISITOR = "what the visitor does";
/** Conditions as text, to see that two of them are the same. A question is the same when it is one object. */
const ids = new WeakMap<object, string>();
let count = 0;
export function idOf(c: Condition): string {
  if (typeof c === "boolean") return String(c);
  let id = ids.get(c);
  if (!id) ids.set(c, (id = "about" in c ? String(count++) : "not" in c ? `!${idOf(c.not)}` : "all" in c ? `(${c.all.map(idOf).join("&")})` : `(${c.any.map(idOf).join("|")})`));
  return id;
}

/** What to look at as well as what the page asks about: a phone and a laptop. A box can be narrow and wide too. */
const USUAL: Record<string, readonly number[]> = { width: [360, 1280], height: [640, 900], "aspect-ratio": [0.5, 1.6], resolution: [1, 2] };

/**
 * Every question in these conditions, with the answers that make a difference to them. How wide the screen is comes first.
 * `alone`: of the sizes that make the same rules hold, which one stands for all of them, where the size itself says nothing more.
 */
export function answersTo(conditions: Iterable<Condition>, alone: (about: string) => "smallest" | "largest" | undefined = () => undefined): Map<string, Choice> {
  const asked = new Map<string, Set<Question>>([["width", new Set()]]);
  for (const c of conditions) for (const q of questionsIn(c)) asked.set(q.about, (asked.get(q.about) ?? new Set()).add(q));
  return new Map([...asked].map(([about, questions]) => {
    const usual = USUAL[about.slice(about.lastIndexOf(" ") + 1)] ?? [];
    const answers = [...new Set([...usual, ...[...questions].flatMap((q) => q.answers)])];
    if (typeof answers[0] === "number") answers.sort((a, b) => Number(a) - Number(b));
    // Answers that make the same rules hold are one situation. Of sizes, the smallest and the largest still differ.
    const alike = new Map<string, Answer[]>();
    const kind = (a: Answer) => [...questions].map((q) => (q.yes(a) ? 1 : 0)).join("");
    for (const a of answers) {
      const key = kind(a);
      (alike.get(key) ?? alike.set(key, []).get(key)!).push(a);
    }
    const one = alone(about);
    const kept = [...alike.values()].flatMap((g) => (typeof g[0] !== "number" || g.length === 1 || one === "smallest" ? [g[0]!] : one === "largest" ? [g.at(-1)!] : [g[0], g.at(-1)!]));
    const now = [...questions].find((q) => q.now !== undefined)?.now;
    return [about, { answers: kept, ...(now === undefined ? {} : { now: alike.get(kind(now))![0]! }) }] as const;
  }));
}

/** How many steps `answersTo` takes: every answer is tried on every question about the same thing. */
export function toAnswer(conditions: Iterable<Condition>): number {
  const asked = new Map<string, { questions: number; answers: number }>();
  const seen = new Set<Question>();
  let steps = 1;
  for (const c of conditions) {
    for (const q of questionsIn(c)) {
      steps += 0.1;
      if (seen.has(q)) continue;
      seen.add(q);
      const sum = asked.get(q.about) ?? { questions: 0, answers: 0 };
      asked.set(q.about, { questions: sum.questions + 1, answers: sum.answers + q.answers.length });
    }
  }
  for (const { questions, answers } of asked.values()) steps += (questions * answers) / 25;
  return steps;
}

/** The widths to look at for something that has to hold: a phone's and a laptop's where it can, and where it starts and ends. */
export const widthsWith = (c: Condition): number[] => answersTo([c]).get("width")!.answers.map(Number).filter((width) => given(c, (q) => (q.about === "width" ? width : undefined)) !== false);

/** The answers to one more question that can go with a situation. A box is not wider than the screen it is on. */
const possible = (s: Situation, about: string, answers: readonly Answer[]): readonly Answer[] =>
  about.endsWith(" width") ? answers.filter((a, i) => i === 0 || Number(a) <= Number(s.get("width"))) : answers;

/** A situation with every answer to one more question. */
export const answered = (s: Situation, about: string, answers: readonly Answer[]): Situation[] => possible(s, about, answers).map((a) => new Map([...s, [about, a]]));

/** How many situations these questions make of one. Look at it before making them: the numbers multiply. */
export const countAnswered = (s: Situation, asked: Iterable<readonly [about: string, choice: Choice]>): number => {
  let count = 1;
  for (const [about, { answers }] of asked) count *= possible(s, about, answers).length;
  return count;
};

/**
 * Goes through every combination of answers to these questions, the last question first, without keeping them. `now` is
 * called with each new answer, and says which question that is about. `s` changes while this goes on.
 */
export function eachSituation(asked: readonly (readonly [about: string, choice: Choice])[], now: (s: Situation, question: number) => void, done: () => void): void {
  const s = new Map<string, Answer>();
  const go = (i: number): void => {
    if (i === asked.length) return done();
    const [about, { answers }] = asked[i]!;
    for (const a of possible(s, about, answers)) {
      s.set(about, a);
      now(s, i);
      go(i + 1);
    }
  };
  go(0);
}

function renamed(c: Condition, box: string): Condition {
  if (typeof c === "boolean") return c;
  if ("about" in c) return { ...c, about: `${box} ${c.about}` };
  if ("not" in c) return { not: renamed(c.not, box) };
  return "all" in c ? { all: c.all.map((x) => renamed(x, box)) } : { any: c.any.map((x) => renamed(x, box)) };
}

/** The words of memory that a condition takes, with the names and numbers that go with it and without what is in it. */
const CONDITION_KEPT = 40;
/**
 * Puts the conditions of one page together. A page has many elements that a selector finds in the same way, so the same
 * conditions together are one object: it is made once, and takes the memory of one.
 */
export class Conditions {
  private readonly made = new Map<string, Condition>();
  private readonly numbers = new WeakMap<object, number>();
  private last = 0;

  constructor(private readonly work: Work) {}

  private numberOf(c: Condition): number {
    if (typeof c === "boolean") return c ? -1 : -2;
    return this.numbers.get(c) ?? this.numbers.set(c, ++this.last).get(c)!;
  }

  /** `cost` is what making it takes, on top of what it takes to keep it, and `size` how many conditions there are in it. */
  private once(key: string, cost: number, size: number, make: () => Condition): Condition {
    let c = this.made.get(key);
    if (c === undefined) {
      this.work.spend(2 + key.length / 20 + cost);
      this.work.keep(toKeep(key) + KEPT.inMap + CONDITION_KEPT + size * KEPT.object);
      this.made.set(key, (c = make()));
    }
    return c;
  }

  private together(way: "&" | "|", list: readonly Condition[]): Condition {
    const none = way === "&";
    this.work.spend(list.length / 20);
    if (list.includes(!none)) return !none;
    const open = list.filter((c) => c !== none);
    if (open.length < 2) return open[0] ?? none;
    this.work.spend(0.1 + open.length / 10);
    const width = open.reduce<number>((sum, c) => sum + (typeof c === "object" && (none ? "all" in c : "any" in c) ? partsOf(c as Exclude<Condition, boolean | Question>).length : 1), 0);
    return this.once(`${way}${open.map((c) => this.numberOf(c)).join()}`, width / 3, width / 3, () => (none ? all(...open) : any(...open)));
  }

  /** As all() and any(). */
  all(...list: readonly Condition[]): Condition {
    return this.together("&", list);
  }
  any(...list: readonly Condition[]): Condition {
    return this.together("|", list);
  }
  not(c: Condition): Condition {
    return typeof c === "boolean" ? !c : this.once(`!${this.numberOf(c)}`, 0, 1, () => not(c));
  }

  /** What is left of a condition while nobody does anything to the page but go to a protected part. */
  atRest(c: Condition): Condition {
    return typeof c === "boolean" ? c : this.once(`.${this.numberOf(c)}`, sizeOf(c) / 2, sizeOf(c) / 2, () => given(c, (q) => (q.about === VISITOR ? undefined : q.now)));
  }

  /** The questions of a condition asked of a box instead of the screen. */
  askedOf(box: string, c: Condition): Condition {
    return typeof c === "boolean" ? c : this.once(`${this.numberOf(c)} ${box}`, sizeOf(c), 2 * sizeOf(c), () => renamed(c, box));
  }
}

/** Whether a question is about the visitor's screen and what they set it to. */
export const ofScreen = (about: string): boolean => /^(?:theme|width|height|aspect-ratio|resolution|orientation|forced-colors|(?:prefers|any)-.+|hover|pointer)$|\s(?:width|height|aspect-ratio|orientation)$/.test(about);

const SETTINGS: Record<string, readonly string[]> = {
  orientation: ["portrait", "landscape"],
  "prefers-color-scheme": ["light", "dark"],
  "prefers-reduced-motion": ["no-preference", "reduce"],
  "prefers-contrast": ["no-preference", "more", "less", "custom"],
  "prefers-reduced-transparency": ["no-preference", "reduce"],
  hover: ["hover", "none"],
  "any-hover": ["hover", "none"],
  pointer: ["fine", "coarse", "none"],
  "any-pointer": ["fine", "coarse", "none"],
  "forced-colors": ["none", "active"],
};
/** What people really have, so a rule for a screen of 19,000 pixels is one for nobody. */
const REAL: Record<string, readonly [number, number]> = { width: [280, 5120], height: [280, 2880], "aspect-ratio": [0.3, 4], resolution: [0.5, 6] };
/** A box in a page can be smaller than a screen. */
const SMALLEST_BOX = 1;

const listChildren = (node: PlainNode | null | undefined): PlainNode[] => (Array.isArray(node?.children) ? (node.children as PlainNode[]) : []);

/** px, dppx or a ratio; null for a value that this does not read. */
function amount(n: PlainNode): number | null {
  if (n.type === "Ratio") {
    const [a, b] = [amount(n.left as PlainNode), amount((n.right as PlainNode | null) ?? ({ type: "Number", value: "1" } as unknown as PlainNode))];
    return a === null || !b ? null : a / b;
  }
  const value = Number.parseFloat(String(n.value));
  if (n.type === "Number") return value;
  if (n.type !== "Dimension") return null;
  const unit = String(n.unit).toLowerCase();
  const per = { ...ABSOLUTE_UNITS, em: 16, rem: 16, dppx: 1, x: 1, dpi: 1 / 96, dpcm: 2.54 / 96 }[unit];
  return per === undefined ? null : value * per;
}

const COMPARE: Record<string, (a: number, b: number) => boolean> = { "<": (a, b) => a < b, "<=": (a, b) => a <= b, "=": (a, b) => a === b, ">": (a, b) => a > b, ">=": (a, b) => a >= b };

/** `box`: asked of a container instead of the screen. */
function size(name: string, how: string, value: PlainNode, box: boolean): Condition {
  const axis = { "inline-size": "width", "block-size": "height" }[name] ?? name;
  const [than, real] = [amount(value), REAL[axis]];
  if (than === null || !real) return maybe(`${name} ${how} ${valueText(value)}`);
  const [low, high] = real;
  const step = axis === "width" || axis === "height" ? 1 : 0.01;
  const answers = [than - step, than, than + step].map((n) => (step === 1 ? [Math.floor(n), Math.ceil(n)] : [n])).flat();
  return { about: axis, answers: answers.filter((n) => n >= (box ? SMALLEST_BOX : low) && n <= high), yes: (a) => COMPARE[how]!(Number(a), than) };
}

function feature(n: PlainNode, box: boolean): Condition {
  if (n.type === "FeatureRange") {
    const [left, middle, right] = [n.left, n.middle, n.right] as (PlainNode | null)[];
    // `400px <= width` says the same as `width >= 400px`.
    const turned = (how: unknown) => String(how).replace(/[<>]/, (c) => (c === "<" ? ">" : "<"));
    if (left!.type === "Identifier") return size(String(left!.name).toLowerCase(), String(n.leftComparison), middle!, box);
    const name = String(middle!.name).toLowerCase();
    return all(size(name, turned(n.leftComparison), left!, box), right ? size(name, String(n.rightComparison), right, box) : true);
  }
  // Only the site's own styles can ask for more.
  if (n.type !== "Feature") return maybe(valueText(n));
  const written = String(n.name).toLowerCase();
  const name = written.replace(/^(?:min|max)-/, "");
  const value = n.value as PlainNode | null | undefined;
  const choices = SETTINGS[name];
  if (!choices) return value ? size(name, written === name ? "=" : written.startsWith("min") ? ">=" : "<=", value, box) : name in REAL || maybe(name);
  const wanted = value && String(value.name ?? "").toLowerCase();
  // With a value that does not exist, neither the test nor its opposite holds.
  if (value && !choices.includes(wanted!)) return maybe(`${name}: ${wanted}`);
  return { about: name, answers: choices, yes: (a) => (wanted ? a === wanted : a !== "none" && a !== "no-preference") };
}

/** `not a`, `a and b` or `a or b`, with brackets around more of the same. */
function combined(cond: PlainNode, read: (n: PlainNode) => Condition): Condition {
  const parts: Condition[] = [];
  let [negated, either] = [false, false];
  for (const n of listChildren(cond)) {
    const word = n.type === "Identifier" ? String(n.name).toLowerCase() : "";
    if (word === "not") negated = true;
    else if (word) either ||= word === "or";
    else {
      const c = n.type === "Condition" ? combined(n, read) : read(n);
      parts.push(negated ? not(c) : c);
      negated = false;
    }
  }
  return either ? any(...parts) : all(...parts);
}

export function mediaCondition(prelude: PlainNode | undefined): Condition {
  const queries = listChildren(listChildren(prelude)[0]);
  if (queries.length === 0) return maybe(prelude ? valueText(prelude) : "");
  return any(...queries.map((query) => {
    const type = String(query.mediaType ?? "all").toLowerCase();
    const cond = query.condition as PlainNode | null | undefined;
    const c = all(type === "all" || type === "screen", cond ? combined(cond, (n) => feature(n, false)) : true);
    return String(query.modifier ?? "").toLowerCase() === "not" ? not(c) : c;
  }));
}

/** Asked of the nearest container with this name, or of the nearest one at all. */
export function containerCondition(prelude: PlainNode | undefined): { name?: string; when: Condition } {
  const parts = listChildren(prelude);
  const named = parts[0]?.type === "Identifier" ? String(parts[0].name) : undefined;
  const asked = parts.find((p) => p.type === "Condition");
  return { ...(named ? { name: named } : {}), when: asked ? combined(asked, (n) => feature(n, true)) : maybe(prelude ? valueText(prelude) : "") };
}

/** Whether the browser is one that takes the values which some browsers still drop. */
export const RECENT = maybe("a recent browser");
/** Of what is not known to be in every browser each has a question of its own: one can be there without the other. */
const taking = (text: string): Condition => maybe(`${RECENT.about} with ${text.toLowerCase().replace(/\s+/g, " ").slice(0, 200)}`);
export const ofBrowser = (about: string): boolean => about.startsWith(RECENT.about);

export function supportsCondition(prelude: PlainNode | undefined): Condition {
  const asked = listChildren(prelude).find((p) => p.type === "Condition");
  return asked ? combined(asked, (n) => {
    const { property, value } = (n.declaration ?? {}) as PlainNode;
    return value && isKnown(String(property).toLowerCase(), valueText(value as PlainNode)) === true ? true : taking(value ? `${String(property)}:${valueText(value as PlainNode)}` : valueText(n));
  }) : taking(prelude ? valueText(prelude) : "");
}
