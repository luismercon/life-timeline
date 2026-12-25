import type { Orientation, Rect } from './geometry'

/** Space between the card and the item, and between the card and the edges. */
const GAP = 10

type Side = 'below' | 'above' | 'after' | 'before'

/** A side of the item, and whether the card lines up with the item's start or its end. */
export type Spot = `${Side}-${'start' | 'end'}`

export interface CardPlace {
  spot: Spot
  left: number
  top: number
}

const SIDES: Record<Orientation, Side[]> = {
  horizontal: ['below', 'above', 'after', 'before'],
  vertical: ['after', 'before', 'below', 'above'],
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/** The area two rectangles share. */
function overlap(a: Rect, b: Rect): number {
  const width = Math.min(a.left + a.width, b.left + b.width) - Math.max(a.left, b.left)
  const height = Math.min(a.top + a.height, b.top + b.height) - Math.max(a.top, b.top)
  return Math.max(0, width) * Math.max(0, height)
}

/**
 * Where to put the card about an item, beside the part of it that is on screen.
 * It never covers the item, so the result is null when no side has enough room.
 * Of the spots with room it takes the one that hides least of `others`, the rest
 * of the item's track. `keep` is a spot to stay in for as long as it has room.
 */
export function placeCard(
  orientation: Orientation,
  item: Rect,
  card: { width: number; height: number },
  room: Rect,
  others: Rect[] = [],
  keep?: Spot,
): CardPlace | null {
  const right = room.left + room.width
  const bottom = room.top + room.height
  const itemLeft = clamp(item.left, room.left, right)
  const itemRight = clamp(item.left + item.width, room.left, right)
  const itemTop = clamp(item.top, room.top, bottom)
  const itemBottom = clamp(item.top + item.height, room.top, bottom)

  const firstLeft = room.left + GAP
  const firstTop = room.top + GAP
  const lastLeft = right - GAP - card.width
  const lastTop = bottom - GAP - card.height
  if (lastLeft < firstLeft || lastTop < firstTop) return null

  const placeAt = (side: Side, align: 'start' | 'end'): CardPlace => {
    const spot: Spot = `${side}-${align}`
    if (side === 'below' || side === 'above') {
      const left = align === 'start' ? itemLeft : itemRight - card.width
      const top = side === 'below' ? itemBottom + GAP : itemTop - GAP - card.height
      return { spot, left: clamp(left, firstLeft, lastLeft), top }
    }
    const top = align === 'start' ? itemTop : itemBottom - card.height
    const left = side === 'after' ? itemRight + GAP : itemLeft - GAP - card.width
    return { spot, left, top: clamp(top, firstTop, lastTop) }
  }

  const places = SIDES[orientation]
    .flatMap((side) => [placeAt(side, 'start'), placeAt(side, 'end')])
    .filter(
      ({ left, top }) =>
        left >= firstLeft && left <= lastLeft && top >= firstTop && top <= lastTop,
    )
  const kept = places.find(({ spot }) => spot === keep)
  if (kept) return kept

  const hidden = places.map((place) =>
    others.reduce((sum, other) => sum + overlap({ ...place, ...card }, other), 0),
  )
  return places[hidden.indexOf(Math.min(...hidden))] ?? null
}
