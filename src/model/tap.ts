import type { Span } from './layout'

/** Pixels that a finger needs, measured along time. The same as --tap for touch in index.css. */
export const TAP = 44

/**
 * How far the tap area of a period may reach over a neighbour on the same line. A long
 * neighbour gives up some of its end. A short one needs all it has, so then the two
 * only share the empty space between them.
 */
export function tapReach(gap: number, neighbourLength: number): number {
  const spare = (neighbourLength - TAP) / 2
  return spare > 0 ? gap + spare : gap / 2
}

/** Room for the tap area before and after a period, in pixels. Unlimited without a neighbour. */
export function tapRoom(
  period: Span,
  previous: Span | undefined,
  next: Span | undefined,
  pxPerMonth: number,
): { before: number; after: number } {
  const length = (span: Span) => (span.end - span.start) * pxPerMonth
  return {
    before: previous
      ? tapReach((period.start - previous.end) * pxPerMonth, length(previous))
      : TAP,
    after: next ? tapReach((next.start - period.end) * pxPerMonth, length(next)) : TAP,
  }
}
