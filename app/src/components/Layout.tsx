import { Suspense, useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../hooks/useAuth'
import { useInstall } from '../hooks/useInstall'
import { useOnline } from '../hooks/useOnline'
import { useTheme } from '../hooks/useTheme'
import Icon, { type IconName } from './Icon'
import InstallSheet from './InstallSheet'
import Logo from './Logo'
import PageSkeleton from './PageSkeleton'

export default function Layout() {
  const { t, i18n } = useTranslation()
  const { user, profile } = useAuth()
  const { theme, toggle: toggleTheme } = useTheme()
  const online = useOnline()
  const { state: installState, install } = useInstall()
  const { pathname } = useLocation()
  const isAr = i18n.language === 'ar'

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  // Each role only sees its own areas: visitors collect stamps, vendors run their shop, admins moderate.
  const role = profile?.role
  // Four tabs at most, so newcomers aren't faced with a wall of choices. Trip planning lives on Home and Explore,
  // and the account sits in the top bar.
  const links: { to: string; icon: IconName; label: string; short?: string; end?: boolean }[] = [
    { to: '/', icon: 'home', label: t('nav.home'), end: true },
    { to: '/explore', icon: 'map', label: t('nav.explore') },
  ]
  if (!user || role === 'visitor' || role === 'host') links.push({ to: '/passport', icon: 'passport', label: t('nav.passport') })
  if (role === 'vendor') links.push({ to: '/vendor', icon: 'store', label: t('nav.myShop') })
  if (role === 'admin') links.push({ to: '/admin', icon: 'shield', label: t('nav.admin') })
  links.push({ to: '/community', icon: 'chat', label: t('nav.community') })
  const initial = (profile?.display_name || user?.email || '').trim().charAt(0).toUpperCase()

  // The phone tab bar has room for short labels only, so a link can give a shorter one for it.
  const items = (size: number, compact = false) =>
    links.map((l) => (
      <NavLink key={l.to} to={l.to} end={l.end} aria-label={compact && l.short ? l.label : undefined}>
        <Icon name={l.icon} size={size} />
        <span>{compact && l.short ? l.short : l.label}</span>
      </NavLink>
    ))

  return (
    <div className="app">
      <a className="skip" href="#main">{t('common.skip')}</a>

      <div className="main">
        <header className="topbar">
          <Link to="/" className="brand">
            <Logo size={36} />
            <strong>{t('appName')}</strong>
          </Link>
          <nav className="topnav" aria-label={t('common.menu')}>{items(18)}</nav>
          <div className="topbar-actions">
            {installState !== 'installed' && installState !== 'none' && (
              <button className="chip install-btn" onClick={install} aria-label={t('install.title')}>
                <Icon name="download" size={16} />
                <span>{t('install.button')}</span>
              </button>
            )}
            <button className="icon-btn theme-btn" onClick={toggleTheme} aria-label={t('common.theme')}>
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={20} />
            </button>
            <button className="chip" onClick={() => i18n.changeLanguage(isAr ? 'en' : 'ar')} aria-label={t('common.switchLang')}>
              <Icon name="globe" size={16} />
              {isAr ? 'English' : 'العربية'}
            </button>
            <NavLink to="/login" className="account-btn" aria-label={user ? t('nav.account') : t('auth.signIn')}>
              {user && initial ? <span className="avatar sm">{initial}</span> : <><Icon name="user" size={18} /><span>{t('auth.signIn')}</span></>}
            </NavLink>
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

      <InstallSheet />

      <nav className="tabbar" aria-label={t('common.menu')}>{items(22, true)}</nav>
    </div>
  )
}
