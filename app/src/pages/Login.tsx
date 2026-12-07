import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth'
import { doc, serverTimestamp, setDoc } from 'firebase/firestore'
import { auth, db } from '../lib/firebase'
import { useAuth } from '../hooks/useAuth'

export default function Login() {
  const { t, i18n } = useTranslation()
  const { user, profile } = useAuth()
  const [mode, setMode] = useState<'in' | 'up' | 'forgot'>('in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [role, setRole] = useState('visitor')
  const [adult, setAdult] = useState(false)
  const [msg, setMsg] = useState('')

  if (user) {
    return (
      <>
        <p>{profile?.display_name} ({profile && t(`roles.${profile.role}`)})</p>
        <button onClick={() => signOut(auth)}>{t('auth.signOut')}</button>
      </>
    )
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setMsg('')
    try {
      if (mode === 'in') {
        await signInWithEmailAndPassword(auth, email, password)
      } else if (mode === 'up') {
        const cred = await createUserWithEmailAndPassword(auth, email, password)
        await setDoc(doc(db, 'users', cred.user.uid), {
          role,
          display_name: name,
          lang: i18n.language,
          createdAt: serverTimestamp(),
        })
      } else {
        await sendPasswordResetEmail(auth, email)
        setMsg(t('auth.resetSent'))
      }
    } catch (err) {
      setMsg(err instanceof Error ? err.message : String(err))
    }
  }

  return (
    <form onSubmit={submit} className="form">
      <input type="email" required placeholder={t('auth.email')} value={email} onChange={(e) => setEmail(e.target.value)} />
      {mode !== 'forgot' && (
        <input type="password" required minLength={8} placeholder={t('auth.password')} value={password} onChange={(e) => setPassword(e.target.value)} />
      )}
      {mode === 'up' && (
        <>
          <input required placeholder={t('auth.name')} value={name} onChange={(e) => setName(e.target.value)} />
          <label>{t('auth.role')}</label>
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            {['visitor', 'vendor', 'host'].map((r) => <option key={r} value={r}>{t(`roles.${r}`)}</option>)}
          </select>
          <label><input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} required /> {t('auth.age')}</label>
        </>
      )}
      <button type="submit">
        {mode === 'in' ? t('auth.signIn') : mode === 'up' ? t('auth.signUp') : t('auth.sendReset')}
      </button>
      {msg && <p>{msg}</p>}
      <a onClick={() => setMode(mode === 'in' ? 'up' : 'in')}>{mode === 'in' ? t('auth.noAccount') : t('auth.haveAccount')}</a>
      {mode === 'in' && <a onClick={() => setMode('forgot')}>{t('auth.forgot')}</a>}
    </form>
  )
}