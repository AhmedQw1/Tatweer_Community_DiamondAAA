import { useEffect, useState } from 'react'
import { collection, onSnapshot } from 'firebase/firestore'
import { db } from '../lib/db'
import type { Checkin } from '../lib/checkin'

/** Live list of the signed-in visitor's own check-ins, newest first. */
export function useCheckins(uid: string | undefined) {
  const [result, setResult] = useState<{ id: string; items: Checkin[] } | null>(null)

  useEffect(() => {
    if (!uid) return
    return onSnapshot(
      collection(db, 'users', uid, 'checkins'),
      (snap) =>
        setResult({
          id: uid,
          items: snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Checkin).sort((a, b) => b.day - a.day),
        }),
      () => setResult({ id: uid, items: [] }),
    )
  }, [uid])

  const current = uid && result?.id === uid ? result : null
  return { items: current?.items ?? [], loading: !!uid && !current }
}
