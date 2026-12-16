import { useMemo, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Landscape3D from '../components/Landscape3D'
import { CategoryArt, EmptyArt, LevelArt, RegionStamp } from '../components/Illustrations'
import Icon from '../components/Icon'
import PageSkeleton from '../components/PageSkeleton'
import { AREAS, type CategoryId } from '../data/places'
import { useAuth } from '../hooks/useAuth'
import { useCheckins } from '../hooks/useCheckins'
import { spendDay, useRedemptions } from '../hooks/useRedemptions'
import { useRailBonuses } from '../hooks/useRailBonuses'
import RewardTicket from '../components/RewardTicket'
import EarnRules from '../components/EarnRules'
import { useVendorPlaces } from '../hooks/useVendorPlaces'
import { stampAreas } from '../lib/passport'
import { dateOfDay, LEVELS, ledger, levelFor, nextReward, REWARD_COST, type RewardKey } from '../lib/rewards'
import '../styles/passport.css'

const REWARDS: { key: RewardKey; art: CategoryId; cost: number }[] = [
  { key: 'coffee', art: 'food', cost: REWARD_COST.coffee },
  { key: 'craft', art: 'crafts', cost: REWARD_COST.craft },
  { key: 'dates', art: 'nature', cost: REWARD_COST.dates },
  { key: 'stay', art: 'stay', cost: REWARD_COST.stay },
]

const stagger = (i: number) => ({ '--i': i }) as CSSProperties

function Gate({ text, to, cta }: { text: string; to: string; cta: string }) {
  return (
    <div className="darb-gate">
      <Landscape3D variant="card" near={false} framed />
      <div className="empty">
        <p>{text}</p>
        <Link to={to} className="btn">{cta}</Link>
      </div>
    </div>
  )
}

// Points that run out within this many days get a warning on the Darb.
const WARN_DAYS = 45

export default function Passport() {
  const { t, i18n } = useTranslation()
  const { user, profile, loading } = useAuth()
  const { items, loading: checkinsLoading } = useCheckins(user?.uid)
  const { places } = useVendorPlaces()
  const { items: used, loading: usedLoading } = useRedemptions(user?.uid)
  const { items: rail, loading: railLoading } = useRailBonuses(user?.uid)
  const [showing, setShowing] = useState<(typeof REWARDS)[number] | null>(null)

  const visited = useMemo(() => {
    const byVendor = new Map<string, { name: string; count: number; last: number }>()
    for (const c of items) {
      const v = byVendor.get(c.vendorId)
      if (v) v.count += 1
      else byVendor.set(c.vendorId, { name: c.vendorName, count: 1, last: c.day })
    }
    return [...byVendor.entries()].map(([id, v]) => ({ id, ...v }))
  }, [items])
  const areas = useMemo(() => stampAreas(items, places), [items, places])
  const sums = useMemo(
    () => ledger({ checkins: items, places, rail, spends: used.map((r) => ({ cost: r.cost, day: spendDay(r) })) }),
    [items, places, rail, used],
  )

  if (loading || (user && (!profile || checkinsLoading || usedLoading || railLoading))) return <PageSkeleton />
  if (!user) return <Gate text={t('passport.signInText')} to="/login?next=%2Fpassport" cta={t('auth.signIn')} />
  if (profile?.role === 'vendor') return <Gate text={t('passport.notForVendors')} to="/vendor" cta={t('home.openDashboard')} />
  if (profile?.role === 'admin') return <Gate text={t('passport.notForAdmins')} to="/admin" cta={t('home.reviewRequests')} />

  // Levels follow every point ever earned; rewards spend from what is left, oldest points first.
  const { lifetime: points, balance, expiring } = sums
  const { idx: levelIdx, level, next, pct } = levelFor(points)
  const goal = nextReward(balance)
  const locale = i18n.language === 'ar' ? 'ar-AE' : 'en-GB'
  const fmtDay = (day: number) => dateOfDay(day).toLocaleDateString(locale, { day: 'numeric', month: 'long', timeZone: 'Asia/Dubai' })
  const warn = expiring && expiring.daysLeft <= WARN_DAYS

  return (
    <div className="pp">
      <header className="pp-top">
        <h1 className="page-title">{t('passport.title')}</h1>
        <p className="muted">{t('passport.subtitle')}</p>
      </header>

      <section className="pp-card reveal" aria-label={t('passport.level')}>
        <Landscape3D variant="card" near={false} framed />
        <div className="pp-card-body">
          <div className="between">
            <span className="eyebrow"><Icon name="star" size={14} /> {t('passport.level')}</span>
            <span className="eyebrow">{t('passport.placesCount', { count: visited.length })}</span>
          </div>
          <div className="pp-level">
            <h2>{t(`passport.levels.${level.key}`)}</h2>
            <span className="pp-level-art"><LevelArt level={level.key} /></span>
          </div>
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

      <ol className="pp-ladder" aria-label={t('passport.level')}>
        {LEVELS.map((l, i) => (
          <li key={l.key} className={i < levelIdx ? 'done' : i === levelIdx ? 'now' : 'later'} aria-current={i === levelIdx ? 'step' : undefined}>
            <span className="pp-ladder-art"><LevelArt level={l.key} /></span>
            <strong>{t(`passport.levels.${l.key}`)}</strong>
            <small className="muted">{t('passport.pts', { n: l.from })}</small>
          </li>
        ))}
      </ol>

      <Link to="/checkin" className="btn block pp-scan">
        <Icon name="qr" size={20} /> {t('checkin.scanCta')}
      </Link>

      <EarnRules />

      <section>
        <div className="sec-head">
          <h2>{t('passport.stampsTitle')}</h2>
          <span className="muted">{t('passport.stampsHint', { n: areas.size })}</span>
        </div>
        <ul className="stamps">
          {AREAS.map((a, i) => {
            const got = areas.has(a)
            return (
              <li key={a} className="stamp-cell reveal" style={stagger(i)}>
                <span className={got ? 'coin' : 'coin off'}><RegionStamp area={a} earned={got} /></span>
                <span>{t(`explore.areas.${a}`)}</span>
                <small className={got ? 'got' : 'muted'}>{got ? t('passport.collected') : t('passport.locked')}</small>
              </li>
            )
          })}
        </ul>
      </section>

      <section>
        <div className="sec-head"><h2>{t('passport.visitedTitle')}</h2></div>
        {visited.length === 0 ? (
          <div className="empty"><EmptyArt kind="footprints" className="empty-art" /><p>{t('passport.noVisits')}</p></div>
        ) : (
          <ul className="rewards">
            {visited.map((v) => (
              <li key={v.id} className="reward ready">
                <span className="reward-ico"><Icon name="check" size={22} /></span>
                <div className="grow">
                  <strong>{v.name}</strong>
                  <small className="block-text muted">{t('passport.visits', { count: v.count })}</small>
                </div>
                <Link className="badge verified" to={`/explore?place=v-${v.id}`}><Icon name="map" size={13} /> {t('explore.map')}</Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <div className="sec-head">
          <h2>{t('passport.rewardsTitle')}</h2>
          <span className="muted">{t('passport.redeem.balance', { n: balance })}</span>
        </div>
        {goal && (
          <p className="pp-goal"><Icon name="gift" size={16} /> <span>{t('passport.goal', { n: goal.need, reward: t(`passport.rewards.${goal.key}.title`) })}</span></p>
        )}
        {expiring && (
          <p className={`pp-expiry${warn ? ' warn' : ''}`} role={warn ? 'status' : undefined}>
            <Icon name={warn ? 'alert' : 'clock'} size={16} />
            <span>{t(warn ? 'passport.expiry.warn' : 'passport.expiry.info', { n: expiring.points, date: fmtDay(expiring.lastDay) })}</span>
          </p>
        )}
        <p className="note"><Icon name="sparkles" size={16} /> <span>{t('passport.redeem.how')}</span></p>
        <ul className="rewards">
          {REWARDS.map((r, i) => {
            const ready = balance >= r.cost
            return (
              <li key={r.key} className={`reward reveal${ready ? ' ready' : ''}`} style={stagger(i)}>
                <span className="reward-ico"><CategoryArt id={r.art} /></span>
                <div className="grow">
                  <strong>{t(`passport.rewards.${r.key}.title`)}</strong>
                  <small className="block-text muted">{t(`passport.rewards.${r.key}.text`)}</small>
                  <div className="meter slim" aria-hidden="true"><span style={{ width: `${Math.min(100, (balance / r.cost) * 100)}%` }} /></div>
                </div>
                {ready ? (
                  <button type="button" className="btn sm" onClick={() => setShowing(r)}>
                    <Icon name="gift" size={15} /> {t('passport.redeem.use')}
                  </button>
                ) : (
                  <span className="badge">
                    <Icon name="lock" size={13} /> {t('passport.pts', { n: r.cost })}
                  </span>
                )}
              </li>
            )
          })}
        </ul>
      </section>

      {showing && user && (
        <RewardTicket
          uid={user.uid}
          name={profile?.display_name || user.email || ''}
          reward={showing.key}
          art={showing.art}
          onClose={() => setShowing(null)}
        />
      )}
    </div>
  )
}
