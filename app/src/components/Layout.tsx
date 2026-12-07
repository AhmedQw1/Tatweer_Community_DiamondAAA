import { NavLink, Outlet } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../hooks/useAuth'

export default function Layout() {
  const { t, i18n } = useTranslation()
  const { user, profile } = useAuth()
  const toggle = () => i18n.changeLanguage(i18n.language === 'ar' ? 'en' : 'ar')

  return (
    <div className="shell">
      <header className="topbar">
        <strong>{t('appName')}</strong>
        <button className="chip" onClick={toggle}>{i18n.language === 'ar' ? 'English' : 'العربية'}</button>
      </header>
      <main className="content"><Outlet /></main>
      <nav className="bottomnav">
        <NavLink to="/" end>{t('nav.home')}</NavLink>
        {(!user || profile?.role === 'vendor') && <NavLink to="/vendor">{t('nav.vendor')}</NavLink>}
        {profile?.role === 'admin' && <NavLink to="/admin">{t('nav.admin')}</NavLink>}
        <NavLink to="/login">{t('nav.account')}</NavLink>
      </nav>
    </div>
  )
}