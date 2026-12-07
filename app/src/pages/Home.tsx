import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../hooks/useAuth'
import Icon, { type IconName } from '../components/Icon'
import InstallPrompt from '../components/InstallPrompt'

const ACTIONS: { key: string; icon: IconName; to?: string }[] = [
  { key: 'explore', icon: 'pin', to: '/explore' },
  { key: 'scan', icon: 'qr' },
  { key: 'rewards', icon: 'gift' },
  { key: 'sell', icon: 'store', to: '/vendor' },
]
const STEPS: { key: string; icon: IconName }[] = [
  { key: 'discover', icon: 'pin' },
  { key: 'checkin', icon: 'qr' },
  { key: 'reward', icon: 'gift' },
]
const TIERS = ['registered', 'verified', 'producer'] as const

const stagger = (i: number) => ({ '--i': i }) as CSSProperties

export default function Home() {
  const { t } = useTranslation()
  const { user, profile, loading } = useAuth()
  const firstName = profile?.display_name?.trim().split(/\s+/)[0]
  const cta =
    profile?.role === 'vendor' ? { to: '/vendor', label: t('home.openDashboard') }
    : profile?.role === 'admin' ? { to: '/admin', label: t('home.reviewRequests') }
    : { to: '/login', label: t('home.myAccount') }

  return (
    <div className="stack-lg">
      <section className="hero reveal">
        <div className="sun" />
        <div className="hero-body">
          <span className="eyebrow"><Icon name="sparkles" size={14} /> {t('home.eyebrow')}</span>
          <h1>{firstName ? t('home.welcomeBack', { name: firstName }) : t('home.heroTitle')}</h1>
          <p>{t('home.heroText')}</p>
          <div className="hero-cta">
            {!loading && (user ? (
              <Link to={cta.to} className="btn light">{cta.label} <Icon name="arrow" size={18} className="flip" /></Link>
            ) : (
              <>
                <Link to="/login" className="btn light">{t('home.join')}</Link>
                <Link to="/explore" className="btn glass">{t('home.browse')}</Link>
              </>
            ))}
          </div>
        </div>
        <svg className="dunes" viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 62C70 22 140 34 210 58S340 86 400 46V120H0Z" fill="#d9b068" />
          <path d="M0 84C80 50 160 66 240 86S350 104 400 76V120H0Z" fill="#e9c27a" />
          <path d="M0 106C90 82 170 96 260 108S360 116 400 100V120H0Z" fill="#f6e3b4" />
        </svg>
      </section>

      <InstallPrompt />

      <section>
        <h2 className="section-title">{t('home.quick')}</h2>
        <div className="tiles">
          {ACTIONS.map((a, i) => {
            const body = (
              <>
                <span className="tile-ico"><Icon name={a.icon} size={24} /></span>
                <strong>{t(`home.actions.${a.key}.title`)}</strong>
                <small>{t(`home.actions.${a.key}.text`)}</small>
                {!a.to && <span className="soon">{t('common.soon')}</span>}
              </>
            )
            return a.to ? (
              <Link key={a.key} to={a.to} className="tile reveal" style={stagger(i)}>{body}</Link>
            ) : (
              <div key={a.key} className="tile disabled reveal" style={stagger(i)} aria-disabled="true">{body}</div>
            )
          })}
        </div>
      </section>

      <section>
        <h2 className="section-title">{t('home.howTitle')}</h2>
        <ol className="steps">
          {STEPS.map((s, i) => (
            <li key={s.key} className="step card reveal" style={stagger(i)}>
              <span className="step-no">{i + 1}</span>
              <div>
                <strong>{t(`home.steps.${s.key}.title`)}</strong>
                <p className="muted">{t(`home.steps.${s.key}.text`)}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <h2 className="section-title">{t('home.trustTitle')}</h2>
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
    </div>
  )
}
