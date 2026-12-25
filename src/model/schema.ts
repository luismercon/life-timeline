import { z } from 'zod'
import { parseMonth, type Month } from './month'

export interface Period {
  title: string
  start: Month
  /** Last month of the period, included. Null while the period is ongoing. */
  end: Month | null
  location?: string
  description?: string
}

export interface Track {
  name: string
  color?: string
  periods: Period[]
}

/** A moment rather than a period: it has a month, but no length. */
export interface Landmark {
  title: string
  month: Month
  emoji?: string
  location?: string
  description?: string
}

export interface Life {
  name: string
  landmarks: Landmark[]
  tracks: Track[]
}

export type ParseResult = { ok: true; life: Life } | { ok: false; errors: string[] }

const requiredText = (field: string) =>
  z
    .string({
      error: (issue) =>
        issue.input === undefined ? `${field} is missing` : `${field} must be text in quotes`,
    })
    .trim()
    .min(1, `${field} is empty`)

const optionalText = (field: string) =>
  z.string({ error: `${field} must be text in quotes` }).trim().nullish()

const listError = (field: string) => (issue: { input?: unknown }) =>
  issue.input === undefined ? `${field} is missing` : `${field} must be a list in [ ]`

const OBJECT_ERROR = 'must be an object in { }'
const COLOR_ERROR = 'color must be a hex colour such as "#0072CE"'
const monthError = (field: string) => `${field} must be a year and month such as "2001-08"`
const isMonth = (text: string) => parseMonth(text) !== null

const requiredMonth = (field: string) =>
  z
    .string({
      error: (issue) => (issue.input === undefined ? `${field} is missing` : monthError(field)),
    })
    .trim()
    .refine(isMonth, monthError(field))

const EMOJI_ERROR = 'emoji must be a single emoji such as "⭐"'
/** Counts what a reader sees, since one family or flag emoji is several code points. */
const isOneSymbol = (text: string) => [...new Intl.Segmenter().segment(text)].length <= 1

const periodSchema = z
  .object(
    {
      title: requiredText('title'),
      start: requiredMonth('start'),
      end: z.string({ error: monthError('end') }).trim().refine(isMonth, monthError('end')).nullish(),
      location: optionalText('location'),
      description: optionalText('description'),
    },
    { error: OBJECT_ERROR },
  )
  .superRefine((period, context) => {
    const start = parseMonth(period.start)
    const end = period.end ? parseMonth(period.end) : null
    if (start !== null && end !== null && end < start) {
      context.addIssue({
        code: 'custom',
        path: ['end'],
        message: `end ${period.end} is before start ${period.start}`,
      })
    }
  })

const trackSchema = z.object(
  {
    name: requiredText('name'),
    color: z
      .string({ error: COLOR_ERROR })
      .trim()
      .regex(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i, COLOR_ERROR)
      .nullish(),
    periods: z.array(periodSchema, { error: listError('periods') }),
  },
  { error: OBJECT_ERROR },
)

const landmarkSchema = z.object(
  {
    title: requiredText('title'),
    date: requiredMonth('date'),
    emoji: z.string({ error: EMOJI_ERROR }).trim().refine(isOneSymbol, EMOJI_ERROR).nullish(),
    location: optionalText('location'),
    description: optionalText('description'),
  },
  { error: OBJECT_ERROR },
)

const lifeSchema = z.object(
  {
    person: z.object(
      { name: requiredText('name') },
      {
        error: (issue) =>
          issue.input === undefined ? 'person is missing' : `person ${OBJECT_ERROR}`,
      },
    ),
    landmarks: z.array(landmarkSchema, { error: listError('landmarks') }).nullish(),
    tracks: z.array(trackSchema, { error: listError('tracks') }),
  },
  { error: 'must be an object with "person" and "tracks"' },
)

function textAt(data: unknown, path: PropertyKey[]): string {
  const value = path.reduce<unknown>(
    (parent, key) =>
      typeof parent === 'object' && parent !== null
        ? (parent as Record<PropertyKey, unknown>)[key]
        : undefined,
    data,
  )
  return typeof value === 'string' ? value.trim() : ''
}

