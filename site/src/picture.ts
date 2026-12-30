import puppeteer from "@cloudflare/puppeteer";
import { AGENT } from "./fetch.ts";

/** A picture of the top of a page, as a visitor with a computer sees it. */
export async function picture(browser: Env["BROWSER"], url: string): Promise<ArrayBuffer> {
  const chrome = await puppeteer.launch(browser);
  try {
    const page = await chrome.newPage();
    await page.setUserAgent({ userAgent: `${await chrome.userAgent()} ${AGENT}` });
    await page.setViewport({ width: 1200, height: 750 });
    await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
    await page.goto(url, { waitUntil: "load", timeout: 20_000 });
    // Letters and pictures that come in after loading. 3D never shows: this browser has no WebGL, see `picture` in scripts/directory.ts.
    await new Promise((done) => setTimeout(done, 1500));
    const image = await page.screenshot({ type: "jpeg", quality: 82 });
    return image.buffer.slice(image.byteOffset, image.byteOffset + image.byteLength) as ArrayBuffer;
  } finally {
    await chrome.close();
  }
}
