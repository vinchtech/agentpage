// YouTube and Vimeo video embed parser.
// Part of the HTML sanitizer's security boundary: output iframe `src` URLs are rebuilt strictly
// from the validated video id in privacy mode, never copied verbatim from author input.

export const YOUTUBE_PLAYER_ORIGIN = "https://www.youtube-nocookie.com";
export const VIMEO_PLAYER_ORIGIN = "https://player.vimeo.com";
export const VIDEO_PLAYER_ORIGINS = [YOUTUBE_PLAYER_ORIGIN, VIMEO_PLAYER_ORIGIN] as const;

export type VideoEmbed = {
  provider: "youtube" | "vimeo";
  id: string;
  embed: string;
  watch: string;
};

const YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "youtube-nocookie.com",
  "www.youtube-nocookie.com",
]);
const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
const NOT_A_VIDEO = new Set(["videoseries", "live_stream"]);

export interface ParseVideoOptions {
  youtube?: boolean;
  vimeo?: boolean;
}

/** Changes nothing that a visitor sees or can do: where the address was copied, and what our own player address has already. */
const NO_SETTING = /^(?:si|feature|app|pp|ab_channel|v|h|app_id|player_id|share|fl|fe|dnt|origin|enablejsapi|fbclid|utm_\w+)$/;
/** What a player does without the setting, so writing it changes nothing. */
const AS_USUAL = /^(?:(?:autoplay|loop|mute|muted|background|rel|start|t)=0?|(?:controls|fs)=1)$/;

/** The settings in a video's address that `parseVideoUrl()` leaves out and a visitor would notice, by name. */
export function droppedVideoSettings(written: string, video: VideoEmbed): string[] {
  let u: URL;
  try {
    u = new URL(written.startsWith("//") ? `https:${written}` : written);
  } catch {
    return [];
  }
  const kept = new URL(video.embed).searchParams;
  const names = [...u.searchParams]
    .filter(([name, value]) => !NO_SETTING.test(name) && !AS_USUAL.test(`${name}=${value}`) && !((name === "start" || name === "t") && kept.has("start")))
    .map(([name]) => name);
  if (/^#t=/.test(u.hash)) names.push("t");
  return [...new Set(names)];
}

/** Parse a YouTube or Vimeo URL into a normalized privacy-mode embed descriptor; null if rejected. */
export function parseVideoUrl(value: string, options: ParseVideoOptions = { youtube: true, vimeo: true }): VideoEmbed | null {
  let u: URL;
  try {
    u = new URL(value.startsWith("//") ? `https:${value}` : value);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" || u.username || u.password || u.port) return null;
  const path = u.pathname.split("/").filter(Boolean);

  if (options.youtube !== false && (YOUTUBE_HOSTS.has(u.hostname) || u.hostname === "youtu.be")) {
    const id =
      u.hostname === "youtu.be"
        ? path[0]
        : path[0] === "watch"
          ? u.searchParams.get("v")
          : ["embed", "shorts", "live"].includes(path[0] ?? "")
            ? path[1]
            : undefined;
    if (!id || !YOUTUBE_ID.test(id) || NOT_A_VIDEO.has(id)) return null;
    const start = /^(\d{1,5})s?$/.exec(u.searchParams.get("start") ?? u.searchParams.get("t") ?? "")?.[1];
    return {
      provider: "youtube",
      id,
      embed: `${YOUTUBE_PLAYER_ORIGIN}/embed/${id}?rel=0${start ? `&start=${start}` : ""}`,
      watch: `https://www.youtube.com/watch?v=${id}`,
    };
  }

  if (
    options.vimeo !== false &&
    (u.hostname === "vimeo.com" || u.hostname === "www.vimeo.com" || u.hostname === "player.vimeo.com")
  ) {
    const [id, inPath] = u.hostname === "player.vimeo.com" ? (path[0] === "video" ? path.slice(1) : []) : path;
    if (!id || !/^\d{1,12}$/.test(id)) return null;
    const key = u.searchParams.get("h") ?? inPath;
    if (key && !/^[0-9a-f]{6,32}$/i.test(key)) return null;
    return {
      provider: "vimeo",
      id,
      embed: `${VIMEO_PLAYER_ORIGIN}/video/${id}?dnt=1${key ? `&h=${key}` : ""}`,
      watch: `https://vimeo.com/${id}${key ? `/${key}` : ""}`,
    };
  }

  return null;
}
