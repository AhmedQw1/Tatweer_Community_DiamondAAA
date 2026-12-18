import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useInstall } from '../hooks/useInstall'
import { isPhone, promptInstall, setSheetOpen } from '../lib/install'
import Icon from './Icon'
import Logo from './Logo'

const SNOOZE_KEY = 'installSnoozedUntil'
const SNOOZE_DAYS = 3
// Screens where a pop-up would get in the way of a task the visitor came to finish.
const QUIET = ['/checkin', '/auth', '/login']

// On a phone, offer the app once per visit, a second after arriving (the page shows first, then the sheet slides up),, unless the visitor said "Not now" recently.
function shouldAutoOpen(pathname: string) {
  if (!isPhone() || QUIET.some((p) => pathname.startsWith(p))) return false
  if (sessionStorage.getItem('installOffered') === '1') return false
  return Number(localStorage.getItem(SNOOZE_KEY) || 0) < Date.now()
}

export default function InstallSheet() {
  const { t } = useTranslation()
  const { state, sheetOpen, closeSheet } = useInstall()
  const { pathname } = useLocation()
  const sheet = useRef<HTMLDivElement>(null)
  const canOffer = state === 'available' || state === 'ios' || state === 'manual'

  useEffect(() => {
    if (!canOffer || !shouldAutoOpen(pathname)) return
    const timer = setTimeout(() => {
      sessionStorage.setItem('installOffered', '1')
      setSheetOpen(true)
    }, 1000)
    return () => clearTimeout(timer)
  }, [canOffer, pathname])

  useEffect(() => {
    if (!sheetOpen) return
    sheet.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeSheet()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [sheetOpen, closeSheet])

  if (!sheetOpen || !canOffer) return null

  function notNow() {
    localStorage.setItem(SNOOZE_KEY, String(Date.now() + SNOOZE_DAYS * 864e5))
    closeSheet()
  }

  async function install() {
    await promptInstall()
    closeSheet()
  }

  const steps =
    state === 'ios'
      ? [
          { icon: <Icon name="share" size={20} />, text: t('install.ios1') },
          { icon: <span className="install-plus" aria-hidden="true">+</span>, text: t('install.ios2') },
          { icon: <Icon name="check" size={20} />, text: t('install.ios3') },
        ]
      : [
          { icon: <span className="install-dots" aria-hidden="true">⋮</span>, text: t('install.android1') },
          { icon: <Icon name="download" size={20} />, text: t('install.android2') },
        ]

  return (
    <>
      <div className="sheet-backdrop" onClick={closeSheet} />
      <div ref={sheet} className="sheet install-sheet" role="dialog" aria-modal="true" aria-labelledby="install-title" tabIndex={-1}>
        <div className="sheet-head">
          <Logo size={52} />
          <div className="install-text">
            <h2 id="install-title">{t('install.title')}</h2>
            <span>{t('install.text')}</span>
          </div>
          <button className="icon-btn" onClick={closeSheet} aria-label={t('install.close')}>
            <Icon name="x" size={20} />
          </button>
        </div>

        {state === 'available' ? (
          <button className="btn block" onClick={install}>
            <Icon name="download" size={20} /> {t('install.download')}
          </button>
        ) : (
          <ol className="install-steps">
            {steps.map((s, i) => (
              <li key={i}>
                <span className="install-step-icon">{s.icon}</span>
                <span>{s.text}</span>
              </li>
            ))}
          </ol>
        )}

        <button className="btn secondary block" onClick={notNow}>{t('install.dismiss')}</button>
      </div>
    </>
  )
}
