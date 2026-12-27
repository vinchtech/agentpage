export declare const YOUTUBE_PLAYER_ORIGIN = "https://www.youtube-nocookie.com";
export declare const VIMEO_PLAYER_ORIGIN = "https://player.vimeo.com";
export declare const VIDEO_PLAYER_ORIGINS: readonly ["https://www.youtube-nocookie.com", "https://player.vimeo.com"];
export type VideoEmbed = {
    provider: "youtube" | "vimeo";
    id: string;
    embed: string;
    watch: string;
};
export interface ParseVideoOptions {
    youtube?: boolean;
    vimeo?: boolean;
}
/** The settings in a video's address that `parseVideoUrl()` leaves out and a visitor would notice, by name. */
export declare function droppedVideoSettings(written: string, video: VideoEmbed): string[];
/** Parse a YouTube or Vimeo URL into a normalized privacy-mode embed descriptor; null if rejected. */
export declare function parseVideoUrl(value: string, options?: ParseVideoOptions): VideoEmbed | null;
//# sourceMappingURL=video.d.ts.map