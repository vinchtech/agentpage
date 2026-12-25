// The sponsors on the last line of the home page. The owner keeps them at cmsfor.app, which gives five at a time and moves
// on to the next every three hours. This site asks for them itself, so the links are in the page and the visitor's
// browser asks nobody else anything.

import { html, type Html } from "./html.ts";

export interface Sponsor {
  name: string;
  /** Where the link goes. It says which site the visitor came from. */
  href: string;
}

/** Work that may go on after the answer is sent. */
export type Later = Pick<ExecutionContext, "waitUntil">;

/** Five, because the line has six columns and the first is for the word. What comes after `sites/` is this site at cmsfor.app. */
const ADDRESS = "https://cmsfor.app/api/v1/sites/site_3f3a9062c969c997161b/sponsors.json?show=5";
/** Where the build leaves room for them in the home page. */
export const PLACE = "<!-- sponsors -->";

const FRESH = 5 * 60_000;
const AGAIN = 60_000;
const PATIENCE = 1500;

const isText = (value: unknown): value is string => typeof value === "string" && value.trim() !== "";

/** Takes the list as it comes. One wrong sponsor makes the whole list wrong. */
function read(answer: unknown): Sponsor[] {
  const { sponsors } = (answer ?? {}) as { sponsors?: unknown };
  if (!Array.isArray(sponsors)) throw new Error("This is no list of sponsors.");
  return sponsors.map((sponsor: Record<string, unknown> | null) => {
    const { name, href } = sponsor ?? {};
    if (!isText(name) || !isText(href) || !href.startsWith("https://") || !URL.canParse(href)) throw new Error("A sponsor needs a name and an https link.");
    return { name, href };
  });
}

/**
 * The sponsors at an address, kept for five minutes. An older list is shown once more while a new one comes in. When
 * none comes, the last one stays, or there are none: a page never fails on this, and never waits longer than PATIENCE.
 */
export function sponsorsAt(address: string): (later?: Later) => Promise<readonly Sponsor[]> {
  let kept: readonly Sponsor[] | undefined;
  let until = 0;
  const ask = async () => {
    try {
      const answer = await fetch(address, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(PATIENCE) });
      if (!answer.ok) throw new Error(`cmsfor.app answered ${answer.status}.`);
      kept = read(await answer.json());
      until = Date.now() + FRESH;
    } catch (error) {
      console.error("No sponsors", error);
      kept ??= [];
      until = Date.now() + AGAIN;
    }
    return kept;
  };
  return async (later) => {
    if (kept && until > Date.now()) return kept;
    if (!kept || !later) return ask();
    // The next visitors don't ask as well.
    until = Date.now() + AGAIN;
    later.waitUntil(ask());
    return kept;
  };
}
export const sponsors = sponsorsAt(ADDRESS);

export const line = (all: readonly Sponsor[]): Html =>
  html`${all.length > 0 && html`<aside class="sponsors" aria-labelledby="sponsors"><p id="sponsors">Sponsors</p><ul>${all.map((s) => html`<li><a href="${s.href}" rel="noopener">${s.name}</a></li>`)}</ul></aside>`}`;

/** The home page as the build made it, with its sponsors. */
export const withSponsors = (page: string, all: readonly Sponsor[]): string => page.replace(PLACE, () => line(all).value);
