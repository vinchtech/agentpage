// Looks at a drawn page in a real browser and names the protected parts that visitors cannot see or press there.
//
// The checks on HTML and CSS know what a rule does to a part, but not how large anything is. Only a browser knows whether a
// wide picture ends up on a button, or whether the button stands outside a box that cuts it off. This module has no browser of
// its own: give it a page of Puppeteer or Playwright that shows the design the way your visitors get it.
//
// It asks two things about the words and controls in every part (`render/parts.ts` marks those), at a few widths. What would
// a click there reach? And does a picture of that place change when they turn from black to white? What lets clicks through,
// such as a shadow, only shows in the picture. How readable the words are is for the checks on the CSS.

/** What this needs of a browser's page. The `Page` of Puppeteer and that of Playwright both fit. */
export interface BrowserPage {
  evaluate(script: string): Promise<unknown>;
  screenshot(options: { type: "png"; clip: { x: number; y: number; width: number; height: number }; captureBeyondViewport?: boolean }): Promise<Uint8Array | string>;
  /** Puppeteer. */
  setViewport?(size: { width: number; height: number }): Promise<unknown>;
  /** Playwright. */
  setViewportSize?(size: { width: number; height: number }): Promise<unknown>;
}

/** A protected part of which visitors see or can press less than half. */
export interface UnseenPart {
  /** Its slot, or `.name` for a class in `protectedClasses`. */
  slot: string;
  /** Which one, when the page has more of them: 0 for the first. */
  at: number;
  /** How wide the page was, in pixels. */
  widths: number[];
  /** In English, for whoever writes the page: `<img class="wide"> lies over it`. */
  why: string;
}

export interface LookOptions {
  /** Default: `LOOK_WIDTHS`. */
  widths?: readonly number[];
  /** Default 800. */
  height?: number;
  /** In milliseconds. After that it stops with an error. Default 15,000. */
  timeout?: number;
  /** The class of the page's root, when `rootClass` or `scopeClass` made it another than `ap-page`. */
  rootClass?: string;
}

/** A small and a large phone, a tablet on its side, and a desktop. */
export const LOOK_WIDTHS: readonly number[] = [320, 440, 1024, 1920];
/** At one width. One picture holds all the parts that are on the screen together. */
const MOST_PICTURES = 5;
/** How long until it looks again at what it is about to report: something may just pass over it. */
const AGAIN = 700;

