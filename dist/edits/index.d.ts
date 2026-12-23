import { z } from "zod";
import type { Disclosure } from "../standard/index.js";
export declare const MAX_EDITS_PER_FIELD = 30;
export declare const TextEditSchema: z.ZodObject<{
    target: z.ZodString;
    replacement: z.ZodString;
    replaceAll: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strip>;
export type TextEdit = z.infer<typeof TextEditSchema>;
/** What a page says about itself outside the page. The host puts it in `<head>`; see `renderHead`. */
export interface PageHead {
    title?: string;
    description?: string;
    /** Sharing image, written like an image in the page. */
    image?: string;
    /** What that image shows, for people who cannot see it. */
    imageAlt?: string;
    /** Language of the text, such as `en` or `nl-BE`. */
    lang?: string;
}
export declare const PageHeadEditSchema: z.ZodObject<{
    title: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    description: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    image: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    imageAlt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    lang: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$strip>;
export declare const DesignEditsSchema: z.ZodObject<{
    html: z.ZodOptional<z.ZodArray<z.ZodObject<{
        target: z.ZodString;
        replacement: z.ZodString;
        replaceAll: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strip>>>;
    css: z.ZodOptional<z.ZodArray<z.ZodObject<{
        target: z.ZodString;
        replacement: z.ZodString;
        replaceAll: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strip>>>;
    fonts: z.ZodOptional<z.ZodArray<z.ZodString>>;
    fields: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
    head: z.ZodOptional<z.ZodObject<{
        title: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        description: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        image: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        imageAlt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        lang: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type DesignEdits = z.infer<typeof DesignEditsSchema>;
export interface DesignDraft<TFields extends Record<string, unknown> = Record<string, unknown>> {
    readonly html: string;
    readonly css: string;
    readonly fonts?: readonly string[];
    readonly fields?: TFields;
    /** Title, description, sharing image and language, when the spec has `head`. Store it with the draft and pass it to `renderPage`. */
    readonly head?: PageHead;
    /** Who wrote this version of the text, as the agent said; store it with the draft and pass it to `renderPage`. */
    readonly disclosure?: Disclosure;
}
export type ApplyDesignEditsResult<TFields extends Record<string, unknown> = Record<string, unknown>> = {
    readonly ok: true;
    readonly draft: DesignDraft<TFields>;
} | {
    readonly ok: false;
    readonly errors: Readonly<Record<string, string>>;
};
/** `base` with these values; null and empty text take one away. */
export declare function mergeHead(base: PageHead | undefined, edits: z.infer<typeof PageHeadEditSchema>): PageHead;
/** Apply surgical HTML/CSS search-and-replace edits plus optional font and field updates atomically. */
export declare function applyDesignEdits<TFields extends Record<string, unknown> = Record<string, unknown>>(base: DesignDraft<TFields>, edits: DesignEdits): ApplyDesignEditsResult<TFields>;
//# sourceMappingURL=index.d.ts.map