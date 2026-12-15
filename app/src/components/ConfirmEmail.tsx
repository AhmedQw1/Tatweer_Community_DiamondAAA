import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../hooks/useAuth'
import { friendlyError, sendConfirmation } from '../lib/account'
import Icon from './Icon'

/**
 * Asks the person to confirm their email, with buttons to check again and to re-send the link.
 * Shows nothing once the email is confirmed. `reason` says what confirming unlocks here.
 */
export default function ConfirmEmail({ reason, compact = false }: { reason: 'post' | 'golive' | 'account'; compact?: boolean }) {
  const { t, i18n } = useTranslation()
  const { user, emailVerified, refreshUser } = useAuth()
  const [busy, setBusy] = useState<'' | 'check' | 'send'>('')
  const [note, setNote] = useState('')

  // Check once on open (they may have confirmed on another device), and again when they come back from
  // their mail app, without a tap.
  useEffect(() => {
    if (!user || emailVerified) return
    refreshUser().catch(() => {})
    const onShow = () => document.visibilityState === 'visible' && refreshUser().catch(() => {})
    document.addEventListener('visibilitychange', onShow)
    return () => document.removeEventListener('visibilitychange', onShow)
  }, [user, emailVerified, refreshUser])

  if (!user || emailVerified) return null

  async function check() {
    setBusy('check')
    setNote('')
    try {
      await refreshUser()
      if (!user!.emailVerified) setNote(t('confirm.notYet'))
    } catch (err) {
      setNote(friendlyError(err, t))
    } finally {
      setBusy('')
    }
  }

  async function resend() {
    setBusy('send')
    setNote('')
    try {
      await sendConfirmation(user!, i18n.language)
      setNote(t('confirm.sent', { email: user!.email }))
    } catch (err) {
      setNote(friendlyError(err, t))
    } finally {
      setBusy('')
    }
  }

  return (
    <section className={`card confirm-email${compact ? ' compact' : ''}`} role="status">
      <h2 className="section-title"><Icon name="mail" size={20} /> {t('confirm.title')}</h2>
      <p>{t(`confirm.why.${reason}`, { email: user.email })}</p>
      <div className="actions">
        <button className="btn sm" onClick={check} disabled={!!busy}>{busy === 'check' && <span className="spinner" />} {t('confirm.done')}</button>
        <button className="btn secondary sm" onClick={resend} disabled={!!busy}>{busy === 'send' && <span className="spinner" />} {t('confirm.resend')}</button>
      </div>
      {note && <p className="muted" role="alert">{note}</p>}
    </section>
  )
}
