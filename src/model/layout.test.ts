import { describe, expect, it } from 'vitest'
import { place, pxPerMonthAt } from './geometry'
import { axisTicks, isDimmed, landmarksAt, layoutLife, periodsAt, shadedZones, yearsCovered } from './layout'
import { parseMonth } from './month'
import type { Life } from './schema'

const m = (text: string) => parseMonth(text)!
const NOW = m('2026-12')

/** Title, start and end, where no end means ongoing. */
type Entry = [title: string, start: string, end?: string]

function life(...tracks: Entry[][]): Life {
  return {
    name: 'Kari',
    landmarks: [],
    tracks: tracks.map((entries, index) => ({
      name: `Track ${index}`,
      periods: entries.map(([title, start, end]) => ({
        title,
        start: m(start),
        end: end ? m(end) : null,
      })),
    })),
  }
}

const trackOf = (...entries: Entry[]) => layoutLife(life(entries), NOW).tracks[0]
const titlesAt = (track: ReturnType<typeof trackOf>, month: string) =>
  periodsAt(track, m(month)).map((placed) => placed.period.title)
const lengths = (track: ReturnType<typeof trackOf>) =>
  track.periods.map((placed) => placed.end - placed.start)

describe('period lengths', () => {
  it('include the end month', () => {
    expect(lengths(trackOf(['Year', '2001-01', '2001-12']))).toEqual([12])
    expect(lengths(trackOf(['Month', '2001-02', '2001-02']))).toEqual([1])
  })

  it('run through the current month when ongoing', () => {
    const [placed] = trackOf(['Now', '2026-01']).periods
    expect(placed).toMatchObject({ end: NOW + 1, ongoing: true })
  })

  it('are one month for an ongoing period that starts in the future', () => {
    expect(lengths(trackOf(['Soon', '2027-06']))).toEqual([1])
  })
})

describe('changeover months', () => {
  it('belong to the next period', () => {
    const track = trackOf(['Trondheim', '1998-08', '2003-06'], ['Oslo', '2003-06', '2005-01'])
    expect(track.lanes).toBe(1)
    expect(titlesAt(track, '2003-05')).toEqual(['Trondheim'])
    expect(titlesAt(track, '2003-06')).toEqual(['Oslo'])
  })

  it('are drawn in parallel when the earlier period is only that month', () => {
    const track = trackOf(['Trip', '2003-06', '2003-06'], ['Oslo', '2003-06', '2005-01'])
    expect(track.lanes).toBe(2)
    expect(titlesAt(track, '2003-06')).toHaveLength(2)
  })
})

describe('overlaps and gaps', () => {
  it('moves an overlapping period to a second lane and reuses the first', () => {
    const track = trackOf(
      ['Job', '2001-01', '2005-12'],
      ['Side job', '2002-01', '2002-12'],
      ['Next job', '2006-01', '2007-12'],
    )
    expect(track.periods.map((placed) => placed.lane)).toEqual([0, 1, 0])
    expect(track.gaps).toEqual([])
  })

  it('finds gaps, ignoring months covered by an overlap', () => {
    const track = trackOf(
      ['A', '2001-01', '2001-06'],
      ['B', '2001-03', '2001-09'],
      ['C', '2002-01', '2002-02'],
    )
    expect(track.gaps).toEqual([{ start: m('2001-10'), end: m('2002-01') }])
  })

  it('ends the line only where nothing follows, directly or after a gap', () => {
    const track = trackOf(
      ['A', '2001-01', '2001-06'],
      ['B', '2001-07', '2001-09'],
      ['C', '2002-01', '2002-02'],
    )
    expect(track.periods.map((placed) => placed.terminus)).toEqual([false, false, true])
  })

  it('ends a parallel line even when a gap follows on the main line', () => {
    const track = trackOf(
      ['A', '2001-01', '2001-06'],
      ['B', '2001-03', '2001-09'],
      ['C', '2002-01', '2002-02'],
    )
    expect(track.periods.map((placed) => placed.terminus)).toEqual([true, true, true])
  })

  it('does not depend on the order in the file', () => {
    const track = trackOf(['B', '2001-07', '2001-09'], ['A', '2001-01', '2001-06'])
    expect(track.periods.map((placed) => placed.period.title)).toEqual(['A', 'B'])
  })

  it('handles a track without periods', () => {
    const layout = layoutLife(life([['A', '2001-01', '2001-06']], []), NOW)
    expect(layout.tracks[1]).toMatchObject({ lanes: 1, periods: [], gaps: [] })
  })
})