/** Runs in the page. It is text, because a bundler may rename or wrap what is in a function. */
const IN_PAGE = `
const CONTROL = "a[href],button,input:not([type=hidden]),select,textarea,summary,iframe";
const roots = [document, ...[...document.querySelectorAll(".ap-host")].flatMap((host) => host.shadowRoot ?? [])];
const all = (selector) => roots.flatMap((root) => [...root.querySelectorAll(selector)]);
const up = (el) => el.parentElement ?? el.getRootNode().host;
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const frame = () => Promise.race([wait(100), new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))]);
const running = () => [...new Set(roots.flatMap((root) => root.getAnimations()))].filter((a) => a.playState === "running" && a.timeline === document.timeline);
// What moves in has arrived by the time that anybody reads the page.
const settle = async () => {
  await frame();
  for (const a of running()) if (a.effect?.getComputedTiming().endTime - a.currentTime < 3000) a.finish();
};
const largest = (rects) => [...rects].reduce((a, b) => (b.width * b.height > a.width * a.height ? b : a), new DOMRect());
const mostOf = (list) => list.reduce((best, x) => (list.filter((y) => y === x).length > list.filter((y) => y === best).length ? x : best), list[0]) ?? null;

// The words and controls of a part, or all that is in it when it has none.
let spots = [];
const words = (el) => [...el.childNodes].filter((n) => n.nodeType === 3 && n.data.trim());
const isThere = (el) => (getComputedStyle(el).display === "contents" ? isThere(up(el)) : el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !el.closest("[inert]"));
const targets = (part) => {
  const shown = [part, ...part.querySelectorAll("*")].filter(isThere);
  const own = shown.filter((el) => { const control = el.closest(CONTROL); return control === el || (words(el).length > 0 && !part.contains(control)); });
  return (own.length ? own : shown).slice(0, 12);
};
let patience = 5000;
const ready = async () => {
  const images = all("img");
  for (const img of images) img.loading = "eager";
  const loaded = images.map((img) => img.complete || new Promise((done) => ["load", "error"].forEach((e) => img.addEventListener(e, done))));
  await Promise.race([wait(patience), Promise.all([document.fonts.ready, ...loaded])]);
  // One that never comes must not take all the time there is.
  patience = 500;
  await settle();
  const parts = all("[data-ap-part]");
  spots = parts.flatMap((part, n) => targets(part).map((el) => ({ n, el, part })));
  // One that takes no clicks, such as "sold out", still has to be seen.
  for (const { el } of spots) if (getComputedStyle(el).pointerEvents === "none") el.style.setProperty("pointer-events", "auto", "important");
  return { parts: parts.map((part) => part.getAttribute("data-ap-part")), spots: spots.map(({ n }) => n) };
};

const turned = (el) => {
  let angle = 0;
  for (let e = el; e; e = up(e)) {
    const { transform, rotate } = getComputedStyle(e);
    if (transform !== "none") { const { a, b } = new DOMMatrix(transform); angle += Math.atan2(b, a); }
    angle += ((parseFloat(rotate) || 0) * Math.PI) / 180;
  }
  return Math.abs(Math.sin(angle)) < 0.01 ? 0 : angle;
};
const hasBox = (el) => el.getClientRects().length > 0;
const boxed = (el) => (!el || hasBox(el) ? el : boxed(up(el)));
// Where it is: the box around it, and its own middle and size, because one that is turned takes only some of that box.
const place = ({ el, part }) => {
  const angle = turned(el), text = words(el).flatMap((n) => { const range = document.createRange(); range.selectNode(n); return [...range.getClientRects()]; });
  let at = largest(text.length && !angle && !el.matches(CONTROL) ? text : el.getClientRects());
  if (at.width * at.height < 4) at = largest([...text, ...[...el.querySelectorAll("*")].flatMap((e) => [...e.getClientRects()])]);
  let { left, top, right, bottom } = at;
  // What the site cuts off or scrolls inside the part.
  for (let e = el; e && part.contains(e); e = e.parentElement) {
    if (getComputedStyle(e).overflow === "visible") continue;
    const box = e.getBoundingClientRect();
    [left, top, right, bottom] = [Math.max(left, box.left), Math.max(top, box.top), Math.min(right, box.right), Math.min(bottom, box.bottom)];
  }
  let [w, h] = [right - left, bottom - top];
  if (w <= 2 || h <= 2) return null;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  if (angle) { const shape = (el.offsetWidth || w) / (el.offsetHeight || h); h = w / (shape * Math.abs(cos) + Math.abs(sin)); w = shape * h; }
  return { left, top, right, bottom, x: (left + right) / 2, y: (top + bottom) / 2, w, h, cos, sin };
};
// Scrolls the way a visitor can: a box with overflow: hidden stays as it is.
const bring = (spot) => {
  const to = (box, view, across, down) => {
    const { x, y } = place(spot) ?? spot.el.getBoundingClientRect();
    box.scrollBy({ left: across ? x - view.x - view.width / 2 : 0, top: down ? y - view.y - view.height / 2 : 0, behavior: "instant" });
  };
  for (let e = up(spot.el); e; e = up(e)) {
    const { overflowX, overflowY } = getComputedStyle(e);
    const [across, down] = [overflowX, overflowY].map((o) => /auto|scroll/.test(o));
    if (e !== document.scrollingElement && (across || down)) to(e, e.getBoundingClientRect(), across, down);
  }
  const free = (axis) => ![document.documentElement, document.body].some((e) => /hidden|clip/.test(getComputedStyle(e)[axis]));
  to(document.scrollingElement, new DOMRect(0, 0, innerWidth, innerHeight), free("overflowX"), free("overflowY"));
};
const points = ({ x, y, w, h, cos, sin }) => [-0.4, -0.2, 0, 0.2, 0.4].flatMap((i) => [-0.3, 0, 0.3].map((j) => [x + i * w * cos - j * h * sin, y + i * w * sin + j * h * cos]));

// What a click reaches there. by: what lies over it, or null when it is not even under that.
const judge = (spot) => {
  const { el, part } = spot, at = place(spot);
  if (!at) return { asked: 1, bad: true, by: null };
  const root = part.getRootNode(), page = root.host ?? part.closest("." + CSS.escape(rootClass));
  const own = el.matches(CONTROL) ? [el, ...(el.labels ?? [])] : [part];
  const isIt = (e) => own.some((o) => o.contains(e)), holder = boxed(el);
  const over = [];
  let asked = 0;
  for (const [x, y] of points(at)) {
    const [offX, offY] = [x < 0 || x >= innerWidth, y < 0 || y >= innerHeight];
    // One that is larger than the screen is seen in pieces.
    if ((offX && at.right - at.left > innerWidth) || (offY && at.bottom - at.top > innerHeight)) continue;
    const stack = offX || offY ? [] : root.elementsFromPoint(x, y), top = root.elementFromPoint(x, y);
    // That list leaves out one with display: contents, also when its words are on top. The box that holds it is in there.
    const isUnder = isIt(top) || stack.some((e) => isIt(e) || e === holder);
    // Something of the site itself, such as a cookie notice.
    if (isUnder && page && !page.contains(document.elementFromPoint(x, y))) continue;
    asked++;
    if (!isUnder || !isIt(top)) over.push(isUnder ? top : null);
  }
  return { asked, bad: over.length > asked / 2, by: mostOf(over) };
};
const name = (el) => "<" + el.localName + (el.id ? ' id="' + el.id + '"' : "") + (el.classList.length ? ' class="' + [...el.classList].join(" ") + '"' : "") + ">";

// What the site does to its own part, with its own CSS, is its own business: that is as bad without the CSS of the page. Only
// in a shadow root can that be taken away. Without one, a layer inside the part counts as the site's.
const isApart = (part) => part.getRootNode() !== document;
// Whether the site itself puts it out of sight, such as a link to skip something. Anything else falls outside because a page
// without its CSS is longer than the box that the site gives it.
const isPutAway = ({ el, part }) => {
  const at = place({ el, part });
  if (!at) return true;
  if (!isApart(part) && at.right + scrollX > 0 && at.bottom + scrollY > 0) return false;
  for (let e = el; e && part.contains(e); e = e.parentElement) {
    const { position, transform, translate } = getComputedStyle(e);
    if (/absolute|fixed/.test(position) || transform !== "none" || translate !== "none") return true;
  }
  return false;
};
let dress = () => {};
const undress = () => {
  const own = all("style[data-ap-shared],style[data-ap-custom]"), styled = all("[style]").filter((el) => el.getRootNode() !== document && !el.closest("[data-ap-part]"));
  const were = styled.map((el) => el.style.cssText);
  for (const s of own) s.disabled = true;
  for (const el of styled) el.style.cssText = "";
  dress = () => { for (const s of own) s.disabled = false; styled.forEach((el, i) => { el.style.cssText = were[i]; }); };
};
const unpressed = async (which) => {
  const found = [];
  for (const i of which) {
    const spot = spots[i];
    if (found.some((f) => spots[f.i].n === spot.n) || !judge(spot).bad) continue;
    bring(spot);
    if (!judge(spot).bad) continue;
    await settle();
    const { bad, by } = judge(spot);
    if (!bad) continue;
    if (!by || spot.part.contains(by)) {
      undress();
      bring(spot);
      const same = judge(spot).bad && (!!by || isPutAway(spot));
      dress();
      await settle();
      if (same) continue;
    }
    found.push({ i, why: by ? name(by) + " lies over it" : "it falls outside what the page shows" });
  }
  return found;
};

// In the first layer of all, where !important wins from everything.
const style = (css) => {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync("@layer ap-part{" + css + "}");
  for (const root of roots) root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
  return () => { for (const root of roots) root.adoptedStyleSheets = [...root.adoptedStyleSheets].filter((s) => s !== sheet); };
};
const colour = (c, filter) => style("[data-ap-look],[data-ap-look] *{background:" + c + "!important;color:" + c + "!important;border-color:" + c + "!important;transition:none!important}" +
  ":is([data-ap-look],[data-ap-look] *):is(img,svg,video,canvas,iframe,object,embed,input){filter:" + filter + "!important}");
// least: how much of its place has to change. Of one without a box only the letters turn, not what is around them.
let clip, shown = [], undo = [];
// Turns black what can be pressed on this screen, beginning with the first of these.
const black = async (which) => {
  bring(spots[which[0]]);
  await settle();
  const held = running();
  for (const a of held) a.pause();
  const now = which.map((i) => ({ i, ...judge(spots[i]) })).filter(({ bad }, at) => at === 0 || !bad);
  shown = now.flatMap(({ i, asked }) => { const at = place(spots[i]); return asked && at ? [{ i, ...at, least: hasBox(spots[i].el) ? 0.5 : 0.02 }] : []; });
  const [left, top] = ["left", "top"].map((side) => Math.max(0, Math.floor(Math.min(...shown.map((s) => s[side])))));
  const [right, bottom] = [["right", innerWidth], ["bottom", innerHeight]].map(([side, end]) => Math.min(end, Math.ceil(Math.max(...shown.map((s) => s[side])))));
  clip = right > left && bottom > top ? { x: left, y: top, width: right - left, height: bottom - top, scrollX, scrollY } : null;
  for (const { i } of shown) spots[i].el.setAttribute("data-ap-look", "");
  undo = [colour("#000", "brightness(0)"), () => { for (const { i } of shown) spots[i].el.removeAttribute("data-ap-look"); for (const a of held) a.play(); }];
  return { done: now.map(({ i }) => i), clip };
};
const white = () => { undo.push(colour("#fff", "brightness(0) invert(1)")); };
const restore = () => { for (const f of undo) f(); undo = []; };
const pixels = async (picture) => {
  const image = await createImageBitmap(new Blob([Uint8Array.from(atob(picture), (c) => c.charCodeAt(0))], { type: "image/png" }));
  const canvas = new OffscreenCanvas(image.width, image.height).getContext("2d");
  canvas.drawImage(image, 0, 0);
  return canvas.getImageData(0, 0, image.width, image.height);
};
const unchanged = async (...pictures) => {
  const [a, b] = await Promise.all(pictures.map(pixels)), scale = a.width / clip.width;
  return shown.filter(({ left, top, right, bottom, x, y, w, h, cos, sin, least }) => {
    let [total, lighter, darker] = [0, 0, 0];
    for (let py = Math.max(clip.y, Math.floor(top)) + 0.5; py < Math.min(clip.y + clip.height, bottom); py++) for (let px = Math.max(clip.x, Math.floor(left)) + 0.5; px < Math.min(clip.x + clip.width, right); px++) {
      const [dx, dy] = [px - x, py - y];
      if (Math.abs(dx * cos + dy * sin) > w / 2 || Math.abs(dy * cos - dx * sin) > h / 2) continue;
      total++;
      const at = (Math.floor((py - clip.y) * scale) * a.width + Math.floor((px - clip.x) * scale)) * 4;
      const change = b.data[at] + b.data[at + 1] + b.data[at + 2] - a.data[at] - a.data[at + 1] - a.data[at + 2];
      if (change > 72) lighter++; else if (change < -72) darker++;
    }
    return Math.max(lighter, darker) < total * least;
  }).map(({ i }) => i);
};
const whose = (i) => {
  const spot = spots[i], at = place(spot), off = style("*,*::before,*::after{pointer-events:auto!important}");
  const by = mostOf(at ? points(at).flatMap(([x, y]) => { const top = spot.part.getRootNode().elementsFromPoint(x, y).find(isThere); return top && !spot.el.contains(top) ? [top] : []; }) : []);
  off();
  return { site: by ? spot.part.contains(by) : isApart(spot.part), why: by ? name(by) + " lies over it" : "something without a box of its own lies over it, such as a shadow or an outline" };
};
window.apLook = { wait, ready, unpressed, black, white, restore, unchanged, whose, undress, dress: () => dress() };
`;

