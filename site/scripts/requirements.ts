// Reads content/requirements/, one file for each requirement of the standard. What is missing there, or doesn't fit the
// standard, stops the build.

import { readdirSync, readFileSync } from "node:fs";
import type { Requirement } from "./standard.ts";

/** One side of the example: a page, an answer or a conversation that breaks the requirement, or follows it. */
export interface Example {
  good: boolean;
  title: string;
  /** Texts and code, in order. */
  pieces: ({ text: string } | { code: string; language: string })[];
}
/** Everything in it is Markdown. */
export interface Note {
  meaning: string;
  /** The situation of the examples, when they need one. */
  situation: string;
  examples: Example[];
  /** How to follow it. */
  how: string;
  /** What the package pagebyagent does for it. */
  ours: string;
  /** Why each test is there, by the id of the test. */
  tests: Map<string, string>;
  /** Other requirements to read with it, and why. */
  related: [id: string, why: string][];
  check?: { decision: boolean; size: string; text: string };
}

const folder = `${import.meta.dirname}/../content/requirements`;
const SECTIONS = ["Example", "How to follow it", "With pagebyagent", "Tests", "Goes with", "Check"];

function example(piece: string, fail: (why: string) => never): Example {
  const [, side, title, rest] = /^(Breaks it|Follows it): (.+)\n([\s\S]+)$/.exec(piece) ?? fail("has an example that doesn't start with “### Breaks it: …” or “### Follows it: …”.");
  const pieces = rest!.split(/^(```\w+\n[\s\S]*?\n```)$/m).flatMap((p): Example["pieces"] => {
    const [, language, code] = /^```(\w+)\n([\s\S]*)\n```$/.exec(p) ?? [];
    return code !== undefined ? [{ code, language: language! }] : p.trim() ? [{ text: p.trim() }] : [];
  });
  return { good: side === "Follows it", title: title!, pieces };
}

function note(r: Requirement, known: Set<string>): Note {
  const fail = (why: string): never => {
    throw new Error(`content/requirements/${r.id}.md ${why}`);
  };
  const [meaning, ...rest] = readFileSync(`${folder}/${r.id}.md`, "utf8").split(/^## /m) as [string, ...string[]];
  const sections = new Map(rest.map((s) => [s.slice(0, s.indexOf("\n")).trim(), s.slice(s.indexOf("\n")).trim()]));
  for (const name of sections.keys()) if (!SECTIONS.includes(name.replace(/^Check: .+/, "Check"))) fail(`has a section “${name}” that has no place on the page.`);
  const list = (name: string) => (sections.get(name) ?? "").split("\n").filter(Boolean).map((line): [string, string] => {
    const [, key, why] = /^- `?([\w.-]+)`?: (.+)$/.exec(line) ?? fail(`has a line under “${name}” that isn't “- name: why”: ${line}`);
    return [key!, why!];
  });

  const [situation, ...sides] = (sections.get("Example") ?? "").split(/^### /m) as [string, ...string[]];
  const examples = sides.map((p) => example(p, fail));
  if (!examples.some((e) => e.good) || !examples.some((e) => !e.good)) fail("needs an example that breaks it and one that follows it.");
  if (!meaning.trim() || !sections.get("How to follow it")) fail("needs what it means, and how to follow it.");

  const tests = new Map(list("Tests"));
  for (const t of r.tests) if (!tests.has(t.id)) fail(`doesn't say why the test ${t.id} is there.`);
  for (const id of tests.keys()) if (!r.tests.some((t) => t.id === id)) fail(`is about a test ${id}, which this requirement doesn't have.`);
  const related = list("Goes with");
  for (const [id] of related) if (!known.has(id) || id === r.id) fail(`goes with ${id}, which isn't another requirement.`);

  const by = [...sections].find(([name]) => name.startsWith("Check"));
  const [, decision, size] = (by && /^Check: (decision, )?(small|medium|large)$/.exec(by[0])) || (by ? fail("doesn't say which size of agent checks it.") : []);
  if (!by && !r.tests.length) fail("has no test, so it must say how an agent checks it.");
  return { meaning: meaning.trim(), situation: situation.trim(), examples, how: sections.get("How to follow it")!, ours: sections.get("With pagebyagent") ?? "", tests, related, ...(by ? { check: { decision: Boolean(decision), size: size!, text: by[1] } } : {}) };
}

export function readNotes(requirements: readonly Requirement[]): Map<string, Note> {
  const known = new Set(requirements.map((r) => r.id));
  for (const file of readdirSync(folder)) if (!known.has(file.replace(/\.md$/, ""))) throw new Error(`content/requirements/${file} is about a requirement the standard doesn't have.`);
  return new Map(requirements.map((r) => [r.id, note(r, known)]));
}
