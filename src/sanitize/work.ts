// How much the checks on a whole page may do, and how much they may keep.
//
// All checks of one page count their steps together, because no single number says how much work a page is: for one it is
// in its rules, for another in its variables, in long values or in what may lie behind its text. Where the count ends the
// checks end too, and the page is refused: nobody knows then what it hides. Steps are counted in or right before the work
// that takes them, for a value by its length. What goes once over the HTML or the CSS is not counted: those have a size
// limit. There is no clock, so the same page always gets the same answer.
//
// What they keep has a count of its own, because a page can take a lot of memory in few steps. Every list, map, set and
// text that grows with more than one thing on the page counts, such as the rules for each element.

export class TooMuchWork extends Error {}

/** What is kept for one page. A page's own rules and those of its site take their room from the same one. */
class Room {
  /** Of what is kept now, what stays until the last check has ended. */
  lasting = 0;
  constructor(public left: number) {}
}

export class Work {
  private readonly room: Room;

  /** `kept`: how many words of about eight bytes can be kept at the same time. */
  constructor(private left = Number.POSITIVE_INFINITY, kept: number | Room = Number.POSITIVE_INFINITY) {
    this.room = typeof kept === "number" ? new Room(kept) : kept;
  }

  /** Call it before the work, not after it: also before a list is made whose length multiplies. A step is an estimate of about half a microsecond on a fast computer; some take longer. */
  spend(steps: number): void {
    if ((this.left -= steps) < 0) throw new TooMuchWork();
  }

  /** Call it for what is kept, before the next thing is made. `KEPT` says how many words things take. */
  keep(words: number): void {
    if ((this.room.left -= words) < 0) throw new TooMuchWork();
  }
  /** The same for what all checks of the page use, and that no `apart` lets go. */
  keepForAll(words: number): void {
    this.room.lasting += words;
    this.keep(words);
  }
  /** What was kept is not kept any more. */
  drop(words: number): void {
    this.room.left += words;
  }
  /** What `look` keeps is only for itself: nothing holds on to it afterwards. */
  apart<T>(look: () => T): T {
    const { left, lasting } = this.room;
    const out = look();
    this.room.left = left - (this.room.lasting - lasting);
    return out;
  }

  /** For what the site's own rules take: steps for those do not count, but what is kept for them does. */
  forSite(): Work {
    return new Work(Number.POSITIVE_INFINITY, this.room);
  }
}

/** Reading a text costs as much as it is long. */
export const toRead = (text: string): number => 1 + text.length / 50;

/** About how many words of memory it takes to keep something: one more in a list, a set or a map, and an object, list or map by itself. */
export const KEPT = { item: 1, inSet: 4, inMap: 6, object: 8, map: 12 } as const;
/** The same for a text. */
export const toKeep = (text: string): number => 3 + text.length / 8;
