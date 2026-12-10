import { createUserWithEmailAndPassword } from 'firebase/auth'
import { doc, serverTimestamp, setDoc } from 'firebase/firestore'
import type { TFunction } from 'i18next'
import { auth } from './firebase'
import { db } from './db'

const SIGN_UP_ROLES = ['visitor', 'vendor', 'host'] as const
type SignUpRole = (typeof SIGN_UP_ROLES)[number]
type NewAccount = { email: string; password: string; name: string; role: SignUpRole; lang: string }

export async function createAccount({ email, password, name, role, lang }: NewAccount) {
  // Admin is never a sign-up choice. The Firestore rules enforce this too; this check just fails early.
  if (!SIGN_UP_ROLES.includes(role)) throw Object.assign(new Error('Invalid role'), { code: 'permission-denied' })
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
