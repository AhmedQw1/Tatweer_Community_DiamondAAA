import { Suspense, useEffect } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../hooks/useAuth'
import { useOnline } from '../hooks/useOnline'
import { useTheme } from '../hooks/useTheme'
import Icon, { type IconName } from './Icon'
import Logo from './Logo'
import PageSkeleton from './PageSkeleton'

export default function Layout() {
  const { t, i18n } = useTranslation()
  const { user, profile } = useAuth()
  const { theme, toggle: toggleTheme } = useTheme()
  const online = useOnline()
  const { pathname } = useLocation()
  const isAr = i18n.language === 'ar'

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  const links: { to: string; icon: IconName; label: string; end?: boolean }[] = [
    { to: '/', icon: 'home', label: t('nav.home'), end: true },
    { to: '/explore', icon: 'map', label: t('nav.explore') },
  ]
  if (!user || profile?.role === 'vendor') links.push({ to: '/vendor', icon: 'store', label: t('nav.vendor') })
  if (profile?.role === 'admin') links.push({ to: '/admin', icon: 'shield', label: t('nav.admin') })
  links.push({ to: '/login', icon: 'user', label: t('nav.account') })

  return (
    <div className="app">
      <a className="skip" href="#main">{t('common.skip')}</a>

      <nav className="nav" aria-label={t('common.menu')}>
        <div className="brand">
          <Logo size={40} />
          <strong>{t('appName')}</strong>
        </div>
        {links.map((l) => (
          <NavLink key={l.to} to={l.to} end={l.end}>
            <span className="ico"><Icon name={l.icon} size={22} /></span>
            <span>{l.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="main">
        <header className="appbar">
          <div className="brand">
            <Logo size={34} />
            <strong>{t('appName')}</strong>
          </div>
          <div className="appbar-actions">
            <button className="icon-btn" onClick={toggleTheme} aria-label={t('common.theme')}>
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={20} />
            </button>
            <button className="chip" onClick={() => i18n.changeLanguage(isAr ? 'en' : 'ar')} aria-label={t('common.switchLang')}>
              <Icon name="globe" size={16} />
              {isAr ? 'English' : 'العربية'}
            </button>
          </div>
        </header>

        {!online && (
          <div className="offline" role="status">
            <Icon name="wifiOff" size={16} /> {t('common.offline')}
          </div>
        )}

        <main id="main" className="content">
          <div className="page" key={pathname}>
            <Suspense fallback={<PageSkeleton />}>
              <Outlet />
            </Suspense>
          </div>
        </main>
      </div>
    </div>
  )
}
