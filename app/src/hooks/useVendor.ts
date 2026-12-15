import { useEffect, useState } from 'react'
import { collection, doc, onSnapshot, query, where, type Timestamp } from 'firebase/firestore'
import { db } from '../lib/db'

export type Tier = 'registered' | 'verified' | 'producer'
export type Vendor = {
  name: string; category: string; village: string
  lat: number; lng: number; story: string; whatsapp: string
  verification_tier: Tier
  /** Arabic name and story. `name` and `story` hold the English ones, or the Arabic when there is no English. */
  name_ar?: string; story_ar?: string
  /** Small cover photo (data URL). The full photo is in vendor_photos/{uid}. */
  thumb?: string
}

/** Fields a vendor can change. Once the shop is verified, changes wait for an admin in vendor_changes/{uid}. */
export type VendorChanges = Partial<Pick<Vendor, 'name' | 'name_ar' | 'category' | 'village' | 'lat' | 'lng' | 'story' | 'story_ar' | 'whatsapp' | 'thumb'>> & {
  /** Full photo; '' removes it. */
  photo?: string
}
export type PendingChange = {
  changes: VendorChanges; status: 'pending' | 'declined'; reason?: string; createdAt: Timestamp | null
}

/** The vendor's changes waiting for review (or the last declined ones), or null. */
export function useVendorChanges(uid: string | undefined, enabled: boolean) {
  const [result, setResult] = useState<{ id: string; change: PendingChange | null } | null>(null)

  useEffect(() => {
    if (!uid || !enabled) return
    return onSnapshot(
      doc(db, 'vendor_changes', uid),
      (snap) => setResult({ id: uid, change: snap.exists() ? (snap.data() as PendingChange) : null }),
      () => setResult({ id: uid, change: null }),
    )
  }, [uid, enabled])

  return enabled && uid && result?.id === uid ? result.change : null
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
export type PendingChangeItem = PendingChange & { id: string }

/** Admins: verified shops that changed their details. The shop stays live with its old details until decided. */
export function usePendingChanges(enabled: boolean) {
  const [items, setItems] = useState<PendingChangeItem[] | null>(null)
  useEffect(() => {
    if (!enabled) return
    return onSnapshot(
      query(collection(db, 'vendor_changes'), where('status', '==', 'pending')),
      (snap) => setItems(snap.docs.map((d) => ({ id: d.id, ...(d.data() as PendingChange) }))),
      () => setItems([]),
    )
  }, [enabled])
  return { items: enabled ? (items ?? []) : [], loading: enabled && items === null }
}