describe('selecting', () => {
  const [first, second] = layoutLife(
    life([['A', '2001-01', '2001-06']], [['B', '2001-01', '2001-06']]),
    NOW,
  ).tracks

  it('a period dims the other tracks', () => {
    const { id } = first.periods[0]
    expect([first, second].map((track) => isDimmed(track, id))).toEqual([false, true])
  })

  it('a landmark or nothing dims no track', () => {
    expect(isDimmed(first, 'landmark-0')).toBe(false)
    expect(isDimmed(first, null)).toBe(false)
  })
})

describe('landmarks', () => {
  const withLandmarks = (...dates: string[]) =>
    layoutLife(
      {
        ...life([['Trondheim', '1998-08', '2003-06']]),
        landmarks: dates.map((date) => ({ title: date, month: m(date) })),
      },
      NOW,
    )

  it('are put in order of time', () => {
    const layout = withLandmarks('2002-05', '1999-01')
    expect(layout.landmarks.map(({ landmark }) => landmark.title)).toEqual(['1999-01', '2002-05'])
  })

  it('widen the axis when they fall outside every period', () => {
    expect(withLandmarks('1990-05')).toMatchObject({ start: m('1990-01'), end: m('2004-01') })
    expect(withLandmarks('2010-12')).toMatchObject({ start: m('1998-01'), end: m('2011-01') })
  })

  it('are found by their month, also when they share it', () => {
    const { landmarks } = withLandmarks('2001-08', '2001-08', '2001-09')
    expect(landmarksAt(landmarks, m('2001-08'))).toHaveLength(2)
    expect(landmarksAt(landmarks, m('2001-07'))).toEqual([])
  })
})

describe('the axis', () => {
  it('covers whole years', () => {
    const layout = layoutLife(life([['A', '2001-05', '2003-12']]), NOW)
    expect(layout).toMatchObject({ start: m('2001-01'), end: m('2004-01') })
  })

  it('labels fewer years when zoomed out and adds months when zoomed in', () => {
    const span = { start: m('1990-01'), end: m('2010-01') }
    const labels = (pxPerMonth: number) =>
      axisTicks(span, pxPerMonth, 'horizontal').map((tick) => tick.label)
    expect(labels(1)).toEqual(['1990', '1995', '2000', '2005'])
    expect(labels(48).slice(0, 3)).toEqual(['1990', 'Feb', 'Mar'])
  })

  it('leaves room for the year before the next month', () => {
    const span = { start: m('1990-01'), end: m('2010-01') }
    const second = (pxPerMonth: number, orientation: 'horizontal' | 'vertical') =>
      axisTicks(span, pxPerMonth, orientation)[1].label
    expect(second(10, 'horizontal')).toBe('Jul')
    expect(second(16, 'horizontal')).toBe('Apr')
    expect(second(10, 'vertical')).toBe('Apr')
  })

  it('shades every other stretch of years, cut to the range', () => {
    expect(shadedZones({ start: m('1992-01'), end: m('2002-01') }, 1)).toEqual([
      { start: m('1992-01'), end: m('1995-01') },
      { start: m('2000-01'), end: m('2002-01') },
    ])
  })
})

describe('the years a life covers', () => {
  const years = (...entries: Entry[]) => yearsCovered(layoutLife(life(entries), NOW))

  it('run to now while something is ongoing', () => {
    expect(years(['A', '1990-05', '1998-07'], ['B', '1998-08'])).toBe('1990 to now')
  })

  it('end with the last year that is used', () => {
    expect(years(['A', '1990-05', '1998-12'])).toBe('1990 to 1998')
    expect(years(['A', '1990-05', '1990-07'])).toBe('1990')
  })
})

describe('geometry', () => {
  it('swaps the axes between orientations and nothing else', () => {
    const box = { main: 10, cross: 20, length: 300, breadth: 40 }
    expect(place('horizontal', box)).toEqual({ left: 10, top: 20, width: 300, height: 40 })
    expect(place('vertical', box)).toEqual({ left: 20, top: 10, width: 40, height: 300 })
  })

  it('fits the whole life at zoom 0 and stops at the maximum', () => {
    expect(pxPerMonthAt(0, 1200, 400)).toBe(3)
    expect(pxPerMonthAt(1, 1200, 400)).toBeCloseTo(48)
  })
})
