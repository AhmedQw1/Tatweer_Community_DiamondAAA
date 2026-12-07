import { useEffect, useState, type ReactNode } from 'react'
import { onAuthStateChanged, type User } from 'firebase/auth'
import { doc, onSnapshot } from 'firebase/firestore'
import { auth, db } from '../lib/firebase'
import { AuthCtx, type Profile } from './authContext'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [ready, setReady] = useState(false)
  const [result, setResult] = useState<{ id: string; profile: Profile | null } | null>(null)
  const uid = user?.uid

  useEffect(
    () =>
      onAuthStateChanged(auth, (u) => {
        setUser(u)
        setReady(true)
      }),
    [],
  )

  useEffect(() => {
    if (!uid) return
    return onSnapshot(doc(db, 'users', uid), (snap) => {
      setResult({
        id: uid,
        profile: snap.exists() ? ({ id: uid, ...snap.data() } as Profile) : null,
      })
    })
  }, [uid])

  const current = uid && result?.id === uid ? result : null
  const profile = current?.profile ?? null
  const loading = !ready || (!!uid && !current)

  return <AuthCtx.Provider value={{ user, profile, loading }}>{children}</AuthCtx.Provider>
}