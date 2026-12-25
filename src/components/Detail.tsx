import { useEffect, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { placeCard, type Spot } from '../model/card'
import type { Orientation, Rect } from '../model/geometry'
import type { PlacedLandmark, PlacedPeriod, PlacedTrack } from '../model/layout'
import { formatDuration, formatMonth, formatRange } from '../model/month'
import { Badge } from './Badge'
import { Marker } from './Marker'

/** Small screens keep the card at the bottom. The same limits as in index.css. */
const SMALL_SCREEN = '(max-width: 700px), (max-height: 500px)'

interface PanelProps {
  id: string
  orientation: Orientation
  color?: string
  kind: ReactNode
  title: string
  dates: ReactNode
  location?: string
  description?: string
  onClose: () => void
}

/**
 * Puts the card next to the item it is about and keeps it there while the timeline
 * scrolls or changes size. Without room beside the item, index.css decides.
 * Returns the spot it took, to be passed as `keep` while scrolling.
 */
function moveCard(card: HTMLElement, id: string, orientation: Orientation, keep?: Spot) {
  const main = card.parentElement!
  const scroller = main.querySelector('.scroller')!
  const corner = main.querySelector('.corner')
  const item = document.getElementById(`item-${id}`)
  const origin = main.getBoundingClientRect()
  const rectOf = (element: Element): Rect => {
    const { left, top, width, height } = element.getBoundingClientRect()
    return { left: left - origin.left, top: top - origin.top, width, height }
  }

  let at: ReturnType<typeof placeCard> = null
  if (corner && item && !window.matchMedia(SMALL_SCREEN).matches) {
    // The corner is where the sticky years and track names end.
    const names = rectOf(corner)
    const view = rectOf(scroller)
    const left = names.left + names.width
    const top = names.top + names.height
    const room = {
      left,
      top,
      width: view.left + scroller.clientWidth - left,
      height: view.top + scroller.clientHeight - top,
    }
    const size = { width: card.offsetWidth, height: card.offsetHeight }
    const track = item.closest('.track')
    const others = [...(track?.querySelectorAll('.period, .branch path') ?? [])]
      .filter((other) => other !== item)
      .map(rectOf)
    at = placeCard(orientation, rectOf(item), size, room, others, keep)
  }
  card.style.inset = at ? `${at.top}px auto auto ${at.left}px` : ''
  return at?.spot
}

function Panel({ id, orientation, color, kind, title, dates, location, description, onClose }: PanelProps) {
  const panel = useRef<HTMLElement>(null)
  const spot = useRef<Spot>(undefined)

  // After every render, since zooming and turning the timeline move the item.
  useLayoutEffect(() => {
    spot.current = moveCard(panel.current!, id, orientation)
  })

  useEffect(() => {
    const card = panel.current!
    const scroller = card.parentElement!.querySelector('.scroller')!
    const move = () => {
      spot.current = moveCard(card, id, orientation)
    }
    // Changing sides halfway through a scroll would make the card jump about.
    const follow = () => {
      spot.current = moveCard(card, id, orientation, spot.current)
    }
    const observer = new ResizeObserver(move)
    observer.observe(scroller)
    observer.observe(card)
    const sheet = scroller.querySelector('.sheet')
    if (sheet) observer.observe(sheet)
    scroller.addEventListener('scroll', follow, { passive: true })
    return () => {
      observer.disconnect()
      scroller.removeEventListener('scroll', follow)
    }
  }, [id, orientation])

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
      style={color ? ({ '--track': color } as CSSProperties) : undefined}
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
  orientation: Orientation
  onClose: () => void
}

export function PeriodDetail({ track, placed, orientation, onClose }: PeriodDetailProps) {
  const { period } = placed
  const months = (period.end ?? placed.end - 1) - period.start + 1
  return (
    <Panel
      id={placed.id}
      orientation={orientation}
      color={track.color}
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
  orientation: Orientation
  onClose: () => void
}

export function LandmarkDetail({ placed, orientation, onClose }: LandmarkDetailProps) {
  const { landmark } = placed
  return (
    <Panel
      id={placed.id}
      orientation={orientation}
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
