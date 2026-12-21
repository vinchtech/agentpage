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
export declare function createSecurityBoundary(config?: SecurityBoundaryConfig): SecurityBoundary;
//# sourceMappingURL=security.d.ts.map