const base64 = (picture: Uint8Array | string): string => {
  if (typeof picture === "string") return picture;
  let text = "";
  for (let i = 0; i < picture.length; i += 8192) text += String.fromCharCode(...picture.subarray(i, i + 8192));
  return btoa(text);
};

interface PageRequest {
  isNavigationRequest(): boolean;
  frame(): unknown;
}
type Answer = { contentType: string; body: string };

/** What `openAt` needs of a browser's page: first what Playwright has, then what Puppeteer has. */
export type OpeningPage = { goto(address: string, options: { waitUntil: "domcontentloaded" }): Promise<unknown>; mainFrame(): unknown } & (
  | { route(addresses: string, handler: (route: { request(): PageRequest; fulfill(answer: Answer): Promise<unknown>; continue(): Promise<unknown> }) => unknown): Promise<unknown> }
  | {
      setRequestInterception(on: boolean): Promise<unknown>;
      on(event: "request", handler: (request: PageRequest & { respond(answer: Answer): Promise<unknown>; continue(): Promise<unknown> }) => void): unknown;
    }
);

/**
 * Opens this HTML at the address where visitors will find it, before it is there. What it loads, such as styles, fonts and
 * images, comes from your site.
 */
export async function openAt(page: OpeningPage, address: string, html: string): Promise<void> {
  // Not what an embedded video or scene asks for.
  const isPage = (request: PageRequest) => request.isNavigationRequest() && request.frame() === page.mainFrame();
  const answer = { contentType: "text/html; charset=utf-8", body: html };
  if ("route" in page) await page.route("**", (route) => (isPage(route.request()) ? route.fulfill(answer) : route.continue()));
  else {
    await page.setRequestInterception(true);
    page.on("request", (request) => void (isPage(request) ? request.respond(answer) : request.continue()));
  }
  await page.goto(address, { waitUntil: "domcontentloaded" });
}

