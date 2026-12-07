import { useEffect, useState } from 'react'
import { doc, onSnapshot } from 'firebase/firestore'
import { db } from '../lib/firebase'

export type Tier = 'registered' | 'verified' | 'producer'
export type Vendor = {
  name: string; category: string; village: string
  lat: number; lng: number; story: string; whatsapp: string
  verification_tier: Tier
}

export function useVendor(uid: string | undefined) {
  const [result, setResult] = useState<{ id: string; vendor: Vendor | null } | null>(null)

  useEffect(() => {
    if (!uid) return
    return onSnapshot(
      doc(db, 'vendors', uid),
      (snap) => setResult({ id: uid, vendor: snap.exists() ? (snap.data() as Vendor) : null }),
      () => setResult({ id: uid, vendor: null }),
    )
  }, [uid])

  const current = uid && result?.id === uid ? result : null
  return { vendor: current?.vendor ?? null, loading: !!uid && !current }
}