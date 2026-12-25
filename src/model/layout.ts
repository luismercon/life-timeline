import { LINE_COLORS } from './color'
import type { Orientation } from './geometry'
import { monthName, yearOf, type Month } from './month'
import type { Landmark, Life, Period, Track } from './schema'

export interface Span {
  start: Month
  /** First month after the span, so end - start is its length in months. */
  end: Month
}

export interface PlacedPeriod extends Span {
  id: string
  period: Period
  /** 0 is the main line. Overlapping periods run beside it on 1, 2 and so on. */
  lane: number
  /** Alternates along a lane so neighbours can be told apart. */
  shade: 0 | 1
  ongoing: boolean
  /** True when the line stops here: no period follows directly, and no dotted gap leads on. */
  terminus: boolean
}

export interface PlacedTrack {
  name: string
  badge: string
  color: string
  lanes: number
  periods: PlacedPeriod[]
  gaps: Span[]
}

export interface PlacedLandmark {
  id: string
  landmark: Landmark
}

export interface TimelineLayout extends Span {
  /** In order of time. */
  landmarks: PlacedLandmark[]
  tracks: PlacedTrack[]
}

export interface Tick {
  month: Month
  label: string
  kind: 'year' | 'month'
}

/**
 * Drawn end of a period. When another period starts in this one's last month,
 * that changeover month belongs to the newcomer rather than counting as an overlap.
 */
function drawnEnd(period: Period, all: Period[], now: Month): Month {
  if (period.end === null) return Math.max(period.start, now) + 1
  const handsOver =
    period.end > period.start &&
    all.some((other) => other !== period && other.start === period.end)
  return handsOver ? period.end : period.end + 1
}

function placePeriods(track: Track, trackIndex: number, now: Month): PlacedPeriod[] {
  const spans = track.periods
    .map((period, index) => ({
      id: `${trackIndex}-${index}`,
      period,
      start: period.start,
      end: drawnEnd(period, track.periods, now),
    }))
    .sort((a, b) => a.start - b.start || b.end - a.end)

  const lanes: PlacedPeriod[][] = []
  return spans.map((span) => {
    let lane = lanes.findIndex((placed) => placed[placed.length - 1].end <= span.start)
    if (lane === -1) lane = lanes.push([]) - 1

    const previous = lanes[lane].at(-1)
    if (previous?.end === span.start) previous.terminus = false

    const placed: PlacedPeriod = {
      ...span,
      lane,
      shade: (lanes[lane].length + lane) % 2 === 0 ? 0 : 1,
      ongoing: span.period.end === null,
      terminus: true,
    }
    lanes[lane].push(placed)
    return placed
  })
}

/** Stretches between the first and last period that no period covers. */
function findGaps(periods: PlacedPeriod[]): Span[] {
  const gaps: Span[] = []
  let covered = periods[0]?.end ?? 0
  for (const { start, end } of periods) {
    if (start > covered) gaps.push({ start: covered, end: start })
    covered = Math.max(covered, end)
  }
  return gaps
}

/** One letter per track, or two where the first letter is shared. */
function badgeFor(name: string, names: string[]): string {
  const letters = [...name]
  const initial = letters[0].toUpperCase()
  const shared = names.filter((other) => [...other][0].toUpperCase() === initial).length > 1
  return shared ? initial + (letters[1] ?? '') : initial
}

