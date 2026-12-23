// Text that says one thing and does another: links whose text names a different site, and characters that change the
// reading order or cannot be seen.

/** Reading-order overrides, which show "gpj.exe" as "exe.jpg". `dir` and <bdo> do this openly. */
const OVERRIDES = /[\u202D\u202E]/g;
/** Letters that never show, unless they are part of a flag emoji: a way to hide instructions for software. */
const TAGS = /(\u{1F3F4}[\u{E0020}-\u{E007E}]+\u{E007F})|[\u{E0000}-\u{E007F}]/gu;

export function withoutTrickCharacters(text: string): string {
  return /[\u202D\u202E\u{E0000}-\u{E007F}]/u.test(text) ? text.replace(OVERRIDES, "").replace(TAGS, "$1") : text;
}

/** An address in link text. Not after "@", because that is an email address. */
const ADDRESS = /(?<![@\p{L}\p{N}.-])(https?:\/\/)?((?:[\p{L}\p{N}](?:[\p{L}\p{N}-]*[\p{L}\p{N}])?\.)+\p{L}{2,})(?![\p{L}\p{N}@-])(?::\d+)?(\/\S*)?/iu;
/** Endings of a bare name that make it an address and not a file ("menu.pdf") or a product ("Node.js"). */
const COMMON_ENDINGS = /\.(?:com|net|org|info|biz|edu|gov|app|dev|shop|store|page|site|online|bank|xyz|(?!js|ts|md|py|sh|rs|cs|pl|ps|so|gz)[a-z]{2})$/i;

const siteOf = (host: string) => host.toLowerCase().replace(/^www\./, "").replace(/\.$/, "");

export interface LinkMismatch {
  shown: string;
  goesTo: string;
  /** The whole text is a written-out address, so there is no innocent reading. */
  certain: boolean;
}

/** Whether the text of a link names another site than the one it opens. */
export function linkMismatch(text: string, host: string): LinkMismatch | null {
  const plain = text.replace(/\p{Cf}/gu, "").replace(/\s+/g, " ").trim();
  const found = ADDRESS.exec(plain);
  if (!found) return null;
  const written = found[1] !== undefined || found[3] !== undefined || /^www\./i.test(found[2]!);
  if (!written && !COMMON_ENDINGS.test(found[2]!)) return null;
  let shown: string;
  try {
    shown = siteOf(new URL(`https://${found[2]}`).hostname);
  } catch {
    return null;
  }
  const goesTo = siteOf(host);
  if (shown === goesTo || goesTo.endsWith(`.${shown}`) || shown.endsWith(`.${goesTo}`)) return null;
  return { shown: found[2]!, goesTo, certain: written && plain === found[0] };
}
