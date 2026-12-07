import { doc, onSnapshot } from 'firebase/firestore'
import { db } from './db'
import type { Profile } from '../hooks/authContext'

export function watchProfile(uid: string, onChange: (profile: Profile | null) => void) {
  return onSnapshot(
    doc(db, 'users', uid),
    (snap) => onChange(snap.exists() ? ({ id: uid, ...snap.data() } as Profile) : null),
    () => onChange(null),
  )
}
