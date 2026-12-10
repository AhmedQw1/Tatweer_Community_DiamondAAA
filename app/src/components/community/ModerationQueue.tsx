import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { EmptyArt } from '../Illustrations'
import Icon from '../Icon'
import { friendlyError } from '../../lib/account'
import { loadPost, resolveReports, timeAgo, type Post, type Report } from '../../lib/community'
import { useReports } from '../../hooks/useCommunity'
import { RoleBadge } from './PostCard'
import '../../styles/community.css'

type Group = { postId: string; reports: Report[] }

function ReportedPost({ group, adminId }: { group: Group; adminId: string }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language === 'ar' ? 'ar' : 'en'
  // undefined while loading, null if the post was already deleted.
  const [post, setPost] = useState<Post | null | undefined>(undefined)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let live = true
    loadPost(group.postId).then((p) => live && setPost(p)).catch(() => live && setPost(null))
    return () => {
      live = false
    }
  }, [group.postId])

  const reasons = useMemo(() => {
    const counts = new Map<string, number>()
    group.reports.forEach((r) => counts.set(r.reason, (counts.get(r.reason) ?? 0) + 1))
    return [...counts]
  }, [group.reports])

  async function act(action: 'keep' | 'hide' | 'delete') {
    setBusy(true)
    setError('')
    try {
      await resolveReports(group.postId, group.reports.map((r) => r.id), adminId, action, !!post)
    } catch (err) {
      setError(friendlyError(err, t))
      setBusy(false)
    }
  }

  return (
    <article className="card review reveal">
      <header className="between">
        <span className="badge rejected"><Icon name="flag" size={13} /> {t('community.reportCount', { count: group.reports.length })}</span>
        <span className="chips">
          {reasons.map(([r, n]) => <span key={r} className="badge">{t(`community.reasons.${r}`)}{n > 1 ? ` ×${n}` : ''}</span>)}
        </span>
      </header>

      {post === undefined ? (
        <div className="skel" style={{ height: 60 }} />
      ) : post === null ? (
        <p className="muted">{t('community.postGone')}</p>
      ) : (
        <div className="ref">
          <div className="post-author">
            <strong>{post.authorName ?? t('community.someone')}</strong>
            <RoleBadge role={post.authorRole} />
            <span className="muted small">{timeAgo(post.createdAt, lang)}</span>
            {post.hidden && <span className="badge rejected">{t('community.hiddenLabel')}</span>}
          </div>
          <p className="post-body" dir="auto">{post.body}</p>
        </div>
      )}

      {error && <div className="alert" role="alert"><Icon name="alert" size={18} /> {error}</div>}

      <div className="decisions">
        {post && !post.hidden && <button className="btn warn" disabled={busy} onClick={() => act('hide')}>{t('community.hide')}</button>}
        {post && <button className="btn danger" disabled={busy} onClick={() => act('delete')}>{t('community.delete')}</button>}
        <button className="btn secondary" disabled={busy || post === undefined} onClick={() => act('keep')}>
          {post ? t('community.keep') : t('community.dismiss')}
        </button>
      </div>
    </article>
  )
}

/** Reported posts, for the admin page. */
export default function ModerationQueue({ adminId }: { adminId: string }) {
  const { t } = useTranslation()
  const { reports, loading } = useReports(true)

  const groups = useMemo(() => {
    const byPost = new Map<string, Report[]>()
    reports.forEach((r) => byPost.set(r.postId, [...(byPost.get(r.postId) ?? []), r]))
    return [...byPost].map(([postId, rs]) => ({ postId, reports: rs })).sort((a, b) => b.reports.length - a.reports.length)
  }, [reports])

  return (
    <section className="stack">
      <div className="between">
        <h2 className="section-title">{t('community.modTitle')}</h2>
        <Link to="/community" className="btn secondary sm"><Icon name="chat" size={16} /> {t('community.openBoard')}</Link>
      </div>
      {loading ? (
        <div className="skel" style={{ height: 80 }} />
      ) : groups.length === 0 ? (
        <div className="empty">
          <EmptyArt kind="done" className="empty-art" />
          <p>{t('community.modEmpty')}</p>
          <span className="muted">{t('community.modHint')}</span>
        </div>
      ) : (
        groups.map((g) => <ReportedPost key={g.postId} group={g} adminId={adminId} />)
      )}
    </section>
  )
}
