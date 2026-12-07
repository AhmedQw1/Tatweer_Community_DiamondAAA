export type Theme = 'light' | 'dark'

const THEME_COLOR: Record<Theme, string> = { light: '#faf5ec', dark: '#0e1612' }
const listeners = new Set<() => void>()

// index.html sets data-theme before first paint, so the DOM is the source of truth.
export const getTheme = (): Theme => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light')

export function subscribeTheme(cb: () => void) {
  listeners.add(cb)
  return () => listeners.delete(cb)
}

export function setTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme
  localStorage.setItem('theme', theme)
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', THEME_COLOR[theme])
  listeners.forEach((cb) => cb())
}
