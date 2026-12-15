import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { type Place } from '../data/places'
import { CategoryArt } from './Illustrations'
import { useSaved } from '../hooks/useSaved'
import { fmtDates, fmtKm } from '../lib/format'
import Icon from './Icon'

interface Props {
  place: Place
  distance?: number
  onClose: () => void
}

/** The place's photo: a public place's licensed photo, or a vendor's own, which loads only now. */
function SheetPhoto({ place, lang }: { place: Place; lang: 'en' | 'ar' }) {
  const { t } = useTranslation()
  const vendorId = place.id.startsWith('v-') ? place.id.slice(2) : null
  const [full, setFull] = useState<{ id: string; src: string } | null>(null)

  useEffect(() => {
    if (!vendorId || !place.thumb) return
    let cancelled = false
    import('../lib/vendors').then(({ loadVendorPhoto }) =>
      loadVendorPhoto(vendorId).then((src) => !cancelled && src && setFull({ id: vendorId, src })),
    )
    return () => {
      cancelled = true
    }
  }, [vendorId, place.thumb])

  if (place.photo) {
    const p = place.photo
    return (
      <figure className="sheet-photo">
        <img src={p.src} alt={p.caption?.[lang] ?? place.name[lang]} />
        <figcaption>
          {p.caption && <>{p.caption[lang]} · </>}
          <a href={p.source} target="_blank" rel="noopener noreferrer">{t('explore.photoCredit', { author: p.author, license: p.license })}</a>
        </figcaption>
      </figure>
    )
  }
  if (!place.thumb) return null
  const src = full?.id === vendorId ? full.src : place.thumb
  return (
    <figure className="sheet-photo">
      <img src={src} alt={t('explore.photoOf', { name: place.name[lang] })} />
      <figcaption>{t('explore.photoByVendor')}</figcaption>
    </figure>
  )
}

export default function PlaceSheet({ place, distance, onClose }: Props) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language === 'ar' ? 'ar' : 'en'
  const sheetRef = useRef<HTMLElement>(null)
  const dragStart = useRef<number | null>(null)
  const [copied, setCopied] = useState(false)
  const { saved, toggle } = useSaved()
  const isSaved = saved.includes(place.id)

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

  // Swipe down on the grab handle to dismiss; the transform is written straight to the element to avoid re-rendering per frame.
  function dragDelta(e: PointerEvent) {
    return dragStart.current === null ? 0 : Math.max(0, e.clientY - dragStart.current)
  }
  function onDragStart(e: PointerEvent) {
    dragStart.current = e.clientY
    e.currentTarget.setPointerCapture(e.pointerId)
    if (sheetRef.current) sheetRef.current.style.animation = 'none'
  }
  function onDragMove(e: PointerEvent) {
    if (sheetRef.current && dragStart.current !== null) sheetRef.current.style.transform = `translateY(${dragDelta(e)}px)`
  }
  function onDragEnd(e: PointerEvent) {
    const dy = dragDelta(e)
    dragStart.current = null
    if (dy > 80) return onClose()
    if (sheetRef.current) {
      sheetRef.current.style.transition = 'transform 0.2s'
      sheetRef.current.style.transform = ''
    }
  }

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
        <div
          className="sheet-grab"
          aria-hidden="true"
          onPointerDown={onDragStart}
          onPointerMove={onDragMove}
          onPointerUp={onDragEnd}
          onPointerCancel={onDragEnd}
        />
        <div className="sheet-head">
          <span className={`cat-ico c-${place.category}`}><CategoryArt id={place.category} /></span>
          <div className="grow">
            <h2 id="place-title">{place.name[lang]}</h2>
            <span className="muted">
              {t(`explore.areas.${place.area}`)} · {t(`explore.categories.${place.category}`)}
              {distance !== undefined && ` · ${t('explore.km', { n: fmtKm(distance, lang) })}`}
            </span>
          </div>
          <button className="heart flat" aria-pressed={isSaved} aria-label={isSaved ? t('explore.unsave') : t('explore.save')} onClick={() => toggle(place.id)}>
            <Icon name="heart" size={20} />
          </button>
          <button className="icon-btn" onClick={onClose} aria-label={t('explore.close')}>
            <Icon name="x" size={20} />
          </button>
        </div>

        <SheetPhoto place={place} lang={lang} />

        {(place.tier || place.date) && (
          <div className="sheet-meta">
            {place.tier && (
              <span className={`badge ${place.tier}`}>
                {place.tier !== 'registered' && <Icon name="check" size={14} />}
                {t(`home.tiers.${place.tier}.name`)}
              </span>
            )}
            {place.date && (
              <span className="badge host"><Icon name="calendar" size={14} /> {fmtDates(place, lang)}</span>
            )}
          </div>
        )}

        <p>{place.text[lang]}</p>
        {place.source && (
          <p className="sheet-source muted">
            <a href={place.source} target="_blank" rel="noopener noreferrer">{t('explore.source', { site: new URL(place.source).hostname.replace(/^www\./, '') })}</a>
          </p>
        )}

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
        {place.whatsapp && (
          <a
            className="btn secondary block"
            href={`https://wa.me/${place.whatsapp.replace(/[^0-9]/g, '')}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Icon name="phone" size={18} /> {t('explore.whatsapp')}
          </a>
        )}
        {place.id.startsWith('v-') && (
          <Link className="btn secondary block" to="/checkin">
            <Icon name="qr" size={18} /> {t('explore.checkIn')}
          </Link>
        )}
      </aside>
    </>
  )
}
