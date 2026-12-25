import { describe, expect, it } from 'vitest'
import { TAP, tapRoom } from './tap'

const short = { start: 100, end: 102 }

describe('tapRoom', () => {
  it('is a whole tap area where there is no neighbour', () => {
    expect(tapRoom(short, undefined, undefined, 1)).toEqual({ before: TAP, after: TAP })
  })

  it('takes from a long neighbour what that one can spare', () => {
    const long = { start: 102, end: 102 + TAP + 20 }
    expect(tapRoom(short, undefined, long, 1).after).toBe(10)
  })

  it('shares the empty space with a short neighbour', () => {
    expect(tapRoom(short, { start: 88, end: 90 }, undefined, 1).before).toBe(5)
  })

  it('never lets the areas of two short neighbours overlap', () => {
    const other = { start: 110, end: 113 }
    const after = tapRoom(short, undefined, other, 3).after
    const before = tapRoom(other, short, undefined, 3).before
    expect(after + before).toBeLessThanOrEqual((other.start - short.end) * 3)
  })
})
