import type { Orientation } from './model/geometry'

const FILE_KEY = 'timeline.file'
const VIEW_KEY = 'timeline.view'

export interface View {
  orientation: Orientation
  /** 0 fits the whole life, 1 is the closest look. */
  zoom: number
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null // Storage is blocked, so behave like a first visit.
  }
}

function write(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value)
    return true
  } catch {
    return false // Storage is blocked or full.
  }
}

export const loadFile = () => read(FILE_KEY)
export const saveFile = (json: string) => write(FILE_KEY, json)

export function clearFile() {
  try {
    localStorage.removeItem(FILE_KEY)
  } catch {
    // Storage is blocked, so nothing was stored.
  }
}

function defaultView(): View {
  return window.matchMedia('(max-width: 700px)').matches
    ? { orientation: 'vertical', zoom: 0.5 }
    : { orientation: 'horizontal', zoom: 0 }
}

export function loadView(): View {
  const fallback = defaultView()
  try {
    const view = JSON.parse(read(VIEW_KEY) ?? 'null')
    const known = view?.orientation === 'horizontal' || view?.orientation === 'vertical'
    return known && view.zoom >= 0 && view.zoom <= 1
      ? { orientation: view.orientation, zoom: view.zoom }
      : fallback
  } catch {
    return fallback
  }
}

export const saveView = (view: View) => write(VIEW_KEY, JSON.stringify(view))
