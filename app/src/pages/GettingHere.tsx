import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Landscape3D from '../components/Landscape3D'
import Icon, { type IconName } from '../components/Icon'
import { CHECKED_ON, DESTINATIONS, FESTIVAL, ORIGINS, SOURCES, STATIONS, BUS, type DestId, type OriginId, type StationId } from '../data/travel'
import { EARN, REWARD_COST } from '../lib/rewards'
import { nearestOrigin, plan, type Journey, type Mode, type Option, type Step, type TripKind } from '../lib/trip'
import '../styles/travel.css'

const MODE_ICON: Record<Mode, IconName> = { train: 'train', drive: 'car', bus: 'bus', taxi: 'taxi' }
const KINDS: TripKind[] = ['day', 'stay', 'oneway']

const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function RailLine({ lang, date }: { lang: 'en' | 'ar'; date: string }) {
  const { t } = useTranslation()
  const stops: StationId[] = ['dubai', 'abu-dhabi', 'madinat-zayed', 'liwa']
  const soon: StationId[] = ['mirfa', 'dhannah', 'sila']
  return (
    <div className="rail-line" aria-label={t('travel.lineLabel')}>
      <ol>
        {stops.map((s) => (
          <li key={s} className={s === 'liwa' || s === 'madinat-zayed' ? 'dhafra' : ''}>
            <span className="rail-dot" />
            <span>{STATIONS[s].name[lang].replace(/ \(.*\)/, '')}</span>
          </li>
        ))}
      </ol>
      <p className="rail-soon">
        <Icon name="clock" size={14} />{' '}
        {soon.every((s) => date >= STATIONS[s].opens)
          ? t('travel.soonMaybeOpen', { names: soon.map((s) => STATIONS[s].name[lang]).join(lang === 'ar' ? '، ' : ', ') })
          : t('travel.soon', { names: soon.map((s) => STATIONS[s].name[lang]).join(lang === 'ar' ? '، ' : ', ') })}
      </p>
    </div>
  )
}

