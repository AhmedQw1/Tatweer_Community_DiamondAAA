import { useSyncExternalStore } from 'react'
import { getInstallState, isSheetOpen, promptInstall, setSheetOpen, subscribeInstall } from '../lib/install'

export function useInstall() {
  const state = useSyncExternalStore(subscribeInstall, getInstallState)
  const sheetOpen = useSyncExternalStore(subscribeInstall, isSheetOpen)
  // One tap installs where the browser allows it; elsewhere it opens the short how-to sheet.
  const install = () => (state === 'available' ? promptInstall() : setSheetOpen(true))
  return { state, install, sheetOpen, closeSheet: () => setSheetOpen(false) }
}
