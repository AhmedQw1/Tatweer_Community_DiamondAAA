import { useEffect, useState } from 'react'
import { addDoc, collection, onSnapshot, serverTimestamp, type Timestamp } from 'firebase/firestore'
import { db } from '../lib/db'

export type RewardKey = 'coffee' | 'craft' | 'stay'
export const REWARD_COST: Record<RewardKey, number> = { coffee: 100, craft: 200, stay: 500 }
export type Redemption = { id: string; reward: RewardKey; cost: number; createdAt: Timestamp | null }

/** Live list of rewards the visitor has already used. Their cost is taken off the points they can spend. */
export function useRedemptions(uid: string | undefined) {
  const [result, setResult] = useState<{ id: string; items: Redemption[] } | null>(null)

  useEffect(() => {
    if (!uid) return
    return onSnapshot(
      collection(db, 'users', uid, 'redemptions'),
      (snap) => setResult({ id: uid, items: snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Redemption) }),
      () => setResult({ id: uid, items: [] }),
    )
  }, [uid])

  const current = uid && result?.id === uid ? result : null
  return { items: current?.items ?? [], loading: !!uid && !current }
}

/** Records that the vendor has given this reward. The rules only accept the real cost of each reward. */
export function redeem(uid: string, reward: RewardKey) {
  return addDoc(collection(db, 'users', uid, 'redemptions'), { reward, cost: REWARD_COST[reward], createdAt: serverTimestamp() })
}
