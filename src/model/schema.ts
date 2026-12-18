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

export interface Life {
  name: string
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

const periodSchema = z
  .object(
    {
      title: requiredText('title'),
      start: z
        .string({
          error: (issue) =>
            issue.input === undefined ? 'start is missing' : monthError('start'),
        })
        .trim()
        .refine(isMonth, monthError('start')),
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

const lifeSchema = z.object(
  {
    person: z.object(
      { name: requiredText('name') },
      {
        error: (issue) =>
          issue.input === undefined ? 'person is missing' : `person ${OBJECT_ERROR}`,
      },
    ),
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
  if (path[0] !== 'tracks' || typeof path[1] !== 'number') return 'File'

  const track = textAt(data, ['tracks', path[1], 'name']) || `Track ${path[1] + 1}`
  if (path[2] !== 'periods' || typeof path[3] !== 'number') return track

  const title = textAt(data, ['tracks', path[1], 'periods', path[3], 'title'])
  return `${track}, period ${path[3] + 1}${title && ` (${title})`}`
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
  if (!result.success) {
    return {
      ok: false,
      errors: result.error.issues.map(
        (issue) => `${describePath(data, issue.path)}: ${issue.message}`,
      ),
    }
  }

  const { person, tracks } = result.data
  if (tracks.every((track) => track.periods.length === 0)) {
    return { ok: false, errors: ['File: there are no periods to draw. Add at least one.'] }
  }

  return {
    ok: true,
    life: {
      name: person.name,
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
