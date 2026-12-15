import { useTranslation } from 'react-i18next'
import { EARN } from '../lib/rewards'
import Icon from './Icon'

const RULES = [
  { key: 'newPlace', icon: 'store' },
  { key: 'newRegion', icon: 'map' },
  { key: 'returnVisit', icon: 'heart' },
  { key: 'rail', icon: 'train' },
] as const

/** The four ways to earn points, as a glanceable list: what you do on the left, what you get on the right. */
export default function EarnRules({ compact = false }: { compact?: boolean }) {
  const { t } = useTranslation()
  return (
    <section className={`earn${compact ? ' compact' : ''}`} aria-labelledby="earn-title">
      <h2 id="earn-title" className={compact ? 'sr-only' : undefined}>{t('earn.title')}</h2>
      <ul>
        {RULES.map((r) => (
          <li key={r.key}>
            <span className="earn-ico"><Icon name={r.icon} size={18} /></span>
            <span className="grow">
              <strong>{t(`earn.${r.key}.title`)}</strong>
              {!compact && <small className="block-text muted">{t(`earn.${r.key}.text`)}</small>}
            </span>
            <b className="earn-pts">+{EARN[r.key]}</b>
          </li>
        ))}
      </ul>
      <p className="muted earn-foot"><Icon name="sparkles" size={14} /> {t('earn.firstStamp', { n: EARN.newPlace + EARN.newRegion })}</p>
    </section>
  )
}
