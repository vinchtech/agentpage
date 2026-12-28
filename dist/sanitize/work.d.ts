export declare class TooMuchWork extends Error {
}
/** What is kept for one page. A page's own rules and those of its site take their room from the same one. */
declare class Room {
    left: number;
    /** Of what is kept now, what stays until the last check has ended. */
    lasting: number;
    constructor(left: number);
}
export declare class Work {
    private left;
    private readonly room;
    /** `kept`: how many words of about eight bytes can be kept at the same time. */
    constructor(left?: number, kept?: number | Room);
    /** Call it before the work, not after it: also before a list is made whose length multiplies. A step is an estimate of about half a microsecond on a fast computer; some take longer. */
    spend(steps: number): void;
    /** Call it for what is kept, before the next thing is made. `KEPT` says how many words things take. */
    keep(words: number): void;
    /** The same for what all checks of the page use, and that no `apart` lets go. */
    keepForAll(words: number): void;
    /** What was kept is not kept any more. */
    drop(words: number): void;
    /** What `look` keeps is only for itself: nothing holds on to it afterwards. */
    apart<T>(look: () => T): T;
    /** For what the site's own rules take: steps for those do not count, but what is kept for them does. */
    forSite(): Work;
}
/** Reading a text costs as much as it is long. */
export declare const toRead: (text: string) => number;
/** About how many words of memory it takes to keep something: one more in a list, a set or a map, and an object, list or map by itself. */
export declare const KEPT: {
    readonly item: 1;
    readonly inSet: 4;
    readonly inMap: 6;
    readonly object: 8;
    readonly map: 12;
};
/** The same for a text. */
export declare const toKeep: (text: string) => number;
export {};
//# sourceMappingURL=work.d.ts.map