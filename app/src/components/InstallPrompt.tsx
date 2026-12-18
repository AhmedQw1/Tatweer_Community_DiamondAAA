import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useInstall } from '../hooks/useInstall'
import Icon from './Icon'
import Logo from './Logo'

export default function InstallPrompt() {
  const { t } = useTranslation()
  const { state, install } = useInstall()
  const [hidden, setHidden] = useState(() => localStorage.getItem('installDismissed') === '1')

  if (hidden || state === 'installed' || state === 'none') return null

  function dismiss() {
    localStorage.setItem('installDismissed', '1')
    setHidden(true)
  }

  return (
    <section className="install reveal" aria-label={t('install.title')}>
      <Logo size={44} />
      <div className="install-text">
        <strong>{t('install.title')}</strong>
        <span>{t('install.text')}</span>
      </div>
      <button className="btn sm" onClick={install}>
        <Icon name="download" size={18} /> {t('install.button')}
      </button>
      <button className="icon-btn" onClick={dismiss} aria-label={t('install.dismiss')}>
        ×
      </button>
    </section>
  )
}
