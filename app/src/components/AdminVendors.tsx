import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { collection, doc, getDocs, onSnapshot, query, serverTimestamp, where, writeBatch } from 'firebase/firestore'
import { db } from '../lib/db'
import { friendlyError } from '../lib/account'
import type { Tier, Vendor } from '../hooks/useVendor'
import { EmptyArt } from './Illustrations'
import Icon from './Icon'

type Row = Vendor & { id: string }

/** Every vendor listing, so an admin can take down a verified shop that breaks the rules, or restore it. */
export default function AdminVendors({ adminId }: { adminId: string }) {
  const { t } = useTranslation()
  const [rows, setRows] = useState<Row[] | null>(null)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')

  useEffect(
    () =>
      onSnapshot(
        collection(db, 'vendors'),
        (snap) => setRows(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Vendor) })).sort((a, b) => a.name.localeCompare(b.name))),
        () => setRows([]),
      ),
    [],
  )

  async function setTier(id: string, tier: Tier) {
    setBusy(id)
    setError('')
    try {
      const batch = writeBatch(db)
      batch.update(doc(db, 'vendors', id), { verification_tier: tier })
      // Approving here also closes the vendor's open requests, so their dashboard stops saying "under review".
      if (tier !== 'registered') {
        const open = await getDocs(query(collection(db, 'verification_requests'), where('vendorId', '==', id), where('status', '==', 'pending')))
        open.forEach((r) => batch.update(r.ref, { status: 'verified', reason: '', reviewerId: adminId, decidedAt: serverTimestamp() }))
      }
      await batch.commit()
    } catch (err) {
      setError(friendlyError(err, t))
    } finally {
      setBusy('')
    }
  }

  if (rows === null) return <div className="skel" style={{ height: 120 }} />

  const live = rows.filter((r) => r.verification_tier !== 'registered').length
  return (
    <section className="stack">
      <div className="between">
        <h2 className="section-title">{t('admin.vendorsTitle')}</h2>
        <span className="badge verified">{t('admin.liveCount', { n: live, total: rows.length })}</span>
      </div>
      {error && <div className="alert" role="alert"><Icon name="alert" size={18} /> {error}</div>}
      {rows.length === 0 && <div className="empty"><EmptyArt kind="stall" className="empty-art" /><p>{t('admin.noVendors')}</p></div>}
      {rows.map((r) => {
        const isLive = r.verification_tier !== 'registered'
        return (
          <article key={r.id} className="card request">
            <div className="between">
              <div>
                <strong>{r.name}</strong>
                <span className="muted block-text">{r.village} · {t(`vendor.categories.${r.category}`, { defaultValue: r.category })}</span>
              </div>
              <span className={`badge ${r.verification_tier}`}>{t(`vendor.tiers.${r.verification_tier}`)}</span>
            </div>
            <div className="decisions">
              {isLive ? (
                <button className="btn danger sm" disabled={busy === r.id} onClick={() => setTier(r.id, 'registered')}>
                  {t('admin.hide')}
                </button>
              ) : (
                <button className="btn sm" disabled={busy === r.id} onClick={() => setTier(r.id, 'verified')}>
                  {t('admin.approve')}
                </button>
              )}
            </div>
          </article>
        )
      })}
    </section>
  )
}