/** Turns a path such as tracks[1].periods[2] into "Education, period 3 (Heimdal School)". */
function describePath(data: unknown, path: PropertyKey[]): string {
  if (path[0] === 'person' && path.length > 1) return 'Person'
  if (path[0] === 'landmarks' && typeof path[1] === 'number') {
    const title = textAt(data, ['landmarks', path[1], 'title'])
    return `Landmark ${path[1] + 1}${title && ` (${title})`}`
  }
  if (path[0] !== 'tracks' || typeof path[1] !== 'number') return 'File'

  const track = textAt(data, ['tracks', path[1], 'name']) || `Track ${path[1] + 1}`
  if (path[2] !== 'periods' || typeof path[3] !== 'number') return track

  const title = textAt(data, ['tracks', path[1], 'periods', path[3], 'title'])
  return `${track}, period ${path[3] + 1}${title && ` (${title})`}`
}

/** The track that says where someone lived. Every other track may have overlaps. */
const isLiving = (name: string) => name.toLowerCase() === 'living'

/**
 * Whether two periods share a month, given that `earlier` does not start after `later`.
 * A month in which one ends and the next starts is a changeover, as in layout.ts,
 * unless the earlier period is only that month.
 */
function overlaps(
  earlier: { start: Month; end: Month | null },
  later: { start: Month },
): boolean {
  if (earlier.end === null || earlier.end > later.start) return true
  return earlier.end === later.start && earlier.start === earlier.end
}

/**
 * Nobody lives in two places at once. Works on the raw data and skips periods that are
 * wrong in other ways, so that overlaps are reported together with all other problems.
 */
function livingErrors(data: unknown): string[] {
  const { tracks } = (data ?? {}) as { tracks?: unknown }
  if (!Array.isArray(tracks)) return []

  return tracks.flatMap((track: unknown, trackIndex) => {
    const { periods } = (track ?? {}) as { periods?: unknown }
    if (!isLiving(textAt(data, ['tracks', trackIndex, 'name'])) || !Array.isArray(periods)) return []

    const homes = periods
      .flatMap((raw: unknown, index) => {
        const { success, data: period } = periodSchema.safeParse(raw)
        if (!success) return []
        const end = period.end ? parseMonth(period.end) : null
        return [{ index, period, start: parseMonth(period.start)!, end }]
      })
      .sort((a, b) => a.start - b.start)

    return homes.flatMap((home, position) => {
      const other = homes.slice(0, position).findLast((earlier) => overlaps(earlier, home))
      if (!other) return []
      const where = describePath(data, ['tracks', trackIndex, 'periods', home.index])
      const until = other.period.end ? `lasts until ${other.period.end}` : 'has no end'
      return [
        `${where}: starts ${home.period.start}, but period ${other.index + 1} (${other.period.title}) ` +
          `${until}. You can only live in one place at a time`,
      ]
    })
  })
}

export function parseLife(json: string): ParseResult {
  let data: unknown
  try {
    data = JSON.parse(json)
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)
    return { ok: false, errors: [`This is not valid JSON. ${reason}`] }
  }

  const result = lifeSchema.safeParse(data)
  const overlapErrors = livingErrors(data)
  if (!result.success || overlapErrors.length > 0) {
    const issues = result.error?.issues ?? []
    return {
      ok: false,
      errors: [
        ...issues.map((issue) => `${describePath(data, issue.path)}: ${issue.message}`),
        ...overlapErrors,
      ],
    }
  }

  const { person, landmarks, tracks } = result.data
  if (tracks.every((track) => track.periods.length === 0)) {
    return { ok: false, errors: ['File: there are no periods to draw. Add at least one.'] }
  }

  return {
    ok: true,
    life: {
      name: person.name,
      landmarks: (landmarks ?? []).map((landmark) => ({
        title: landmark.title,
        month: parseMonth(landmark.date)!,
        emoji: landmark.emoji || undefined,
        location: landmark.location || undefined,
        description: landmark.description || undefined,
      })),
      tracks: tracks.map((track) => ({
        name: track.name,
        color: track.color ?? undefined,
        periods: track.periods.map((period) => ({
          title: period.title,
          start: parseMonth(period.start)!,
          end: period.end ? parseMonth(period.end) : null,
          location: period.location || undefined,
          description: period.description || undefined,
        })),
      })),
    },
  }
}
