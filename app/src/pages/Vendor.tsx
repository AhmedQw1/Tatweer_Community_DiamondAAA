import { lazy, Suspense, useState, type ChangeEvent, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { addDoc, collection, deleteDoc, doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore'
import { db } from '../lib/db'
import { createAccount, friendlyError } from '../lib/account'
import { useAuth } from '../hooks/useAuth'
import { useVendor, useVendorChanges, type PendingChange, type Tier, type Vendor, type VendorChanges } from '../hooks/useVendor'
import { useMyRequests, type RequestStatus, type VerificationRequest } from '../hooks/useRequests'
import Field from '../components/Field'
import { EmptyArt } from '../components/Illustrations'
import Icon from '../components/Icon'
import PageSkeleton from '../components/PageSkeleton'
import ShopQr from '../components/ShopQr'
import ConfirmEmail from '../components/ConfirmEmail'
import Stepper from '../components/Stepper'
import RoleSwitch from '../components/RoleSwitch'
import { useShopVisits } from '../hooks/useShopQr'

// Leaflet (~150 kB) is only fetched when a vendor reaches the map step.
const LocationPicker = lazy(() => import('../components/LocationPicker'))

const CATEGORIES = ['dates', 'camel_dairy', 'honey', 'sadu', 'food', 'experience', 'other']
const ROUTES = ['uaepass', 'licence', 'food_permit', 'farm', 'programme', 'endorsement']
const TIERS: Tier[] = ['registered', 'verified', 'producer']

function Busy({ on }: { on: boolean }) {
  return on ? <span className="spinner" /> : null
}

function AccountStep() {
  const { t, i18n } = useTranslation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await createAccount({ email, password, name, role: 'vendor', lang: i18n.language })
    } catch (err) {
      setError(friendlyError(err, t))
      setBusy(false)
    }
  }

  return (
    <div className="stack">
      <Stepper current={1} />
      <h1 className="page-title">{t('vendor.accountTitle')}</h1>
      <form onSubmit={submit} className="card form">
        <Field label={t('auth.name')} id="v-name">
          <input id="v-name" required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label={t('auth.email')} id="v-email">
          <input id="v-email" type="email" required autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label={t('auth.password')} id="v-password">
          <input id="v-password" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <label className="check"><input type="checkbox" required /> {t('auth.age')}</label>
        {error && <div className="alert" role="alert"><Icon name="alert" size={18} /> {error}</div>}
        <button type="submit" className="btn block" disabled={busy}><Busy on={busy} /> {t('auth.signUp')}</button>
      </form>
    </div>
  )
}

type PhotoState = { photo: string; thumb: string } | 'removed' | null

