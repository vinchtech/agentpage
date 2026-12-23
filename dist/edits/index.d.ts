import { z } from "zod";
import type { Disclosure } from "../standard/index.js";
export declare const MAX_EDITS_PER_FIELD = 30;
export declare const TextEditSchema: z.ZodObject<{
    target: z.ZodString;
    replacement: z.ZodString;
    replaceAll: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strip>;
export type TextEdit = z.infer<typeof TextEditSchema>;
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
}, z.core.$strip>;
export type DesignEdits = z.infer<typeof DesignEditsSchema>;
export interface DesignDraft<TFields extends Record<string, unknown> = Record<string, unknown>> {
    readonly html: string;
    readonly css: string;
    readonly fonts?: readonly string[];
    readonly fields?: TFields;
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
/** Apply surgical HTML/CSS search-and-replace edits plus optional font and field updates atomically. */
export declare function applyDesignEdits<TFields extends Record<string, unknown> = Record<string, unknown>>(base: DesignDraft<TFields>, edits: DesignEdits): ApplyDesignEditsResult<TFields>;
//# sourceMappingURL=index.d.ts.map