type Clip = { x: number; y: number; width: number; height: number; scrollX: number; scrollY: number };

/**
 * Names the protected parts on this page that visitors cannot see or press. `page` shows the design as visitors get it: drawn
 * by your site, with its CSS and scripts (`openAt`). It changes the page while it looks, so close it afterwards. It stops with
 * an error when there is nothing to look at.
 */
export async function lookAtParts(page: BrowserPage, { widths = LOOK_WIDTHS, height = 800, timeout = 15_000, rootClass = "ap-page" }: LookOptions = {}): Promise<UnseenPart[]> {
  let late: ReturnType<typeof setTimeout> | undefined;
  const tooLate = new Promise<never>((_, fail) => { late = setTimeout(() => fail(new Error(`The browser did not finish within ${timeout} ms.`)), timeout); });
  // Without this it counts as an error that nobody caught when it comes after the end.
  tooLate.catch(() => {});
  const inTime = <T>(answer: Promise<T>): Promise<T> => Promise.race([answer, tooLate]);
  const ask = async <T>(what: string): Promise<T> => (await inTime(page.evaluate(`(async () => apLook.${what})()`))) as T;
  const picture = async ({ x, y, scrollX, scrollY, ...size }: Clip): Promise<string> =>
    // Puppeteer counts from the top of the page, Playwright from the top of the screen.
    base64(await inTime(page.screenshot(page.setViewport ? { type: "png", clip: { x: x + scrollX, y: y + scrollY, ...size }, captureBeyondViewport: false } : { type: "png", clip: { x, y, ...size } })));
  /** Which of these a picture does not show. */
  const unpictured = async (which: number[], most: number): Promise<number[]> => {
    const out: number[] = [];
    for (let i = 0, todo = which; i < most && todo.length > 0; i++) {
      const { done, clip } = await ask<{ done: number[]; clip: Clip | null }>(`black(${JSON.stringify(todo)})`);
      todo = todo.filter((spot) => !done.includes(spot));
      const one = clip && (await picture(clip));
      await ask("white()");
      const other = clip && (await picture(clip));
      await ask("restore()");
      if (one) out.push(...(await ask<number[]>(`unchanged("${one}","${other}")`)));
    }
    return out;
  };

  try {
    const unseen = new Map<number, UnseenPart>();
    await inTime(page.evaluate(`(() => { const rootClass = ${JSON.stringify(rootClass)};${IN_PAGE}})()`));
    for (const width of widths) {
      await inTime(Promise.resolve(page.setViewport ? page.setViewport({ width, height }) : page.setViewportSize?.({ width, height })));
      const { parts, spots } = await ask<{ parts: string[]; spots: number[] }>("ready()");
      if (parts.length === 0) throw new Error("There is no protected part on this page. Is it the page as visitors get it, drawn by this version?");
      const nth = (n: number) => parts.slice(0, n).filter((name) => name === parts[n]).length;
      const here = new Set<number>();
      const report = (i: number, why: string) => {
        const n = spots[i]!, known = unseen.get(n);
        if (here.has(n)) return;
        here.add(n);
        if (known) known.widths.push(width);
        else unseen.set(n, { slot: parts[n]!, at: nth(n), widths: [width], why });
      };

      const isNew = (i: number) => !unseen.has(spots[i]!);
      const found = await ask<{ i: number; why: string }[]>(`unpressed(${JSON.stringify([...spots.keys()])})`);
      const doubted = found.map((f) => f.i).filter(isNew);
      if (doubted.length > 0) await ask(`wait(${AGAIN})`);
      const still = doubted.length > 0 ? await ask<typeof found>(`unpressed(${JSON.stringify(doubted)})`) : [];
      for (const { i, why } of [...found.filter((f) => !isNew(f.i)), ...still]) report(i, why);

      // Every slot has its turn before the second one of any.
      const rest = [...spots.keys()].filter((i) => !here.has(spots[i]!)).sort((a, b) => nth(spots[a]!) - nth(spots[b]!));
      const hidden = await unpictured(rest, MOST_PICTURES);
      for (const i of hidden.filter((i) => !isNew(i))) report(i, "");
      const doubtful = hidden.filter(isNew).slice(0, MOST_PICTURES);
      if (doubtful.length > 0) await ask(`wait(${AGAIN})`);
      for (const i of doubtful) {
        if (here.has(spots[i]!) || (await unpictured([i], 1)).length === 0) continue;
        const { site, why } = await ask<{ site: boolean; why: string }>(`whose(${i})`);
        if (site) {
          await ask("undress()");
          const same = (await unpictured([i], 1)).length > 0;
          await ask("dress()");
          if (same) continue;
        }
        report(i, why);
      }
    }
    return [...unseen.values()];
  } finally {
    clearTimeout(late);
  }
}
