import { useCallback, useEffect, useState } from 'react'
import { collection, doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore'
import { db } from '../lib/db'
import { newCode, uaeDay } from '../lib/checkin'

/** The vendor's private check-in code. Created the first time a verified vendor opens the dashboard. */
export function useShopCode(uid: string, enabled: boolean) {
  const [code, setCode] = useState<string | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (!enabled) return
    const ref = doc(db, 'vendor_secrets', uid)
    return onSnapshot(
      ref,
      (snap) => {
        const c = snap.data()?.code
        if (typeof c === 'string') setCode(c)
        else if (!snap.metadata.fromCache) setDoc(ref, { code: newCode(), updatedAt: serverTimestamp() }).catch(() => setError(true))
      },
      () => setError(true),
    )
  }, [uid, enabled])

  // A new code makes every old printed or shared QR stop working.
  const regenerate = useCallback(() => setDoc(doc(db, 'vendor_secrets', uid), { code: newCode(), updatedAt: serverTimestamp() }), [uid])

  return { code: enabled ? code : null, error, regenerate }
}

/** Live check-in counts for the vendor's own shop. */
export function useShopVisits(uid: string) {
  const [visits, setVisits] = useState<{ day: number; visitor: string }[] | null>(null)

  useEffect(
    () =>
      onSnapshot(
        collection(db, 'vendors', uid, 'visits'),
        (snap) => setVisits(snap.docs.map((d) => d.data() as { day: number; visitor: string })),
        () => setVisits([]),
      ),
    [uid],
  )

  const list = visits ?? []
  const today = uaeDay()
  return {
    loading: visits === null,
    total: list.length,
    today: list.filter((v) => v.day === today).length,
    people: new Set(list.map((v) => v.visitor)).size,
  }
}
