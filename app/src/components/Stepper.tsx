import { useTranslation } from 'react-i18next'
import Icon from './Icon'

export default function Stepper({ current }: { current: 1 | 2 | 3 }) {
  const { t } = useTranslation()
  const labels = [t('vendor.steps.account'), t('vendor.steps.profile'), t('vendor.steps.verify')]
  return (
    <ol className="stepper" aria-label={t('vendor.step', { n: current })}>
      {labels.map((label, i) => {
        const n = i + 1
        const state = n < current ? 'done' : n === current ? 'current' : ''
        return (
          <li key={label} className={state} aria-current={n === current ? 'step' : undefined}>
            <span className="dot">{n < current ? <Icon name="check" size={16} /> : n}</span>
            {label}
          </li>
        )
      })}
    </ol>
  )
}
