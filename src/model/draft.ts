import { LINE_COLORS } from './color'
import { parseLife } from './schema'

/** What the form holds: plain text, so that a half-filled form is a normal state. */
export interface DraftPeriod {
  id: number
  title: string
  start: string
  end: string
  ongoing: boolean
  location: string
  description: string
}

export interface DraftTrack {
  id: number
  name: string
  periods: DraftPeriod[]
}

export interface DraftLandmark {
  id: number
  title: string
  date: string
  emoji: string
  location: string
  description: string
}

export interface Draft {
  name: string
  tracks: DraftTrack[]
  landmarks: DraftLandmark[]
}

const START_TRACKS = ['Living', 'Education', 'Work', 'Relationships']

let lastId = Date.now()
const newId = () => ++lastId

export const newPeriod = (): DraftPeriod => ({
  id: newId(),
  title: '',
  start: '',
  end: '',
  ongoing: false,
  location: '',
  description: '',
})

export const newTrack = (name = ''): DraftTrack => ({ id: newId(), name, periods: [] })

export const newLandmark = (): DraftLandmark => ({
  id: newId(),
  title: '',
  date: '',
  emoji: '',
  location: '',
  description: '',
})

export const emptyDraft = (): Draft => ({
  name: '',
  tracks: START_TRACKS.map((name) => newTrack(name)),
  landmarks: [],
})

/** Whether nothing was filled in. The id does not count, and neither does a ticked box. */
const isBlank = (row: DraftPeriod | DraftLandmark) =>
  Object.values(row).every((value) => typeof value !== 'string' || value.trim() === '')

/** Leaves out rows that were added but never filled in. */
export function withoutBlanks(draft: Draft): Draft {
  return {
    ...draft,
    tracks: draft.tracks
      .map((track) => ({ ...track, periods: track.periods.filter((row) => !isBlank(row)) }))
      .filter((track) => track.name.trim() !== '' || track.periods.length > 0),
    landmarks: draft.landmarks.filter((row) => !isBlank(row)),
  }
}

export const trackColor = (index: number) => LINE_COLORS[index % LINE_COLORS.length]

/** Undefined for an empty field, which JSON then leaves out. */
const filled = (text: string) => text.trim() || undefined

/** The draft in the shape of the JSON file. */
function toFile(draft: Draft) {
  return {
    person: { name: filled(draft.name) },
    landmarks: draft.landmarks.map((row) => ({
      title: filled(row.title),
      date: filled(row.date),
      emoji: filled(row.emoji),
      location: filled(row.location),
      description: filled(row.description),
    })),
    tracks: draft.tracks.map((track, index) => ({
      name: filled(track.name),
      color: trackColor(index),
      periods: track.periods.map((row) => ({
        title: filled(row.title),
        start: filled(row.start),
        end: row.ongoing ? undefined : filled(row.end),
        location: filled(row.location),
        description: filled(row.description),
      })),
    })),
  }
}

export type DraftResult = { ok: true; json: string } | { ok: false; errors: string[] }

/**
 * Turns a draft without blank rows into a JSON file, or lists what is wrong with it.
 * The checks are those for an opened file, so what comes out can always be opened.
 */
export function draftToJson(draft: Draft): DraftResult {
  const file = toFile(draft)
  // A file without an end means "still going on". In the form it may as well be forgotten.
  const missingEnds = draft.tracks.flatMap((track, trackIndex) =>
    track.periods.flatMap((row, index) => {
      if (row.ongoing || filled(row.end)) return []
      const name = filled(track.name) ?? `Track ${trackIndex + 1}`
      const title = filled(row.title)
      return [
        `${name}, period ${index + 1}${title ? ` (${title})` : ''}: end is missing. Tick "Still going on" if it has not ended`,
      ]
    }),
  )
  const result = parseLife(JSON.stringify(file))
  const errors = [...(result.ok ? [] : result.errors), ...missingEnds]
  if (errors.length > 0) return { ok: false, errors }

  // A track without periods would be drawn as an empty line.
  const tracks = file.tracks.filter((track) => track.periods.length > 0)
  return { ok: true, json: `${JSON.stringify({ ...file, tracks }, null, 2)}\n` }
}

/** Such as "kari-nordmann-timeline.json". */
export function fileNameFor(name: string): string {
  const words = name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .match(/[\p{L}\p{N}]+/gu)
  return [...(words ?? []), 'timeline'].join('-') + '.json'
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

/** Reads a remembered draft. Null when it is damaged. */
export function readDraft(json: string): Draft | null {
  let data: unknown
  try {
    data = JSON.parse(json)
  } catch {
    return null
  }
  if (!isRecord(data) || !Array.isArray(data.tracks) || !Array.isArray(data.landmarks)) return null

  // Keeps the fields the form knows, and only when they are of the right kind.
  const fill = <T extends { id: number }>(row: T, saved: unknown): T => {
    if (!isRecord(saved)) return row
    const known = Object.entries(row).map(([key, value]) => [
      key,
      key !== 'id' && typeof saved[key] === typeof value && !Array.isArray(value)
        ? saved[key]
        : value,
    ])
    return Object.fromEntries(known) as T
  }
  return {
    name: typeof data.name === 'string' ? data.name : '',
    tracks: data.tracks.map((saved: unknown) => ({
      ...fill(newTrack(), saved),
      periods:
        isRecord(saved) && Array.isArray(saved.periods)
          ? saved.periods.map((row: unknown) => fill(newPeriod(), row))
          : [],
    })),
    landmarks: data.landmarks.map((row: unknown) => fill(newLandmark(), row)),
  }
}
