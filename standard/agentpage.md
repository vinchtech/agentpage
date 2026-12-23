# agentpage and the Agent Page Standard 0.1

Checked on 23 December 2026 with agentpage 0.5.1. `test/standard.test.ts` runs the [test cases](tests/cases.json) with Shadow DOM and with scoped CSS.

**agentpage does not follow the standard yet.** 58 of the 62 cases pass in both modes, including every case about code, forms, loading, embeds, isolation and protected parts.

## What is missing

| Requirement | Gap |
| --- | --- |
| H1 | The guide leaves out rules that are checked: which CSS properties and HTML attributes are allowed, the limits on selectors (20 per rule, 5 parts each), nested at-rules (2 levels), number ranges and large negative `text-indent` |
| P2 | An image without `alt` gets no error or warning. Case `image-without-alt` |
| P7, 7.2 | `ai-disclosure` is refused in the HTML, and there is no way to send the value along with a page or write it on the root element. Case `disclosure-on-part` |
| 7.1, 7.3 | Nothing helps the host write the `agent-page` mark or `agent-pages.json` |
| H20 (SHOULD) | Hidden text gets no warning. Cases `hidden-text` and `hidden-text-display` |
| H16 (SHOULD) | CSS that hides an element around a protected part is not noticed |

## What the host does itself

agentpage cannot do these for you: the wording and contrast parts of P2, H18 (Content Security Policy), H22 (reporting), H23 (who may edit), H24 (private previews), going back to earlier versions (H26), and asking whether a page may be listed (7.4).
