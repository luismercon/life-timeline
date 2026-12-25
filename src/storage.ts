const FILE_KEY = 'timeline.file'
/** Also read by the script in index.html. */
const THEME_KEY = 'timeline.theme'
const DRAFT_KEY = 'timeline.draft'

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

function remove(key: string) {
  try {
    localStorage.removeItem(key)
  } catch {
    // Storage is blocked, so nothing was stored.
  }
}

export const loadFile = () => read(FILE_KEY)
export const saveFile = (json: string) => write(FILE_KEY, json)
export const clearFile = () => remove(FILE_KEY)

export const loadDraft = () => read(DRAFT_KEY)
export const saveDraft = (json: string) => write(DRAFT_KEY, json)
export const clearDraft = () => remove(DRAFT_KEY)

export const saveTheme = (theme: string) => write(THEME_KEY, theme)
export const clearTheme = () => remove(THEME_KEY)
