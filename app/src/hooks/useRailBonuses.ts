import { useEffect, useState } from 'react'
import { collection, doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore'
import { db } from '../lib/db'
import { uaeDay } from '../lib/checkin'
import type { RailBonus } from '../lib/rewards'

/** Live list of the days the visitor arrived by Etihad Rail and a shop checked their ticket. */
export function useRailBonuses(uid: string | undefined) {
  const [result, setResult] = useState<{ id: string; items: RailBonus[] } | null>(null)

  useEffect(() => {
    if (!uid) return
    return onSnapshot(
      collection(db, 'users', uid, 'rail'),
      (snap) => setResult({ id: uid, items: snap.docs.map((d) => ({ id: d.id, ...d.data() }) as RailBonus) }),
      () => setResult({ id: uid, items: [] }),
    )
  }, [uid])

  const current = uid && result?.id === uid ? result : null
  const items = current?.items ?? []
  return { items, loading: !!uid && !current, today: items.some((r) => r.day === uaeDay()) }
}

/**
 * Records today's rail bonus. The shop where the visitor just checked in looks at their Etihad Rail ticket and taps
 * the button on the visitor's phone. The rules allow one per day, and only on a day with a check-in at that shop.
 */
export function claimRail(uid: string, vendorId: string) {
  const day = uaeDay()
  return setDoc(doc(db, 'users', uid, 'rail', String(day)), { vendorId, day, createdAt: serverTimestamp() })
}
