import { describe, expect, it } from 'vitest'
import { landmarkRows, MARKER, namesBesideMarkers, roomAfterMarker } from './landmarks'

describe('landmarkRows', () => {
  it('uses the first row while there is room for markers and names', () => {
    expect(landmarkRows([0, 200, 400], [100, 100, 100])).toEqual([0, 0, 0])
  })

  it('moves to the next row instead of covering a name', () => {
    expect(landmarkRows([0, 60, 300], [100, 100, 100])).toEqual([0, 1, 0])
  })

  it('keeps markers apart, also within one month', () => {
    expect(landmarkRows([50, 50, 50], [100, 100, 100])).toEqual([0, 1, 2])
    expect(landmarkRows([50, 60, 100], [0, 0, 0])).toEqual([0, 1, 0])
  })

  it('never uses more than three rows', () => {
    expect(Math.max(...landmarkRows([0, 5, 10, 15, 20], [90, 90, 90, 90, 90]))).toBe(2)
  })
})

describe('roomAfterMarker', () => {
  const half = MARKER / 2

  it('ends at the next marker on the same row', () => {
    expect(roomAfterMarker(0, [0, 200], [0, 0], 900)).toBe(200 - 2 * half)
  })

  it('ends where the line from an earlier row crosses', () => {
    expect(roomAfterMarker(0, [0, 200], [1, 0], 900)).toBe(200 - half)
  })

  it('ignores lines that only start on a later row', () => {
    expect(roomAfterMarker(0, [0, 200], [0, 1], 900)).toBe(900 - half)
  })

  it('is never negative', () => {
    expect(roomAfterMarker(0, [0, 10], [0, 0], 900)).toBe(0)
  })
})

describe('namesBesideMarkers', () => {
  it('shows every name that has room', () => {
    expect(namesBesideMarkers([0, 40, 80], [0, 0, 0])).toEqual([true, true, true])
  })

  it('hides a name that would touch an earlier name or marker', () => {
    expect(namesBesideMarkers([0, 10, 60], [0, 1, 0])).toEqual([true, false, true])
  })
})
