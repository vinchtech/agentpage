/** What this needs of a browser's page. The `Page` of Puppeteer and that of Playwright both fit. */
export interface BrowserPage {
    evaluate(script: string): Promise<unknown>;
    screenshot(options: {
        type: "png";
        clip: {
            x: number;
            y: number;
            width: number;
            height: number;
        };
        captureBeyondViewport?: boolean;
    }): Promise<Uint8Array | string>;
    /** Puppeteer. */
    setViewport?(size: {
        width: number;
        height: number;
    }): Promise<unknown>;
    /** Playwright. */
    setViewportSize?(size: {
        width: number;
        height: number;
    }): Promise<unknown>;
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
export declare const LOOK_WIDTHS: readonly number[];
interface PageRequest {
    isNavigationRequest(): boolean;
    frame(): unknown;
}
type Answer = {
    contentType: string;
    body: string;
};
/** What `openAt` needs of a browser's page: first what Playwright has, then what Puppeteer has. */
export type OpeningPage = {
    goto(address: string, options: {
        waitUntil: "domcontentloaded";
    }): Promise<unknown>;
    mainFrame(): unknown;
} & ({
    route(addresses: string, handler: (route: {
        request(): PageRequest;
        fulfill(answer: Answer): Promise<unknown>;
        continue(): Promise<unknown>;
    }) => unknown): Promise<unknown>;
} | {
    setRequestInterception(on: boolean): Promise<unknown>;
    on(event: "request", handler: (request: PageRequest & {
        respond(answer: Answer): Promise<unknown>;
        continue(): Promise<unknown>;
    }) => void): unknown;
});
/**
 * Opens this HTML at the address where visitors will find it, before it is there. What it loads, such as styles, fonts and
 * images, comes from your site.
 */
export declare function openAt(page: OpeningPage, address: string, html: string): Promise<void>;
/**
 * Names the protected parts on this page that visitors cannot see or press. `page` shows the design as visitors get it: drawn
 * by your site, with its CSS and scripts (`openAt`). It changes the page while it looks, so close it afterwards. It stops with
 * an error when there is nothing to look at.
 */
export declare function lookAtParts(page: BrowserPage, { widths, height, timeout, rootClass }?: LookOptions): Promise<UnseenPart[]>;
export {};
//# sourceMappingURL=index.d.ts.map