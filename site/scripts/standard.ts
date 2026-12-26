// Reads the standard from standard/, so the site always shows the real text. A requirement that can't be read, or a
// test for a requirement that doesn't exist, stops the build.

import { readFileSync } from "node:fs";
import { V } from "../src/menu.ts";

const read = (path: string) => readFileSync(`${import.meta.dirname}/../../standard/${path}`, "utf8");

export interface Case {
  id: string;
  requirement: string;
  expect: "accept" | "refuse" | "report";
  html: string;
  css?: string;
  absent?: string[];
  note?: string;
}
export interface Requirement {
  id: string;
  title: string;
  /** Markdown. */
  text: string;
  must: boolean;
  tests: Case[];
  /** Page of the standard it is on, such as "host". */
  part: string;
  /** Heading above it, such as "Safety". */
  group: string;
}
/** A page of the standard in order: Markdown, headings and requirements. */
export type Block = { kind: "text"; text: string } | { kind: "group"; name: string } | { kind: "requirement"; requirement: Requirement };
export interface Part {
  name: string;
  title: string;
  blocks: Block[];
}

/** Links between the files of the standard, as links between the pages of the site. */
const links = (markdown: string): string =>
  markdown
    .replace(/\]\(tests\/cases\.json\)/g, `](${V}/tests)`)
    .replace(/\]\(schema\/(manifest|result)\.schema\.json\)/g, `](${V}/schemas#$1)`)
    .replace(/\]\(agentpage\.md/g, `](${V}/pagebyagent`)
    .replace(/\]\(README\.md\)/g, `](${V})`)
    .replace(/\]\(admin\.md\)/g, "](/standard/admin)")
    .replace(/\]\(running\.md(#[\w-]+)?\)/g, "](/standard/running$1)");

export const tests: { about: string[]; cases: Case[] } = JSON.parse(read("tests/cases.json"));
export const files = {
  "cases.json": read("tests/cases.json"),
  "manifest.schema.json": read("schema/manifest.schema.json"),
  "result.schema.json": read("schema/result.schema.json"),
};
const source = links(read("README.md"));
export const whole = source;
export const report = links(read("agentpage.md"));
export const admin = links(read("admin.md"));
export const running = links(read("running.md"));

const chapters = source.split(/^## /m);
const chapter = (n: number): string => {
  const found = chapters.find((c) => c.startsWith(`${n}. `));
  if (!found) throw new Error(`The standard has no section ${n}.`);
  return found.slice(found.indexOf("\n") + 1).trim();
};

function part(name: string, title: string, n: number): Part {
  const blocks: Block[] = [];
  let group = "";
  for (const piece of chapter(n).split(/\n\n(?=\*\*[A-Z]\d+\. |### )/)) {
    const rule = /^\*\*([A-Z]\d+)\. (.+?)\.\*\* ([\s\S]+)$/.exec(piece);
    const numbered = /^### (\d\.\d) (.+)\n+([\s\S]+)$/.exec(piece);
    const found = rule ?? numbered;
    if (found) {
      const [, id, heading, text] = found as unknown as [string, string, string, string];
      blocks.push({
        kind: "requirement",
        requirement: { id, title: heading, text: text.trim(), must: /\bMUST\b/.test(text), tests: tests.cases.filter((c) => c.requirement === id), part: name, group },
      });
      continue;
    }
    const heading = /^### (.+)\n*([\s\S]*)$/.exec(piece);
    if (heading) {
      group = heading[1]!;
      blocks.push({ kind: "group", name: group });
      if (heading[2]) blocks.push({ kind: "text", text: heading[2] });
    } else blocks.push({ kind: "text", text: piece });
  }
  return { name, title, blocks };
}

export const parts: Part[] = [part("page", "The page", 3), part("host", "The host", 4), part("agent", "The agent", 5), part("talk", "How agent and host talk", 6), part("marks", "Marking and finding pages", 7)];
export const requirements: Requirement[] = parts.flatMap((p) => p.blocks.flatMap((b) => (b.kind === "requirement" ? [b.requirement] : [])));

// What comes before the parts, and after them.
const intro = chapters[0]!.replace(/^# .+\n+/, "").replace(/^\*\*Version.+\*\*\n+/, "").trim();
const names: Record<number, string> = { 1: "Terms", 2: "Who can follow this standard", 8: "What this standard does not promise", 9: "Based on", 10: "Testing" };
export const overview: string = [intro, ...[1, 2, 8, 9, 10].map((n) => `## ${names[n]}\n\n${chapter(n)}`)].join("\n\n");
export const versions: string = chapter(11);

const known = new Set(requirements.map((r) => r.id));
for (const c of tests.cases) if (!known.has(c.requirement)) throw new Error(`Test ${c.id} is for ${c.requirement}, which the standard doesn't have.`);
if ((source.match(/^\*\*[A-Z]\d+\. /gm) ?? []).length !== requirements.filter((r) => !r.id.includes(".")).length) throw new Error("Some requirements could not be read.");
for (const [n, name] of Object.entries(names)) if (!chapters.some((c) => c.startsWith(`${n}. ${name}`))) throw new Error(`Section ${n} is no longer called “${name}”.`);
