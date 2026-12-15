import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Stamp } from '../components/Art'
import { EmptyArt, RegionStamp } from '../components/Illustrations'
import { useVendorPlaces } from '../hooks/useVendorPlaces'
import Icon from '../components/Icon'
import PageSkeleton from '../components/PageSkeleton'
import { useAuth } from '../hooks/useAuth'
import { useCheckins } from '../hooks/useCheckins'
import { checkIn, CheckinError, parseCheckin, uaeDay } from '../lib/checkin'
import { EARN, ledger } from '../lib/rewards'
import { spendDay, useRedemptions } from '../hooks/useRedemptions'
import { useRailBonuses } from '../hooks/useRailBonuses'
import EarnRules from '../components/EarnRules'
import RailTicket from '../components/RailTicket'
import '../styles/checkin.css'

type Result =
  | { state: 'working' }
  | { state: 'ok' | 'already'; vendorName: string; vendorId: string }
  | { state: 'error'; reason: string }

const READER_ID = 'qr-reader'

function Scanner() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [camera, setCamera] = useState<'starting' | 'on' | 'off'>('starting')
  const done = useRef(false)
  const stop = useRef<() => Promise<unknown>>(() => Promise.resolve())

  function handle(text: string) {
    if (done.current) return
    const parsed = parseCheckin(text)
    if (!parsed) {
      setError(t('checkin.notOurs'))
      return
    }
    done.current = true
    // Stop the camera before leaving so the browser doesn't complain about a video that vanished mid-play.
    stop.current()
      .catch(() => {})
      .finally(() => navigate(`/checkin?v=${encodeURIComponent(parsed.v)}&c=${encodeURIComponent(parsed.c)}`, { replace: true }))
  }
  const handleRef = useRef(handle)
  useEffect(() => {
    handleRef.current = handle
  })

  useEffect(() => {
    let scanner: import('html5-qrcode').Html5Qrcode | null = null
    let cancelled = false
    import('html5-qrcode').then(({ Html5Qrcode }) => {
      if (cancelled) return
      const s = new Html5Qrcode(READER_ID, { verbose: false })
      scanner = s
      stop.current = () => (s.isScanning ? s.stop() : Promise.resolve())
      scanner
        .start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: (w, h) => { const size = Math.floor(Math.min(w, h) * 0.8); return { width: size, height: size } } },
          (text) => handleRef.current(text),
          () => {},
        )
        .then(() => (cancelled ? scanner?.stop().catch(() => {}) : setCamera('on')))
        .catch(() => setCamera('off'))
    })
    return () => {
      cancelled = true
      if (scanner?.isScanning) scanner.stop().catch(() => {})
    }
  }, [])

  async function fromPhoto(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setError('')
    const { Html5Qrcode } = await import('html5-qrcode')
    const reader = new Html5Qrcode('qr-file', { verbose: false })
    try {
      handle(await reader.scanFile(file, false))
    } catch {
      setError(t('checkin.noCodeInPhoto'))
    }
  }

  return (
    <div className="stack checkin">
      <h1 className="page-title">{t('checkin.scanTitle')}</h1>
      <p className="muted">{t('checkin.scanText')}</p>
      <div className="qr-frame">
        <div id={READER_ID} />
        {camera === 'starting' && <div className="qr-status"><span className="spinner" /> {t('checkin.startingCamera')}</div>}
        {camera === 'off' && (
          <div className="qr-status"><Icon name="alert" size={22} /> {t('checkin.noCamera')}</div>
        )}
      </div>
      <div id="qr-file" hidden />
      {error && <div className="alert" role="alert"><Icon name="alert" size={18} /> {error}</div>}
      <label className="btn secondary block">
        <Icon name="download" size={18} /> {t('checkin.fromPhoto')}
        <input type="file" accept="image/*" hidden onChange={fromPhoto} />
      </label>
      <EarnRules compact />
    </div>
  )
}

