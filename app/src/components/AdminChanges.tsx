import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { doc, getDoc, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore'
import { db } from '../lib/db'
import { friendlyError } from '../lib/account'
import type { PendingChangeItem, Vendor, VendorChanges } from '../hooks/useVendor'
import Icon from './Icon'

type Item = PendingChangeItem

const TEXT_FIELDS = ['name', 'name_ar', 'category', 'village', 'story', 'story_ar', 'whatsapp'] as const

function ChangeCard({ item, adminId }: { item: Item; adminId: string }) {
  const { t } = useTranslation()
  const [current, setCurrent] = useState<Vendor | null>(null)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const c = item.changes

  useEffect(() => {
    getDoc(doc(db, 'vendors', item.id)).then((s) => setCurrent((s.data() as Vendor) ?? null), () => {})
  }, [item.id])

  async function approve() {
    setBusy(true)
    setError('')
    try {
      const { photo, ...listing } = c as VendorChanges
      const batch = writeBatch(db)
      batch.update(doc(db, 'vendors', item.id), listing)
      if (photo === '') batch.delete(doc(db, 'vendor_photos', item.id))
      else if (photo) batch.set(doc(db, 'vendor_photos', item.id), { data: photo, updatedAt: serverTimestamp() })
      batch.delete(doc(db, 'vendor_changes', item.id))
      await batch.commit()
    } catch (err) {
      setError(friendlyError(err, t))
      setBusy(false)
    }
  }

  async function decline() {
    if (!reason.trim()) {
      setError(t('admin.reasonRequired'))
      return
    }
    setBusy(true)
    setError('')
    try {
      await updateDoc(doc(db, 'vendor_changes', item.id), { status: 'declined', reason: reason.trim(), reviewerId: adminId, decidedAt: serverTimestamp() })
    } catch (err) {
      setError(friendlyError(err, t))
      setBusy(false)
    }
  }

  const show = (k: string, v: unknown) => (k === 'category' && typeof v === 'string' ? t(`vendor.categories.${v}`, { defaultValue: v }) : String(v ?? ''))
  const moved = c.lat !== undefined || c.lng !== undefined

  return (
    <article className="card review reveal">
      <header className="between">
        <strong>{current?.name ?? item.id}</strong>
        <span className="badge pending"><Icon name="clock" size={14} /> {t('admin.changedDetails')}</span>
      </header>
      <div className="change-diff">
        {TEXT_FIELDS.filter((k) => k in c).map((k) => (
          <div key={k}>
            <span className="muted">{t(`vendor.changes.field.${k}`)}</span>
            <span>
              {current?.[k] ? <><del>{show(k, current[k])}</del><br /></> : null}
              <ins>{show(k, c[k]) || t('admin.removed')}</ins>
            </span>
          </div>
        ))}
        {moved && (
          <div>
            <span className="muted">{t('vendor.changes.field.lat')}</span>
            <a href={`https://www.google.com/maps?q=${c.lat ?? current?.lat},${c.lng ?? current?.lng}`} target="_blank" rel="noopener noreferrer">{t('admin.seeNewPin')}</a>
          </div>
        )}
        {'photo' in c && (
          <div>
            <span className="muted">{t('vendor.changes.field.photo')}</span>
            {c.photo ? <img src={c.photo} alt={t('admin.newPhoto')} /> : <ins>{t('admin.removed')}</ins>}
          </div>
        )}
      </div>
      <textarea rows={2} aria-label={t('admin.reason')} placeholder={t('admin.reason')} value={reason} onChange={(e) => setReason(e.target.value)} />
      {error && <div className="alert" role="alert"><Icon name="alert" size={18} /> {error}</div>}
      <div className="decisions">
        <button className="btn" disabled={busy} onClick={approve}>{t('admin.approveChanges')}</button>
        <button className="btn danger" disabled={busy} onClick={decline}>{t('admin.declineChanges')}</button>
      </div>
    </article>
  )
}

export default function AdminChanges({ items, adminId }: { items: Item[]; adminId: string }) {
  const { t } = useTranslation()
  if (!items.length) return null
  return (
    <>
      <h2 className="section-title">{t('admin.changesTitle')}</h2>
      {items.map((i) => <ChangeCard key={i.id} item={i} adminId={adminId} />)}
    </>
  )
}
