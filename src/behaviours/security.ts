// Configurable URL & DOM sink security boundary for pagebyagent's client behaviours.
// Every dynamic URL assigned by a behaviour (lightbox image, audio src, video src, embed iframe)
// passes through this boundary.

export interface SecurityBoundaryConfig {
  /** Extra allowed origins (exact strings or RegExp). Current `location.origin` and localhost dev are always allowed. */
  allowedOrigins?: readonly (string | RegExp)[];
  /** Pattern for relative image paths (default allows `/media/...` and `/img/...`). */
  imagePathPattern?: RegExp;
  /** Pattern for relative audio paths (default allows `/media/...`). */
  audioPathPattern?: RegExp;
  /** Pattern for relative video paths (default allows `/media/...`). */
  videoPathPattern?: RegExp;
  /** Allow `https://www.youtube-nocookie.com/embed/...` iframe facades (default true). */
  allowYouTubeEmbeds?: boolean;
  /** Allow `https://player.vimeo.com/video/...` iframe facades (default true). */
  allowVimeoEmbeds?: boolean;
}

export interface SecurityBoundary {
  isSafeImageUrl(raw: string | null | undefined): raw is string;
  isSafeSrcset(raw: string | null | undefined): raw is string;
  isSafeAudioUrl(raw: string | null | undefined): raw is string;
  isSafeVideoUrl(raw: string | null | undefined): raw is string;
  isSafeEmbedUrl(raw: string | null | undefined): raw is string;
}

const UNSAFE_URL_CHARS = /[\s"'()\\<>?#\x00-\x1f\x7f]/;
const UNSAFE_EMBED_CHARS = /[\s"'()\\<>#\x00-\x1f\x7f]/;
const LOCAL_DEV_ORIGIN = /^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d{1,5})?$/i;
const DEFAULT_IMAGE_PATH = /^\/(?:media|img)\/[A-Za-z0-9/_.-]{1,200}$/;
const DEFAULT_AUDIO_PATH = /^\/media\/[A-Za-z0-9/_.-]{1,200}$/;
const DEFAULT_VIDEO_PATH = /^\/media\/[A-Za-z0-9/_.-]{1,200}$/;
const YOUTUBE_EMBED_RE = /^https:\/\/www\.youtube-nocookie\.com\/embed\/[A-Za-z0-9_-]{11}(?:\?[A-Za-z0-9=&_-]{0,120})?$/;
const VIMEO_EMBED_RE = /^https:\/\/player\.vimeo\.com\/video\/\d{1,12}(?:\?[A-Za-z0-9=&_-]{0,120})?$/;
const MAX_URL_LENGTH = 240;

function currentHttpOrigin(): string | null {
  if (typeof location === "undefined" || !location || typeof location.origin !== "string") return null;
  const o = location.origin;
  return o.startsWith("https://") || o.startsWith("http://") ? o : null;
}

function splitOriginAndPath(raw: string): { origin: string; path: string } | null {
  const m = /^(https?:\/\/[^/]+)(\/.*)$/.exec(raw);
  if (!m) return null;
  return { origin: m[1]!, path: m[2]! };
}

function hasPathTraversal(path: string): boolean {
  return path.includes("..") || path.includes("//");
}

function matchesOrigin(origin: string, allowed: readonly (string | RegExp)[]): boolean {
  if (LOCAL_DEV_ORIGIN.test(origin)) return true;
  const self = currentHttpOrigin();
  if (self && origin === self) return true;
  const lower = origin.toLowerCase();
  for (const rule of allowed) {
    if (typeof rule === "string" && lower === rule.toLowerCase()) return true;
    if (rule instanceof RegExp && rule.test(origin)) return true;
  }
  return false;
}

export function createSecurityBoundary(config: SecurityBoundaryConfig = {}): SecurityBoundary {
  const allowedOrigins = config.allowedOrigins ?? [];
  const imagePath = config.imagePathPattern ?? DEFAULT_IMAGE_PATH;
  const audioPath = config.audioPathPattern ?? DEFAULT_AUDIO_PATH;
  const videoPath = config.videoPathPattern ?? DEFAULT_VIDEO_PATH;
  const allowYouTube = config.allowYouTubeEmbeds ?? true;
  const allowVimeo = config.allowVimeoEmbeds ?? true;

  const checkPathUrl = (raw: string | null | undefined, pattern: RegExp): raw is string => {
    if (typeof raw !== "string") return false;
    const s = raw.trim();
    if (!s || s.length > MAX_URL_LENGTH || UNSAFE_URL_CHARS.test(s)) return false;
    if (s.startsWith("/")) {
      return !hasPathTraversal(s) && pattern.test(s);
    }
    const split = splitOriginAndPath(s);
    if (!split) return false;
    if (!matchesOrigin(split.origin, allowedOrigins)) return false;
    return !hasPathTraversal(split.path) && pattern.test(split.path);
  };

  const isSafeImageUrl = (raw: string | null | undefined): raw is string => checkPathUrl(raw, imagePath);
  const isSafeAudioUrl = (raw: string | null | undefined): raw is string => checkPathUrl(raw, audioPath);
  const isSafeVideoUrl = (raw: string | null | undefined): raw is string => checkPathUrl(raw, videoPath);

  const isSafeSrcset = (raw: string | null | undefined): raw is string => {
    if (typeof raw !== "string") return false;
    const trimmed = raw.trim();
    if (!trimmed || trimmed.length > 1000) return false;
    const parts = trimmed.split(",");
    if (parts.length > 8) return false;
    for (let i = 0; i < parts.length; i++) {
      const tokens = parts[i]!.trim().split(/\s+/);
      if (tokens.length < 1 || tokens.length > 2) return false;
      if (!isSafeImageUrl(tokens[0])) return false;
      if (tokens[1] && !/^\d+(?:\.\d+)?[wx]$/i.test(tokens[1])) return false;
    }
    return true;
  };

  const isSafeEmbedUrl = (raw: string | null | undefined): raw is string => {
    if (typeof raw !== "string") return false;
    const s = raw.trim();
    if (!s || s.length > MAX_URL_LENGTH || UNSAFE_EMBED_CHARS.test(s)) return false;
    if (allowYouTube && YOUTUBE_EMBED_RE.test(s)) return true;
    if (allowVimeo && VIMEO_EMBED_RE.test(s)) return true;
    return false;
  };

  return {
    isSafeImageUrl,
    isSafeSrcset,
    isSafeAudioUrl,
    isSafeVideoUrl,
    isSafeEmbedUrl,
  };
}