export function layoutLife(life: Life, now: Month): TimelineLayout {
  const names = life.tracks.map((track) => track.name)
  const tracks = life.tracks.map((track, index): PlacedTrack => {
    const placed = placePeriods(track, index, now)
    const gaps = findGaps(placed)
    // Gaps are dotted on the main line, so only that line carries on through them.
    const leadsOn = ({ lane, end }: PlacedPeriod) =>
      lane === 0 && gaps.some((gap) => gap.start === end)
    const periods = placed.map((period) => ({
      ...period,
      terminus: period.terminus && !leadsOn(period),
    }))
    return {
      name: track.name,
      badge: badgeFor(track.name, names),
      color: track.color ?? LINE_COLORS[index % LINE_COLORS.length],
      lanes: Math.max(1, ...periods.map((period) => period.lane + 1)),
      periods,
      gaps,
    }
  })

  const landmarks = life.landmarks
    .map((landmark, index) => ({ id: `landmark-${index}`, landmark }))
    .sort((a, b) => a.landmark.month - b.landmark.month)

  const periods = tracks.flatMap((track) => track.periods)
  const months = landmarks.map(({ landmark }) => landmark.month)
  const first = Math.min(...periods.map((period) => period.start), ...months)
  const last = Math.max(...periods.map((period) => period.end), ...months.map((at) => at + 1))
  return {
    start: yearOf(first) * 12,
    end: Math.ceil(last / 12) * 12,
    landmarks,
    tracks,
  }
}

/** While one period is selected, the other tracks step back. A landmark concerns them all. */
export const isDimmed = (track: PlacedTrack, selectedId: string | null) =>
  selectedId !== null &&
  !selectedId.startsWith('landmark-') &&
  !track.periods.some((placed) => placed.id === selectedId)

/** The years a life covers, such as "1990 to now". */
export function yearsCovered({ landmarks, tracks }: TimelineLayout): string {
  const periods = tracks.flatMap((track) => track.periods)
  const months = landmarks.map(({ landmark }) => landmark.month)
  const first = yearOf(Math.min(...periods.map((period) => period.start), ...months))
  if (periods.some((period) => period.ongoing)) return `${first} to now`
  const last = yearOf(Math.max(...periods.map((period) => period.end - 1), ...months))
  return first === last ? String(first) : `${first} to ${last}`
}

export function periodsAt(track: PlacedTrack, month: Month): PlacedPeriod[] {
  return track.periods.filter((period) => period.start <= month && month < period.end)
}

export function landmarksAt(landmarks: PlacedLandmark[], month: Month): PlacedLandmark[] {
  return landmarks.filter(({ landmark }) => landmark.month === month)
}

const MIN_YEAR_GAP = 46
/** Labels run along time in the horizontal view, so the month after a year needs the room of a year. */
const MIN_MONTH_GAP = { horizontal: MIN_YEAR_GAP, vertical: 30 }
const LABEL_ROOM = 42

/** Years between labelled years, wide enough that labels never collide. */
export function yearStep(pxPerMonth: number): number {
  return [1, 2, 5, 10, 20, 50].find((step) => step * 12 * pxPerMonth >= MIN_YEAR_GAP) ?? 100
}

/** Every other stretch between labelled years, shaded like the fare zones on a transit map. */
export function shadedZones({ start, end }: Span, pxPerMonth: number): Span[] {
  const stepMonths = yearStep(pxPerMonth) * 12
  const zones: Span[] = []
  for (let index = Math.floor(start / stepMonths); index * stepMonths < end; index++) {
    if (index % 2 !== 0) continue
    zones.push({
      start: Math.max(start, index * stepMonths),
      end: Math.min(end, (index + 1) * stepMonths),
    })
  }
  return zones
}

export function axisTicks(
  { start, end }: Span,
  pxPerMonth: number,
  orientation: Orientation,
): Tick[] {
  const step = yearStep(pxPerMonth)
  const minGap = MIN_MONTH_GAP[orientation]
  const monthStep = [1, 3, 6].find((months) => months * pxPerMonth >= minGap)
  const ticks: Tick[] = []
  for (let month = start; month < end; month++) {
    if (month % 12 === 0) {
      const year = yearOf(month)
      const fits = (end - month) * pxPerMonth >= LABEL_ROOM
      if (year % step === 0 && fits) ticks.push({ month, label: String(year), kind: 'year' })
    } else if (monthStep && (month % 12) % monthStep === 0) {
      ticks.push({ month, label: monthName(month), kind: 'month' })
    }
  }
  return ticks
}
