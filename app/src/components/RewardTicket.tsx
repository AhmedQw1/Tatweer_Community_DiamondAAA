import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { friendlyError } from '../lib/account'
import { redeem, type RewardKey } from '../hooks/useRedemptions'
import { useTilt } from '../hooks/useTilt'
import Icon from './Icon'
import { CategoryArt } from './Illustrations'
import type { CategoryId } from '../data/places'

/**
 * Full-screen "show this to the vendor" ticket. The clock ticks every second so a screenshot is easy to spot.
 * It tilts in 3D with the mouse or the phone, and a foil shine keeps moving across it, another sign it is live.
 * The vendor taps "Reward given" on the visitor's phone, which spends the points so the same reward can't be shown twice.
 */
export default function RewardTicket({ uid, name, reward, art, onClose }: {
  uid: string; name: string; reward: RewardKey; art: CategoryId; onClose: () => void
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

  async function given() {
    setState('busy')
    setError('')
    try {
      await redeem(uid, reward)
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
    <div className="ticket-backdrop" role="dialog" aria-modal="true" aria-labelledby="ticket-title">
      <div className="ticket" ref={tilt}>
        <span className="ticket-foil" aria-hidden="true" />
        <div className="sadu-band" aria-hidden="true" />
        {state === 'done' ? (
          <>
            <span className="reward-ico"><Icon name="check" size={36} /></span>
            <h2 id="ticket-title">{t('passport.redeem.doneTitle')}</h2>
            <p className="muted">{t('passport.redeem.doneText')}</p>
            <div className="actions"><button type="button" className="btn block" onClick={onClose}>{t('explore.close')}</button></div>
          </>
        ) : (
          <>
            <span className="ticket-live">{t('passport.redeem.live')}</span>
            <span className="reward-ico art-ico"><CategoryArt id={art} /></span>
            <h2 id="ticket-title">{t(`passport.rewards.${reward}.title`)}</h2>
            <strong>{name}</strong>
            <div className="ticket-clock" dir="ltr">{time}</div>
            <small className="muted">{date}</small>
            <p className="muted">{t('passport.redeem.forVendor')}</p>
            {error && <div className="alert" role="alert"><Icon name="alert" size={18} /> {error}</div>}
            <div className="actions">
              <button type="button" className="btn block" onClick={given} disabled={state === 'busy'}>
                {state === 'busy' && <span className="spinner" />} {t('passport.redeem.given')}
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
