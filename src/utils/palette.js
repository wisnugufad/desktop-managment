/**
 * Coolors Palette 144 — Default Reference Swatches
 */
export const PALETTE_144 = [
  { hex: '#6A453B', name: 'Rich Coffee Brown' },
  { hex: '#CEAA7A', name: 'Warm Camel / Tan' },
  { hex: '#E9E2CE', name: 'Soft Parchment' },
  { hex: '#7399BD', name: 'Steel Slate Blue' },
  { hex: '#1C477F', name: 'Deep Navy Blue' }
]

/**
 * Normalize a hex string to #RRGGBB
 */
export function normalizeHex(color, fallback = '#CEAA7A') {
  if (!color || typeof color !== 'string') return fallback
  const trimmed = color.trim()
  if (/^#[0-9A-Fa-f]{6}$/.test(trimmed)) return trimmed.toUpperCase()
  if (/^[0-9A-Fa-f]{6}$/.test(trimmed)) return `#${trimmed.toUpperCase()}`
  if (/^#[0-9A-Fa-f]{3}$/.test(trimmed)) {
    const r = trimmed[1]
    const g = trimmed[2]
    const b = trimmed[3]
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase()
  }
  return fallback
}

/**
 * Compute relative luminance / YIQ brightness (0..255)
 * Returns true if background is dark and requires light parchment text
 */
export function isDarkColor(hexColor) {
  const hex = normalizeHex(hexColor).slice(1)
  const r = parseInt(hex.slice(0, 2), 16)
  const g = parseInt(hex.slice(2, 4), 16)
  const b = parseInt(hex.slice(4, 6), 16)
  // YIQ formula weighted for human eye contrast perception
  const yiq = (r * 299 + g * 587 + b * 114) / 1000
  return yiq < 155
}

/**
 * Automatically return high-contrast readable text color for any background HEX
 */
export function getAutoContrastText(bgHex) {
  return isDarkColor(bgHex) ? '#F6F2E6' : '#2B1B15'
}

/**
 * Secondary muted text/tag border color for a given background HEX
 */
export function getAutoContrastSubtle(bgHex) {
  return isDarkColor(bgHex) ? 'rgba(246, 242, 230, 0.22)' : 'rgba(43, 27, 21, 0.14)'
}
