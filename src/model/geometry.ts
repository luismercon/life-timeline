export type Orientation = 'horizontal' | 'vertical'

/**
 * A rectangle described along time ("main") and across tracks ("cross").
 * Everything on the timeline is sized this way, and place() is the only point
 * where the orientation decides which of the two becomes x and which becomes y.
 */
export interface Box {
  main: number
  cross: number
  length: number
  breadth: number
}

export interface Rect {
  left: number
  top: number
  width: number
  height: number
}

export function place(orientation: Orientation, box: Box): Rect {
  return orientation === 'horizontal'
    ? { left: box.main, top: box.cross, width: box.length, height: box.breadth }
    : { left: box.cross, top: box.main, width: box.breadth, height: box.length }
}

const MAX_PX_PER_MONTH = 48

/** Zoom 0 fits the whole life in the view. Zoom 1 is the closest look. */
export function pxPerMonthAt(zoom: number, viewLength: number, months: number): number {
  const fit = viewLength / months
  const max = Math.max(MAX_PX_PER_MONTH, fit * 4)
  return fit * (max / fit) ** zoom
}