/** Shop photo picker: shrinks the photo on the phone and shows a preview. */
function PhotoPicker({ current, value, onChange }: { current?: string; value: PhotoState; onChange: (v: PhotoState) => void }) {
  const { t } = useTranslation()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const preview = value === 'removed' ? '' : value ? value.thumb : current ?? ''

  async function pick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setError('')
    setBusy(true)
    try {
      const { preparePhoto } = await import('../lib/photo')
      onChange(await preparePhoto(file))
    } catch {
      setError(t('vendor.photoError'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="field photo-field">
      <span>{t('vendor.photo')}</span>
      {preview ? <img className="photo-preview" src={preview} alt={t('vendor.photoPreview')} /> : <div className="photo-preview empty-photo"><Icon name="store" size={28} /></div>}
      <small className="muted">{t('vendor.photoHelp')}</small>
      <div className="actions">
        <label className="btn secondary sm">
          {busy && <span className="spinner" />} {preview ? t('vendor.photoChange') : t('vendor.photoAdd')}
          <input type="file" accept="image/*" hidden onChange={pick} />
        </label>
        {preview && <button type="button" className="btn secondary sm" onClick={() => onChange('removed')}>{t('vendor.photoRemove')}</button>}
      </div>
      {error && <div className="alert" role="alert"><Icon name="alert" size={18} /> {error}</div>}
    </div>
  )
}

function ProfileForm({ uid, initial, onDone }: { uid: string; initial?: Vendor; onDone?: () => void }) {
  const { t } = useTranslation()
  // `name` holds the English name, or the Arabic one when the shop has no English name.
  const [f, setF] = useState(() =>
    initial
      ? {
          name: initial.name_ar && initial.name === initial.name_ar ? '' : initial.name, name_ar: initial.name_ar ?? '',
          category: initial.category, village: initial.village,
          story: initial.story_ar && initial.story === initial.story_ar ? '' : initial.story ?? '', story_ar: initial.story_ar ?? '',
          whatsapp: initial.whatsapp ?? '',
        }
      : { name: '', name_ar: '', category: 'dates', village: '', story: '', story_ar: '', whatsapp: '' },
  )
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(() =>
    initial && Number.isFinite(Number(initial.lat)) && Number.isFinite(Number(initial.lng)) && (initial.lat || initial.lng)
      ? { lat: Number(initial.lat), lng: Number(initial.lng) }
      : null,
  )
  const [photo, setPhoto] = useState<PhotoState>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  const verified = initial?.verification_tier === 'verified' || initial?.verification_tier === 'producer'

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (!pos) {
      setError(t('vendor.pinMissing'))
      return
    }
    const en = f.name.trim()
    const ar = f.name_ar.trim()
    if (!en && !ar) {
      setError(t('vendor.nameMissing'))
      return
    }
    setBusy(true)
    const storyEn = f.story.trim()
    const storyAr = f.story_ar.trim()
    const details: VendorChanges = {
      name: en || ar, name_ar: ar, category: f.category, village: f.village.trim(),
      lat: pos.lat, lng: pos.lng, story: storyEn || storyAr, story_ar: storyAr, whatsapp: f.whatsapp.trim(),
    }
    if (photo) details.thumb = photo === 'removed' ? '' : photo.thumb
    try {
      if (initial && verified) {
        // A verified shop stays live with its checked details; the changes wait for an admin.
        const changes: VendorChanges = {}
        for (const [k, v] of Object.entries(details) as [keyof VendorChanges, string | number][]) {
          if (v !== ((initial as Record<string, unknown>)[k] ?? '')) (changes as Record<string, unknown>)[k] = v
        }
        if (photo) changes.photo = photo === 'removed' ? '' : photo.photo
        if (Object.keys(changes).length) {
          await setDoc(doc(db, 'vendor_changes', uid), { changes, status: 'pending', createdAt: serverTimestamp() })
        }
        setBusy(false)
        onDone?.()
        return
      }
      if (initial) {
        // Editing never touches the verification level; the rules refuse that anyway.
        await updateDoc(doc(db, 'vendors', uid), details)
      } else {
        await setDoc(doc(db, 'vendors', uid), { ...details, verification_tier: 'registered', createdAt: serverTimestamp() })
      }
      // The full photo is saved after the listing, because the rules check the listing exists.
      if (photo === 'removed') await deleteDoc(doc(db, 'vendor_photos', uid))
      else if (photo) await setDoc(doc(db, 'vendor_photos', uid), { data: photo.photo, updatedAt: serverTimestamp() })
      if (initial) {
        setBusy(false)
        onDone?.()
      }
    } catch (err) {
      setError(friendlyError(err, t))
      setBusy(false)
    }
  }

  const form = (
      <form onSubmit={submit} className="card form">
        {verified && <div className="alert info" role="note"><Icon name="shield" size={18} /> {t('vendor.reviewNote')}</div>}
        <Field label={t('vendor.nameEn')} id="p-name">
          <input id="p-name" lang="en" dir="ltr" maxLength={80} value={f.name} onChange={set('name')} />
        </Field>
        <Field label={t('vendor.nameAr')} id="p-name-ar">
          <input id="p-name-ar" lang="ar" dir="rtl" maxLength={80} value={f.name_ar} onChange={set('name_ar')} />
        </Field>
        <small className="muted">{t('vendor.bilingualHelp')}</small>
        <fieldset className="chips">
          <legend>{t('vendor.category')}</legend>
          {CATEGORIES.map((c) => (
            <label key={c} className="chip-radio">
              <input type="radio" name="category" value={c} checked={f.category === c} onChange={set('category')} />
              <span>{t(`vendor.categories.${c}`)}</span>
            </label>
          ))}
        </fieldset>
        <Field label={t('vendor.village')} id="p-village">
          <input id="p-village" required value={f.village} onChange={set('village')} />
        </Field>
        <Suspense fallback={<div className="skel loc-map" aria-busy="true" />}>
          <LocationPicker value={pos} onChange={setPos} />
        </Suspense>
        <PhotoPicker current={initial?.thumb} value={photo} onChange={setPhoto} />
        <Field label={t('vendor.storyEn')} id="p-story">
          <textarea id="p-story" lang="en" dir="ltr" rows={4} maxLength={600} value={f.story} onChange={set('story')} />
        </Field>
        <Field label={t('vendor.storyAr')} id="p-story-ar">
          <textarea id="p-story-ar" lang="ar" dir="rtl" rows={4} maxLength={600} value={f.story_ar} onChange={set('story_ar')} />
        </Field>
        <Field label={t('vendor.whatsapp')} id="p-wa">
          <input id="p-wa" type="tel" required inputMode="tel" autoComplete="tel" value={f.whatsapp} onChange={set('whatsapp')} />
        </Field>
        {error && <div className="alert" role="alert"><Icon name="alert" size={18} /> {error}</div>}
        <button type="submit" className="btn block" disabled={busy}><Busy on={busy} /> {verified ? t('vendor.sendChanges') : t('vendor.save')}</button>
        {onDone && <button type="button" className="btn secondary block" onClick={onDone}>{t('vendor.cancel')}</button>}
      </form>
  )
  if (initial) return form
  return (
    <div className="stack">
      <Stepper current={2} />
      <h1 className="page-title">{t('vendor.profileTitle')}</h1>
      {form}
    </div>
  )
}

const FIELD_KEYS = ['name', 'name_ar', 'category', 'village', 'lat', 'story', 'story_ar', 'whatsapp', 'photo'] as const

/** Changes to a verified shop that are waiting for an admin, or were declined. */
function PendingChanges({ uid, change }: { uid: string; change: PendingChange }) {
  const { t } = useTranslation()
  const declined = change.status === 'declined'
  const fields = FIELD_KEYS.filter((k) => k in change.changes || (k === 'photo' && 'thumb' in change.changes))
  return (
    <section className={`card go-live${declined ? '' : ' waiting'}`} role="status">
      <h2 className="section-title">
        <Icon name={declined ? 'alert' : 'clock'} size={20} /> {declined ? t('vendor.changes.declinedTitle') : t('vendor.changes.waitingTitle')}
      </h2>
      <p>{declined ? t('vendor.changes.declinedText') : t('vendor.changes.waitingText')}</p>
      {declined && change.reason && <p className="muted">{t('vendor.reasonLabel')}: {change.reason}</p>}
      <p className="muted">{t('vendor.changes.fields')}: {fields.map((k) => t(`vendor.changes.field.${k}`)).join(', ')}</p>
      <button className="btn secondary sm" onClick={() => deleteDoc(doc(db, 'vendor_changes', uid)).catch(() => {})}>
        {declined ? t('vendor.changes.dismiss') : t('vendor.changes.withdraw')}
      </button>
    </section>
  )
}

function VerifyStep({ uid, vendorName }: { uid: string; vendorName: string }) {
  const { t } = useTranslation()
  const { emailVerified } = useAuth()
  const [route, setRoute] = useState('licence')
  const [reference, setReference] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await addDoc(collection(db, 'verification_requests'), {
        vendorId: uid, vendorName, route, reference_text: reference,
        status: 'pending', createdAt: serverTimestamp(),
      })
      setReference('')
    } catch (err) {
      setError(friendlyError(err, t))
    } finally {
      setBusy(false)
    }
  }

  // The rules only take a request from a confirmed email, so ask for that first.
  if (!emailVerified) return <ConfirmEmail reason="golive" />

  return (
    <form onSubmit={submit} className="card form">
      <h2 className="section-title">{t('vendor.verifyTitle')} <span className="muted">{t('vendor.required')}</span></h2>
      <p className="muted">{t('vendor.verifyText')}</p>
      <Field label={t('vendor.route')} id="r-route">
        <select id="r-route" value={route} onChange={(e) => setRoute(e.target.value)}>
          {ROUTES.map((r) => <option key={r} value={r}>{t(`vendor.routes.${r}`)}</option>)}
        </select>
      </Field>
      <Field label={t('vendor.reference')} id="r-ref">
        <input id="r-ref" required value={reference} onChange={(e) => setReference(e.target.value)} />
      </Field>
      {error && <div className="alert" role="alert"><Icon name="alert" size={18} /> {error}</div>}
      <button type="submit" className="btn block" disabled={busy}><Busy on={busy} /> {t('vendor.submitRequest')}</button>
    </form>
  )
}

