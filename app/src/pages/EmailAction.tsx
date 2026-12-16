import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { applyActionCode, checkActionCode, confirmPasswordReset, verifyPasswordResetCode } from 'firebase/auth'
import { auth } from '../lib/firebase'
import { friendlyError } from '../lib/account'
import { useAuth } from '../hooks/useAuth'
import Field from '../components/Field'
import Icon from '../components/Icon'
import Logo from '../components/Logo'

type State = 'working' | 'verified' | 'reset-form' | 'reset-done' | 'recovered' | 'bad'

/**
 * Where the links in our account emails land (set as the Action URL in Firebase Auth > Templates),
 * so confirming an email or choosing a new password happens inside the app, in its own look and language.
 */
export default function EmailAction() {
  const { t, i18n } = useTranslation()
  const { refreshUser } = useAuth()
  const [params] = useSearchParams()
  const mode = params.get('mode')
  const code = params.get('oobCode') ?? ''
  const known = !!code && ['verifyEmail', 'resetPassword', 'recoverEmail'].includes(mode ?? '')
  const [state, setState] = useState<State>(known ? 'working' : 'bad')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const started = useRef(false)

  useEffect(() => {
    const lang = params.get('lang')
    if (lang === 'ar' || lang === 'en') i18n.changeLanguage(lang)
    // A code works once, so React's double effect run in development must not use it twice.
    if (started.current || !known) return
    started.current = true
    if (mode === 'verifyEmail') {
      applyActionCode(auth, code)
        .then(async () => {
          setState('verified')
          await refreshUser().catch(() => {})
        })
        .catch(() => setState('bad'))
    } else if (mode === 'resetPassword') {
      verifyPasswordResetCode(auth, code)
        .then((address) => {
          setEmail(address)
          setState('reset-form')
        })
        .catch(() => setState('bad'))
    } else if (mode === 'recoverEmail') {
      checkActionCode(auth, code)
        .then((info) => applyActionCode(auth, code).then(() => setEmail(info.data.email ?? '')))
        .then(() => setState('recovered'))
        .catch(() => setState('bad'))
    }
  }, [code, known, mode, params, i18n, refreshUser])

  async function reset(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await confirmPasswordReset(auth, code, password)
      setState('reset-done')
    } catch (err) {
      setError(friendlyError(err, t))
    } finally {
      setBusy(false)
    }
  }

  const done = (title: string, text: string, to = '/', cta = t('emailAction.goHome')) => (
    <div className="card stack center">
      <span className="tile-ico ok"><Icon name="check" size={28} /></span>
      <h1 className="page-title">{title}</h1>
      <p className="muted">{text}</p>
      <Link to={to} className="btn block">{cta} <Icon name="arrow" size={18} className="flip" /></Link>
    </div>
  )

  return (
    <div className="auth">
      <div className="auth-head"><Logo size={60} /></div>
      {state === 'working' && <div className="card center"><span className="spinner" /> {t('emailAction.working')}</div>}
      {state === 'verified' && done(t('emailAction.verifiedTitle'), t('emailAction.verifiedText'))}
      {state === 'recovered' && done(t('emailAction.recoveredTitle'), t('emailAction.recoveredText', { email }), '/login', t('emailAction.toSignIn'))}
      {state === 'reset-done' && done(t('emailAction.resetDoneTitle'), t('emailAction.resetDoneText'), '/login', t('emailAction.toSignIn'))}
      {state === 'reset-form' && (
        <form onSubmit={reset} className="card form">
          <h1 className="page-title">{t('emailAction.resetTitle')}</h1>
          <p className="muted">{t('emailAction.resetText', { email })}</p>
          <Field label={t('emailAction.newPassword')} id="new-password">
            <input id="new-password" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          {error && <div className="alert" role="alert"><Icon name="alert" size={18} /> {error}</div>}
          <button type="submit" className="btn block" disabled={busy}>{busy && <span className="spinner" />} {t('emailAction.save')}</button>
        </form>
      )}
      {state === 'bad' && (
        <div className="card stack center">
          <span className="tile-ico"><Icon name="alert" size={28} /></span>
          <h1 className="page-title">{t('emailAction.badTitle')}</h1>
          <p className="muted">{t('emailAction.badText')}</p>
          <Link to="/login" className="btn block">{t('emailAction.toSignIn')}</Link>
        </div>
      )}
    </div>
  )
}
