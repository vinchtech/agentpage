/** Plain JSON without private fields and empty values. Texts are cut only when the answer gets too long, and say so. */
export declare function tidy(value: unknown): unknown;
/**
 * Someone else's words inside a question: on one line, in quotes and not too long, so they can't look
 * like a part of the question. Control characters and marks that turn text around are left out.
 */
export declare function quote(text: string, max?: number): string;
//# sourceMappingURL=text.d.ts.map