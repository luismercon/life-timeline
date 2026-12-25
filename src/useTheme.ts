import { useCallback, useLayoutEffect, useState } from 'react'
import { clearTheme, saveTheme } from './storage'

export type Theme = 'light' | 'dark'

const deviceIsDark = window.matchMedia('(prefers-color-scheme: dark)')
const deviceTheme = (): Theme => (deviceIsDark.matches ? 'dark' : 'light')

/**
 * The theme on screen, and a function that switches to the other one. It follows the
 * device until the user picks the opposite, and again once the user picks the same.
 */
export function useTheme(): [Theme, () => void] {
  // index.html has already put the right theme on the page, before anything was drawn.
  const [theme, setTheme] = useState<Theme>(() =>
    document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light',
  )

  useLayoutEffect(() => {
    const root = document.documentElement
    root.dataset.theme = theme
    // The browser's own bar on phones continues the header.
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', getComputedStyle(root).getPropertyValue('--band').trim())
  }, [theme])

  useLayoutEffect(() => {
    // A change on the device is the latest wish, so it replaces an earlier choice.
    const follow = () => {
      clearTheme()
      setTheme(deviceTheme())
    }
    deviceIsDark.addEventListener('change', follow)
    return () => deviceIsDark.removeEventListener('change', follow)
  }, [])

  const switchTheme = useCallback(() => {
    const next = theme === 'dark' ? 'light' : 'dark'
    if (next === deviceTheme()) clearTheme()
    else saveTheme(next)
    setTheme(next)
  }, [theme])

  return [theme, switchTheme]
}
