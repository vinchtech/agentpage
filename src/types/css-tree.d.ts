// Types for the css-tree subpath entry points. The sanitizer imports these instead of "css-tree"
// itself, because the main entry also builds the full lexer from its property data at module load
// (~4x the start-up cost), and we never use the lexer.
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
