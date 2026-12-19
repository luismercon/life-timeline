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
