import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { useShopCode } from '../hooks/useShopQr'
import { checkinUrl, clockOffset, liveCode, QR_WINDOW_MS, qrWindow } from '../lib/checkin'
import Icon from './Icon'
import '../styles/checkin.css'

/** `left`: milliseconds this code had left on screen when it was drawn. */
type Shown = { window: number; src: string; left: number }

/**
 * The QR for the shop's current 30-second window. A new one is drawn as each window starts, and the
 * codes are made on the phone from the shop's secret, so this keeps working with no signal.
 */
function useLiveQr(uid: string, secret: string | null) {
  const [shown, setShown] = useState<Shown | null>(null)
  const [offset, setOffset] = useState(0)

  useEffect(() => {
    clockOffset().then(setOffset, () => {})
  }, [])

  useEffect(() => {
    if (!secret) return
    let cancelled = false
    let timer: ReturnType<typeof setTimeout>
    async function draw() {
      const now = Date.now() + offset
      const window = qrWindow(now)
      const [{ default: QRCode }, code] = await Promise.all([import('qrcode'), liveCode(secret!, window)])
      const src = await QRCode.toDataURL(checkinUrl(uid, code), { width: 640, margin: 2, errorCorrectionLevel: 'M' })
      if (cancelled) return
      const left = Math.max(0, (window + 1) * QR_WINDOW_MS - (Date.now() + offset))
      setShown({ window, src, left })
      // Wake up just after the next window starts.
      timer = setTimeout(draw, left + 50)
    }
    draw()
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [uid, secret, offset])

  return shown
}

/** A bar that empties over the 30 seconds the code is on screen, so the vendor can see it is live. */
function Countdown({ shown: { window, left } }: { shown: Shown }) {
  return (
    <div className="qr-countdown" aria-hidden="true">
      <span key={window} style={{ animationDuration: `${left}ms`, width: `${(left / QR_WINDOW_MS) * 100}%` }} />
    </div>
  )
}

/** Full-screen code for the shop counter. Keeps the screen awake while it is open. */
function CounterMode({ name, shown, onClose }: { name: string; shown: Shown; onClose: () => void }) {
  const { t } = useTranslation()

  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null
    const nav = navigator as Navigator & { wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> } }
    nav.wakeLock?.request('screen').then((l) => (lock = l), () => {})
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      lock?.release().catch(() => {})
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  return createPortal(
    <div className="qr-counter" role="dialog" aria-label={t('vendor.qrCounter')}>
      <button className="icon-btn" onClick={onClose} aria-label={t('explore.close')}><Icon name="x" size={24} /></button>
      <h1>{name}</h1>
      <img src={shown.src} alt={t('vendor.qrAlt', { name })} />
      <Countdown shown={shown} />
      <p>{t('vendor.qrCounterHint')}</p>
      <p lang="ar" dir="rtl">امسح الرمز بتطبيق الظفرة لتحصل على ختمك</p>
    </div>,
    document.body,
  )
}

/** The vendor's live check-in QR. Only verified shops get one. */
export default function ShopQr({ uid, name, verified }: { uid: string; name: string; verified: boolean }) {
  const { t } = useTranslation()
  const { code: secret, error, regenerate } = useShopCode(uid, verified)
  const shown = useLiveQr(uid, verified ? secret : null)
  const [busy, setBusy] = useState(false)
  const [counter, setCounter] = useState(false)
  const closeCounter = useCallback(() => setCounter(false), [])

  if (!verified) {
    return (
      <section className="card shop-qr">
        <Icon name="lock" size={28} />
        <h2 className="section-title">{t('vendor.qrTitle')}</h2>
        <p className="muted">{t('vendor.qrLocked')}</p>
      </section>
    )
  }

  async function renew() {
    if (!window.confirm(t('vendor.qrRenewConfirm'))) return
    setBusy(true)
    await regenerate().catch(() => {})
    setBusy(false)
  }

  return (
    <section className="card shop-qr">
      <h2 className="section-title">{t('vendor.qrTitle')}</h2>
      <p className="muted">{t('vendor.qrText')}</p>
      {error ? (
        <div className="alert" role="alert"><Icon name="alert" size={18} /> {t('errors.generic')}</div>
      ) : shown ? (
        <>
          <img src={shown.src} alt={t('vendor.qrAlt', { name })} />
          <Countdown shown={shown} />
        </>
      ) : (
        <div className="skel" style={{ width: 280, height: 280, borderRadius: 16 }} />
      )}
      <div className="actions">
        {shown && (
          <button className="btn" onClick={() => setCounter(true)}>
            <Icon name="qr" size={18} /> {t('vendor.qrCounterOpen')}
          </button>
        )}
        <button className="btn secondary" onClick={renew} disabled={busy || !secret}>
          {busy && <span className="spinner" />} {t('vendor.qrRenew')}
        </button>
      </div>
      <p className="note"><Icon name="lock" size={16} /> {t('vendor.qrLiveNote')}</p>
      {counter && shown && <CounterMode name={name} shown={shown} onClose={closeCounter} />}
    </section>
  )
}
