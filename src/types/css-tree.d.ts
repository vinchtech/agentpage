// Types for the css-tree subpath entry points. The sanitizer imports these instead of "css-tree"
// itself, because the main entry also builds the full lexer from its property data at module load
// (~4x the start-up cost). `values.ts` has its own table for the lexer, of the few properties it needs.
declare module "css-tree/parser" {
  const parse: typeof import("css-tree").parse;
  export default parse;
}

declare module "css-tree/generator" {
  const generate: typeof import("css-tree").generate;
  export default generate;
}

declare module "css-tree/convertor" {
  const convertor: {
    toPlainObject: typeof import("css-tree").toPlainObject;
    fromPlainObject: typeof import("css-tree").fromPlainObject;
  };
  export default convertor;
}

declare module "css-tree/lexer" {
  type Token = { value: string };
  type Matcher = (token: Token | null, next: (offset: number) => Token | null) => number;
  export class Lexer {
    constructor(config: { generic?: boolean; types?: Record<string, string | Matcher>; properties?: Record<string, string> });
    matchProperty(property: string, value: string): { error: Error | null };
  }
}

declare module "css-tree/utils" {
  export const ident: { decode(text: string): string };
}
