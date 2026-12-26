# How the standard changes
<!-- How to report a problem with the Agent Page Standard, propose a change, and what version 1.0 still needs. -->

<!-- .lead -->
Version 0.1 is a first draft. If a rule is missing, wrong or impossible to follow, that’s what we want to hear now.

<!-- .steps -->
1. **Say what’s wrong** Open an issue. A real page or site that shows it helps most.
2. **Write the change** The new words, and a test page when a machine can check it.
3. **Try it** It has to work in at least one real implementation.
4. **It joins a version** With a number that never changes or gets reused.

<!-- .buttons -->
[Open an issue on GitHub](https://github.com/vinchtech/agentpage/issues "button first")

## The road to 1.0

From 1.0 on, only a major version may make a site that followed the standard stop following it. Before that, two teams who didn’t work together must show that it holds up.

### Two implementations

<!-- .checklist -->
- [x] pagebyagent
- [ ] Yours?

### Two independent sites

<!-- .checklist -->
- [ ] Yours?
- [ ] And one more

## Still open

<!-- .columns -->
- **Checks don’t see the drawn page** Contrast, covered parts and hidden text depend on how a page is drawn. The tests only read its code.
- **3D scenes can draw anything** Also words and fake buttons that a review of the text never sees.
- **The rules for running a site are new** [They](/standard/running) come from sites that already do it, but no site offers all of them yet.
- **The file isn’t registered** `agent-pages.json` still has to be registered with IANA.
- **Browsers ignore who wrote the words** The label comes from a W3C Community Group report. No browser acts on it yet.

## Found a way around the checks?

Report it in private, so it can be fixed before others use it.

<!-- .buttons -->
[How to report it](/community/security "button")
