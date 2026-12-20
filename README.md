# agentpage

Spec-first sanitizer, SSR renderer, surgical edits, and behaviours contract for AI/MCP-authored custom HTML + CSS pages.

Runs identically on Cloudflare Workers, Node, and browsers (zero Node-only runtime dependencies).

## Subpath exports

- `agentpage/spec` — `definePageSpec()` declarative contract (Shadow DOM or scoped-CSS, slots, protected anti-hiding, link policy, media rules, fonts, icons, legacy aliases)
- `agentpage/sanitize` — zero-copy HTML allowlist tokenizer/regenerator + `css-tree` AST sanitizer + YouTube/Vimeo parser + `toPortableHtml`
- `agentpage/render` — `renderPage()` SSR renderer with batched async slot resolution, Declarative Shadow DOM wrapper, `data-slot-live` HTMX boundary, and `omittedFallbackSlots`
- `agentpage/edits` — atomic `applyDesignEdits()` + `DesignEditsSchema`
- `agentpage/behaviours/manifest` — 35 canonical behaviours split across 4 lazy bundles (`core`, `media`, `motion`, `showcase`)
- `agentpage/i18n/nl` — optional Dutch diagnostic formatter (English built in)

## Development

```bash
pnpm typecheck
pnpm build
pnpm test
```

## License

MIT
