const FILE_KEY = 'timeline.file'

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
