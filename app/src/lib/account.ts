import { createUserWithEmailAndPassword, sendEmailVerification, type User } from 'firebase/auth'
import { doc, serverTimestamp, setDoc } from 'firebase/firestore'
import type { TFunction } from 'i18next'
import { auth } from './firebase'
import { db } from './db'

const SIGN_UP_ROLES = ['visitor', 'vendor'] as const
type SignUpRole = (typeof SIGN_UP_ROLES)[number]
type NewAccount = { email: string; password: string; name: string; role: SignUpRole; lang: string }

export async function createAccount({ email, password, name, role, lang }: NewAccount) {
  // Admin is never a sign-up choice. The Firestore rules enforce this too; this check just fails early.
  if (!SIGN_UP_ROLES.includes(role)) throw Object.assign(new Error('Invalid role'), { code: 'permission-denied' })
  const cred = await createUserWithEmailAndPassword(auth, email, password)
  await setDoc(doc(db, 'users', cred.user.uid), {
    role, display_name: name, lang, createdAt: serverTimestamp(),
  })
  // The account works straight away; the email only matters for posting and for a shop going live.
  await sendConfirmation(cred.user, lang).catch(() => {})
}

/** Sends (or re-sends) the confirmation email, in the app's language, with a link back to the app. */
export function sendConfirmation(user: User, lang: string) {
  auth.languageCode = lang === 'ar' ? 'ar' : 'en'
  // The link back only works from domains listed in Firebase Auth (preview channels aren't); send it plain there.
  return sendEmailVerification(user, { url: `${location.origin}/login?confirmed=1` }).catch((err) =>
    String(err?.code).includes('unauthorized-continue-uri') || String(err?.code).includes('invalid-continue-uri')
      ? sendEmailVerification(user)
      : Promise.reject(err),
  )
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
