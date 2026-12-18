import { describe, expect, it } from 'vitest'
import { currentMonth, formatDuration, formatMonth, formatRange, parseMonth } from './month'

describe('months', () => {
  it('counts one step per month, including across a year end', () => {
    expect(parseMonth('2002-01')! - parseMonth('2001-12')!).toBe(1)
    expect(parseMonth('2002-01')! - parseMonth('2001-01')!).toBe(12)
  })

  it.each(['2001', '2001-13', '2001-00', '2001-8', '2001-08-15', 'Aug 2001', ''])(
    'rejects %j',
    (text) => expect(parseMonth(text)).toBeNull(),
  )

  it('formats the first and last month of a year', () => {
    expect(formatMonth(parseMonth('2001-01')!)).toBe('Jan 2001')
    expect(formatMonth(parseMonth('2001-12')!)).toBe('Dec 2001')
  })

  it('formats ranges, single months and ongoing periods', () => {
    const start = parseMonth('1998-08')!
    expect(formatRange(start, parseMonth('2003-06'))).toBe('Aug 1998 to Jun 2003')
    expect(formatRange(start, start)).toBe('Aug 1998')
    expect(formatRange(start, null)).toBe('Aug 1998 to now')
  })

  it('reads the current month from a date', () => {
    expect(currentMonth(new Date(2026, 11, 31))).toBe(parseMonth('2026-12'))
  })

  it.each([
    [1, '1 month'],
    [11, '11 months'],
    [12, '1 year'],
    [25, '2 years 1 month'],
    [59, '4 years 11 months'],
  ])('formats a duration of %i', (months, text) => {
    expect(formatDuration(months)).toBe(text)
  })
})
