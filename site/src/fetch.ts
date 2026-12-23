// Reading other people's sites. Someone else picks the address, so it only goes to ordinary public https sites, follows
// few redirects and looks at each one again, and stops when an answer is large or slow.

export type Get = (url: string, options?: { limit?: number }) => Promise<Got>;
export type Got = { ok: true; status: number; url: string; type: string; text: string } | { ok: false; why: "address" | "slow" | "unreachable" | "redirects" | "large" };

export const AGENT = "madebyagent.page (+https://madebyagent.page/check)";
const PRIVATE = /\.(?:local|localhost|internal|intranet|lan|home|corp|test|example|invalid|onion|arpa)$/;

/** This site. Opening it from here could go round in circles. */
const OWN = /^(?:www\.)?madebyagent\.page$/;
export const isOwn = (input: string): boolean => OWN.test(input.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/[/?#].*$/s, ""));

/** The address when it is one of a public https site, or null. */
export function publicUrl(text: string, base?: string): URL | null {
  let url: URL;
  try {
    url = new URL(text, base);
  } catch {
    return null;
  }
  const host = url.hostname;
  // The last part of a real name has a letter in it, so this also refuses every way to write an IP address.
  const named = host.length <= 253 && /^(?:[a-z0-9_](?:[a-z0-9_-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]{2,59})$/.test(host);
  if (url.protocol !== "https:" || url.port || url.username || url.password || !named || PRIVATE.test(`.${host}`) || OWN.test(host)) return null;
  return url;
}

/** What someone filled in, as an address: "shops.example" and "http://shops.example" are fine too. */
export function readAddress(input: string): URL | null {
  const text = input.trim().replace(/^http:\/\//i, "https://");
  if (!text || text.length > 2000 || /\s/.test(text)) return null;
  const url = publicUrl(/^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `https://${text}`);
  if (url) url.hash = "";
  return url;
}

export const get: Get = async (address, { limit = 1_000_000 } = {}) => {
  const signal = AbortSignal.timeout(8000);
  let url = publicUrl(address);
  try {
    for (let hop = 0; hop < 5; hop++) {
      if (!url) return { ok: false, why: "address" };
      const response = await fetch(url.href, { redirect: "manual", signal, headers: { "user-agent": AGENT, accept: "text/html, application/json;q=0.9, */*;q=0.8" } });
      const next = response.status >= 300 && response.status < 400 && response.headers.get("location");
      if (next) {
        await response.body?.cancel();
        url = publicUrl(next, url.href);
        continue;
      }
      const chunks: Uint8Array[] = [];
      let size = 0;
      for await (const chunk of (response.body ?? []) as AsyncIterable<Uint8Array>) {
        size += chunk.byteLength;
        // Leaving the loop also ends the download.
        if (size > limit) return { ok: false, why: "large" };
        chunks.push(chunk);
      }
      return { ok: true, status: response.status, url: url.href, type: response.headers.get("content-type") ?? "", text: new TextDecoder().decode(await new Blob(chunks).arrayBuffer()) };
    }
    return { ok: false, why: "redirects" };
  } catch {
    return { ok: false, why: signal.aborted ? "slow" : "unreachable" };
  }
};
