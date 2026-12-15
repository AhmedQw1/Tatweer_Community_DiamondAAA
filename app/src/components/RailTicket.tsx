import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { friendlyError } from '../lib/account'
import { claimRail } from '../hooks/useRailBonuses'
import { EARN } from '../lib/rewards'
import { useTilt } from '../hooks/useTilt'
import Icon from './Icon'

/**
 * "Came by Etihad Rail?" ticket. Like the reward ticket, the shop checks it on the visitor's phone: they look at
 * today's train ticket, then tap the button, which adds the rail bonus. The ticking clock makes a screenshot easy to spot.
 */
export default function RailTicket({ uid, vendorId, vendorName, name, onClose }: {
  uid: string; vendorId: string; vendorName: string; name: string; onClose: () => void
}) {
  const { t, i18n } = useTranslation()
  const [now, setNow] = useState(() => new Date())
  const [state, setState] = useState<'show' | 'busy' | 'done'>('show')
  const [error, setError] = useState('')
  const tilt = useTilt<HTMLDivElement>(7)

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && state !== 'busy' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, state])

  async function checked() {
    setState('busy')
    setError('')
    try {
      await claimRail(uid, vendorId)
      setState('done')
    } catch (err) {
      setError(friendlyError(err, t))
      setState('show')
    }
  }

  const locale = i18n.language === 'ar' ? 'ar-AE' : 'en-GB'
  const time = now.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Asia/Dubai' })
  const date = now.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Dubai' })

  return createPortal(
    <div className="ticket-backdrop" role="dialog" aria-modal="true" aria-labelledby="rail-title">
      <div className="ticket" ref={tilt}>
        <span className="ticket-foil" aria-hidden="true" />
        <div className="sadu-band" aria-hidden="true" />
        {state === 'done' ? (
          <>
            <span className="reward-ico"><Icon name="check" size={36} /></span>
            <h2 id="rail-title">{t('rail.doneTitle', { n: EARN.rail })}</h2>
            <p className="muted">{t('rail.doneText')}</p>
            <div className="actions"><button type="button" className="btn block" onClick={onClose}>{t('explore.close')}</button></div>
          </>
        ) : (
          <>
            <span className="ticket-live">{t('rail.live')}</span>
            <span className="reward-ico"><Icon name="train" size={30} /></span>
            <h2 id="rail-title">{t('rail.title', { n: EARN.rail })}</h2>
            <strong>{name}</strong>
            <small className="muted">{vendorName}</small>
            <div className="ticket-clock" dir="ltr">{time}</div>
            <small className="muted">{date}</small>
            <p className="muted">{t('rail.forVendor')}</p>
            {error && <div className="alert" role="alert"><Icon name="alert" size={18} /> {error}</div>}
            <div className="actions">
              <button type="button" className="btn block" onClick={checked} disabled={state === 'busy'}>
                {state === 'busy' && <span className="spinner" />} {t('rail.checked')}
              </button>
              <button type="button" className="btn secondary block" onClick={onClose} disabled={state === 'busy'}>{t('passport.redeem.notNow')}</button>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body,
  )
}
