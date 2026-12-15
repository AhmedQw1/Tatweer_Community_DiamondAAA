import { useEffect, useState } from 'react'
import { addDoc, collection, onSnapshot, serverTimestamp, type Timestamp } from 'firebase/firestore'
import { db } from '../lib/db'
import { uaeDay } from '../lib/checkin'
import { REWARD_COST, type RewardKey } from '../lib/rewards'

export type { RewardKey }
export { REWARD_COST }
export type Redemption = { id: string; reward: string; cost: number; createdAt: Timestamp | null }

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

/** The UAE day a reward was used on. A write that hasn't reached the server yet counts as today. */
export const spendDay = (r: Redemption) => (r.createdAt ? uaeDay(r.createdAt.toMillis()) : uaeDay())

/** Records that the vendor has given this reward. The rules only accept the real cost of each reward. */
export function redeem(uid: string, reward: RewardKey) {
  return addDoc(collection(db, 'users', uid, 'redemptions'), { reward, cost: REWARD_COST[reward], createdAt: serverTimestamp() })
}
