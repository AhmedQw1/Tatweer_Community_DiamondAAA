import { lazy, Suspense, useMemo, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { PlaceArt } from '../components/Art'
import Landscape3D from '../components/Landscape3D'
import { CategoryArt } from '../components/Illustrations'
import Icon, { type IconName } from '../components/Icon'
import HomeSearch from '../components/HomeSearch'
import InstallPrompt from '../components/InstallPrompt'
import StampRow from '../components/StampRow'
import { AREAS, CATEGORIES, PLACES, cardPhoto, isCurrent, uaeToday, type Place } from '../data/places'
import { useAuth } from '../hooks/useAuth'
import { useVendorPlaces } from '../hooks/useVendorPlaces'
import { fmtDates, fmtDay, fmtMonth } from '../lib/format'
import '../styles/home.css'

const HomeStamps = lazy(() => import('../components/HomeStamps'))
const NO_STAMPS: ReadonlySet<string> = new Set()

const STEPS: { key: string; icon: IconName }[] = [
  { key: 'discover', icon: 'pin' },
  { key: 'checkin', icon: 'qr' },
  { key: 'reward', icon: 'gift' },
]
const TIERS = ['registered', 'verified', 'producer'] as const

// Events come from the built-in list, which already leaves out ones that have ended.
// One that has started shows today's date, so the list reads as "on now" rather than a date in the past.
const TODAY = uaeToday()
const UPCOMING = PLACES.filter((p) => p.date && isCurrent(p, TODAY))
  .map((p) => ({ p, shown: (p.date ?? '') < TODAY ? TODAY : (p.date ?? '') }))
  .sort((a, b) => a.shown.localeCompare(b.shown) || (a.p.endDate ?? a.p.date ?? '').localeCompare(b.p.endDate ?? b.p.date ?? ''))
  .slice(0, 3)

const rank = (p: Place) => (p.tier === 'producer' ? 0 : p.tier === 'verified' ? 1 : 2)

// Featured places come from the same live list as Explore: verified vendors first, then real public places with a photo,
// spread across areas so the rail isn't six places in Liwa.
function featured(places: Place[]) {
  const perArea: Record<string, number> = {}
  return places
    .filter((p) => p.category !== 'events' && (p.tier === 'producer' || p.tier === 'verified' || p.photo))
    .sort((a, b) => rank(a) - rank(b))
    .map((p) => ({ p, turn: (perArea[`${rank(p)}-${p.area}`] = (perArea[`${rank(p)}-${p.area}`] ?? -1) + 1) }))
    .sort((a, b) => rank(a.p) - rank(b.p) || a.turn - b.turn)
    .slice(0, 6)
    .map(({ p }) => p)
}

const stagger = (i: number) => ({ '--i': i }) as CSSProperties

function SectionHead({ title, to, more }: { title: string; to?: string; more?: string }) {
  return (
    <div className="sec-head">
      <h2>{title}</h2>
      {to && more && (
        <Link to={to}>{more} <Icon name="arrow" size={16} className="flip" /></Link>
      )}
    </div>
  )
}

export default function Home() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language === 'ar' ? 'ar' : 'en'
  const { user, profile, loading } = useAuth()
  const { status: source, places } = useVendorPlaces()
  const top = useMemo(() => featured(places), [places])
  const areaCount = useMemo(() => AREAS.map((id) => ({ id, count: places.filter((p) => p.area === id).length })), [places])
  const role = profile?.role
  const isVisitor = !user || role === 'visitor' || role === 'host'
  const firstName = profile?.display_name?.trim().split(/\s+/)[0]
  const cta =
    profile?.role === 'vendor' ? { to: '/vendor', label: t('home.openDashboard') }
    : profile?.role === 'admin' ? { to: '/admin', label: t('home.reviewRequests') }
    : { to: '/login', label: t('home.myAccount') }

  return (
    <div className="home">
      <section className="hero reveal">
        <Landscape3D />
        <div className="hero-body">
          <span className="eyebrow"><Icon name="sparkles" size={14} /> {t('home.eyebrow')}</span>
          <h1>{firstName ? t('home.welcomeBack', { name: firstName }) : t('home.heroTitle')}</h1>
          <p>{t('home.heroText')}</p>
          <div className="hero-cta">
            {!loading && (
              <Link to={user ? cta.to : '/login'} className="btn light">
                {user ? cta.label : t('home.join')} <Icon name="arrow" size={18} className="flip" />
              </Link>
            )}
          </div>
          <HomeSearch places={places} />
        </div>
      </section>

      <InstallPrompt />

      <section>
        <Link to="/getting-here" className="train-card reveal">
          <span className="tile-ico"><Icon name="train" size={26} /></span>
          <span className="grow">
            <strong>{t('home.trainTitle')}</strong>
            <small>{t('home.trainText')}</small>
          </span>
          <span className="btn sm">{t('home.trainCta')} <Icon name="arrow" size={16} className="flip" /></span>
        </Link>
      </section>

      <section>
        <SectionHead title={t('home.categoriesTitle')} />
        <div className="cats">
          {CATEGORIES.map((c, i) => (
            <Link key={c.id} to={`/explore?cat=${c.id}`} className="cat reveal" style={stagger(i)}>
              <span className={`cat-tile c-${c.id}`}><CategoryArt id={c.id} /></span>
              <span>{t(`explore.categories.${c.id}`)}</span>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <SectionHead title={t('home.featuredTitle')} to="/explore" more={t('home.viewAll')} />
        <div className="rail">
          {top.map((p) => (
            <Link key={p.id} to={`/explore?place=${p.id}`} className="fcard">
              <PlaceArt id={p.id} category={p.category} src={p.thumb ?? (p.photo && cardPhoto(p.photo))} />
              <span className="fcard-body">
                <strong>{p.name[lang]}</strong>
                <small>{t(`explore.areas.${p.area}`)} · {t(`explore.categories.${p.category}`)}</small>
              </span>
              {p.tier && p.tier !== 'registered' && (
                <span className={`badge ${p.tier} fcard-badge`}><Icon name="check" size={13} /> {t(`home.tiers.${p.tier}.name`)}</span>
              )}
            </Link>
          ))}
        </div>
        {source === 'sample' && <p className="note"><Icon name="sparkles" size={16} /> {t('explore.sample')}</p>}
      </section>

      {isVisitor && <section>
        <div className="pass-card">
          <div className="sadu-band" aria-hidden="true" />
          <div className="pass-body">
            <div className="pass-copy">
              <span className="eyebrow"><Icon name="passport" size={14} /> {t('passport.title')}</span>
              <h2>{t('home.passportTitle')}</h2>
              <p>{t('home.passportText')}</p>
              <Link to="/passport" className="btn light">{t('home.openPassport')} <Icon name="arrow" size={18} className="flip" /></Link>
            </div>
            {user ? (
              <Suspense fallback={<StampRow earned={NO_STAMPS} label={t('home.stampsCount', { n: 0 })} />}>
                <HomeStamps uid={user.uid} places={places} />
              </Suspense>
            ) : (
              <StampRow earned={NO_STAMPS} label={t('home.stampsCount', { n: 0 })} />
            )}
          </div>
        </div>
      </section>}

      {UPCOMING.length > 0 && (
        <section>
          <SectionHead title={t('home.eventsTitle')} to="/explore?cat=events" more={t('home.viewAll')} />
          <div className="events">
            {UPCOMING.map(({ p, shown }, i) => (
              <Link key={p.id} to={`/explore?place=${p.id}`} className="event reveal" style={stagger(i)}>
                <span className="date-block">
                  <b>{fmtDay(shown, lang)}</b>
                  <small>{fmtMonth(shown, lang)}</small>
                </span>
                <span className="grow">
                  <strong>{p.name[lang]}</strong>
                  <small className="block-text muted">{t(`explore.areas.${p.area}`)}{p.endDate && <> · {fmtDates(p, lang)}</>}</small>
                </span>
                <Icon name="chevron" size={20} className="flip" />
              </Link>
            ))}
          </div>
        </section>
      )}

      <section>
        <SectionHead title={t('home.regionsTitle')} />
        <div className="regions">
          {areaCount.map(({ id, count }) => (
            <Link key={id} to={`/explore?area=${id}`} className="region">
              {t(`explore.areas.${id}`)} <b>{count}</b>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <SectionHead title={t('home.howTitle')} />
        <ol className="steps">
          {STEPS.map((s, i) => (
            <li key={s.key} className="step reveal" style={stagger(i)}>
              <span className="step-no"><b>{i + 1}</b></span>
              <div>
                <strong>{t(`home.steps.${s.key}.title`)}</strong>
                <p className="muted">{t(`home.steps.${s.key}.text`)}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <SectionHead title={t('home.trustTitle')} />
        <p className="muted">{t('home.trustText')}</p>
        <div className="tier-list">
          {TIERS.map((tier, i) => (
            <div key={tier} className="card reveal" style={stagger(i)}>
              <span className={`badge ${tier}`}>
                {tier !== 'registered' && <Icon name="check" size={14} />}
                {t(`home.tiers.${tier}.name`)}
              </span>
              <p className="muted">{t(`home.tiers.${tier}.text`)}</p>
            </div>
          ))}
        </div>
      </section>

      {!user && <section className="vendor-cta">
        <div className="sadu-band" aria-hidden="true" />
        <div className="vendor-cta-body">
          <span className="tile-ico"><Icon name="store" size={26} /></span>
          <div>
            <h2>{t('home.vendorTitle')}</h2>
            <p className="muted">{t('home.vendorText')}</p>
          </div>
          <Link to="/vendor" className="btn">{t('home.vendorCta')} <Icon name="arrow" size={18} className="flip" /></Link>
        </div>
      </section>}

      <footer className="site-footer">
        <div className="sadu-band thin" aria-hidden="true" />
        <p>{t('home.footer')}</p>
      </footer>
    </div>
  )
}
