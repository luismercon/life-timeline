import type { CSSProperties } from 'react'
import { inkOn } from '../model/color'
import type { PlacedTrack } from '../model/layout'

/** The round line symbol, as on a transit sign. Always shown next to the track name. */
export function Badge({ track }: { track: PlacedTrack }) {
  return (
    <span
      className="badge"
      style={{ '--track': track.color, color: inkOn(track.color) } as CSSProperties}
      aria-hidden="true"
    >
      {track.badge}
    </span>
  )
}
