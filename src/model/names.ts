/** Clear space between a name and what comes after it. */
const NAME_GAP = 6

/** Where something begins along time, and how far in its name starts. */
export interface NameStart {
  main: number
  indent: number
  /** A branch comes in from another line, right where its period begins. */
  branches: boolean
}

/**
 * Pixels along time that a name can take. It may run on past the end of its own period,
 * up to the next name on the same line, or to the end of the timeline when it is the last.
 */
export function roomForName(name: NameStart, next: NameStart | null, end: number): number {
  const limit = next ? next.main + (next.branches ? 0 : next.indent) - NAME_GAP : end
  return Math.max(0, limit - name.main - name.indent)
}

/** Fewer letters than this, such as "Be…", say nothing. */
const MIN_LETTERS = 4

/**
 * Whether a name is worth showing in the given room. A name that fits is always
 * shown. A shortened one needs a few letters of each word that is visible: on one
 * line that is its beginning, and on two lines its first two words.
 */
export function isReadable(
  name: string,
  room: number,
  lines: 1 | 2,
  widthOf: (text: string) => number,
): boolean {
  const parts = lines === 1 ? [name] : name.split(/\s+/).slice(0, 2)
  return parts.every((part) => {
    const shortened = `${[...part].slice(0, MIN_LETTERS).join('')}…`
    return Math.min(widthOf(part), widthOf(shortened)) <= room
  })
}
