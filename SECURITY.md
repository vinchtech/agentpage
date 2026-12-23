# Security

pagebyagent decides what an agent's page may do on someone's site, so a way around its checks is a security problem.

## Report a problem

Please don't open a public issue. [Report it privately](https://github.com/vinchtech/agentpage/security/advisories/new) instead. The best report is a small one: the page spec, the HTML and CSS, and what happens in which browser.

## What counts

A page that passes the checks and still:

- runs a script outside a sandboxed scene, or a scene that reaches the page, cookies or the network
- loads something from an address the spec refused
- changes, covers or moves anything outside the page
- hides, covers or disables a protected part
- gets past the design tools' own rules, such as publishing over newer work without `overwrite`

Also: HTML or CSS that makes a check hang.

Known limits are in [the standard's report](standard/agentpage.md). Finding a worse case of one of those is welcome too.

## Versions

Only the newest version on npm gets fixes.
