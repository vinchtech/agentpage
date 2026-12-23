import type { PageHead } from "../edits/index.js";
import { type Issue } from "../i18n/index.js";
import type { PageSpec } from "../spec/index.js";
/** What fits. Search engines and apps show less: about 60 and 160 characters. */
export declare const HEAD_LIMITS: {
    readonly title: 120;
    readonly description: 320;
    readonly imageAlt: 420;
};
export declare function cleanHead<TContext>(input: PageHead | undefined, spec: PageSpec<TContext>, ctx: TContext, { checking, transformText }: {
    checking: boolean;
    transformText?: (text: string) => string;
}): {
    head: PageHead;
    errors: Issue[];
    warnings: Issue[];
};
export interface RenderHeadOptions {
    /** Title when the agent gave none, such as the name of the shop. */
    title: string;
    /** False for a preview: search engines then leave it alone, and it doesn't get the agent page mark. */
    live: boolean;
    /** Full address of the live page, for search engines and sharing. */
    url?: string;
    siteName?: string;
    /** Description and sharing image when the agent gave none. The image is a full address, or a path when `url` is set. */
    description?: string;
    image?: string;
}
/** The tags for the `<head>` of a page, everything escaped: title, description, sharing, and the agent page mark. */
export declare function renderHead(page: {
    head: PageHead;
}, options: RenderHeadOptions): string;
//# sourceMappingURL=head.d.ts.map