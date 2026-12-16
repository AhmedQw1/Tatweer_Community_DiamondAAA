import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { EmptyArt } from '../components/Illustrations'
import Landscape3D from '../components/Landscape3D'
import Icon from '../components/Icon'
import PageSkeleton from '../components/PageSkeleton'
import Composer from '../components/community/Composer'
import ConfirmEmail from '../components/ConfirmEmail'
import PostCard from '../components/community/PostCard'
import { useAuth } from '../hooks/useAuth'
import { usePosts } from '../hooks/useCommunity'
import { useVendorPlaces } from '../hooks/useVendorPlaces'
import { POST_TYPES, TYPE_ICON, type PostType } from '../lib/community'
import '../styles/community.css'

type Filter = 'all' | 'official' | PostType

export default function Community() {
  const { t } = useTranslation()
  const { user, profile, loading: authLoading, emailVerified } = useAuth()
  const isAdmin = profile?.role === 'admin'
  const { posts, loading, failed } = usePosts(isAdmin)
  const { places } = useVendorPlaces()
  const [filter, setFilter] = useState<Filter>('all')
  const [editingId, setEditingId] = useState<string | null>(null)

  const shown = useMemo(
    () => posts.filter((p) => filter === 'all' || (filter === 'official' ? p.official : p.type === filter)),
    [posts, filter],
  )
  const filters: Filter[] = ['all', 'official', ...POST_TYPES]

  return (
    <div className="stack community">
      <header className="majlis-hero scene-hero">
        <Landscape3D variant="majlis" near={false} framed />
        <div className="majlis-hero-body">
          <h1 className="page-title">{t('community.title')}</h1>
          <p>{t('community.subtitle')}</p>
        </div>
      </header>

      {authLoading ? null : user && profile && !emailVerified ? (
        <ConfirmEmail reason="post" />
      ) : user && profile ? (
        <Composer profile={profile} uid={user.uid} places={places} />
      ) : (
        <div className="card join-card">
          <Icon name="chat" size={22} />
          <p className="grow">{t('community.signInToPost')}</p>
          <Link to="/login" className="btn sm">{t('auth.signIn')}</Link>
        </div>
      )}

      <div className="filters" role="group" aria-label={t('community.filterLabel')}>
        {filters.map((f) => (
          <button key={f} type="button" className="fchip sm" aria-pressed={filter === f} onClick={() => setFilter(f)}>
            {f === 'official' && <Icon name="megaphone" size={15} />}
            {f !== 'all' && f !== 'official' && <Icon name={TYPE_ICON[f]} size={15} />}
            {f === 'all' ? t('explore.all') : f === 'official' ? t('community.notices') : t(`community.typesPlural.${f}`)}
          </button>
        ))}
      </div>

      {loading ? (
        <PageSkeleton />
      ) : failed ? (
        <div className="alert" role="alert"><Icon name="alert" size={18} /> {t('community.loadError')}</div>
      ) : shown.length === 0 ? (
        <div className="empty">
          <EmptyArt kind={posts.length ? 'search' : 'majlis'} className="empty-art" />
          <p>{posts.length ? t('community.noMatch') : t('community.emptyTitle')}</p>
          <span className="muted">{t('community.emptyText')}</span>
        </div>
      ) : (
        <div className="post-list">
          {shown.map((p, i) =>
            editingId === p.id && user && profile ? (
              <div key={p.id} className="card post">
                <Composer profile={profile} uid={user.uid} places={places} editing={p} onDone={() => setEditingId(null)} />
              </div>
            ) : (
              <PostCard
                key={p.id}
                post={p}
                uid={user?.uid}
                isAdmin={isAdmin}
                canReport={!!user && !!profile}
                onEdit={() => setEditingId(p.id)}
                style={{ '--i': Math.min(i, 6) } as React.CSSProperties}
              />
            ),
          )}
        </div>
      )}
    </div>
  )
}