/** Tells an unverified vendor plainly that they are not live yet, and what happens next. */
function GoLive({ pending, latest }: { pending: boolean; latest?: VerificationRequest }) {
  const { t } = useTranslation()
  const sentBack = !pending && latest && (latest.status === 'needs_info' || latest.status === 'rejected')
  const step = pending ? 2 : 1
  return (
    <section className={`card go-live${pending ? ' waiting' : ''}`} role="status">
      <h2 className="section-title">
        <Icon name={pending ? 'clock' : 'alert'} size={20} /> {pending ? t('vendor.goLive.waitingTitle') : t('vendor.goLive.notLiveTitle')}
      </h2>
      <p>{pending ? t('vendor.goLive.waitingText') : sentBack ? t('vendor.goLive.sentBackText') : t('vendor.goLive.notLiveText')}</p>
      {sentBack && latest?.reason && <p className="muted">{t('vendor.reasonLabel')}: {latest.reason}</p>}
      <ol>
        {(['send', 'review', 'live'] as const).map((k, i) => (
          <li key={k} className={i + 1 < step ? 'done' : i + 1 === step ? 'now' : ''}>{t(`vendor.goLive.steps.${k}`)}</li>
        ))}
      </ol>
    </section>
  )
}

const STATUS_ICON: Record<RequestStatus, 'clock' | 'check' | 'alert'> = {
  pending: 'clock', verified: 'check', needs_info: 'alert', rejected: 'alert',
}

