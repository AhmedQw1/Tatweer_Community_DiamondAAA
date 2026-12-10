import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Icon from '../Icon'
import { friendlyError } from '../../lib/account'
import { deletePost, moderate, reportPost, REPORT_REASONS, timeAgo, TYPE_ICON, type Post, type ReportReason } from '../../lib/community'

type Props = {
  post: Post
  uid?: string
  isAdmin: boolean
  /** Signed in with a profile, so allowed to report. */
  canReport: boolean
  onEdit: () => void
  style?: React.CSSProperties
}

export function RoleBadge({ role }: { role: Post['authorRole'] }) {
  const { t } = useTranslation()
  // The admin team speaks for the organisers, so its badge reads as official.
  return (
    <span className={`badge ${role}`}>
      {role === 'admin' && <Icon name="shield" size={13} />}
      {role === 'admin' ? t('community.officialRole') : t(`roles.${role}`)}
    </span>
  )
}

export default function PostCard({ post, uid, isAdmin, canReport, onEdit, style }: Props) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language === 'ar' ? 'ar' : 'en'
  const mine = !!uid && post.authorId === uid
  const [mode, setMode] = useState<'idle' | 'report' | 'confirmDelete'>('idle')
  const [reported, setReported] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function run(fn: () => Promise<unknown>) {
    setBusy(true)
    setError('')
    try {
      await fn()
      setMode('idle')
    } catch (err) {
      setError(friendlyError(err, t))
    } finally {
      setBusy(false)
    }
  }

  async function report(reason: ReportReason) {
    if (!uid) return
    setBusy(true)
    setError('')
    try {
      await reportPost(post.id, uid, reason)
    } catch {
      // A second report from the same person is refused by the rules; either way it's on record.
    }
    setReported(true)
    setMode('idle')
    setBusy(false)
  }

  const classes = ['card', 'post', 'reveal', post.official && 'official', post.pinned && 'pinned', post.hidden && 'is-hidden'].filter(Boolean).join(' ')

  return (
    <article className={classes} style={style}>
      {(post.official || post.pinned || post.hidden) && (
        <div className="post-flags">
          {post.official && <span className="flag-official"><Icon name="megaphone" size={15} /> {t('community.officialNotice')}</span>}
          {post.pinned && <span className="flag-pinned"><Icon name="pinTop" size={15} /> {t('community.pinned')}</span>}
          {post.hidden && <span className="badge rejected"><Icon name="eyeOff" size={13} /> {t('community.hiddenLabel')}</span>}
        </div>
      )}

      <header className="post-head">
        <span className="avatar">{(post.authorName ?? '?').charAt(0).toUpperCase()}</span>
        <div className="grow">
          <div className="post-author">
            <strong>{post.authorName ?? t('community.someone')}</strong>
            <RoleBadge role={post.authorRole} />
          </div>
          <span className="muted post-meta">
            <time dateTime={post.createdAt.toISOString()}>{timeAgo(post.createdAt, lang)}</time>
            {post.editedAt && <> · {t('community.edited')}</>}
          </span>
        </div>
        <span className={`type-chip t-${post.type}`}><Icon name={TYPE_ICON[post.type]} size={14} /> {t(`community.types.${post.type}`)}</span>
      </header>

      <p className="post-body" dir="auto">{post.body}</p>

      {post.place && (
        <Link to={`/explore?place=${encodeURIComponent(post.place.id)}`} className="place-link">
          <Icon name="pin" size={16} /> {post.place[lang] || post.place.en}
        </Link>
      )}

      {error && <div className="alert" role="alert"><Icon name="alert" size={18} /> {error}</div>}

      {mode === 'report' && (
        <div className="report-box" role="group" aria-label={t('community.reportWhy')}>
          <span className="muted">{t('community.reportWhy')}</span>
          <div className="chips">
            {REPORT_REASONS.map((r) => (
              <button key={r} type="button" className="fchip sm" disabled={busy} onClick={() => report(r)}>{t(`community.reasons.${r}`)}</button>
            ))}
          </div>
        </div>
      )}

      <footer className="post-actions">
        {reported && <span className="muted small"><Icon name="check" size={14} /> {t('community.reported')}</span>}
        {mine && (
          <button type="button" className="act" onClick={onEdit}><Icon name="edit" size={16} /> {t('community.edit')}</button>
        )}
        {(mine || isAdmin) && (
          mode === 'confirmDelete' ? (
            <button type="button" className="act danger" disabled={busy} onClick={() => run(() => deletePost(post.id))}>
              <Icon name="trash" size={16} /> {t('community.confirmDelete')}
            </button>
          ) : (
            <button type="button" className="act" onClick={() => setMode('confirmDelete')}><Icon name="trash" size={16} /> {t('community.delete')}</button>
          )
        )}
        {!mine && canReport && !reported && (
          <button type="button" className="act" aria-expanded={mode === 'report'} onClick={() => setMode(mode === 'report' ? 'idle' : 'report')}>
            <Icon name="flag" size={16} /> {t('community.report')}
          </button>
        )}
        {isAdmin && uid && (
          <>
            <button type="button" className="act" aria-pressed={post.pinned} disabled={busy} onClick={() => run(() => moderate(post.id, uid, { pinned: !post.pinned }))}>
              <Icon name="pinTop" size={16} /> {post.pinned ? t('community.unpin') : t('community.pin')}
            </button>
            <button type="button" className="act" aria-pressed={post.official} disabled={busy} onClick={() => run(() => moderate(post.id, uid, { official: !post.official }))}>
              <Icon name="megaphone" size={16} /> {post.official ? t('community.unmarkOfficial') : t('community.markOfficial')}
            </button>
            <button type="button" className="act" aria-pressed={post.hidden} disabled={busy} onClick={() => run(() => moderate(post.id, uid, { hidden: !post.hidden }))}>
              <Icon name={post.hidden ? 'eye' : 'eyeOff'} size={16} /> {post.hidden ? t('community.unhide') : t('community.hide')}
            </button>
          </>
        )}
      </footer>
    </article>
  )
}
