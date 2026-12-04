/** Relative luminance of a #rrggbb color (WCAG formula). */
function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0)
}

/** Near-black or white, whichever reads better on the given background. */
export function readableTextColor(background: string): string {
  const l = luminance(background)
  const dark = '#1c1917'
  const contrastWithDark = (l + 0.05) / (luminance(dark) + 0.05)
  const contrastWithWhite = 1.05 / (l + 0.05)
  return contrastWithDark >= contrastWithWhite ? dark : '#ffffff'
}
