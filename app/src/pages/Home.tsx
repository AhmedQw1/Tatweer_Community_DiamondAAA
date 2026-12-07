import { useTranslation } from 'react-i18next'
import { useAuth } from '../hooks/useAuth'

export default function Home() {
  const { t } = useTranslation()
  const { profile } = useAuth()
  return (
    <>
      <h1>{t('tagline')}</h1>
      {profile && (
        <p>{t('home.signedInAs')}: {profile.display_name ?? ''} ({t(`roles.${profile.role}`)})</p>
      )}
    </>
  )
}