import { useEffect, useState } from 'react'

/** Width in pixels of bold text in the app's font. */
export type TextWidth = (text: string, size: number) => number

const FONT = "'Overpass Variable'"

function createTextWidth(): TextWidth {
  const context = document.createElement('canvas').getContext('2d')!
  const known = new Map<string, number>()
  return (text, size) => {
    const key = `${size} ${text}`
    let width = known.get(key)
    if (width === undefined) {
      context.font = `700 ${size}px ${FONT}, 'Segoe UI', system-ui, sans-serif`
      width = context.measureText(text).width
      known.set(key, width)
    }
    return width
  }
}

/**
 * Measures text as it will be drawn. Until the font has loaded this is the width in
 * the fallback font, and then a new function is returned so that names are fitted again.
 * `letters` is the text to be measured, since the font is loaded per alphabet.
 */
export function useTextWidth(letters: string): TextWidth {
  const [textWidth, setTextWidth] = useState(createTextWidth)

  useEffect(() => {
    let current = true
    const refit = () => {
      if (current) setTextWidth(createTextWidth)
    }
    document.fonts.load(`700 16px ${FONT}`, letters).then(refit, refit)
    return () => {
      current = false
    }
  }, [letters])

  return textWidth
}
