import { memo, type CSSProperties } from 'react'
import { place, type Orientation } from '../model/geometry'
import { isDimmed, type PlacedPeriod, type PlacedTrack, type Span } from '../model/layout'
import { formatDuration, formatRange, type Month } from '../model/month'
import { isReadable, roomForName } from '../model/names'
import { TAP, tapRoom } from '../model/tap'
import { Branch } from './Branch'
import { branchBend, type Metrics } from './metrics'
import type { TextWidth } from './useTextWidth'

interface Props {
  track: PlacedTrack
  /** Where this track's band begins, across the tracks. */
  cross: number
  /** Month at the start of the axis. */
  origin: Month
  orientation: Orientation
  metrics: Metrics
  textWidth: TextWidth
  selectedId: string | null
  onSelect: (id: string) => void
  onFocusMonth: (month: Month | null) => void
}

const STATION = 22
const ARROW = 20

// Space around a name. The styles of .period and .label in index.css match these.
/** Horizontal view: between a name and the line below it, and before its first letter. */
const LABEL_GAP = 15
const LABEL_INDENT = 13
/** A branch bends into its line where the name would start. */
const BRANCH_INDENT = 20
/** Vertical view: above a name. */
const LABEL_TOP = 2
const LINE_HEIGHT = 1.1
const DATES_HEIGHT = 15

/** Stations shrink on short periods so that they never pretend to be longer. */
const stationSize = (length: number) => Math.min(STATION, Math.max(9, length * 0.9))

