import { useEffect, useRef, type ReactNode } from 'react'
import type { PlacedLandmark, PlacedPeriod, PlacedTrack } from '../model/layout'
import { formatDuration, formatMonth, formatRange } from '../model/month'
import { Badge } from './Badge'
import { Marker } from './Marker'

interface PanelProps {
  id: string
  kind: ReactNode
  title: string
  dates: ReactNode
  location?: string
  description?: string
  onClose: () => void
}

function Panel({ id, kind, title, dates, location, description, onClose }: PanelProps) {
  const panel = useRef<HTMLElement>(null)

  useEffect(() => {
    panel.current?.focus({ preventScroll: true })
  }, [id])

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
    >
      <p className="detail-kind">{kind}</p>
      <h2 id="detail-title">{title}</h2>
      <p className="detail-dates">{dates}</p>
      {location && <p className="detail-location">{location}</p>}
      {description && <p className="detail-description">{description}</p>}
      <button type="button" className="detail-close" onClick={onClose}>
        Close
      </button>
    </aside>
  )
}

interface PeriodDetailProps {
  track: PlacedTrack
  placed: PlacedPeriod
  onClose: () => void
}

export function PeriodDetail({ track, placed, onClose }: PeriodDetailProps) {
  const { period } = placed
  const months = (period.end ?? placed.end - 1) - period.start + 1
  return (
    <Panel
      id={placed.id}
      kind={
        <>
          <Badge track={track} />
          {track.name}
        </>
      }
      title={period.title}
      dates={
        <>
          {formatRange(period.start, period.end)}
          <span>{formatDuration(months)}</span>
        </>
      }
      location={period.location}
      description={period.description}
      onClose={onClose}
    />
  )
}

interface LandmarkDetailProps {
  placed: PlacedLandmark
  onClose: () => void
}

export function LandmarkDetail({ placed, onClose }: LandmarkDetailProps) {
  const { landmark } = placed
  return (
    <Panel
      id={placed.id}
      kind={
        <>
          <Marker emoji={landmark.emoji} />
          Landmark
        </>
      }
      title={landmark.title}
      dates={formatMonth(landmark.month)}
      location={landmark.location}
      description={landmark.description}
      onClose={onClose}
    />
  )
}
