import { useSyncExternalStore } from 'react'
import { getInstallState, promptInstall, subscribeInstall } from '../lib/install'

export function useInstall() {
  const state = useSyncExternalStore(subscribeInstall, getInstallState)
  return { state, install: promptInstall }
}
