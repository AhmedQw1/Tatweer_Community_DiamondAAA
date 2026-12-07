type InstallEvent = Event & { prompt: () => Promise<void> }
export type InstallState = 'installed' | 'available' | 'ios' | 'none'

let deferred: InstallEvent | null = null
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((cb) => cb())

const isStandalone = () =>
  matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent)

// Registered at import time so the browser event isn't missed before React mounts.
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  deferred = e as InstallEvent
  emit()
})
window.addEventListener('appinstalled', () => {
  deferred = null
  emit()
})

export function subscribeInstall(cb: () => void) {
  listeners.add(cb)
  return () => listeners.delete(cb)
}

export function getInstallState(): InstallState {
  if (isStandalone()) return 'installed'
  if (deferred) return 'available'
  return isIos() ? 'ios' : 'none'
}

export async function promptInstall() {
  if (!deferred) return
  await deferred.prompt()
  deferred = null
  emit()
}
