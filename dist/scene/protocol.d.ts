/** A scene as the sanitizer writes it into the page, in the `data-<prefix>-three` attribute (JSON). */
export interface ScenePayload {
    /** Checked scene code, its imports turned into lookups. */
    code: string;
    modules: string[];
    /** Address as written in the code -> address to fetch it from. */
    files: [string, string][];
    /** Page colours (custom properties) the code asks for. */
    colors: string[];
    label: string;
    /** Id of the element whose scrolling drives `page.scroll`; the scene itself when absent. */
    track?: string;
}
export interface SceneView {
    scroll: number;
    /** Pointer in the scene's own coordinates, -1 to 1 inside it, y up. Null while it has not moved. */
    pointer: {
        x: number;
        y: number;
    } | null;
}
export type ToScene = ({
    t: "init";
    code: string;
    modules: string[];
    files: string[];
    colors: Record<string, string>;
    reducedMotion: boolean;
} & SceneView) | {
    t: "file";
    name: string;
    blob?: Blob;
    error?: string;
} | ({
    t: "view";
} & SceneView) | {
    t: "colors";
    colors: Record<string, string>;
} | {
    t: "motion";
    reducedMotion: boolean;
} | {
    t: "message";
    value: string;
} | {
    t: "ping";
};
export type FromScene = {
    t: "started";
} | {
    t: "ready";
} | {
    t: "state";
    value: string;
} | {
    t: "error";
    message: string;
    line?: number;
    fatal: boolean;
} | {
    t: "pong";
};
export declare const FRAME_READY = "agentpage-scene-ready";
export declare const FRAME_INIT = "agentpage-scene-init";
//# sourceMappingURL=protocol.d.ts.map