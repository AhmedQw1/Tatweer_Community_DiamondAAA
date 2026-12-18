type InstallEvent = Event & { prompt: () => Promise<void> }
// available: the browser can show its own install dialog (Chrome, Edge, Samsung Internet on Android).
// ios: Safari has no install dialog, so the visitor adds it through Share > Add to Home Screen.
// manual: a phone browser that hasn't offered its dialog (yet), so the visitor uses the browser menu.
export type InstallState = 'installed' | 'available' | 'ios' | 'manual' | 'none'

let deferred: InstallEvent | null = null
let installed = false
let sheetOpen = false
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((cb) => cb())

const isStandalone = () =>
  installed || matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
// iPadOS reports itself as a Mac, so a touch screen on "Macintosh" is an iPad.
export const isIos = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) || (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
export const isPhone = () => isIos() || /android|mobi/i.test(navigator.userAgent)

// Registered at import time so the browser event isn't missed before React mounts.
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  deferred = e as InstallEvent
  emit()
})
window.addEventListener('appinstalled', () => {
  deferred = null
  installed = true
  sheetOpen = false
  emit()
})

export function subscribeInstall(cb: () => void) {
  listeners.add(cb)
  return () => listeners.delete(cb)
}

export function getInstallState(): InstallState {
  if (isStandalone()) return 'installed'
  if (deferred) return 'available'
  if (isIos()) return 'ios'
  return isPhone() ? 'manual' : 'none'
}

export async function promptInstall() {
  if (!deferred) return
  const event = deferred
  deferred = null
  await event.prompt()
  emit()
}

// The install sheet lives in the layout; any button on any page can open it.
export const isSheetOpen = () => sheetOpen
export function setSheetOpen(open: boolean) {
  sheetOpen = open
  emit()
}
