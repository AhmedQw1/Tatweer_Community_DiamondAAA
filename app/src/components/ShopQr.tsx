import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { useShopCode } from '../hooks/useShopQr'
import { checkinUrl } from '../lib/checkin'
import Icon from './Icon'
import '../styles/checkin.css'

/** The vendor's check-in QR: shown on screen, downloadable and printable. Only verified shops get one. */
export default function ShopQr({ uid, name, verified }: { uid: string; name: string; verified: boolean }) {
  const { t } = useTranslation()
  const { code, error, regenerate } = useShopCode(uid, verified)
  const [img, setImg] = useState<{ code: string; src: string } | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!code) return
    let cancelled = false
    import('qrcode').then(({ default: QRCode }) =>
      QRCode.toDataURL(checkinUrl(uid, code), { width: 640, margin: 2, errorCorrectionLevel: 'M' }).then((src) => {
        if (!cancelled) setImg({ code, src })
      }),
    )
    return () => {
      cancelled = true
    }
  }, [uid, code])

  if (!verified) {
    return (
      <section className="card shop-qr">
        <Icon name="lock" size={28} />
        <h2 className="section-title">{t('vendor.qrTitle')}</h2>
        <p className="muted">{t('vendor.qrLocked')}</p>
      </section>
    )
  }

  const src = img && img.code === code ? img.src : null

  function print() {
    document.body.classList.add('printing-qr')
    const done = () => {
      document.body.classList.remove('printing-qr')
      window.removeEventListener('afterprint', done)
    }
    window.addEventListener('afterprint', done)
    window.print()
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
      ) : src ? (
        <img src={src} alt={t('vendor.qrAlt', { name })} />
      ) : (
        <div className="skel" style={{ width: 280, height: 280, borderRadius: 16 }} />
      )}
      <div className="actions">
        {src && (
          <a className="btn" href={src} download={`${name.replace(/[^\p{L}\p{N}]+/gu, '-')}-checkin-qr.png`}>
            <Icon name="download" size={18} /> {t('vendor.qrDownload')}
          </a>
        )}
        {src && (
          <button className="btn secondary" onClick={print}>
            <Icon name="share" size={18} /> {t('vendor.qrPrint')}
          </button>
        )}
        <button className="btn secondary" onClick={renew} disabled={busy || !code}>
          {busy && <span className="spinner" />} {t('vendor.qrRenew')}
        </button>
      </div>
      {src &&
        createPortal(
          <div className="print-sheet">
            <h1>{name}</h1>
            <img src={src} alt="" />
            <p>{t('vendor.qrPrintHint')}</p>
          </div>,
          document.body,
        )}
    </section>
  )
}
