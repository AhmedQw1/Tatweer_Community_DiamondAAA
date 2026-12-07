import { createUserWithEmailAndPassword } from 'firebase/auth'
import { doc, serverTimestamp, setDoc } from 'firebase/firestore'
import type { TFunction } from 'i18next'
import { auth } from './firebase'
import { db } from './db'

type NewAccount = { email: string; password: string; name: string; role: 'visitor' | 'vendor' | 'host'; lang: string }

export async function createAccount({ email, password, name, role, lang }: NewAccount) {
  const cred = await createUserWithEmailAndPassword(auth, email, password)
  await setDoc(doc(db, 'users', cred.user.uid), {
    role, display_name: name, lang, createdAt: serverTimestamp(),
  })
}

const ERROR_KEYS: Record<string, string> = {
  'auth/invalid-credential': 'invalidCredential',
  'auth/wrong-password': 'invalidCredential',
  'auth/user-not-found': 'invalidCredential',
  'auth/email-already-in-use': 'emailInUse',
  'auth/weak-password': 'weakPassword',
  'auth/invalid-email': 'invalidEmail',
  'auth/too-many-requests': 'tooMany',
  'auth/network-request-failed': 'network',
  'permission-denied': 'permission',
}

export function friendlyError(err: unknown, t: TFunction) {
  const code = typeof err === 'object' && err && 'code' in err ? String((err as { code: unknown }).code) : ''
  return t(`errors.${ERROR_KEYS[code] ?? 'generic'}`)
}