export const Track = memo(function Track({
  track,
  cross,
  origin,
  orientation,
  metrics,
  textWidth,
  selectedId,
  onSelect,
  onFocusMonth,
}: Props) {
  const { pxPerMonth, lane, lineAt, line, bandPad, labelSize } = metrics
  const horizontal = orientation === 'horizontal'
  const arrowBreadth = line * 2
  const terminusBreadth = line + 14

  const mainOf = (month: Month) => (month - origin) * pxPerMonth
  const lengthOf = (span: Span) => (span.end - span.start) * pxPerMonth
  const laneCross = (index: number) => cross + bandPad + index * lane
  const lineCross = (index: number) => laneCross(index) + lineAt

  /** A box centred on a lane's line that covers exactly the given months. */
  const along = (span: Span, laneIndex: number, breadth: number) =>
    place(orientation, {
      main: mainOf(span.start),
      cross: lineCross(laneIndex) - breadth / 2,
      length: lengthOf(span),
      breadth,
    })

  /** Where a period's name starts along time. */
  const nameStart = (placed: PlacedPeriod) => ({
    main: mainOf(placed.start),
    indent: !horizontal ? LABEL_TOP : placed.lane > 0 ? BRANCH_INDENT : LABEL_INDENT,
    branches: horizontal && placed.lane > 0,
  })

  const labelOf = (placed: PlacedPeriod) => {
    const { period } = placed
    const months = (period.end ?? placed.end - 1) - period.start + 1
    const range = formatRange(period.start, period.end)
    return `${track.name}: ${period.title}, ${range}, ${formatDuration(months)}`
  }

  return (
    <div
      className="track"
      data-dimmed={isDimmed(track, selectedId) || undefined}
      style={{ '--track': track.color } as CSSProperties}
    >
      {track.gaps.map((gap) => (
        <div key={gap.start} className="gap" style={along(gap, 0, 4)} />
      ))}

      {/* Behind the lines, so that a branch comes out from under the line it leaves. */}
      {track.periods
        .filter((placed) => placed.lane > 0)
        .map((placed) => (
          <Branch
            key={placed.id}
            orientation={orientation}
            main={mainOf(placed.start)}
            from={lineCross(placed.lane - 1)}
            to={lineCross(placed.lane)}
            length={lengthOf(placed)}
            line={line}
            shade={placed.shade}
          />
        ))}

      {track.periods.map((placed) => (
        <div
          key={placed.id}
          className="segment"
          data-period={placed.id}
          data-months={placed.end - placed.start}
          data-shade={placed.shade}
          data-ongoing={placed.ongoing || undefined}
          style={
            {
              ...along(placed, placed.lane, placed.ongoing ? arrowBreadth : line),
              '--head': `${Math.min(ARROW, lengthOf(placed))}px`,
              '--inset': `${(arrowBreadth - line) / 2}px`,
              // The bend of a branch draws the first stretch of its period. They share a pixel to hide the seam.
              '--bend': `${placed.lane > 0 ? Math.max(0, branchBend(lengthOf(placed), lane) - 1) : 0}px`,
            } as CSSProperties
          }
        />
      ))}

      {track.periods
        .filter((placed) => placed.terminus && !placed.ongoing)
        .map((placed) => {
          const length = Math.min(5, lengthOf(placed))
          const box = {
            main: mainOf(placed.end) - length,
            cross: lineCross(placed.lane) - terminusBreadth / 2,
            length,
            breadth: terminusBreadth,
          }
          return (
            <div
              key={placed.id}
              className="terminus"
              data-shade={placed.shade}
              style={place(orientation, box)}
            />
          )
        })}

      {/* A branch has its station where it leaves the other line. */}
      {track.periods.map((placed) => {
        const size = stationSize(lengthOf(placed))
        const branches = placed.lane > 0
        return (
          <div
            key={placed.id}
            className="station"
            data-interchange={branches || undefined}
            style={place(orientation, {
              main: mainOf(placed.start) - size / 2,
              cross: lineCross(branches ? placed.lane - 1 : placed.lane) - size / 2,
              length: size,
              breadth: size,
            })}
          />
        )
      })}

      {track.periods.map((placed, index) => {
        const length = lengthOf(placed)
        const next = track.periods.slice(index + 1).find((other) => other.lane === placed.lane)
        const previous = track.periods.slice(0, index).findLast((other) => other.lane === placed.lane)
        const tap = tapRoom(placed, previous, next, pxPerMonth)
        const name = nameStart(placed)
        const room = roomForName(name, next ? nameStart(next) : null, metrics.planeMain)
        // Only show what fits before the next name. The period itself keeps its true length.
        const lineHeight = labelSize * LINE_HEIGHT
        const heightForLabel = horizontal ? lineAt - LABEL_GAP : room
        const titleLines = heightForLabel >= 2 * lineHeight ? 2 : 1
        const showTitle = horizontal
          ? isReadable(placed.period.title, room, titleLines, (text) =>
              textWidth(text, labelSize),
            )
          : heightForLabel >= lineHeight
        const showDates = horizontal
          ? length >= 150 && heightForLabel >= 2 * lineHeight + DATES_HEIGHT
          : lane >= 140 && length >= (lane >= 200 ? 56 : 72)
        return (
          <button
            key={placed.id}
            id={`item-${placed.id}`}
            type="button"
            className="period"
            data-short={length < TAP || undefined}
            aria-label={labelOf(placed)}
            aria-expanded={placed.id === selectedId}
            style={
              {
                ...place(orientation, {
                  main: mainOf(placed.start),
                  cross: laneCross(placed.lane),
                  length,
                  breadth: lane,
                }),
                '--length': `${length}px`,
                '--tap-before': `${tap.before}px`,
                '--tap-after': `${tap.after}px`,
                ...(horizontal && { '--indent': `${name.indent}px`, '--room': `${room}px` }),
              } as CSSProperties
            }
            onClick={() => onSelect(placed.id)}
            onFocus={() => onFocusMonth(placed.start)}
            onBlur={() => onFocusMonth(null)}
          >
            {showTitle && (
              <span className="label" data-lines={titleLines}>
                <span className="label-title">{placed.period.title}</span>
                {showDates && (
                  <span className="label-dates">
                    {formatRange(placed.period.start, placed.period.end)}
                  </span>
                )}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
})
