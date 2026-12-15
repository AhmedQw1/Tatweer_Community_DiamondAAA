import { useState, type FormEvent } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { sendPasswordResetEmail, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { auth } from '../lib/firebase'
import { createAccount, friendlyError } from '../lib/account'
import { useAuth } from '../hooks/useAuth'
import { useTheme } from '../hooks/useTheme'
import Field from '../components/Field'
import Icon, { type IconName } from '../components/Icon'
import Logo from '../components/Logo'
import RoleSwitch from '../components/RoleSwitch'
import ConfirmEmail from '../components/ConfirmEmail'
import { useVendor } from '../hooks/useVendor'

type Mode = 'in' | 'up' | 'forgot'
type SignUpRole = 'visitor' | 'vendor'
const ROLES: { key: SignUpRole; icon: IconName }[] = [
  { key: 'visitor', icon: 'pin' },
  { key: 'vendor', icon: 'store' },
]

/** Account type, with a way to fix a wrong choice made at sign-up. */
function AccountType({ uid, role }: { uid: string; role: string }) {
  const { t } = useTranslation()
  const { vendor, loading } = useVendor(role === 'vendor' ? uid : undefined)
  if (role === 'admin' || loading) return null
  return (
    <section className="card role-switch">
      <h2 className="section-title">{t('account.typeTitle')}</h2>
      {role === 'vendor' && vendor ? (
        <p className="muted">{t('account.switchHasShop')}</p>
      ) : (
        <>
          <p className="muted">{t('account.typeText')}</p>
          <RoleSwitch uid={uid} to={role === 'vendor' ? 'visitor' : 'vendor'} />
        </>
      )}
    </section>
  )
}

function AccountView() {
  const { t, i18n } = useTranslation()
  const { user, profile } = useAuth()
  const { theme, toggle } = useTheme()
  const isAr = i18n.language === 'ar'
  const name = profile?.display_name || user?.email || ''

  return (
    <div className="stack">
      <h1 className="page-title">{t('account.title')}</h1>
      <section className="card profile-card">
        <span className="avatar lg">{name.charAt(0).toUpperCase()}</span>
        <div className="grow">
          <strong>{profile?.display_name}</strong>
          <span className="muted block-text">{user?.email}</span>
          {profile && <span className={`badge ${profile.role}`}>{t(`roles.${profile.role}`)}</span>}
        </div>
      </section>

      <ConfirmEmail reason="account" />

      {profile?.role === 'vendor' && (
        <Link to="/vendor" className="card row-link">
          <Icon name="store" /> <span className="grow">{t('account.vendorArea')}</span>
          <Icon name="chevron" className="flip" />
        </Link>
      )}
      {profile?.role === 'admin' && (
        <Link to="/admin" className="card row-link">
          <Icon name="shield" /> <span className="grow">{t('account.adminArea')}</span>
          <Icon name="chevron" className="flip" />
        </Link>
      )}

      {user && profile && <AccountType uid={user.uid} role={profile.role} />}

      <section className="card list">
        <button className="row-link" onClick={() => i18n.changeLanguage(isAr ? 'en' : 'ar')}>
          <Icon name="globe" /> <span className="grow">{t('account.language')}</span>
          <span className="muted">{isAr ? 'العربية' : 'English'}</span>
        </button>
        <button className="row-link" onClick={toggle}>
          <Icon name={theme === 'dark' ? 'moon' : 'sun'} /> <span className="grow">{t('account.theme')}</span>
          <span className="muted">{theme === 'dark' ? t('account.dark') : t('account.light')}</span>
        </button>
      </section>

      <button className="btn secondary block" onClick={() => signOut(auth)}>
        <Icon name="logout" size={18} /> {t('auth.signOut')}
      </button>
    </div>
  )
}

export default function Login() {
  const { t, i18n } = useTranslation()
  const { user } = useAuth()
  const [mode, setMode] = useState<Mode>('in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [name, setName] = useState('')
  const [role, setRole] = useState<SignUpRole>('visitor')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [params] = useSearchParams()
  // Pages like check-in send people here and expect them back afterwards. Only same-site paths are allowed.
  const next = params.get('next')
  const safeNext = next && next.startsWith('/') && !next.startsWith('//') ? next : null

  if (user && safeNext) return <Navigate to={safeNext} replace />
  if (user) return <AccountView />

  function switchMode(next: Mode) {
    setMode(next)
    setError('')
    setInfo('')
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setInfo('')
    setBusy(true)
    try {
      if (mode === 'in') {
        await signInWithEmailAndPassword(auth, email, password)
      } else if (mode === 'up') {
        await createAccount({ email, password, name, role, lang: i18n.language })
      } else {
        await sendPasswordResetEmail(auth, email)
        setInfo(t('auth.resetSent'))
      }
    } catch (err) {
      setError(friendlyError(err, t))
    } finally {
      setBusy(false)
    }
  }

  const title = mode === 'in' ? 'signInTitle' : mode === 'up' ? 'signUpTitle' : 'forgotTitle'
  const text = mode === 'in' ? 'signInText' : mode === 'up' ? 'signUpText' : 'forgotText'
  const action = mode === 'in' ? 'signIn' : mode === 'up' ? 'signUp' : 'sendReset'

  return (
    <div className="auth">
      <div className="auth-head">
        <Logo size={60} />
        <h1>{t(`auth.${title}`)}</h1>
        <p className="muted">{t(`auth.${text}`)}</p>
      </div>

      {mode !== 'forgot' && (
        <div className="segmented" role="tablist">
          <button role="tab" type="button" aria-selected={mode === 'in'} onClick={() => switchMode('in')}>{t('auth.signIn')}</button>
          <button role="tab" type="button" aria-selected={mode === 'up'} onClick={() => switchMode('up')}>{t('auth.signUp')}</button>
        </div>
      )}

      <form onSubmit={submit} className="card form">
        {mode === 'up' && (
          <Field label={t('auth.name')} id="auth-name">
            <input id="auth-name" required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
        )}
        <Field label={t('auth.email')} id="auth-email">
          <input id="auth-email" type="email" required autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        {mode !== 'forgot' && (
          <Field label={t('auth.password')} id="auth-password">
            <div className="pw">
              <input
                id="auth-password"
                type={showPw ? 'text' : 'password'}
                required
                minLength={8}
                autoComplete={mode === 'in' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button type="button" className="icon-btn" onClick={() => setShowPw(!showPw)} aria-label={showPw ? t('auth.hidePassword') : t('auth.showPassword')}>
                <Icon name={showPw ? 'eyeOff' : 'eye'} size={20} />
              </button>
            </div>
          </Field>
        )}

        {mode === 'up' && (
          <>
            <fieldset className="roles">
              <legend>{t('auth.role')}</legend>
              {ROLES.map((r) => (
                <label key={r.key} className="role-card">
                  <input type="radio" name="role" value={r.key} checked={role === r.key} onChange={() => setRole(r.key)} />
                  <Icon name={r.icon} size={22} />
                  <strong>{t(`roles.${r.key}`)}</strong>
                  <small>{t(`auth.roleDesc.${r.key}`)}</small>
                </label>
              ))}
            </fieldset>
            <label className="check"><input type="checkbox" required /> {t('auth.age')}</label>
          </>
        )}

        {error && <div className="alert" role="alert"><Icon name="alert" size={18} /> {error}</div>}
        {info && <div className="alert ok" role="status"><Icon name="mail" size={18} /> {info}</div>}

        <button type="submit" className="btn block" disabled={busy}>
          {busy && <span className="spinner" />} {t(`auth.${action}`)}
        </button>

        {mode === 'in' && <button type="button" className="link" onClick={() => switchMode('forgot')}>{t('auth.forgot')}</button>}
        {mode === 'forgot' && <button type="button" className="link" onClick={() => switchMode('in')}>{t('auth.backToSignIn')}</button>}
      </form>
    </div>
  )
}
