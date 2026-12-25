import { useMemo, type CSSProperties } from 'react'
import { LandmarkLines, LandmarkStrip } from '../components/Landmarks'
import { measure } from '../components/metrics'
import { Track } from '../components/Track'
import { useTextWidth } from '../components/useTextWidth'
import { layoutLife } from '../model/layout'
import { parseMonth } from '../model/month'
import type { Landmark, Period } from '../model/schema'

export type FigurePeriod = [title: string, start: string, end: string | null]

interface Props {
  /** Keeps the ids of the items apart from those in other figures. */
  id: string
  color: string
  periods: FigurePeriod[]
  landmark?: { title: string; month: string; emoji: string }
}

const WIDTH = 264
/** What measure() sets aside for track names, which a figure does not have. */
const HEAD = 56
const NOW = parseMonth('2015-12')!
const nothing = () => {}

const toPeriod = ([title, start, end]: FigurePeriod): Period => ({
  title,
  start: parseMonth(start)!,
  end: end === null ? null : parseMonth(end),
})

/** One track without years or names, drawn by the same components as the timeline. */
export function Figure({ id, color, periods, landmark }: Props) {
  const layout = useMemo(() => {
    const landmarks: Landmark[] = landmark
      ? [{ title: landmark.title, month: parseMonth(landmark.month)!, emoji: landmark.emoji }]
      : []
    const placed = layoutLife(
      { name: '', landmarks, tracks: [{ name: 'Track', color, periods: periods.map(toPeriod) }] },
      NOW,
    )
    return {
      ...placed,
      landmarks: placed.landmarks.map((item) => ({ ...item, id: `${id}-${item.id}` })),
      tracks: placed.tracks.map((track) => ({
        ...track,
        periods: track.periods.map((item) => ({ ...item, id: `${id}-${item.id}` })),
      })),
    }
  }, [id, color, periods, landmark])
  const metrics = measure('horizontal', { width: WIDTH + HEAD, height: 0 }, layout, 0)
  const textWidth = useTextWidth('')
  const shared = { origin: layout.start, orientation: 'horizontal', metrics, selectedId: null } as const
  const height = metrics.bands[0].breadth

  return (
    <div
      className="help-figure horizontal compact"
      inert
      style={
        {
          width: WIDTH,
          '--head-main': '0px',
          '--line-at': `${metrics.lineAt}px`,
          '--lane': `${metrics.lane}px`,
          '--label-size': `${metrics.labelSize}px`,
          '--lead': `${metrics.lead}px`,
        } as CSSProperties
      }
    >
      {landmark && (
        <div style={{ height: metrics.stripCross }}>
          <LandmarkStrip
            {...shared}
            landmarks={layout.landmarks}
            month={-1}
            textWidth={textWidth}
            onSelect={nothing}
            onPointMonth={nothing}
            onTapMonth={nothing}
            onFocusMonth={nothing}
          />
        </div>
      )}
      <div className="plane" style={{ height }}>
        <LandmarkLines
          {...shared}
          metrics={{ ...metrics, planeCross: height }}
          landmarks={layout.landmarks}
          month={-1}
        />
        <Track
          {...shared}
          track={layout.tracks[0]}
          cross={0}
          textWidth={textWidth}
          onSelect={nothing}
          onFocusMonth={nothing}
        />
      </div>
    </div>
  )
}
