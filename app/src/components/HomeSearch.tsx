import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { CATEGORY_ICON, type Place } from '../data/places'
import { normalize } from '../lib/geo'
import { searchIndex } from '../lib/search'
import Icon from './Icon'

const MAX = 4

/**
 * Type on Home and the best matches show right under the box; tap one to open it, or jump to Explore
 * with the same words for filters and the map. Enter does the same as "see all".
 */
export default function HomeSearch({ places }: { places: Place[] }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language === 'ar' ? 'ar' : 'en'
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const index = useMemo(() => searchIndex(places, t), [places, t])
  const needle = normalize(q)
  const matches = useMemo(
    () => (needle ? places.filter((p) => (index.get(p.id) ?? '').includes(needle)) : []),
    [needle, places, index],
  )
  const all = `/explore?q=${encodeURIComponent(q.trim())}`

  function submit(e: FormEvent) {
    e.preventDefault()
    navigate(needle ? all : '/explore')
  }

  return (
    <div className="home-search">
      <form role="search" className="hero-search" onSubmit={submit}>
        <Icon name="search" size={22} />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t('home.searchHint')}
          aria-label={t('home.searchHint')}
          enterKeyHint="search"
          autoComplete="off"
        />
        <button type="submit" className="go" aria-label={t('home.searchGo')}>
          <Icon name="arrow" size={18} className="flip" />
        </button>
      </form>

      {needle && (
        <div className="search-results" aria-live="polite">
          {matches.length ? (
            <ul>
              {matches.slice(0, MAX).map((p) => (
                <li key={p.id}>
                  <Link to={`/explore?place=${p.id}`} className={`search-hit c-${p.category}`}>
                    <span className="hit-ico"><Icon name={CATEGORY_ICON[p.category]} size={18} /></span>
                    <span className="grow">
                      <strong>{p.name[lang]}</strong>
                      <small>{t(`explore.areas.${p.area}`)} · {t(`explore.categories.${p.category}`)}</small>
                    </span>
                    <Icon name="chevron" size={18} className="flip" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">{t('home.searchNone')}</p>
          )}
          <Link to={all} className="search-all">
            {matches.length ? t('home.searchAll', { count: matches.length }) : t('home.searchExplore')}
            <Icon name="arrow" size={16} className="flip" />
          </Link>
        </div>
      )}
    </div>
  )
}
