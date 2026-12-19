import { place, type Orientation } from '../model/geometry'
import { MARKER, namesBesideMarkers, roomAfterMarker } from '../model/landmarks'
import type { PlacedLandmark } from '../model/layout'
import { formatMonth, type Month } from '../model/month'
import { Marker } from './Marker'
import { STRIP_PAD, STRIP_ROW, type Metrics } from './metrics'

interface Props {
  landmarks: PlacedLandmark[]
  /** Month at the start of the axis. */
  origin: Month
  /** The month that is pointed at. */
  month: Month
  orientation: Orientation
  metrics: Metrics
}

interface StripProps extends Props {
  selectedId: string | null
  onSelect: (id: string) => void
  onPointMonth: (month: Month | null) => void
  onTapMonth: (month: Month) => void
  onFocusMonth: (month: Month | null) => void
}

const LINE = 2
/** Less room than this shows no readable part of a name. */
const MIN_NAME = 44
/** Keeps names in the vertical view clear of the years. */
const NAME_MARGIN = 6

/** A landmark has no length, so it is drawn at the middle of its month. */
const middleOf = (month: Month, origin: Month, pxPerMonth: number) =>
  (month - origin + 0.5) * pxPerMonth

/** On whole pixels, or some lines would look thinner than others. */
const lineMain = (middle: number) => Math.round(middle - LINE / 2)

/** The lines across all tracks. */
export function LandmarkLines({ landmarks, origin, month, orientation, metrics }: Props) {
  return landmarks.map(({ id, landmark }) => (
    <div
      key={id}
      className="landmark-line"
      data-landmark={id}
      data-current={landmark.month === month || undefined}
      style={place(orientation, {
        main: lineMain(middleOf(landmark.month, origin, metrics.pxPerMonth)),
        cross: 0,
        length: LINE,
        breadth: metrics.planeCross,
      })}
    />
  ))
}

/** Markers and names in the strip beside the years, where the lines start. */
export function LandmarkStrip({
  landmarks,
  origin,
  month,
  orientation,
  metrics,
  selectedId,
  onSelect,
  onPointMonth,
  onTapMonth,
  onFocusMonth,
}: StripProps) {
  const horizontal = orientation === 'horizontal'
  const { pxPerMonth, landmarkRows: rows, stripCross, stripNames } = metrics
  const at = landmarks.map(({ landmark }) => middleOf(landmark.month, origin, pxPerMonth))
  const besideMarker = namesBesideMarkers(at, rows)
  const markerCross = (index: number) => STRIP_PAD + stripNames + rows[index] * STRIP_ROW

  /** The marker, together with the room its name may take. */
  const buttonBox = (index: number, room: number) =>
    horizontal
      ? { main: at[index] - MARKER / 2, cross: markerCross(index), length: MARKER + room, breadth: MARKER }
      : { main: at[index] - MARKER / 2, cross: markerCross(index) - room, length: MARKER, breadth: MARKER + room }

  return (
    <div className="marks">
      {landmarks.map(({ id, landmark }, index) => (
        <div
          key={id}
          className="landmark-line"
          data-current={landmark.month === month || undefined}
          style={place(orientation, {
            main: lineMain(at[index]),
            cross: markerCross(index) + MARKER / 2,
            length: LINE,
            breadth: stripCross - markerCross(index) - MARKER / 2,
          })}
        />
      ))}

      {landmarks.map(({ id, landmark }, index) => {
        const free = horizontal
          ? roomAfterMarker(index, at, rows, metrics.planeMain + metrics.lead)
          : besideMarker[index]
            ? markerCross(index) - NAME_MARGIN
            : 0
        const room = free >= MIN_NAME ? free : 0
        const { left, top, width, height } = place(orientation, buttonBox(index, room))
        return (
          <button
            key={id}
            id={`item-${id}`}
            type="button"
            className="landmark"
            data-current={landmark.month === month || undefined}
            aria-label={`Landmark: ${landmark.title}, ${formatMonth(landmark.month)}`}
            aria-expanded={id === selectedId}
            style={horizontal ? { left, top, height, maxWidth: width } : { left, top, height, width }}
            onClick={() => onSelect(id)}
            onPointerEnter={(event) => {
              if (event.pointerType !== 'touch') onPointMonth(landmark.month)
            }}
            onPointerLeave={(event) => {
              if (event.pointerType !== 'touch') onPointMonth(null)
            }}
            onPointerUp={(event) => {
              if (event.pointerType === 'touch') onTapMonth(landmark.month)
            }}
            onFocus={() => onFocusMonth(landmark.month)}
            onBlur={() => onFocusMonth(null)}
          >
            <Marker emoji={landmark.emoji} />
            {room > 0 && <span className="landmark-name">{landmark.title}</span>}
          </button>
        )
      })}
    </div>
  )
}
