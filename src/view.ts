import type { Orientation } from './model/geometry'

export interface View {
  orientation: Orientation
  /** 0 fits the whole life, 1 is the closest look. */
  zoom: number
}

/** Shortest side of a screen, in CSS pixels, from which a touch device counts as a tablet. */
const TABLET_SIDE = 600

/**
 * Looks at the device rather than the window, so a phone stays a phone when it is
 * turned on its side, and a computer stays a computer when its window is narrow.
 */
function isPhone(): boolean {
  const shortSide = Math.min(window.screen.width, window.screen.height)
  return window.matchMedia('(pointer: coarse)').matches && shortSide < TABLET_SIDE
}

/** Every visit starts with the whole life, vertical on phones and horizontal elsewhere. */
export function startView(): View {
  return { orientation: isPhone() ? 'vertical' : 'horizontal', zoom: 0 }
}
