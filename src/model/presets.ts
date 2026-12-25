import type { DraftLandmark } from './draft'

export interface EmojiPreset {
  emoji: string
  /** Names the button, and becomes the title of a landmark that has none. */
  title: string
}

export const EMOJI_PRESETS: EmojiPreset[] = [
  { emoji: '👶', title: 'Birth' },
  { emoji: '💍', title: 'Wedding' },
  { emoji: '❤️', title: 'New relationship' },
  { emoji: '🐾', title: 'Pet' },
  { emoji: '🏠', title: 'New home' },
  { emoji: '📦', title: 'Move' },
  { emoji: '✈️', title: 'Big trip' },
  { emoji: '🌍', title: 'New country' },
  { emoji: '🎓', title: 'Graduation' },
  { emoji: '💼', title: 'New job' },
  { emoji: '🚀', title: 'Started a business' },
  { emoji: '🏆', title: 'Award' },
  { emoji: '🏃', title: 'Sports achievement' },
  { emoji: '🎂', title: 'Big birthday' },
  { emoji: '🩺', title: 'Health' },
  { emoji: '🕊️', title: 'Loss' },
]

/**
 * What changes when a preset is clicked. Clicking the chosen one again takes it away.
 * The title follows along only while it is empty or still the one a preset filled in.
 */
export function pickPreset(
  landmark: Pick<DraftLandmark, 'emoji' | 'title'>,
  preset: EmojiPreset,
): Pick<DraftLandmark, 'emoji' | 'title'> {
  const chosen = EMOJI_PRESETS.find(({ emoji }) => emoji === landmark.emoji.trim())
  const title = landmark.title.trim()
  const isOwnTitle = title !== '' && title !== chosen?.title
  const next = chosen === preset ? { emoji: '', title: '' } : preset
  return { emoji: next.emoji, title: isOwnTitle ? landmark.title : next.title }
}
