import { describe, expect, it } from 'vitest'
import { isReadable } from './names'

/** Ten pixels per character, so the room below is easy to read as a number of letters. */
const widthOf = (text: string) => [...text].length * 10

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
