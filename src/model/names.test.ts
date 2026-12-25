import { describe, expect, it } from 'vitest'
import { isReadable, roomForName } from './names'

/** Ten pixels per character, so the room below is easy to read as a number of letters. */
const widthOf = (text: string) => [...text].length * 10

describe('roomForName', () => {
  const at = (main: number, branches = false) => ({ main, indent: 13, branches })

  it('ends just before the next name', () => {
    expect(roomForName(at(100), at(200), 1000)).toBe(94)
  })

  it('stays clear of a branch that comes in', () => {
    expect(roomForName(at(100), at(200, true), 1000)).toBe(81)
  })

  it('runs to the end of the timeline after the last period', () => {
    expect(roomForName(at(100), null, 1000)).toBe(887)
  })

  it('is never negative', () => {
    expect(roomForName(at(100), at(102, true), 1000)).toBe(0)
  })
})

describe('isReadable', () => {
  it('always shows a name that fits', () => {
    expect(isReadable('Berlin', 60, 1, widthOf)).toBe(true)
    expect(isReadable('Oslo', 40, 1, widthOf)).toBe(true)
    expect(isReadable('Map studio', 60, 2, widthOf)).toBe(true)
  })

  it('shows a shortened name from four letters on', () => {
    expect(isReadable('Kindergarten', 50, 1, widthOf)).toBe(true)
    expect(isReadable('Kindergarten', 49, 1, widthOf)).toBe(false)
  })

  it('looks at both visible words when there are two lines', () => {
    expect(isReadable('BSc Informatics', 50, 2, widthOf)).toBe(true)
    expect(isReadable('BSc Informatics', 40, 2, widthOf)).toBe(false)
  })

  it('ignores words that would come after the second line', () => {
    expect(isReadable('Job at a university', 30, 2, widthOf)).toBe(true)
  })
})
