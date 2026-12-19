import { describe, expect, it } from 'vitest'
import sample from '../data/sample-life.json?raw'
import { parseMonth } from './month'
import { parseLife } from './schema'

const period = { title: 'Trondheim', start: '1998-08', end: '2003-06' }

const withPeriods = (...periods: unknown[]) => ({
  person: { name: 'Kari' },
  tracks: [{ name: 'Living', periods }],
})

function errorsFor(data: unknown): string[] {
  const result = parseLife(typeof data === 'string' ? data : JSON.stringify(data))
  return result.ok ? [] : result.errors
}

describe('parseLife', () => {
  it('accepts the bundled sample', () => {
    expect(errorsFor(sample)).toEqual([])
  })

  it('reads months, and treats a missing or null end as ongoing', () => {
    const result = parseLife(
      JSON.stringify(
        withPeriods(
          period,
          { title: 'A', start: '2004-01' },
          { title: 'B', start: '2005-01', end: null },
        ),
      ),
    )
    if (!result.ok) throw new Error(result.errors.join('\n'))
    const [first, second, third] = result.life.tracks[0].periods
    expect(first).toMatchObject({ start: parseMonth('1998-08'), end: parseMonth('2003-06') })
    expect(second.end).toBeNull()
    expect(third.end).toBeNull()
  })

  it('accepts a one-month period', () => {
    expect(errorsFor(withPeriods({ ...period, end: period.start }))).toEqual([])
  })

  it('names the track and period when the end is before the start', () => {
    const school = { title: 'Heimdal School', start: '2001-08', end: '2001-05' }
    const data = {
      person: { name: 'Kari' },
      tracks: [{ name: 'Education', periods: [period, period, school] }],
    }
    expect(errorsFor(data)).toEqual([
      'Education, period 3 (Heimdal School): end 2001-05 is before start 2001-08',
    ])
  })

  it('reports every problem at once', () => {
    const data = {
      person: {},
      tracks: [
        {
          name: 'Living',
          color: 'blue',
          periods: [{ start: '2001' }, { title: 'Oslo', start: 2001, end: '2001-13' }],
        },
        { periods: 'none' },
      ],
    }
    expect(errorsFor(data)).toEqual([
      'Person: name is missing',
      'Living: color must be a hex colour such as "#0072CE"',
      'Living, period 1: title is missing',
      'Living, period 1: start must be a year and month such as "2001-08"',
      'Living, period 2 (Oslo): start must be a year and month such as "2001-08"',
      'Living, period 2 (Oslo): end must be a year and month such as "2001-08"',
      'Track 2: name is missing',
      'Track 2: periods must be a list in [ ]',
    ])
  })

  it('reads landmarks, and does without them', () => {
    const read = (landmarks: unknown) => {
      const result = parseLife(JSON.stringify({ ...withPeriods(period), landmarks }))
      if (!result.ok) throw new Error(result.errors.join('\n'))
      return result.life.landmarks
    }
    const born = { title: 'Daughter born', date: '2017-01', emoji: '👨‍👩‍👧', location: 'Berlin' }
    expect(read([born])).toEqual([
      { title: 'Daughter born', month: parseMonth('2017-01'), emoji: '👨‍👩‍👧', location: 'Berlin' },
    ])
    expect(read(undefined)).toEqual([])
    expect(read(null)).toEqual([])
  })

  it('names the landmark when something is wrong with it', () => {
    const landmarks = [
      { date: '2017-01' },
      { title: 'Daughter born', date: '2017-13', emoji: 'baby' },
      { title: 'Married' },
      'Moved',
    ]
    expect(errorsFor({ ...withPeriods(period), landmarks })).toEqual([
      'Landmark 1: title is missing',
      'Landmark 2 (Daughter born): date must be a year and month such as "2001-08"',
      'Landmark 2 (Daughter born): emoji must be a single emoji such as "⭐"',
      'Landmark 3 (Married): date is missing',
      'Landmark 4: must be an object in { }',
    ])
    expect(errorsFor({ ...withPeriods(period), landmarks: {} })).toEqual([
      'File: landmarks must be a list in [ ]',
    ])
  })

  it.each([
    ['{ "person": ', /^This is not valid JSON/],
    ['[]', /^File: must be an object with "person" and "tracks"/],
    ['{}', /^File: person is missing/],
    ['{ "person": { "name": "Kari" }, "tracks": [] }', /no periods to draw/],
  ])('explains %s', (json, message) => {
    expect(errorsFor(json)[0]).toMatch(message)
  })
})
