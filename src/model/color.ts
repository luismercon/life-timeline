/** Line colours for tracks that do not bring their own. */
export const LINE_COLORS = [
  '#0B5FD9', '#E0312E', '#00893E', '#E56A00', '#8A34B8', '#00848C', '#D61F7F', '#8A5A00',
]

const INK = '#15181D'
const WHITE = '#FFFFFF'

function luminance(hex: string): number {
  const digits = hex.slice(1)
  const full = digits.length === 3 ? [...digits].map((d) => d + d).join('') : digits
  const [r, g, b] = [0, 2, 4].map((i) => {
    const channel = parseInt(full.slice(i, i + 2), 16) / 255
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** White, unless the colour is too light for white text to reach a 3:1 contrast. */
export function inkOn(hex: string): string {
  return 1.05 / (luminance(hex) + 0.05) >= 3 ? WHITE : INK
}
