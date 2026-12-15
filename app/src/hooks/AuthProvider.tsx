import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { onIdTokenChanged, type User } from 'firebase/auth'
import { auth } from '../lib/firebase'
import { AuthCtx, type Profile } from './authContext'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [ready, setReady] = useState(false)
  const [emailVerified, setEmailVerified] = useState(false)
  const [result, setResult] = useState<{ id: string; profile: Profile | null } | null>(null)
  const uid = user?.uid

  // Token changes include sign-in, sign-out and the refresh after the email is confirmed.
  useEffect(
    () =>
      onIdTokenChanged(auth, (u) => {
        setUser(u)
        setEmailVerified(!!u?.emailVerified)
        setReady(true)
      }),
    [],
  )

  const refreshUser = useCallback(async () => {
    const u = auth.currentUser
    if (!u) return
    await u.reload()
    // A fresh token carries email_verified to the security rules.
    if (u.emailVerified) await u.getIdToken(true)
    setEmailVerified(u.emailVerified)
  }, [])

  // Firestore is loaded on demand so signed-out visitors never download it.
  useEffect(() => {
    if (!uid) return
    let stop = () => {}
    let cancelled = false
    import('../lib/profile').then(({ watchProfile }) => {
      if (!cancelled) stop = watchProfile(uid, (profile) => setResult({ id: uid, profile }))
    })
    return () => {
      cancelled = true
      stop()
    }
  }, [uid])

  const current = uid && result?.id === uid ? result : null
  const profile = current?.profile ?? null
  const loading = !ready || (!!uid && !current)

  return <AuthCtx.Provider value={{ user, profile, loading, emailVerified, refreshUser }}>{children}</AuthCtx.Provider>
}