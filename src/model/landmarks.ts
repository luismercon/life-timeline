/**
 * Where landmarks go in the strip between the years and the tracks. A landmark's
 * position along time is fixed by its month, so the only freedom is which row its
 * marker sits on. Row 0 is nearest the years. Each line starts at its marker and
 * crosses the later rows on its way to the tracks.
 */

/** Size of a marker in pixels. */
export const MARKER = 28
export const MAX_ROWS = 3
/** Room a name takes along time when it is written across it, in the vertical view. */
const NAME_HEIGHT = 18

/**
 * Picks rows that keep markers apart first, and names whole second.
 * `at` holds positions along time in ascending order, and `nameLengths` how far
 * along time each name would like to reach after its marker.
 */
export function landmarkRows(at: number[], nameLengths: number[]): number[] {
  const rows: number[] = []
  at.forEach((position, index) => {
    const costOf = (row: number) => {
      let cost = 0
      for (let earlier = 0; earlier < index; earlier++) {
        // A line only starts at its marker, so it never meets the rows before that.
        if (rows[earlier] < row) continue
        const distance = position - at[earlier]
        const reach = MARKER / 2 + nameLengths[earlier]
        if (rows[earlier] === row) {
          cost += Math.max(0, reach + MARKER / 2 - distance)
          cost += Math.max(0, MARKER - distance) * 1000
        } else {
          cost += Math.max(0, reach - distance)
        }
      }
      return cost
    }
    let best = 0
    for (let row = 1; row < MAX_ROWS; row++) {
      if (costOf(row) < costOf(best)) best = row
    }
    rows.push(best)
  })
  return rows
}

/**
 * Horizontal view: pixels free for a name that follows its marker, up to the next
 * marker on the same row or the next line that would cross the name.
 */
export function roomAfterMarker(index: number, at: number[], rows: number[], end: number): number {
  const nameStart = at[index] + MARKER / 2
  let limit = end
  for (let later = index + 1; later < at.length; later++) {
    if (rows[later] === rows[index]) limit = Math.min(limit, at[later] - MARKER / 2)
    else if (rows[later] < rows[index] && at[later] > nameStart) limit = Math.min(limit, at[later])
  }
  return Math.max(0, limit - nameStart)
}

/**
 * Vertical view: names are written across time, before their marker. Says which of
 * them can be shown without touching an earlier name or another marker.
 */
export function namesBesideMarkers(at: number[], rows: number[]): boolean[] {
  const shown: boolean[] = []
  at.forEach((position, index) => {
    const blocked = at.some((other, otherIndex) => {
      const distance = Math.abs(position - other)
      if (rows[otherIndex] < rows[index] && distance < (MARKER + NAME_HEIGHT) / 2) return true
      return otherIndex < index && shown[otherIndex] && distance < NAME_HEIGHT
    })
    shown.push(!blocked)
  })
  return shown
}
