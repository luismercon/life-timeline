import { describe, expect, it } from 'vitest'
import { EMOJI_PRESETS, pickPreset } from './presets'
import { parseLife } from './schema'

const [birth, wedding] = EMOJI_PRESETS

describe('EMOJI_PRESETS', () => {
  it('can all be opened from a file', () => {
    const file = {
      person: { name: 'Kari' },
      landmarks: EMOJI_PRESETS.map((preset) => ({ ...preset, date: '2016-06' })),
      tracks: [{ name: 'Living', periods: [{ title: 'Oslo', start: '1990-05' }] }],
    }
    expect(parseLife(JSON.stringify(file))).toMatchObject({ ok: true })
  })

  it('has no emoji twice', () => {
    expect(new Set(EMOJI_PRESETS.map(({ emoji }) => emoji)).size).toBe(EMOJI_PRESETS.length)
  })
})

describe('pickPreset', () => {
  it('fills an empty title', () => {
    expect(pickPreset({ emoji: '', title: ' ' }, birth)).toEqual({ emoji: '👶', title: 'Birth' })
  })

  it('never replaces a title the user wrote', () => {
    const own = { emoji: '👶', title: 'Daughter born' }
    expect(pickPreset(own, wedding)).toEqual({ emoji: '💍', title: 'Daughter born' })
    expect(pickPreset(own, birth)).toEqual({ emoji: '', title: 'Daughter born' })
  })

  it('takes a title it filled in along to the next choice', () => {
    expect(pickPreset({ emoji: '👶', title: 'Birth' }, wedding)).toEqual({
      emoji: '💍',
      title: 'Wedding',
    })
  })

  it('clears when the chosen one is clicked again', () => {
    expect(pickPreset({ emoji: '👶', title: 'Birth' }, birth)).toEqual({ emoji: '', title: '' })
  })
})
