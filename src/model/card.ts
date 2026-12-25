import type { Orientation, Rect } from './geometry'

/** Space between the card and the item, and between the card and the edges. */
const GAP = 10

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/**
 * Where to put the card about an item, beside the part of it that is on screen.
 * It never covers the item, so the result is null when no side has enough room.
 */
export function placeCard(
  orientation: Orientation,
  item: Rect,
  card: { width: number; height: number },
  room: Rect,
): { left: number; top: number } | null {
  const right = room.left + room.width
  const bottom = room.top + room.height
  const itemLeft = clamp(item.left, room.left, right)
  const itemRight = clamp(item.left + item.width, room.left, right)
  const itemTop = clamp(item.top, room.top, bottom)
  const itemBottom = clamp(item.top + item.height, room.top, bottom)

  const furthestLeft = right - GAP - card.width
  const furthestTop = bottom - GAP - card.height
  if (furthestLeft < room.left + GAP || furthestTop < room.top + GAP) return null

  const left = clamp(itemLeft, room.left + GAP, furthestLeft)
  const top = clamp(itemTop, room.top + GAP, furthestTop)
  const below = { left, top: itemBottom + GAP }
  const above = { left, top: itemTop - GAP - card.height }
  const after = { left: itemRight + GAP, top }
  const before = { left: itemLeft - GAP - card.width, top }

  const sides =
    orientation === 'horizontal' ? [below, above, after, before] : [after, before, below, above]
  const fits = (at: { left: number; top: number }) =>
    at.left >= room.left + GAP &&
    at.left <= furthestLeft &&
    at.top >= room.top + GAP &&
    at.top <= furthestTop
  return sides.find(fits) ?? null
}
