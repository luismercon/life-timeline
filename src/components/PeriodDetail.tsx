import { useEffect, useRef, type CSSProperties } from 'react'
import type { PlacedPeriod, PlacedTrack } from '../model/layout'
import { formatDuration, formatRange } from '../model/month'
import { Badge } from './Badge'

interface Props {
  track: PlacedTrack
  placed: PlacedPeriod
  onClose: () => void
}

export function PeriodDetail({ track, placed, onClose }: Props) {
  const panel = useRef<HTMLElement>(null)
  const { period } = placed
  const months = (period.end ?? placed.end - 1) - period.start + 1

  useEffect(() => {
    panel.current?.focus({ preventScroll: true })
  }, [placed.id])

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose])

  return (
    <aside
      ref={panel}
      className="detail"
      role="dialog"
      aria-labelledby="detail-title"
      tabIndex={-1}
      style={{ '--line': track.color } as CSSProperties}
    >
      <p className="detail-track">
        <Badge track={track} />
        {track.name}
      </p>
      <h2 id="detail-title">{period.title}</h2>
      <p className="detail-dates">
        {formatRange(period.start, period.end)}
        <span>{formatDuration(months)}</span>
      </p>
      {period.location && <p className="detail-location">{period.location}</p>}
      {period.description && <p className="detail-description">{period.description}</p>}
      <button type="button" className="detail-close" onClick={onClose}>
        Close
      </button>
    </aside>
  )
}
