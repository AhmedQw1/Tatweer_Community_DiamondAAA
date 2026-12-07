import { useEffect, useState } from 'react'
import { collection, onSnapshot, query, where, type QuerySnapshot, type Timestamp } from 'firebase/firestore'
import { db } from '../lib/firebase'

export type RequestStatus = 'pending' | 'verified' | 'needs_info' | 'rejected'
export type VerificationRequest = {
  id: string; vendorId: string; vendorName: string; route: string
  reference_text: string; status: RequestStatus; reason?: string; createdAt: Timestamp | null
}

function toItems(snap: QuerySnapshot): VerificationRequest[] {
  const millis = (r: VerificationRequest) => r.createdAt?.toMillis() ?? Date.now()
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }) as VerificationRequest)
    .sort((a, b) => millis(b) - millis(a))
}

export function useMyRequests(uid: string | undefined) {
  const [result, setResult] = useState<{ key: string; items: VerificationRequest[] } | null>(null)

  useEffect(() => {
    if (!uid) return
    return onSnapshot(
      query(collection(db, 'verification_requests'), where('vendorId', '==', uid)),
      (snap) => setResult({ key: uid, items: toItems(snap) }),
      () => setResult({ key: uid, items: [] }),
    )
  }, [uid])

  const current = uid && result?.key === uid ? result : null
  return { items: current?.items ?? [], loading: !!uid && !current }
}

export function usePendingRequests(enabled: boolean) {
  const [result, setResult] = useState<VerificationRequest[] | null>(null)

  useEffect(() => {
    if (!enabled) return
    return onSnapshot(
      query(collection(db, 'verification_requests'), where('status', '==', 'pending')),
      (snap) => setResult(toItems(snap)),
      () => setResult([]),
    )
  }, [enabled])

  return { items: enabled ? (result ?? []) : [], loading: enabled && result === null }
}