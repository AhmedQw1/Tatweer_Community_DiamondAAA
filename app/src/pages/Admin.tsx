import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { doc, serverTimestamp, writeBatch } from 'firebase/firestore'
import { db } from '../lib/firebase'
import { useAuth } from '../hooks/useAuth'
import { usePendingRequests, type VerificationRequest } from '../hooks/useRequests'

function ReviewCard({ r, reviewerId }: { r: VerificationRequest; reviewerId: string }) {
  const { t } = useTranslation()
  const [reason, setReason] = useState('')
  const [tier, setTier] = useState<'verified' | 'producer'>('verified')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  async function decide(status: 'verified' | 'needs_info' | 'rejected') {
    if (status !== 'verified' && !reason.trim()) {
      setMsg(t('admin.reasonRequired'))
      return
    }
    setBusy(true)
    setMsg('')
    try {
      const batch = writeBatch(db)
      batch.update(doc(db, 'verification_requests', r.id), {
        status, reason: reason.trim(), reviewerId, decidedAt: serverTimestamp(),
      })
      if (status === 'verified') batch.update(doc(db, 'vendors', r.vendorId), { verification_tier: tier })
      await batch.commit()
    } catch (err) {
      setMsg(err instanceof Error ? err.message : String(err))
      setBusy(false)
    }
  }

  return (
    <div className="card">
      <strong>{r.vendorName}</strong>
      <span>{t(`vendor.routes.${r.route}`)}</span>
      <span>{t('admin.reference')}: {r.reference_text}</span>
      <select value={tier} onChange={(e) => setTier(e.target.value as 'verified' | 'producer')}>
        <option value="verified">{t('vendor.verified')}</option>
        <option value="producer">{t('vendor.producer')}</option>
      </select>
      <textarea rows={2} placeholder={t('admin.reason')} value={reason} onChange={(e) => setReason(e.target.value)} />
      <div className="actions">
        <button className="btn" disabled={busy} onClick={() => decide('verified')}>{t('admin.approve')}</button>
        <button className="btn warn" disabled={busy} onClick={() => decide('needs_info')}>{t('admin.needsInfo')}</button>
        <button className="btn danger" disabled={busy} onClick={() => decide('rejected')}>{t('admin.reject')}</button>
      </div>
      {msg && <p>{msg}</p>}
    </div>
  )
}

export default function Admin() {
  const { t } = useTranslation()
  const { user, profile, loading } = useAuth()
  const isAdmin = profile?.role === 'admin'
  const { items, loading: queueLoading } = usePendingRequests(isAdmin)

  if (loading || queueLoading) return <p>{t('vendor.loading')}</p>
  if (!user || !isAdmin) return <p>{t('admin.denied')}</p>

  return (
    <>
      <h1>{t('admin.queue')}</h1>
      {items.length === 0 && <p>{t('admin.empty')}</p>}
      {items.map((r) => <ReviewCard key={r.id} r={r} reviewerId={user.uid} />)}
    </>
  )
}