/**
 * Brand colours for places CSS can't reach (canvas 2D, Three.js materials, GSAP tweens).
 * Values are read from the CSS custom properties in brand-tokens.css, so the shared token
 * file stays the single source of truth. Read lazily: the stylesheet must be loaded first.
 */
const cache = new Map<string, string>()

function token(name: string) {
  let v = cache.get(name)
  if (!v) {
    v = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
    if (v) cache.set(name, v)
  }
  return v
}

export const brand = {
  get ink() { return token('--brand-ink') },
  get paper() { return token('--brand-paper') },
  get orange() { return token('--brand-orange-500') },
  get blue() { return token('--brand-blue-500') },
  get yellow() { return token('--brand-yellow') },
  get green() { return token('--brand-green') },
}