export default function GettingHere() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language === 'ar' ? 'ar' : 'en'
  const [origin, setOrigin] = useState<OriginId>('dubai')
  const [dest, setDest] = useState<DestId>('liwa')
  const [date, setDate] = useState(today)
  const [people, setPeople] = useState(1)
  const [car, setCar] = useState(false)
  const [kind, setKind] = useState<TripKind>('oneway')
  const [geo, setGeo] = useState<'idle' | 'busy' | 'found' | 'denied' | 'none'>('idle')

  const result = useMemo(() => plan({ origin, dest, date, people, car, kind }), [origin, dest, date, people, car, kind])

  const ways = kind === 'oneway' ? 1 : 2
  // Headline price: one person, one way. Group and return totals come second, so nobody mistakes them for one ticket.
  const perTrip = (o: Option) => o.cost / people / ways
  const taxiCost = result.options.find((o) => o.mode === 'taxi')?.cost ?? 0
  const st = (id: StationId) => STATIONS[id].name[lang]
  const aed = (n: number) => t('travel.aed', { n: Math.round(n).toLocaleString(lang === 'ar' ? 'ar-AE' : 'en-AE') })
  const dur = (min: number) => {
    const h = Math.floor(min / 60)
    const m = Math.round(min % 60)
    return h ? (m ? t('travel.durHM', { h, m }) : t('travel.durH', { h })) : t('travel.durM', { m })
  }
  // 12-hour clock: 6:14 AM, or 6:14 ص in Arabic.
  const clock = (hhmm: string) => {
    if (!hhmm) return ''
    const [h, m] = hhmm.split(':').map(Number)
    const h12 = h % 12 || 12
    const pm = h % 24 >= 12
    return `${h12}:${String(m).padStart(2, '0')} ${lang === 'ar' ? (pm ? 'م' : 'ص') : pm ? 'PM' : 'AM'}`
  }
  const longDate = (d: string) =>
    new Date(`${d}T12:00:00`).toLocaleDateString(lang === 'ar' ? 'ar-AE' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' })

  function locate() {
    if (!('geolocation' in navigator)) return setGeo('none')
    setGeo('busy')
    // The position is only used here, on the device, to pick the nearest starting point. It is never saved or sent.
    navigator.geolocation.getCurrentPosition(
      (p) => { setOrigin(nearestOrigin([p.coords.latitude, p.coords.longitude])); setGeo('found') },
      () => setGeo('denied'),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 },
    )
  }

  function stepText(s: Step) {
    switch (s.t) {
      case 'access': return t(`travel.step.access.${s.how}`, { station: st(s.station), time: dur(s.min) })
      case 'train': return t('travel.step.train', { from: st(s.from), to: st(s.to), time: dur(s.min), fare: aed(s.fare) })
      case 'lastMile': return t(`travel.step.lastMile.${s.dest === 'moreeb' ? 'moreeb' : 'town'}`, { time: dur(s.min), fare: aed(s.aed) })
      case 'drive': return t('travel.step.drive', { km: s.km, time: dur(s.min) })
      case 'bus': return t('travel.step.bus', { line: s.line, from: t(`travel.busStop.${s.from}`), to: t(`travel.busStop.${s.to}`), time: dur(s.min), fare: aed(s.aed) })
      case 'taxi': return t('travel.step.taxi', { km: s.km, time: dur(s.min) })
    }
  }

  // Plain render helpers (not components), so React doesn't remount them on every change.
  function optionCard(o: Option) {
    const recommended = o.tags.includes('recommended')
    return (
      <article key={o.mode} className={`trip-opt card${recommended ? ' best' : ''}${o.blocked || o.needsCar ? ' off' : ''}`}>
        <header>
          <span className={`trip-ico m-${o.mode}`}><Icon name={MODE_ICON[o.mode]} size={22} /></span>
          <div className="grow">
            <h3>{t(`travel.mode.${o.mode}`)}</h3>
            <div className="trip-tags">
              {o.tags.map((tag) => <span key={tag} className={`badge t-${tag}`}>{t(`travel.tag.${tag}`)}</span>)}
              {!o.blocked && !o.sure && <span className="badge t-est">{t('travel.tag.estimate')}</span>}
              {o.needsCar && <span className="badge">{t('travel.tag.needsCar')}</span>}
            </div>
          </div>
          {!o.blocked && (
            <div className="trip-nums">
              <strong>{t('travel.fromPrice', { fare: aed(perTrip(o)) })}</strong>
              <small>{t('travel.perPersonOneWay')}</small>
              <small>{t('travel.timeOneway', { time: dur(o.min) })}</small>
            </div>
          )}
        </header>

        {o.blocked ? (
          <p className="muted">
            {o.blocked.reason === 'notOpen'
              ? t('travel.blocked.notOpen', { station: st(result.dest.station) })
              : t('travel.blocked.local')}
          </p>
        ) : (
          <>
            {recommended && o.why && <p className="trip-why">{t(`travel.why.${o.why}`, { n: people })}</p>}
            {o.mode === 'train' && kind === 'day' && !result.dayTrip && (
              <p className="alert info"><Icon name="alert" size={18} /><span>{t('travel.stayNight')}</span></p>
            )}
            <ol className="trip-steps">
              {o.steps.map((s, i) => <li key={i}>{stepText(s)}</li>)}
            </ol>
            {o.mode === 'train' && (
              <ul className="trip-value">
                {taxiCost > 0 && taxiCost / o.cost >= 2 && <li><Icon name="tag" size={16} /> {t('travel.value.vsTaxi', { n: Math.floor(taxiCost / o.cost) })}</li>}
                <li><Icon name="gift" size={16} /> {t('travel.value.points', { n: EARN.rail, coffee: EARN.rail >= REWARD_COST.coffee ? t('travel.value.coffee') : '' })}</li>
              </ul>
            )}
            <p className="trip-cost-note muted">
              {(people > 1 || kind !== 'oneway') && <b>{t(kind === 'oneway' ? 'travel.groupOneway' : 'travel.groupReturn', { count: people, total: aed(o.cost) })} </b>}
              {o.mode === 'train' && ` ${t('travel.costFor.trainFrom')}`}
              {o.mode === 'drive' && ` ${t('travel.costFor.fuel')}`}
              {o.mode === 'taxi' && ` ${t('travel.costFor.taxi')}`}
            </p>
            {o.mode === 'train' && (
              <a className="btn sm" href="https://www.etihadrail.ae/" target="_blank" rel="noopener noreferrer">
                {t('travel.book')} <Icon name="arrow" size={16} className="flip" />
              </a>
            )}
          </>
        )}
      </article>
    )
  }

  function journeyRow(j: Journey, key: number) {
    const late = (hhmm: string) => hhmm !== '' && hhmm < '04:00'
    return (
      <li key={key}>
        {j.legs.map((l, i) => (
          <span key={i} className="leg">
            <b>{clock(l.dep)}</b> {st(l.from)} <Icon name="arrow" size={14} className="flip" /> <b>{clock(l.arr)}</b> {st(l.to)}
            {late(l.dep) && <small className="muted"> ({t('travel.nextDay')})</small>}
          </span>
        ))}
      </li>
    )
  }

  const trainOpt = result.options.find((o) => o.mode === 'train' && !o.blocked)
  const fromDubai = result.origin.access?.station === 'dubai'

  return (
    <div className="trip stack-lg">
      <section className="trip-hero scene-hero">
        <Landscape3D variant="rail" near={false} framed />
        <div className="sadu-band" aria-hidden="true" />
        <div className="trip-hero-body">
          <span className="eyebrow"><Icon name="train" size={14} /> {t('travel.eyebrow')}</span>
          <h1>{t('travel.title')}</h1>
          <p>{t('travel.intro')}</p>
          <RailLine lang={lang} date={date} />
        </div>
      </section>

      <section className="card form trip-form" aria-labelledby="trip-form-title">
        <h2 id="trip-form-title" className="section-title">{t('travel.formTitle')}</h2>

        <div className="field">
          <label htmlFor="trip-origin">{t('travel.from')}</label>
          <div className="trip-origin">
            <select id="trip-origin" value={origin} onChange={(e) => { setOrigin(e.target.value as OriginId); setGeo('idle') }}>
              {ORIGINS.map((o) => <option key={o.id} value={o.id}>{o.name[lang]}</option>)}
            </select>
            <button type="button" className="btn secondary sm" onClick={locate} disabled={geo === 'busy'}>
              {geo === 'busy' ? <span className="spinner" /> : <Icon name="locate" size={18} />} {t('travel.useLocation')}
            </button>
          </div>
          {geo === 'found' && <p className="note"><Icon name="check" size={14} /> {t('travel.geo.found', { place: result.origin.name[lang] })}</p>}
          {geo === 'denied' && <p className="note"><Icon name="alert" size={14} /> {t('travel.geo.denied')}</p>}
          {geo === 'none' && <p className="note"><Icon name="alert" size={14} /> {t('travel.geo.none')}</p>}
          {geo === 'idle' && <p className="note"><Icon name="lock" size={14} /> {t('travel.geo.privacy')}</p>}
        </div>

        <fieldset className="chips">
          <legend>{t('travel.to')}</legend>
          {DESTINATIONS.map((d) => (
            <label key={d.id} className="chip-radio">
              <input type="radio" name="trip-dest" value={d.id} checked={dest === d.id} onChange={() => setDest(d.id)} />
              <span>{d.name[lang]}</span>
            </label>
          ))}
        </fieldset>

        <div className="two">
          <div className="field">
            <label htmlFor="trip-date">{t('travel.date')}</label>
            <input id="trip-date" type="date" value={date} min={today()} onChange={(e) => e.target.value && setDate(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="trip-people">{t('travel.people')}</label>
            <div className="trip-count">
              <button type="button" className="icon-btn" onClick={() => setPeople((n) => Math.max(1, n - 1))} aria-label={t('travel.fewer')}>−</button>
              <output id="trip-people" aria-live="polite">{people}</output>
              <button type="button" className="icon-btn" onClick={() => setPeople((n) => Math.min(12, n + 1))} aria-label={t('travel.more')}>+</button>
            </div>
          </div>
        </div>

        <div className="field">
          <span>{t('travel.trip')}</span>
          <div className="segmented" role="group" aria-label={t('travel.trip')}>
            {KINDS.map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>{t(`travel.kind.${k}`)}</button>)}
          </div>
        </div>

        <div className="field">
          <span>{t('travel.car')}</span>
          <div className="segmented" role="group" aria-label={t('travel.car')}>
            <button type="button" aria-pressed={!car} onClick={() => setCar(false)}>{t('travel.noCar')}</button>
            <button type="button" aria-pressed={car} onClick={() => setCar(true)}>{t('travel.haveCar')}</button>
          </div>
        </div>
      </section>

      <section className={`trip-season s-${result.season}`} role="note">
        <Icon name={result.season === 'hot' ? 'alert' : 'sun'} size={20} />
        <div>
          <strong>{t(`travel.season.${result.season}.title`)}</strong>
          <p>{t(`travel.season.${result.season}.text`)}</p>
        </div>
      </section>

      {result.festival && (
        <section className="trip-season s-festival" role="note">
          <Icon name="sparkles" size={20} />
          <div>
            <strong>{t('travel.festival.title')}</strong>
            <p>{t('travel.festival.text', { from: longDate(FESTIVAL.from), to: longDate(FESTIVAL.to) })}</p>
          </div>
        </section>
      )}

      <section className="stack" aria-labelledby="trip-results">
        <h2 id="trip-results" className="section-title">
          {t('travel.resultsTitle', { from: result.origin.name[lang], to: result.dest.name[lang] })}
        </h2>
        {result.dest.note && <p className="note"><Icon name="bulb" size={14} /> {result.dest.note[lang]}</p>}
        {result.options.map(optionCard)}
      </section>

      {trainOpt && (
        <section className="card stack" aria-labelledby="trip-times">
          <h2 id="trip-times" className="section-title">{t('travel.timesTitle', { date: longDate(date) })}</h2>
          <p className="muted">{t(result.railPeriod === 'festival' ? 'travel.period.festival' : 'travel.period.regular')}</p>

          {kind === 'day' && (
            result.dayTrip ? (
              <p className={`alert ${result.dayTrip.hours >= 3 ? 'ok' : 'info'}`}>
                <Icon name={result.dayTrip.hours >= 3 ? 'check' : 'alert'} size={18} />
                <span>
                  {t('travel.dayTrip.fits', { hours: result.dayTrip.hours, dep: clock(result.dayTrip.out.legs[result.dayTrip.out.legs.length - 1].dep), back: clock(result.dayTrip.back.legs[0].dep) })}
                  {result.dayTrip.hours < 3 && ` ${t('travel.dayTrip.short')}`}
                </span>
              </p>
            ) : (
              <p className="alert info"><Icon name="alert" size={18} /><span>{t(fromDubai ? 'travel.dayTrip.noneDubai' : 'travel.dayTrip.none')}</span></p>
            )
          )}

          <div className="trip-times">
            <div>
              <h3>{t('travel.going')}</h3>
              {result.outbound.length ? <ul>{result.outbound.map(journeyRow)}</ul> : <p className="muted">{t('travel.noTrains')}</p>}
            </div>
            {kind !== 'oneway' && (
              <div>
                <h3>{t('travel.coming')}</h3>
                {result.inbound.length ? <ul>{result.inbound.map(journeyRow)}</ul> : (
                  <p className="muted">{t(fromDubai ? 'travel.noReturnDubai' : 'travel.noTrains')}</p>
                )}
              </div>
            )}
          </div>
          {result.feederTimesUnknown && <p className="note"><Icon name="alert" size={14} /> {t('travel.feederUnknown', { station: st(result.origin.access!.station) })}</p>}
          <p className="note"><Icon name="clock" size={14} /> {t('travel.timesNote')}</p>
        </section>
      )}

      <section className="card stack" aria-labelledby="trip-tips">
        <h2 id="trip-tips" className="section-title">{t('travel.tipsTitle')}</h2>
        <ul className="trip-tips">
          {(['book', 'early', 'fares', 'taxi', 'bus', 'fuel', 'heat'] as const).map((k) => (
            <li key={k}>{t(`travel.tips.${k}`, { x60: BUS.x60.departs.map(clock).join(lang === 'ar' ? '، ' : ', ') })}</li>
          ))}
        </ul>
        <Link to="/explore?area=liwa" className="btn secondary">{t('travel.explore')} <Icon name="arrow" size={18} className="flip" /></Link>
      </section>

      <details className="card trip-sources">
        <summary>{t('travel.sourcesTitle')}</summary>
        <p className="muted">{t('travel.sourcesText', { date: longDate(CHECKED_ON) })}</p>
        <ul>
          {SOURCES.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.label}</a></li>)}
        </ul>
      </details>
    </div>
  )
}
