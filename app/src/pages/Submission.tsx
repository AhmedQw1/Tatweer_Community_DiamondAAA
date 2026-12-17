import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Icon from '../components/Icon'
import Logo from '../components/Logo'
import { useTheme } from '../hooks/useTheme'
import '../styles/submission.css'

const SITE_URL = 'https://tatweer-8ce97.web.app'
const REPO_URL = 'https://github.com/AhmedQw1/Tatweer_Community_DiamondAAA'

/**
 * Hackathon submission page: the demo video, the live app and the source code in one place.
 * Reached only by its direct link (/submission). Nothing in the app links here, and search engines are
 * asked not to index it (meta tag below plus an X-Robots-Tag header in firebase.json).
 */
export default function Submission() {
  const { t, i18n } = useTranslation()
  const { theme, toggle: toggleTheme } = useTheme()
  const isAr = i18n.language === 'ar'

  useEffect(() => {
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex, nofollow'
    document.head.appendChild(meta)
    const title = document.title
    return () => {
      meta.remove()
      document.title = title
    }
  }, [])

  useEffect(() => {
    document.title = t('submission.metaTitle')
  }, [t])

  return (
    <div className="submission">
      <header className="topbar">
        <Link to="/" className="brand">
          <Logo size={36} />
          <strong>{t('appName')}</strong>
        </Link>
        <div className="topbar-actions">
          <button className="icon-btn" onClick={toggleTheme} aria-label={t('common.theme')}>
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={20} />
          </button>
          <button className="chip" onClick={() => i18n.changeLanguage(isAr ? 'en' : 'ar')} aria-label={t('common.switchLang')}>
            <Icon name="globe" size={16} />
            {isAr ? 'English' : 'العربية'}
          </button>
        </div>
      </header>

      <main className="submission-body stack-lg">
        <section className="submission-hero">
          <p className="submission-eyebrow">{t('submission.eyebrow')}</p>
          <h1>{t('submission.title')}</h1>
          <p className="muted">{t('submission.intro')}</p>
        </section>

        <section className="stack" aria-labelledby="sub-video">
          <div className="between">
            <h2 id="sub-video" className="section-title">{t('submission.videoTitle')}</h2>
            <span className="muted small">{t('submission.videoMeta')}</span>
          </div>
          <div className="submission-video">
            <video
              controls
              playsInline
              preload="metadata"
              poster="/media/barza-demo-poster.jpg"
              aria-label={t('submission.videoLabel')}
            >
              <source src="/media/barza-demo.mp4" type="video/mp4" />
              <track kind="captions" src="/media/barza-demo.en.vtt" srcLang="en" label={t('submission.captions')} />
              {t('submission.noVideo')}
            </video>
          </div>
          <a className="link submission-download" href="/media/barza-demo.mp4" download="Barza-demo.mp4">
            <Icon name="download" size={16} /> {t('submission.download')}
          </a>
        </section>

        <section className="stack" aria-labelledby="sub-links">
          <h2 id="sub-links" className="section-title">{t('submission.linksTitle')}</h2>
          <LinkCard
            icon={<Icon name="globe" size={22} />}
            title={t('submission.siteTitle')}
            hint={t('submission.siteHint')}
            url={SITE_URL}
            cta={t('submission.siteCta')}
          />
          <LinkCard
            icon={<GitHubMark />}
            title={t('submission.repoTitle')}
            hint={t('submission.repoHint')}
            url={REPO_URL}
            cta={t('submission.repoCta')}
          />
        </section>
      </main>
    </div>
  )
}

function LinkCard({ icon, title, hint, url, cta }: { icon: React.ReactNode; title: string; hint: string; url: string; cta: string }) {
  const { t } = useTranslation()
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // Clipboard can be blocked (insecure context, permissions); the address is still shown to copy by hand.
    }
  }

  return (
    <div className="card submission-link">
      <div className="submission-link-head">
        <span className="submission-link-icon">{icon}</span>
        <div className="grow">
          <h3>{title}</h3>
          <p className="muted small">{hint}</p>
        </div>
      </div>
      <a className="submission-url" href={url} target="_blank" rel="noopener noreferrer" dir="ltr">
        {url.replace(/^https:\/\//, '')}
      </a>
      <div className="submission-actions">
        <a className="btn sm" href={url} target="_blank" rel="noopener noreferrer">
          {cta} <Icon name="arrow" size={16} className="flip" />
        </a>
        <button type="button" className="btn sm secondary" onClick={copy} aria-live="polite">
          <Icon name={copied ? 'check' : 'share'} size={16} /> {copied ? t('submission.copied') : t('submission.copy')}
        </button>
      </div>
    </div>
  )
}

function GitHubMark() {
  return (
    <svg width={22} height={22} viewBox="0 0 16 16" aria-hidden="true" focusable="false" fill="currentColor">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  )
}