function Collect({ uid, name, vendorId, code }: { uid: string; name: string; vendorId: string; code: string }) {
  const { t } = useTranslation()
  const rail = useRailBonuses(uid)
  const { items: used } = useRedemptions(uid)
  const [railOpen, setRailOpen] = useState(false)
  const [result, setResult] = useState<Result>({ state: 'working' })
  const { items } = useCheckins(uid)
  const { places } = useVendorPlaces()
  const area = places.find((p) => p.id === `v-${vendorId}`)?.area
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true
    checkIn(uid, vendorId, code)
      .then((r) => setResult({ state: r.status, vendorName: r.vendorName, vendorId }))
      .catch((err) => setResult({ state: 'error', reason: err instanceof CheckinError ? err.reason : 'generic' }))
  }, [uid, vendorId, code])

  if (result.state === 'working') {
    return (
      <div className="empty checkin">
        <span className="spinner lg" />
        <p>{t('checkin.collecting')}</p>
      </div>
    )
  }

  if (result.state === 'error') {
    return (
      <div className="empty checkin">
        <Icon name="alert" size={32} />
        <p>{t(`checkin.errors.${result.reason}`)}</p>
        <Link to="/checkin" replace className="btn">{t('checkin.scanAgain')}</Link>
      </div>
    )
  }

  const today = uaeDay()
  const sums = ledger({ checkins: items, places, rail: rail.items, spends: used.map((r) => ({ cost: r.cost, day: spendDay(r) })) })
  // The snapshot can lag a moment behind the write, so fall back to a first-visit count until it arrives.
  const earned = sums.byCheckin.get(`${vendorId}_${today}`) ?? { points: EARN.newPlace, parts: ['newPlace' as const] }
  return (
    <div className="checkin-done stack">
      <div className="checkin-stamp">
        {area ? <RegionStamp area={area} earned /> : <Stamp n={new Set(items.map((c) => c.vendorId)).size || 1} earned />}
      </div>
      <h1 className="page-title">{result.state === 'ok' ? t('checkin.success', { name: result.vendorName }) : t('checkin.already', { name: result.vendorName })}</h1>
      {result.state === 'ok' && (
        <>
          <p className="checkin-points">+{earned.points} {t('passport.points')}</p>
          <ul className="checkin-parts">
            {earned.parts.map((p) => <li key={p}>{t(`earn.${p}.title`)} <b>+{EARN[p]}</b></li>)}
          </ul>
        </>
      )}
      <p className="muted">{t('checkin.total', { n: sums.balance })}</p>
      {!rail.loading && !rail.today && (
        <button type="button" className="rail-cta" onClick={() => setRailOpen(true)}>
          <span className="earn-ico"><Icon name="train" size={20} /></span>
          <span className="grow">
            <strong>{t('rail.cta', { n: EARN.rail })}</strong>
            <small className="block-text muted">{t('rail.ctaText')}</small>
          </span>
          <Icon name="chevron" size={18} className="flip" />
        </button>
      )}
      <Link to="/passport" className="btn block"><Icon name="passport" size={18} /> {t('home.openPassport')}</Link>
      <Link to={`/explore?place=v-${vendorId}`} className="btn secondary block"><Icon name="map" size={18} /> {t('checkin.seePlace')}</Link>
      {railOpen && <RailTicket uid={uid} vendorId={vendorId} vendorName={result.vendorName} name={name} onClose={() => setRailOpen(false)} />}
    </div>
  )
}

export default function Checkin() {
  const { t } = useTranslation()
  const { user, profile, loading } = useAuth()
  const [params] = useSearchParams()
  const v = params.get('v')
  const c = params.get('c')

  if (loading) return <PageSkeleton />
  if (!user) {
    const next = `/checkin${v && c ? `?v=${encodeURIComponent(v)}&c=${encodeURIComponent(c)}` : ''}`
    return (
      <div className="empty checkin">
        <EmptyArt kind="scan" className="empty-art" />
        <p>{t('checkin.signInFirst')}</p>
        <Link to={`/login?next=${encodeURIComponent(next)}`} className="btn">{t('auth.signIn')}</Link>
      </div>
    )
  }
  if (!profile) return <PageSkeleton />
  if (profile.role === 'vendor' || profile.role === 'admin') {
    return (
      <div className="empty checkin">
        <EmptyArt kind="scan" className="empty-art" />
        <p>{t('checkin.visitorsOnly')}</p>
        <Link to="/" className="btn secondary">{t('nav.home')}</Link>
      </div>
    )
  }
  if (v && c) return <Collect key={`${v}/${c}`} uid={user.uid} name={profile.display_name || user.email || ''} vendorId={v} code={c} />
  return <Scanner />
}
