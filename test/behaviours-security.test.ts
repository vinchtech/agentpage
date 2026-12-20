import { describe, expect, it } from "vitest";
import { createSecurityBoundary } from "../src/behaviours/security.js";

describe("createSecurityBoundary", () => {
  const sec = createSecurityBoundary({
    allowedOrigins: ["https://cdn.example.com"],
  });

  it("allows safe relative and allowlisted image, audio, and video URLs", () => {
    expect(sec.isSafeImageUrl("/media/hero.webp")).toBe(true);
    expect(sec.isSafeImageUrl("/img/photo-1.png")).toBe(true);
    expect(sec.isSafeImageUrl("https://cdn.example.com/media/pic.jpg")).toBe(true);
    expect(sec.isSafeAudioUrl("/media/track.mp3")).toBe(true);
    expect(sec.isSafeVideoUrl("/media/clip.mp4")).toBe(true);
    expect(sec.isSafeSrcset("/media/a.webp 480w, /media/b.webp 960w")).toBe(true);
    expect(sec.isSafeEmbedUrl("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0&start=12")).toBe(true);
    expect(sec.isSafeEmbedUrl("https://player.vimeo.com/video/123456789?dnt=1")).toBe(true);
  });

  it("blocks unsafe schemes, path traversal, quotes, parens, disallowed origins, and bad embeds", () => {
    const badImages = [
      "javascript:alert(1)",
      "data:image/svg+xml,<svg>",
      "vbscript:foo",
      "https://evil.example/media/a.png",
      "/media/../secret.png",
      '/media/a.png" onclick="x',
      "/media/a.png)",
      "/media/a.png?foo=bar",
      "/media/a.png#frag",
      "/other/not-media.png",
      "",
    ];
    for (const url of badImages) {
      expect(sec.isSafeImageUrl(url), `should reject ${url}`).toBe(false);
    }

    expect(sec.isSafeSrcset("/media/a.webp 480w, https://evil.com/x.webp 960w")).toBe(false);
    expect(sec.isSafeAudioUrl("/img/not-audio.mp3")).toBe(false);
    expect(sec.isSafeVideoUrl("https://evil.com/media/v.mp4")).toBe(false);
    expect(sec.isSafeEmbedUrl("https://www.youtube.com/embed/dQw4w9WgXcQ")).toBe(false);
    expect(sec.isSafeEmbedUrl("https://evil.com/embed/123")).toBe(false);
  });
});
