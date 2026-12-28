// Sent with every answer. The site has no inline scripts or styles and loads nothing from elsewhere.
// `connect-src 'self'` lets the visit counter (/_a/t.js) send its count.
const policy = (more: string) => `default-src 'none'; img-src 'self' data:; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; ${more}`;

export const HEADERS: Record<string, string> = {
  "content-security-policy": policy("style-src 'self'; script-src 'self'; media-src 'self'; connect-src 'self'"),
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "strict-transport-security": "max-age=31536000",
  "permissions-policy": "camera=(), geolocation=(), microphone=()",
};
/** The example pages bring their own CSS, as an agent page does, and no script at all. */
export const EXAMPLE_POLICY = policy("style-src 'unsafe-inline'; font-src 'self'");
/** The posts of the blog bring their own CSS, and their pictures are kept at cmsfor.app. */
export const POST_POLICY = policy("style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'").replace("img-src 'self'", "img-src 'self' https://media.cmsfor.app");
