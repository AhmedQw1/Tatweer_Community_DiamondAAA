import { useEffect, useState } from 'react'
import { PLACES, type Place } from '../data/places'

// Landmarks and nature spots from the demo list are public places, not businesses, so they stay alongside real vendors.
const PUBLIC_SPOTS = PLACES.filter((p) => p.category === 'heritage' || p.category === 'nature')

type State = { status: 'loading' | 'live' | 'sample'; places: Place[] }

/**
 * Places for Explore and the map: verified vendors from Firestore plus public spots.
 * Falls back to the demo list while loading, if no vendor is verified yet, or if Firestore is unreachable.
 */
export function useVendorPlaces() {
  const [state, setState] = useState<State>({ status: 'loading', places: PLACES })

  useEffect(() => {
    let stop = () => {}
    let cancelled = false
    const sample = () => setState({ status: 'sample', places: PLACES })
    // Firestore is loaded on demand so the first paint of Explore stays fast.
    import('../lib/vendors')
      .then(({ watchVerifiedVendors }) => {
        if (cancelled) return
        stop = watchVerifiedVendors(
          (vendors) => (vendors.length ? setState({ status: 'live', places: [...vendors, ...PUBLIC_SPOTS] }) : sample()),
          sample,
        )
      })
      .catch(sample)
    return () => {
      cancelled = true
      stop()
    }
  }, [])

  return state
}
