import { lazy, Suspense, useCallback, useEffect, useMemo, useState, type CSSProperties } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { PlaceArt } from '../components/Art'
import { EmptyArt } from '../components/Illustrations'
import Icon from '../components/Icon'
import PlaceSheet from '../components/PlaceSheet'
import { AREAS, CATEGORIES, cardPhoto, type AreaId, type CategoryId } from '../data/places'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { useSaved } from '../hooks/useSaved'
import { useVendorPlaces } from '../hooks/useVendorPlaces'
import { fmtDates, fmtKm } from '../lib/format'
import { distanceKm, normalize, type LatLng } from '../lib/geo'
import { searchIndex } from '../lib/search'

// Leaflet is only fetched when the map is first needed.
const loadMap = () => import('../components/PlacesMap')
const PlacesMap = lazy(loadMap)

type Loc = { status: 'idle' | 'loading' | 'denied' } | { status: 'on'; coords: LatLng }

export default function Explore() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language === 'ar' ? 'ar' : 'en'
  const [params, setParams] = useSearchParams()
  // Home search hands its words over with ?q=.
  const [q, setQ] = useState(() => params.get('q') ?? '')
  // Home links in with ?cat= and ?area=; after that the filters live in state so selecting a place can't wipe them.
  const [cat, setCat] = useState<CategoryId | 'all'>(() => {
    const c = params.get('cat')
    return CATEGORIES.some((x) => x.id === c) ? (c as CategoryId) : 'all'
  })
  const [area, setArea] = useState<AreaId | null>(() => {
    const a = params.get('area')
    return AREAS.includes(a as AreaId) ? (a as AreaId) : null
  })
  const [verified, setVerified] = useState(false)
  const [onlySaved, setOnlySaved] = useState(false)
  const [view, setView] = useState<'list' | 'map'>('list')
  const [mapOpened, setMapOpened] = useState(false)
  const [loc, setLoc] = useState<Loc>({ status: 'idle' })
  const desktop = useMediaQuery('(min-width: 1200px)')
  const { saved, toggle } = useSaved()
  const { status: source, places: PLACES } = useVendorPlaces()
  const byId = useMemo(() => new Map(PLACES.map((p) => [p.id, p])), [PLACES])

  useEffect(() => {
    const id = 'requestIdleCallback' in window ? window.requestIdleCallback(() => loadMap()) : setTimeout(loadMap, 1500)
    return () => {
      if ('cancelIdleCallback' in window) window.cancelIdleCallback(id as number)
      else clearTimeout(id)
    }
  }, [])

  const coords = loc.status === 'on' ? loc.coords : null
  const placeId = params.get('place')
  const selected = placeId ? byId.get(placeId) : undefined

  const index = useMemo(() => searchIndex(PLACES, t), [t, PLACES])
  const distances = useMemo(() => (coords ? new Map(PLACES.map((p) => [p.id, distanceKm(coords, [p.lat, p.lng])])) : null), [coords, PLACES])

  const filtered = useMemo(() => {
    const needle = normalize(q)
    const list = PLACES.filter(
      (p) =>
        (cat === 'all' || p.category === cat) &&
        (!area || p.area === area) &&
        (!onlySaved || saved.includes(p.id)) &&
        (!verified || p.tier === 'verified' || p.tier === 'producer') &&
        (!needle || (index.get(p.id) ?? '').includes(needle)),
    )
    return distances ? list.sort((a, b) => (distances.get(a.id) ?? 0) - (distances.get(b.id) ?? 0)) : list
  }, [PLACES, q, cat, area, onlySaved, saved, verified, index, distances])

  const mapPlaces = useMemo(() => (selected && !filtered.includes(selected) ? [...filtered, selected] : filtered), [filtered, selected])
  const fit = useMemo<LatLng[]>(() => {
    const pts = filtered.map((p): LatLng => [p.lat, p.lng])
    return coords ? [coords, ...pts.slice(0, 3)] : pts
  }, [filtered, coords])

  const select = useCallback((id: string) => setParams({ place: id }, { replace: params.has('place') }), [params, setParams])
  const close = useCallback(() => setParams({}, { replace: true }), [setParams])

  function switchView(next: 'list' | 'map') {
    setView(next)
    if (next === 'map') setMapOpened(true)
  }

  function locate() {
    if (loc.status === 'on') return setLoc({ status: 'idle' })
    if (!navigator.geolocation) return setLoc({ status: 'denied' })
    setLoc({ status: 'loading' })
    navigator.geolocation.getCurrentPosition(
      (pos) => setLoc({ status: 'on', coords: [pos.coords.latitude, pos.coords.longitude] }),
      () => setLoc({ status: 'denied' }),
      { timeout: 10000, maximumAge: 300000 },
    )
  }

  function reset() {
    setQ('')
    setCat('all')
    setArea(null)
    setVerified(false)
    setOnlySaved(false)
  }

  return (
    <div className="explore" data-view={view}>
      <div className="explore-top">
        <div className="between">
          <h1 className="page-title">{t('explore.title')}</h1>
          <div className="segmented view-toggle" role="group" aria-label={t('explore.view')}>
            <button aria-pressed={view === 'list'} onClick={() => switchView('list')}>
              <Icon name="list" size={16} /> {t('explore.list')}
            </button>
            <button aria-pressed={view === 'map'} onClick={() => switchView('map')}>
              <Icon name="map" size={16} /> {t('explore.map')}
            </button>
          </div>
        </div>
        <p className="muted">{t('explore.subtitle')}</p>
        <Link to="/getting-here" className="chip trip-chip"><Icon name="train" size={16} /> {t('home.trainCta')}</Link>

        <div className="searchbar">
          <Icon name="search" size={20} />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('explore.search')} aria-label={t('explore.search')} />
        </div>

        <div className="filters" role="group" aria-label={t('explore.filters')}>
          <button className="fchip" aria-pressed={cat === 'all'} onClick={() => setCat('all')}>{t('explore.all')}</button>
          {CATEGORIES.map((c) => (
            <button key={c.id} className="fchip" aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>
              <Icon name={c.icon} size={16} /> {t(`explore.categories.${c.id}`)}
            </button>
          ))}
        </div>

        <div className="toolbar">
          <span className="muted" aria-live="polite">{t('explore.results', { count: filtered.length })}</span>
          <div className="toolbar-actions">
            {area && (
              <button className="fchip sm" aria-pressed="true" onClick={() => setArea(null)} aria-label={t('explore.clearArea')}>
                {t('explore.areaFilter', { name: t(`explore.areas.${area}`) })} <Icon name="x" size={14} />
              </button>
            )}
            <button className="fchip sm" aria-pressed={onlySaved} onClick={() => setOnlySaved((v) => !v)}>
              <Icon name="heart" size={15} /> {t('explore.saved')}{saved.length > 0 && ` (${saved.length})`}
            </button>
            <button className="fchip sm" aria-pressed={verified} onClick={() => setVerified((v) => !v)}>
              <Icon name="shield" size={15} /> {t('explore.verifiedOnly')}
            </button>
            <button className="fchip sm" aria-pressed={loc.status === 'on'} disabled={loc.status === 'loading'} onClick={locate}>
              {loc.status === 'loading' ? <span className="spinner" /> : <Icon name="locate" size={15} />}
              {loc.status === 'loading' ? t('explore.locating') : t('explore.nearMe')}
            </button>
          </div>
        </div>

        {loc.status === 'denied' && (
          <div className="alert" role="alert"><Icon name="alert" size={18} /> {t('explore.locationDenied')}</div>
        )}
      </div>

      <div className="explore-body">
        <div className="list-col">
          {filtered.length ? (
            <ul className="pcards">
              {filtered.map((p, i) => {
                const km = distances?.get(p.id)
                const isSaved = saved.includes(p.id)
                return (
                  <li key={p.id} className="pcard reveal" aria-current={p.id === selected?.id} style={{ '--i': Math.min(i, 6) } as CSSProperties}>
                    <button className="pcard-open" onClick={() => select(p.id)}>
                      <PlaceArt id={p.id} category={p.category} src={p.thumb ?? (p.photo && cardPhoto(p.photo))} />
                      <span className="pcard-body">
                        <strong>{p.name[lang]}</strong>
                        <small>
                          {t(`explore.areas.${p.area}`)} · {t(`explore.categories.${p.category}`)}
                          {km !== undefined && ` · ${t('explore.km', { n: fmtKm(km, lang) })}`}
                        </small>
                        <span className="place-text">{p.text[lang]}</span>
                      </span>
                    </button>
                    {((p.tier && p.tier !== 'registered') || p.date) && (
                      <span className="pcard-badges">
                        {p.tier && p.tier !== 'registered' && (
                          <span className={`badge ${p.tier}`}><Icon name="check" size={13} /> {t(`home.tiers.${p.tier}.name`)}</span>
                        )}
                        {p.date && <span className="badge host"><Icon name="calendar" size={13} /> {fmtDates(p, lang)}</span>}
                      </span>
                    )}
                    <button className="heart" aria-pressed={isSaved} aria-label={isSaved ? t('explore.unsave') : t('explore.save')} onClick={() => toggle(p.id)}>
                      <Icon name="heart" size={20} />
                    </button>
                  </li>
                )
              })}
            </ul>
          ) : (
            <div className="empty">
              <EmptyArt kind="search" className="empty-art" />
              <p>{t('explore.noResults')}</p>
              <button className="btn secondary sm" onClick={reset}>{t('explore.reset')}</button>
            </div>
          )}
          {source === 'sample' && <p className="note"><Icon name="sparkles" size={16} /> {t('explore.sample')}</p>}
        </div>

        <div className="map-wrap" role="region" aria-label={t('explore.mapLabel')}>
          {(desktop || mapOpened) && (
            <Suspense fallback={<div className="skel map-skel" aria-busy="true" />}>
              <PlacesMap places={mapPlaces} selected={selected} fit={fit} me={coords} lang={lang} onSelect={select} />
            </Suspense>
          )}
        </div>

        {selected && (
          <PlaceSheet key={selected.id} place={selected} distance={distances?.get(selected.id)} onClose={close} />
        )}
      </div>
    </div>
  )
}
