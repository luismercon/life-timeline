/**
 * A month is a plain integer: year * 12 + (month - 1). Working in whole months,
 * never in days, is what makes every month exactly 1/12 of a year.
 */
export type Month = number

const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
]

/** Parses "YYYY-MM". Returns null for anything else. */
export function parseMonth(text: string): Month | null {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(text)
  return match ? Number(match[1]) * 12 + Number(match[2]) - 1 : null
}

export function currentMonth(now = new Date()): Month {
  return now.getFullYear() * 12 + now.getMonth()
}

export function yearOf(month: Month): number {
  return Math.floor(month / 12)
}

export function monthName(month: Month): string {
  return MONTH_NAMES[month % 12]
}

export function formatMonth(month: Month): string {
  return `${monthName(month)} ${yearOf(month)}`
}

/** The end month is included, and null means ongoing. */
export function formatRange(start: Month, end: Month | null): string {
  if (end === null) return `${formatMonth(start)} to now`
  return start === end ? formatMonth(start) : `${formatMonth(start)} to ${formatMonth(end)}`
}

export function formatDuration(months: number): string {
  const years = Math.floor(months / 12)
  const rest = months % 12
  const parts: string[] = []
  if (years > 0) parts.push(`${years} ${years === 1 ? 'year' : 'years'}`)
  if (rest > 0 || years === 0) parts.push(`${rest} ${rest === 1 ? 'month' : 'months'}`)
  return parts.join(' ')
}
