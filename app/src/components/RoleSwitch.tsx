import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { doc, updateDoc } from 'firebase/firestore'
import { db } from '../lib/db'
import { friendlyError } from '../lib/account'
import Icon from './Icon'

/**
 * Lets someone who picked the wrong account type at sign-up fix it themselves.
 * Only visitor and vendor are possible here; the security rules refuse admin, and refuse leaving
 * the vendor role once a shop listing exists.
 */
export default function RoleSwitch({ uid, to }: { uid: string; to: 'visitor' | 'vendor' }) {
  const { t } = useTranslation()
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function go() {
    setBusy(true)
    setError('')
    try {
      await updateDoc(doc(db, 'users', uid), { role: to })
    } catch (err) {
      setError(friendlyError(err, t))
      setBusy(false)
    }
  }

  return (
    <div className="role-switch">
      {!confirming ? (
        <button type="button" className="btn secondary" onClick={() => setConfirming(true)}>
          <Icon name={to === 'vendor' ? 'store' : 'pin'} size={18} /> {t(`account.switchTo.${to}`)}
        </button>
      ) : (
        <>
          <p className="muted">{t(`account.switchConfirm.${to}`)}</p>
          <div className="actions">
            <button type="button" className="btn" onClick={go} disabled={busy}>
              {busy && <span className="spinner" />} {t('account.switchYes')}
            </button>
            <button type="button" className="btn secondary" onClick={() => setConfirming(false)} disabled={busy}>{t('vendor.cancel')}</button>
          </div>
        </>
      )}
      {error && <div className="alert" role="alert"><Icon name="alert" size={18} /> {error}</div>}
    </div>
  )
}
