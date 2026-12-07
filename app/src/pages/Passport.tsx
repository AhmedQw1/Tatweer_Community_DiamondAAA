import { useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { Landscape, Stamp } from '../components/Art'
import Icon, { type IconName } from '../components/Icon'
import { AREAS } from '../data/places'
import '../styles/passport.css'

// Preview data: the real values will come from the points ledger once check-in is connected.
const LEVELS = [
  { key: 'wanderer', from: 0 },
  { key: 'explorer', from: 100 },
  { key: 'ambassador', from: 300 },
] as const
const REWARDS: { key: 'coffee' | 'craft' | 'stay'; icon: IconName; cost: number }[] = [
  { key: 'coffee', icon: 'coffee', cost: 100 },
  { key: 'craft', icon: 'crafts', cost: 200 },
  { key: 'stay', icon: 'tent', cost: 500 },
]
const SAMPLE = { points: 240, stamps: 3 }

const stagger = (i: number) => ({ '--i': i }) as CSSProperties

export default function Passport() {
  const { t } = useTranslation()
  const [demo, setDemo] = useState(false)
  const points = demo ? SAMPLE.points : 0
  const stamps = demo ? SAMPLE.stamps : 0

  const levelIdx = LEVELS.reduce((acc, l, i) => (points >= l.from ? i : acc), 0)
  const level = LEVELS[levelIdx]
  const next = LEVELS[levelIdx + 1]
  const pct = next ? ((points - level.from) / (next.from - level.from)) * 100 : 100

  return (
    <div className="pp">
      <header className="pp-top">
        <h1 className="page-title">{t('passport.title')}</h1>
        <p className="muted">{t('passport.subtitle')}</p>
      </header>

      <section className="pp-card reveal" aria-label={t('passport.level')}>
        <Landscape />
        <div className="pp-card-body">
          <div className="between">
            <span className="eyebrow"><Icon name="star" size={14} /> {t('passport.level')}</span>
            <span className="eyebrow">{t('passport.preview')}</span>
          </div>
          <h2>{t(`passport.levels.${level.key}`)}</h2>
          <div className="pp-points">
            <b>{points}</b> <span>{t('passport.points')}</span>
          </div>
          <div className="pp-progress">
            <div className="meter" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}>
              <span style={{ width: `${pct}%` }} />
            </div>
            <small>
              {next ? t('passport.toNext', { n: next.from - points, level: t(`passport.levels.${next.key}`) }) : t('passport.maxLevel')}
            </small>
          </div>
        </div>
      </section>

      <div className="note pp-note">
        <Icon name="sparkles" size={16} /> <span>{t('passport.previewNote')}</span>
      </div>
      <button className="btn secondary pp-demo" aria-pressed={demo} onClick={() => setDemo((d) => !d)}>
        <Icon name={demo ? 'x' : 'sparkles'} size={18} /> {demo ? t('passport.demoOff') : t('passport.demoOn')}
      </button>

      <section>
        <div className="sec-head">
          <h2>{t('passport.stampsTitle')}</h2>
          <span className="muted">{t('passport.stampsHint', { n: stamps })}</span>
        </div>
        <ul className="stamps">
          {AREAS.map((a, i) => (
            <li key={a} className="stamp-cell reveal" style={stagger(i)}>
              <Stamp key={`${a}-${stamps > i}`} n={i + 1} earned={i < stamps} />
              <span>{t(`explore.areas.${a}`)}</span>
              <small className={i < stamps ? 'got' : 'muted'}>{i < stamps ? t('passport.collected') : t('passport.locked')}</small>
            </li>
          ))}
        </ul>
      </section>

      <button className="btn block pp-scan" disabled>
        <Icon name="qr" size={20} /> {t('explore.checkIn')}
      </button>

      <section>
        <div className="sec-head"><h2>{t('passport.rewardsTitle')}</h2></div>
        <ul className="rewards">
          {REWARDS.map((r, i) => {
            const ready = points >= r.cost
            return (
              <li key={r.key} className={`reward reveal${ready ? ' ready' : ''}`} style={stagger(i)}>
                <span className="reward-ico"><Icon name={r.icon} size={24} /></span>
                <div className="grow">
                  <strong>{t(`passport.rewards.${r.key}.title`)}</strong>
                  <small className="block-text muted">{t(`passport.rewards.${r.key}.text`)}</small>
                  <div className="meter slim" aria-hidden="true"><span style={{ width: `${Math.min(100, (points / r.cost) * 100)}%` }} /></div>
                </div>
                <span className={`badge ${ready ? 'verified' : ''}`}>
                  <Icon name={ready ? 'check' : 'lock'} size={13} />
                  {ready ? t('passport.ready') : t('passport.pts', { n: r.cost })}
                </span>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