function Dashboard({ uid, vendor }: { uid: string; vendor: Vendor }) {
  const { t, i18n } = useTranslation()
  const { items } = useMyRequests(uid)
  const tier = vendor.verification_tier
  const tierIndex = TIERS.indexOf(tier)
  // Once verified, a leftover open request no longer matters to the vendor.
  const pending = tier === 'registered' && items.some((r) => r.status === 'pending')
  const latest = items[0]
  const canRequest = tier === 'registered' && !pending
  const visits = useShopVisits(uid)
  const [editing, setEditing] = useState(false)
  const verified = tier === 'verified' || tier === 'producer'
  const change = useVendorChanges(uid, verified)
  const shownName = i18n.language === 'ar' ? vendor.name_ar || vendor.name : vendor.name

  return (
    <div className="stack">
      <section className="card vendor-head">
        {vendor.thumb ? <img className="avatar lg photo" src={vendor.thumb} alt="" /> : <span className="avatar lg">{shownName.charAt(0).toUpperCase()}</span>}
        <div className="grow">
          <h1 className="page-title">{shownName}</h1>
          <span className="muted">{vendor.village} · {t(`vendor.categories.${vendor.category}`)}</span>
        </div>
        <button className="btn secondary sm" onClick={() => setEditing((e) => !e)} aria-expanded={editing}>
          {editing ? t('vendor.cancel') : t('vendor.edit')}
        </button>
      </section>

      {editing && <ProfileForm uid={uid} initial={vendor} onDone={() => setEditing(false)} />}

      {change && !editing && <PendingChanges uid={uid} change={change} />}

      {!verified && <GoLive pending={pending} latest={latest} />}

      {verified && (
        <section className="card">
          <h2 className="section-title">{t('vendor.visitsTitle')}</h2>
          <div className="stats">
            <div className="stat"><b>{visits.loading ? '–' : visits.today}</b><small>{t('vendor.visitsToday')}</small></div>
            <div className="stat"><b>{visits.loading ? '–' : visits.total}</b><small>{t('vendor.visitsTotal')}</small></div>
            <div className="stat"><b>{visits.loading ? '–' : visits.people}</b><small>{t('vendor.visitsPeople')}</small></div>
          </div>
          <p className="muted">{t(vendor.lat && vendor.lng ? 'vendor.liveOnMap' : 'vendor.noLocation')}</p>
        </section>
      )}

      <ShopQr uid={uid} name={vendor.name} verified={verified} />

      <section className="card">
        <ol className="tier-track" aria-label={t('vendor.levelLabel')}>
          {TIERS.map((k, i) => (
            <li key={k} className={i < tierIndex ? 'done' : i === tierIndex ? 'current' : ''}>
              <span className="dot">{i <= tierIndex ? <Icon name="check" size={14} /> : ''}</span>
              {t(`vendor.tiers.${k}`)}
            </li>
          ))}
        </ol>
        <p className="muted">
          {tier === 'registered' ? t('vendor.notVerified') : tier === 'verified' ? t('vendor.verified') : t('vendor.producer')}
          {tier === 'producer' && <> · {t('vendor.producedIn', { village: vendor.village })}</>}
        </p>
      </section>

      {canRequest && <VerifyStep uid={uid} vendorName={vendor.name} />}

      {items.length > 0 && <h2 className="section-title">{t('vendor.requests')}</h2>}
      {items.map((r) => (
        <div key={r.id} className="card request">
          <div className="between">
            <strong>{t(`vendor.routes.${r.route}`)}</strong>
            <span className={`badge ${r.status}`}><Icon name={STATUS_ICON[r.status]} size={14} /> {t(`vendor.status.${r.status}`)}</span>
          </div>
          {r.reason && <p className="muted">{t('vendor.reasonLabel')}: {r.reason}</p>}
        </div>
      ))}
    </div>
  )
}

export default function Vendor() {
  const { t } = useTranslation()
  const { user, profile, loading } = useAuth()
  const { vendor, loading: vendorLoading } = useVendor(user?.uid)

  if (loading || vendorLoading) return <PageSkeleton />
  if (!user) return <AccountStep />
  if (!profile) return <PageSkeleton />
  if (profile.role === 'admin') return <div className="empty"><EmptyArt kind="stall" className="empty-art" /><p>{t('vendor.notVendorAdmin')}</p></div>
  if (profile.role !== 'vendor') {
    return (
      <div className="empty">
        <EmptyArt kind="stall" className="empty-art" />
        <p>{t('vendor.notVendor')}</p>
        <RoleSwitch to="vendor" uid={user.uid} />
      </div>
    )
  }
  if (!vendor) return <ProfileForm uid={user.uid} />
  return <Dashboard uid={user.uid} vendor={vendor} />
}
