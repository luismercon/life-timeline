import { inkOn } from '../model/color'
import type { PlacedTrack } from '../model/layout'

/** The round line symbol, as on a transit sign. Always shown next to the track name. */
export function Badge({ track }: { track: PlacedTrack }) {
  return (
    <span
      className="badge"
      style={{ background: track.color, color: inkOn(track.color) }}
      aria-hidden="true"
    >
      {track.badge}
    </span>
  )
}
