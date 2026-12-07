import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { createUserWithEmailAndPassword } from 'firebase/auth'
import { addDoc, collection, doc, serverTimestamp, setDoc } from 'firebase/firestore'
import { auth, db } from '../lib/firebase'
import { useAuth } from '../hooks/useAuth'
import { useVendor, type Vendor } from '../hooks/useVendor'
import { useMyRequests } from '../hooks/useRequests'

const CATEGORIES = ['dates', 'camel_dairy', 'honey', 'sadu', 'food', 'experience', 'other']
const ROUTES = ['uaepass', 'licence', 'food_permit', 'farm', 'programme', 'endorsement']
const errText = (e: unknown) => (e instanceof Error ? e.message : String(e))

function AccountStep() {
  const { t, i18n } = useTranslation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [msg, setMsg] = useState('')

  async function submit(e: FormEvent) {
    e.preventDefault()
    setMsg('')
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password)
      await setDoc(doc(db, 'users', cred.user.uid), {
        role: 'vendor', display_name: name, lang: i18n.language, createdAt: serverTimestamp(),
      })
    } catch (err) {
      setMsg(errText(err))
    }
  }

  return (
    <form onSubmit={submit} className="form">
      <h1>{t('vendor.accountTitle')}</h1>
      <p>{t('vendor.step', { n: 1 })}</p>
      <input type="email" required placeholder={t('auth.email')} value={email} onChange={(e) => setEmail(e.target.value)} />
      <input type="password" required minLength={8} placeholder={t('auth.password')} value={password} onChange={(e) => setPassword(e.target.value)} />
      <input required placeholder={t('auth.name')} value={name} onChange={(e) => setName(e.target.value)} />
      <label><input type="checkbox" required /> {t('auth.age')}</label>
      <button type="submit">{t('auth.signUp')}</button>
      {msg && <p>{msg}</p>}
    </form>
  )
}

function ProfileStep({ uid }: { uid: string }) {
  const { t } = useTranslation()
  const [f, setF] = useState({ name: '', category: 'dates', village: '', lat: '', lng: '', story: '', whatsapp: '' })
  const [msg, setMsg] = useState('')
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })

  function locate() {
    navigator.geolocation.getCurrentPosition((p) =>
      setF((s) => ({ ...s, lat: p.coords.latitude.toFixed(5), lng: p.coords.longitude.toFixed(5) })),
    )
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setMsg('')
    try {
      await setDoc(doc(db, 'vendors', uid), {
        name: f.name, category: f.category, village: f.village,
        lat: Number(f.lat), lng: Number(f.lng), story: f.story, whatsapp: f.whatsapp,
        verification_tier: 'registered', createdAt: serverTimestamp(),
      })
    } catch (err) {
      setMsg(errText(err))
    }
  }

  return (
    <form onSubmit={submit} className="form">
      <h1>{t('vendor.profileTitle')}</h1>
      <p>{t('vendor.step', { n: 2 })}</p>
      <input required placeholder={t('vendor.name')} value={f.name} onChange={set('name')} />
      <select value={f.category} onChange={set('category')}>
        {CATEGORIES.map((c) => <option key={c} value={c}>{t(`vendor.categories.${c}`)}</option>)}
      </select>
      <input required placeholder={t('vendor.village')} value={f.village} onChange={set('village')} />
      <input required type="number" step="any" placeholder={t('vendor.lat')} value={f.lat} onChange={set('lat')} />
      <input required type="number" step="any" placeholder={t('vendor.lng')} value={f.lng} onChange={set('lng')} />
      <button type="button" onClick={locate}>{t('vendor.useLocation')}</button>
      <textarea rows={4} placeholder={t('vendor.story')} value={f.story} onChange={set('story')} />
      <input type="tel" required placeholder={t('vendor.whatsapp')} value={f.whatsapp} onChange={set('whatsapp')} />
      <button type="submit">{t('vendor.save')}</button>
      {msg && <p>{msg}</p>}
    </form>
  )
}

function VerifyStep({ uid, vendorName }: { uid: string; vendorName: string }) {
  const { t } = useTranslation()
  const [route, setRoute] = useState('licence')
  const [reference, setReference] = useState('')
  const [msg, setMsg] = useState('')

  async function submit(e: FormEvent) {
    e.preventDefault()
    setMsg('')
    try {
      await addDoc(collection(db, 'verification_requests'), {
        vendorId: uid, vendorName, route, reference_text: reference,
        status: 'pending', createdAt: serverTimestamp(),
      })
      setReference('')
    } catch (err) {
      setMsg(errText(err))
    }
  }

  return (
    <form onSubmit={submit} className="form card">
      <h2>{t('vendor.verifyTitle')} {t('vendor.optional')}</h2>
      <p>{t('vendor.step', { n: 3 })}</p>
      <select value={route} onChange={(e) => setRoute(e.target.value)}>
        {ROUTES.map((r) => <option key={r} value={r}>{t(`vendor.routes.${r}`)}</option>)}
      </select>
      <input required placeholder={t('vendor.reference')} value={reference} onChange={(e) => setReference(e.target.value)} />
      <button type="submit">{t('vendor.submitRequest')}</button>
      {msg && <p>{msg}</p>}
    </form>
  )
}

function Dashboard({ uid, vendor }: { uid: string; vendor: Vendor }) {
  const { t } = useTranslation()
  const { items } = useMyRequests(uid)
  const tier = vendor.verification_tier
  const canRequest = tier === 'registered' && !items.some((r) => r.status === 'pending')

  return (
    <>
      <h1>{vendor.name}</h1>
      <p>
        <span className={`badge ${tier}`}>
          {tier === 'registered' ? t('vendor.notVerified') : tier === 'verified' ? t('vendor.verified') : t('vendor.producer')}
        </span>
        {tier === 'producer' && <> {t('vendor.producedIn', { village: vendor.village })}</>}
      </p>
      {canRequest && <VerifyStep uid={uid} vendorName={vendor.name} />}
      {items.length > 0 && <h2>{t('vendor.requests')}</h2>}
      {items.map((r) => (
        <div key={r.id} className="card">
          <strong>{t(`vendor.routes.${r.route}`)}</strong>
          <span>{t(`vendor.status.${r.status}`)}</span>
          {r.reason && <span>{t('vendor.reasonLabel')}: {r.reason}</span>}
        </div>
      ))}
    </>
  )
}

export default function Vendor() {
  const { t } = useTranslation()
  const { user, profile, loading } = useAuth()
  const { vendor, loading: vendorLoading } = useVendor(user?.uid)

  if (loading || vendorLoading) return <p>{t('vendor.loading')}</p>
  if (!user) return <AccountStep />
  if (!profile) return <p>{t('vendor.loading')}</p>
  if (profile.role !== 'vendor') return <p>{t('vendor.notVendor')}</p>
  if (!vendor) return <ProfileStep uid={user.uid} />
  return <Dashboard uid={user.uid} vendor={vendor} />
}