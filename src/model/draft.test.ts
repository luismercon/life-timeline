import { describe, expect, it } from 'vitest'
import {
  draftToJson,
  emptyDraft,
  fileNameFor,
  newLandmark,
  newPeriod,
  readDraft,
  withoutBlanks,
  type Draft,
  type DraftPeriod,
} from './draft'
import { parseLife } from './schema'

const oslo = { title: 'Oslo', start: '1990-05', end: '1998-07' }

/** A draft with the given periods in its first track, Living. */
function living(...periods: Partial<DraftPeriod>[]): Draft {
  const draft = emptyDraft()
  draft.name = 'Kari'
  draft.tracks[0].periods = periods.map((period) => ({ ...newPeriod(), ...period }))
  return draft
}

function errorsFor(draft: Draft): string[] {
  const result = draftToJson(draft)
  return result.ok ? [] : result.errors
}

describe('draftToJson', () => {
  it('makes a file that can be opened, without empty fields and tracks', () => {
    const draft = living(oslo, { title: ' Bergen ', start: '1998-08', ongoing: true })
    draft.landmarks = [{ ...newLandmark(), title: 'Married', date: '2016-06', emoji: '💍' }]
    const result = draftToJson(draft)
    if (!result.ok) throw new Error(result.errors.join('\n'))
    expect(JSON.parse(result.json)).toEqual({
      person: { name: 'Kari' },
      landmarks: [{ title: 'Married', date: '2016-06', emoji: '💍' }],
      tracks: [
        {
          name: 'Living',
          color: '#0B5FD9',
          periods: [oslo, { title: 'Bergen', start: '1998-08' }],
        },
      ],
    })
    expect(parseLife(result.json).ok).toBe(true)
  })

  it('asks for an end unless the period is still going on', () => {
    expect(errorsFor(living({ ...oslo, end: '' }))).toEqual([
      'Living, period 1 (Oslo): end is missing. Tick "Still going on" if it has not ended',
    ])
  })

  it('ignores an end that was filled in before the box was ticked', () => {
    const result = draftToJson(living({ ...oslo, ongoing: true }))
    expect(result.ok && JSON.parse(result.json).tracks[0].periods[0].end).toBeUndefined()
  })

  it('applies the rules for files', () => {
    const draft = living(oslo, { title: 'Bergen', start: '1995-01', ongoing: true })
    draft.name = ' '
    expect(errorsFor(draft)).toEqual([
      'Person: name is missing',
      'Living, period 2 (Bergen): starts 1995-01, but period 1 (Oslo) lasts until 1998-07. You can only live in one place at a time',
    ])
    expect(errorsFor(living())).toEqual([
      'File: there are no periods to draw. Add at least one.',
    ])
  })
})

describe('withoutBlanks', () => {
  it('drops rows that were never filled in, and keeps started ones', () => {
    const draft = living({}, oslo, { ongoing: true }, { location: 'Norway' })
    draft.landmarks = [newLandmark()]
    const { tracks, landmarks } = withoutBlanks(draft)
    expect(tracks[0].periods.map((row) => row.title || row.location)).toEqual(['Oslo', 'Norway'])
    expect(tracks).toHaveLength(4)
    expect(landmarks).toEqual([])
  })
})

describe('readDraft', () => {
  it('brings back what was saved', () => {
    const draft = living(oslo)
    const read = readDraft(JSON.stringify(draft))!
    expect(draftToJson(read)).toEqual(draftToJson(draft))
  })

  it('survives damaged data', () => {
    expect(readDraft('{')).toBeNull()
    expect(readDraft('{}')).toBeNull()
    const read = readDraft('{"name":1,"tracks":[null,{"name":"Work","periods":[{"title":5}]}],"landmarks":[3]}')
    expect(read?.tracks.map((track) => track.name)).toEqual(['', 'Work'])
    expect(read?.tracks[1].periods[0].title).toBe('')
  })
})

describe('fileNameFor', () => {
  it.each([
    ['Kari Nordmann', 'kari-nordmann-timeline.json'],
    ['José d’Ávila', 'jose-d-avila-timeline.json'],
    ['?', 'timeline.json'],
  ])('names the file of %s', (name, file) => {
    expect(fileNameFor(name)).toBe(file)
  })
})
