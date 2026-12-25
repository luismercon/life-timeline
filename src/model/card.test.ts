import { describe, expect, it } from 'vitest'
import { placeCard } from './card'

const room = { left: 100, top: 100, width: 1000, height: 600 }
const card = { width: 300, height: 200 }

describe('the detail card', () => {
  it('opens below the period in the horizontal view, or above it near the bottom', () => {
    const upper = { left: 400, top: 150, width: 200, height: 100 }
    expect(placeCard('horizontal', upper, card, room)).toMatchObject({ left: 400, top: 260 })
    const lower = { ...upper, top: 580 }
    expect(placeCard('horizontal', lower, card, room)).toMatchObject({ left: 400, top: 370 })
  })

  it('opens beside the period in the vertical view', () => {
    const first = { left: 120, top: 300, width: 200, height: 100 }
    expect(placeCard('vertical', first, card, room)).toMatchObject({ left: 330, top: 300 })
    const last = { ...first, left: 900 }
    expect(placeCard('vertical', last, card, room)).toMatchObject({ left: 590, top: 300 })
  })

  it('stays inside the timeline when the period runs off screen', () => {
    const early = { left: -500, top: 150, width: 800, height: 100 }
    expect(placeCard('horizontal', early, card, room)).toMatchObject({ left: 110, top: 260 })
    const late = { left: 1050, top: 150, width: 800, height: 100 }
    expect(placeCard('horizontal', late, card, room)).toMatchObject({ left: 790, top: 260 })
  })

  it('opens inside the timeline for a landmark in the strip above it', () => {
    const marker = { left: 400, top: 60, width: 28, height: 28 }
    expect(placeCard('horizontal', marker, card, room)).toMatchObject({ left: 400, top: 110 })
  })

  it('has no place when it would cover the period on every side', () => {
    const wide = { left: 100, top: 250, width: 1000, height: 300 }
    expect(placeCard('horizontal', wide, card, room)).toBeNull()
    expect(placeCard('horizontal', wide, { width: 300, height: 700 }, room)).toBeNull()
  })

  it('takes the side that hides least of the same track', () => {
    const branch = { left: 800, top: 500, width: 120, height: 100 }
    const mainLine = { left: 100, top: 400, width: 1000, height: 90 }
    expect(placeCard('horizontal', branch, card, room)).toMatchObject({ spot: 'above-start' })
    expect(placeCard('horizontal', branch, card, room, [mainLine])).toMatchObject({
      spot: 'before-start',
      left: 490,
      top: 490,
    })
  })

  it('stays on its side while there is room, and only then moves', () => {
    const item = { left: 400, top: 380, width: 200, height: 40 }
    const keep = 'above-start'
    expect(placeCard('horizontal', item, card, room, [], keep)).toMatchObject({ spot: keep })
    const higher = { ...item, top: 200 }
    expect(placeCard('horizontal', higher, card, room, [], keep)).toMatchObject({
      spot: 'below-start',
    })
  })
})
