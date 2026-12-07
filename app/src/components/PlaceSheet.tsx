import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CATEGORY_ICON, type Place } from '../data/places'
import { fmtDate, fmtKm } from '../lib/format'
import Icon from './Icon'

interface Props {
  place: Place
  distance?: number
  onClose: () => void
}

export default function PlaceSheet({ place, distance, onClose }: Props) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language === 'ar' ? 'ar' : 'en'
  const sheetRef = useRef<HTMLElement>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    // The sheet slides in from below the screen, so scrolling to it would jump the page behind it.
    sheetRef.current?.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  async function share() {
    const url = `${location.origin}/explore?place=${place.id}`
    try {
      if (navigator.share) await navigator.share({ title: place.name[lang], text: place.text[lang], url })
      else {
        await navigator.clipboard.writeText(url)
        setCopied(true)
      }
    } catch {
      // The user dismissed the share dialog or the browser blocked clipboard access.
    }
  }

  return (
    <>
      <div className="sheet-backdrop" onClick={onClose} />
      <aside ref={sheetRef} tabIndex={-1} className="sheet" role="dialog" aria-labelledby="place-title">
        <div className="sheet-grab" aria-hidden="true" />
        <div className="sheet-head">
          <span className={`cat-ico c-${place.category}`}><Icon name={CATEGORY_ICON[place.category]} size={22} /></span>
          <div className="grow">
            <h2 id="place-title">{place.name[lang]}</h2>
            <span className="muted">
              {t(`explore.areas.${place.area}`)} · {t(`explore.categories.${place.category}`)}
              {distance !== undefined && ` · ${t('explore.km', { n: fmtKm(distance, lang) })}`}
            </span>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label={t('explore.close')}>
            <Icon name="x" size={20} />
          </button>
        </div>

        {(place.tier || place.date) && (
          <div className="sheet-meta">
            {place.tier && (
              <span className={`badge ${place.tier}`}>
                {place.tier !== 'registered' && <Icon name="check" size={14} />}
                {t(`home.tiers.${place.tier}.name`)}
              </span>
            )}
            {place.date && (
              <span className="badge host"><Icon name="calendar" size={14} /> {fmtDate(place.date, lang)}</span>
            )}
          </div>
        )}

        <p>{place.text[lang]}</p>

        <div className="sheet-actions">
          <a
            className="btn"
            href={`https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Icon name="navigate" size={18} className="flip" /> {t('explore.directions')}
          </a>
          <button className="btn secondary" onClick={share}>
            <Icon name={copied ? 'check' : 'share'} size={18} /> {copied ? t('explore.copied') : t('explore.share')}
          </button>
        </div>
        <button className="btn secondary block" disabled>
          <Icon name="qr" size={18} /> {t('explore.checkIn')}
        </button>
      </aside>
    </>
  )
}
