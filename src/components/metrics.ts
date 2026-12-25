import { pxPerMonthAt, type Orientation } from '../model/geometry'
import { landmarkRows, MARKER } from '../model/landmarks'
import type { TimelineLayout } from '../model/layout'
import type { Size } from '../useElementSize'

/** Pixel sizes for one view. "Main" runs along time, "cross" runs across tracks. */
export interface Metrics {
  /** Smaller type and thinner lines, for when the tracks have little room. */
  compact: boolean
  pxPerMonth: number
  /** Visible length of the timeline, including the lead at either end. */
  viewMain: number
  /** Empty room before the first and after the last month. */
  lead: number
  /** Size of the sticky strip with track names, measured along time. */
  headMain: number
  /** Size of the sticky strip with years, measured across tracks. */
  axisCross: number
  /** The strip with landmarks next to the years. Its size is 0 without landmarks. */
  stripCross: number
  /** The part of the strip where the vertical view writes names. */
  stripNames: number
  landmarkRows: number[]
  /** Breadth of one lane, and where its line runs inside it. */
  lane: number
  lineAt: number
  line: number
  /** Font size of the period names. */
  labelSize: number
  bandPad: number
  bands: { cross: number; breadth: number }[]
  planeMain: number
  planeCross: number
}

/** Breadth of one row of markers, and the space around the rows. */
export const STRIP_ROW = MARKER + 4
export const STRIP_PAD = 4

/** Roughly how long a name is in pixels. Only used to choose a row, never to place anything. */
const nameLength = (title: string) => Math.min(240, 14 + title.length * 8)

const BEND = 24

/** How far into its period a branch bends. Short periods get a tighter bend, never a longer line. */
export const branchBend = (length: number, lane: number) => Math.min(BEND, length, lane / 2)

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

export function measure(
  orientation: Orientation,
  size: Size,
  layout: TimelineLayout,
  zoom: number,
): Metrics {
  const horizontal = orientation === 'horizontal'
  const narrow = size.width < 700
  // Tracks share the width in the vertical view, so that one runs out of room sooner.
  const compact = narrow || (!horizontal && size.width < 1000)
  const months = layout.end - layout.start

  const longestName = Math.max(...layout.tracks.map((track) => track.name.length))
  const headMain = horizontal
    ? narrow
      ? 56
      : clamp(74 + longestName * 9, 110, 180)
    : size.height < 360
      ? 40
      : 56
  const axisCross = horizontal ? 38 : compact ? 58 : 68
  const lead = 14
  const viewMain = Math.max(2 * lead + 1, (horizontal ? size.width : size.height) - headMain)

  // Rows are chosen at the widest zoom, where landmarks are closest together, and
  // then kept, so that neither the markers nor the tracks jump while zooming.
  const fitPxPerMonth = pxPerMonthAt(0, viewMain - 2 * lead, months)
  const rows = landmarkRows(
    layout.landmarks.map(({ landmark }) => (landmark.month - layout.start) * fitPxPerMonth),
    layout.landmarks.map(({ landmark }) => (horizontal ? nameLength(landmark.title) : 0)),
  )
  const stripNames = horizontal || narrow ? 0 : compact ? 120 : 156
  const stripCross =
    rows.length === 0 ? 0 : stripNames + (Math.max(...rows) + 1) * STRIP_ROW + STRIP_PAD
  const viewCross = (horizontal ? size.height : size.width) - axisCross - stripCross

  // Lanes share the free space, within limits that keep labels readable.
  const bandPad = horizontal || compact ? 4 : 6
  const laneCount = layout.tracks.reduce((sum, track) => sum + track.lanes, 0)
  const free = (viewCross - layout.tracks.length * bandPad * 2) / laneCount
  const lane = horizontal ? clamp(free, 58, 136) : clamp(free, compact ? 103 : 148, 300)

  let cross = 0
  const bands = layout.tracks.map((track) => {
    const band = { cross, breadth: track.lanes * lane + bandPad * 2 }
    cross += band.breadth
    return band
  })

  const pxPerMonth = pxPerMonthAt(zoom, viewMain - 2 * lead, months)
  return {
    compact,
    pxPerMonth,
    viewMain,
    lead,
    headMain,
    axisCross,
    stripCross,
    stripNames,
    landmarkRows: rows,
    lane,
    lineAt: horizontal ? lane - Math.max(24, lane * 0.32) : compact ? 18 : 24,
    line: compact ? 14 : 18,
    labelSize: compact || size.width < 1100 ? 13 : 15,
    bandPad,
    bands,
    planeMain: months * pxPerMonth,
    planeCross: Math.max(cross, viewCross),
  }
}
