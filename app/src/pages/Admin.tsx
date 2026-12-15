import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { doc, serverTimestamp, writeBatch } from 'firebase/firestore'
import { db } from '../lib/db'
import { friendlyError } from '../lib/account'
import { useAuth } from '../hooks/useAuth'
import { usePendingRequests, type VerificationRequest } from '../hooks/useRequests'
import AdminVendors from '../components/AdminVendors'
import AdminChanges from '../components/AdminChanges'
import { usePendingChanges } from '../hooks/useVendor'
import { EmptyArt } from '../components/Illustrations'
import Icon from '../components/Icon'
import PageSkeleton from '../components/PageSkeleton'
import ModerationQueue from '../components/community/ModerationQueue'

type Tier = 'verified' | 'producer'

function ReviewCard({ r, reviewerId }: { r: VerificationRequest; reviewerId: string }) {
  const { t } = useTranslation()
  const [reason, setReason] = useState('')
  const [tier, setTier] = useState<Tier>('verified')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function decide(status: 'verified' | 'needs_info' | 'rejected') {
    if (status !== 'verified' && !reason.trim()) {
      setError(t('admin.reasonRequired'))
      return
    }
    setBusy(true)
    setError('')
    try {
      const batch = writeBatch(db)
      batch.update(doc(db, 'verification_requests', r.id), {
        status, reason: reason.trim(), reviewerId, decidedAt: serverTimestamp(),
      })
      if (status === 'verified') batch.update(doc(db, 'vendors', r.vendorId), { verification_tier: tier })
      await batch.commit()
    } catch (err) {
      setError(friendlyError(err, t))
      setBusy(false)
    }
  }

  return (
    <article className="card review reveal">
      <header className="between">
        <div className="who">
          <span className="avatar">{r.vendorName.charAt(0).toUpperCase()}</span>
          <div>
            <strong>{r.vendorName}</strong>
            <span className="muted block-text">{t(`vendor.routes.${r.route}`)}</span>
          </div>
        </div>
        <span className="badge pending"><Icon name="clock" size={14} /> {t('vendor.status.pending')}</span>
      </header>

      <div className="ref">
        <span className="muted">{t('admin.reference')}</span>
        <code>{r.reference_text}</code>
      </div>

      <div className="field">
        <span id={`tier-${r.id}`}>{t('admin.tier')}</span>
        <div className="segmented" role="group" aria-labelledby={`tier-${r.id}`}>
          {(['verified', 'producer'] as const).map((k) => (
            <button key={k} type="button" aria-pressed={tier === k} onClick={() => setTier(k)}>{t(`vendor.${k}`)}</button>
          ))}
        </div>
      </div>

      <textarea rows={2} aria-label={t('admin.reason')} placeholder={t('admin.reason')} value={reason} onChange={(e) => setReason(e.target.value)} />
      {error && <div className="alert" role="alert"><Icon name="alert" size={18} /> {error}</div>}

      <div className="decisions">
        <button className="btn" disabled={busy} onClick={() => decide('verified')}>{t('admin.approve')}</button>
        <button className="btn warn" disabled={busy} onClick={() => decide('needs_info')}>{t('admin.needsInfo')}</button>
        <button className="btn danger" disabled={busy} onClick={() => decide('rejected')}>{t('admin.reject')}</button>
      </div>
    </article>
  )
}

export default function Admin() {
  const { t } = useTranslation()
  const { user, profile, loading } = useAuth()
  const isAdmin = profile?.role === 'admin'
  const { items, loading: queueLoading } = usePendingRequests(isAdmin)
  const changes = usePendingChanges(isAdmin)
  const [tab, setTab] = useState<'requests' | 'vendors' | 'moderation'>('requests')

  if (loading || queueLoading || changes.loading) return <PageSkeleton />
  if (!user || !isAdmin) {
    return (
      <div className="empty">
        <EmptyArt kind="door" className="empty-art" />
        <p>{t('admin.denied')}</p>
        <Link to="/login" className="btn secondary">{t('admin.goToAccount')}</Link>
      </div>
    )
  }

  return (
    <div className="stack">
      <div className="between">
        <h1 className="page-title">{t('admin.title')}</h1>
        <span className="badge pending">{t('admin.pending')}: {items.length + changes.items.length}</span>
      </div>
      <div className="segmented" role="tablist">
        <button role="tab" type="button" aria-selected={tab === 'requests'} onClick={() => setTab('requests')}>{t('admin.tabRequests')}</button>
        <button role="tab" type="button" aria-selected={tab === 'vendors'} onClick={() => setTab('vendors')}>{t('admin.tabVendors')}</button>
        <button role="tab" type="button" aria-selected={tab === 'moderation'} onClick={() => setTab('moderation')}>{t('admin.tabModeration')}</button>
      </div>
      {tab === 'vendors' && <AdminVendors adminId={user.uid} />}
      {tab === 'requests' && <AdminChanges items={changes.items} adminId={user.uid} />}
      {tab === 'requests' && items.length === 0 && changes.items.length === 0 && (
        <div className="empty">
          <EmptyArt kind="done" className="empty-art" />
          <p>{t('admin.allClear')}</p>
          <span className="muted">{t('admin.empty')}</span>
        </div>
      )}
      {tab === 'requests' && items.map((r) => <ReviewCard key={r.id} r={r} reviewerId={user.uid} />)}
      {tab === 'moderation' && <ModerationQueue adminId={user.uid} />}
    </div>
  )
}
