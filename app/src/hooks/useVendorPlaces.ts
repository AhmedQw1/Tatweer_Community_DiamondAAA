import { useSyncExternalStore } from 'react'
import { PLACES, type Place } from '../data/places'

// Landmarks and nature spots from the demo list are public places, not businesses, so they stay alongside real vendors.
const PUBLIC_SPOTS = PLACES.filter((p) => p.category === 'heritage' || p.category === 'nature')

type State = { status: 'loading' | 'live' | 'sample'; places: Place[] }

// One shared Firestore listener for every screen. The last result is kept, so moving from Home to Explore
// shows the real vendors straight away instead of flashing the demo list while a new listener starts.
let state: State = { status: 'loading', places: PLACES }
const listeners = new Set<() => void>()
let stop: (() => void) | null = null
let stopTimer: ReturnType<typeof setTimeout> | undefined
let generation = 0

function set(next: State) {
  state = next
  listeners.forEach((l) => l())
}

function start() {
  const gen = ++generation
  const sample = () => gen === generation && set({ status: 'sample', places: PLACES })
  let unsub: (() => void) | null = null
  stop = () => {
    generation++
    unsub?.()
  }
  // Firestore is loaded on demand so the first paint stays fast.
  import('../lib/vendors')
    .then(({ watchVerifiedVendors }) => {
      if (gen !== generation) return
      unsub = watchVerifiedVendors(
        (vendors) => gen === generation && (vendors.length ? set({ status: 'live', places: [...vendors, ...PUBLIC_SPOTS] }) : sample()),
        sample,
      )
    })
    .catch(sample)
}

function subscribe(cb: () => void) {
  listeners.add(cb)
  clearTimeout(stopTimer)
  if (!stop) start()
  return () => {
    listeners.delete(cb)
    // Screens swap on every tab change; keep the listener a little while so the next screen reuses it.
    if (!listeners.size) {
      stopTimer = setTimeout(() => {
        stop?.()
        stop = null
      }, 30_000)
    }
  }
}

const read = () => state

/**
 * Places for Home, Explore and the map: verified vendors from Firestore plus public spots.
 * Falls back to the demo list while loading, if no vendor is verified yet, or if Firestore is unreachable.
 */
export function useVendorPlaces() {
  return useSyncExternalStore(subscribe, read, read)
}
