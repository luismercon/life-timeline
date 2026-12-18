import { pxPerMonthAt, type Orientation } from '../model/geometry'
import type { TimelineLayout } from '../model/layout'
import type { Size } from '../useElementSize'

/** Pixel sizes for one view. "Main" runs along time, "cross" runs across tracks. */
export interface Metrics {
  pxPerMonth: number
  /** Visible length of the timeline, including the lead at either end. */
  viewMain: number
  /** Empty room before the first and after the last month. */
  lead: number
  /** Size of the sticky strip with track names, measured along time. */
  headMain: number
  /** Size of the sticky strip with years, measured across tracks. */
  axisCross: number
  /** Breadth of one lane, and where its line runs inside it. */
  lane: number
  lineAt: number
  line: number
  bandPad: number
  bands: { cross: number; breadth: number }[]
  planeMain: number
  planeCross: number
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

export function measure(
  orientation: Orientation,
  size: Size,
  layout: TimelineLayout,
  zoom: number,
): Metrics {
  const horizontal = orientation === 'horizontal'
  const narrow = size.width < 700
  const months = layout.end - layout.start

  const headMain = horizontal ? (narrow ? 56 : 180) : 56
  const axisCross = horizontal ? 38 : narrow ? 58 : 68
  const lead = 14
  const viewMain = Math.max(2 * lead + 1, (horizontal ? size.width : size.height) - headMain)
  const viewCross = (horizontal ? size.height : size.width) - axisCross

  // Lanes share the free space, within limits that keep labels readable.
  const bandPad = horizontal || narrow ? 4 : 6
  const laneCount = layout.tracks.reduce((sum, track) => sum + track.lanes, 0)
  const free = (viewCross - layout.tracks.length * bandPad * 2) / laneCount
  const lane = horizontal ? clamp(free, 74, 136) : clamp(free, narrow ? 103 : 148, 300)

  let cross = 0
  const bands = layout.tracks.map((track) => {
    const band = { cross, breadth: track.lanes * lane + bandPad * 2 }
    cross += band.breadth
    return band
  })

  const pxPerMonth = pxPerMonthAt(zoom, viewMain - 2 * lead, months)
  return {
    pxPerMonth,
    viewMain,
    lead,
    headMain,
    axisCross,
    lane,
    lineAt: horizontal ? lane - Math.max(24, lane * 0.32) : narrow ? 18 : 24,
    line: narrow ? 14 : 18,
    bandPad,
    bands,
    planeMain: months * pxPerMonth,
    planeCross: Math.max(cross, viewCross),
  }
}
