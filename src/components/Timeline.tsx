import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent } from 'react'
import { place, type Orientation } from '../model/geometry'
import { axisTicks, isDimmed, shadedZones, type TimelineLayout } from '../model/layout'
import { formatMonth, type Month } from '../model/month'
import { useElementSize } from '../useElementSize'
import { Badge } from './Badge'
import { Board } from './Board'
import { LandmarkLines, LandmarkStrip } from './Landmarks'
import { measure } from './metrics'
import { Track } from './Track'
import { useTextWidth } from './useTextWidth'

interface Props {
  layout: TimelineLayout
  orientation: Orientation
  zoom: number
  selectedId: string | null
  onSelect: (id: string) => void
}

// Lengths along the time axis of the month flag and of a year or month label.
const FLAG_LENGTH = { horizontal: 78, vertical: 24 }
const LABEL_LENGTH = { horizontal: 44, vertical: 22 }

export function Timeline({ layout, orientation, zoom, selectedId, onSelect }: Props) {
  const horizontal = orientation === 'horizontal'
  const scroller = useRef<HTMLDivElement>(null)
  const plane = useRef<HTMLDivElement>(null)
  const size = useElementSize(scroller)
  const metrics = useMemo(
    () => size && measure(orientation, size, layout, zoom),
    [orientation, size, layout, zoom],
  )
  const letters = useMemo(
    () =>
      [
        ...layout.landmarks.map(({ landmark }) => landmark.title),
        ...layout.tracks.flatMap((track) => track.periods.map(({ period }) => period.title)),
      ].join(' '),
    [layout],
  )
  const textWidth = useTextWidth(letters)

  // The month in the middle of the view, with its fraction. Zooming and switching
  // orientation scroll back to it; only the user's own scrolling changes it.
  const anchor = useRef<number | null>(null)
  const settledScroll = useRef(0)
  const [centre, setCentre] = useState<Month>(layout.start)
  const [pointed, setPointed] = useState<Month | null>(null)
  // A finger does not hover, so a tapped month stays until the next tap or scroll.
  const tapped = useRef(false)
  const [focused, setFocused] = useState<Month | null>(null)

  const pxPerMonth = metrics?.pxPerMonth ?? 0
  // From the edge of the first month to the middle of the view.
  const halfView = metrics ? metrics.viewMain / 2 - metrics.lead : 0
  const scrollSide = horizontal ? 'scrollLeft' : 'scrollTop'

  useLayoutEffect(() => {
    const element = scroller.current
    if (!element || pxPerMonth === 0) return
    anchor.current ??= layout.start + halfView / pxPerMonth
    element[scrollSide] = (anchor.current - layout.start) * pxPerMonth - halfView
    settledScroll.current = element[scrollSide]
    setCentre(Math.floor(anchor.current))
  }, [layout, pxPerMonth, halfView, scrollSide])

  useLayoutEffect(() => {
    const element = scroller.current
    if (element) element[horizontal ? 'scrollTop' : 'scrollLeft'] = 0
  }, [horizontal])

  const point = (month: Month | null) => {
    tapped.current = false
    setPointed(month)
  }

  /** Also makes the month the one to zoom in on. */
  const tap = (month: Month) => {
    const inside = Math.min(layout.end - 1, Math.max(layout.start, month))
    tapped.current = true
    anchor.current = inside + 0.5
    setPointed(inside)
  }

  const handleScroll = () => {
    const scroll = scroller.current![scrollSide]
    if (Math.abs(scroll - settledScroll.current) < 1.5) return
    settledScroll.current = scroll
    anchor.current = layout.start + (scroll + halfView) / pxPerMonth
    setCentre(Math.floor(anchor.current))
    if (tapped.current) point(null)
  }

  // A plain mouse wheel only scrolls up and down, so let it travel through time
  // in the horizontal view whenever there is nothing to scroll vertically.
  useEffect(() => {
    const element = scroller.current
    if (!element || !horizontal) return
    const handleWheel = (event: WheelEvent) => {
      const scrollsDown = element.scrollHeight > element.clientHeight
      if (event.deltaX !== 0 || event.ctrlKey || event.shiftKey || scrollsDown) return
      event.preventDefault()
      element.scrollLeft += event.deltaY * (event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 24 : 1)
    }
    element.addEventListener('wheel', handleWheel, { passive: false })
    return () => element.removeEventListener('wheel', handleWheel)
  }, [horizontal])

  const monthAt = (event: PointerEvent): Month => {
    const bounds = plane.current!.getBoundingClientRect()
    const offset = horizontal ? event.clientX - bounds.left : event.clientY - bounds.top
    return layout.start + Math.floor(offset / pxPerMonth)
  }

  const isTouch = (event: PointerEvent) => event.pointerType === 'touch'

  const hoverHandlers = {
    onPointerMove: (event: PointerEvent) => {
      if (!isTouch(event)) point(monthAt(event))
    },
    onPointerLeave: (event: PointerEvent) => {
      if (!isTouch(event)) point(null)
    },
  }

  // On the tracks a moving finger scrolls, so only a tap points at a month. The
  // strip with years does not scroll under a finger, which can slide through time.
  const planeHandlers = {
    ...hoverHandlers,
    onPointerUp: (event: PointerEvent) => {
      if (isTouch(event)) tap(monthAt(event))
    },
  }
  const axisHandlers = {
    ...hoverHandlers,
    onPointerDown: (event: PointerEvent) => {
      if (isTouch(event)) tap(monthAt(event))
    },
    onPointerMove: (event: PointerEvent) => {
      if (isTouch(event)) tap(monthAt(event))
      else point(monthAt(event))
    },
  }

  const month = Math.min(layout.end - 1, Math.max(layout.start, pointed ?? focused ?? centre))
  const mainOf = (at: Month) => (at - layout.start) * pxPerMonth
  const flagAt = metrics
    ? Math.min(mainOf(month), metrics.planeMain - FLAG_LENGTH[orientation])
    : 0
  const isCovered = (at: number) =>
    at + LABEL_LENGTH[orientation] > flagAt && at < flagAt + FLAG_LENGTH[orientation]

  return (
    <>
      <div
        ref={scroller}
        className={`scroller ${orientation}${metrics?.compact ? ' compact' : ''}`}
        role="region"
        aria-label="Timeline"
        tabIndex={0}
        onScroll={handleScroll}
        style={
          metrics
            ? ({
                '--head-main': `${metrics.headMain}px`,
                '--axis-cross': `${metrics.axisCross}px`,
                '--strip-cross': `${metrics.stripCross}px`,
                '--plane-main': `${metrics.planeMain}px`,
                '--plane-cross': `${metrics.planeCross}px`,
                '--line-at': `${metrics.lineAt}px`,
                '--lane': `${metrics.lane}px`,
                '--label-size': `${metrics.labelSize}px`,
                '--lead': `${metrics.lead}px`,
                '--band-pad': `${metrics.bandPad}px`,
              } as CSSProperties)
            : undefined
        }
      >
        {metrics && (
          <div className="sheet" data-landmarks={layout.landmarks.length > 0 || undefined}>
            <div className="corner" />

            <div className="axis" aria-hidden="true" {...axisHandlers}>
              <div className="ticks">
                {axisTicks(layout, pxPerMonth, orientation).map((tick) => (
                  <span
                    key={tick.month}
                    className={`tick ${tick.kind}`}
                    data-covered={isCovered(mainOf(tick.month)) || undefined}
                    style={{ [horizontal ? 'left' : 'top']: mainOf(tick.month) }}
                  >
                    {tick.label}
                  </span>
                ))}
                <span
                  className="flag"
                  style={{ [horizontal ? 'left' : 'top']: flagAt }}
                >
                  {formatMonth(month)}
                </span>
              </div>
            </div>

            {layout.landmarks.length > 0 && (
              <div className="strip" role="group" aria-label="Landmarks">
                <LandmarkStrip
                  landmarks={layout.landmarks}
                  origin={layout.start}
                  month={month}
                  orientation={orientation}
                  metrics={metrics}
                  textWidth={textWidth}
                  selectedId={selectedId}
                  onSelect={onSelect}
                  onPointMonth={point}
                  onTapMonth={tap}
                  onFocusMonth={setFocused}
                />
              </div>
            )}

            <div className="heads">
              {layout.tracks.map((track, index) => (
                <div
                  key={index}
                  className="head"
                  data-dimmed={isDimmed(track, selectedId) || undefined}
                  style={place(orientation, {
                    main: 0,
                    cross: metrics.bands[index].cross,
                    length: metrics.headMain,
                    breadth: metrics.bands[index].breadth,
                  })}
                >
                  <Badge track={track} />
                  <span className="head-name">{track.name}</span>
                </div>
              ))}
            </div>

            <div ref={plane} className="plane" {...planeHandlers}>
              {shadedZones(layout, pxPerMonth).map((zone) => (
                <div
                  key={zone.start}
                  className="zone"
                  style={place(orientation, {
                    main: mainOf(zone.start),
                    cross: 0,
                    length: (zone.end - zone.start) * pxPerMonth,
                    breadth: metrics.planeCross,
                  })}
                />
              ))}
              <div
                className="guide"
                style={place(orientation, {
                  main: mainOf(month),
                  cross: 0,
                  length: Math.max(2, pxPerMonth),
                  breadth: metrics.planeCross,
                })}
              />
              <LandmarkLines
                landmarks={layout.landmarks}
                origin={layout.start}
                month={month}
                orientation={orientation}
                metrics={metrics}
                selectedId={selectedId}
              />
              <div className="lines">
                {layout.tracks.map((track, index) => (
                  <Track
                    key={index}
                    track={track}
                    cross={metrics.bands[index].cross}
                    origin={layout.start}
                    orientation={orientation}
                    metrics={metrics}
                    textWidth={textWidth}
                    selectedId={selectedId}
                    onSelect={onSelect}
                    onFocusMonth={setFocused}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
      <Board layout={layout} month={month} />
    </>
  )
}
