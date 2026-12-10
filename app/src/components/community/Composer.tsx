import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import Icon from '../Icon'
import { friendlyError } from '../../lib/account'
import { cooldownLeft, createPost, editPost, MAX_BODY, MIN_BODY, typesFor, TYPE_ICON, type Post, type PostPlace, type PostType } from '../../lib/community'
import type { Profile } from '../../hooks/authContext'
import type { Place } from '../../data/places'

type Props = {
  profile: Profile
  uid: string
  places: Place[]
  /** When set, the form edits this post instead of creating one. */
  editing?: Post
  onDone?: () => void
}

export default function Composer({ profile, uid, places, editing, onDone }: Props) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language === 'ar' ? 'ar' : 'en'
  const types = typesFor(profile.role)
  const [type, setType] = useState<PostType>(editing?.type ?? types[0])
  const [body, setBody] = useState(editing?.body ?? '')
  const [placeId, setPlaceId] = useState(editing?.place?.id ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)

  const sortedPlaces = [...places].sort((a, b) => a.name[lang].localeCompare(b.name[lang], lang))
  const left = MAX_BODY - body.length
  const tooShort = body.trim().length < MIN_BODY

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (tooShort || left < 0) return
    const wait = editing ? 0 : cooldownLeft()
    if (wait) {
      setError(t('community.cooldown', { n: wait }))
      return
    }
    const p = places.find((x) => x.id === placeId)
    // Keep the existing place if it's no longer in the list (for example, a vendor that was unverified).
    const place: PostPlace | null = p ? { id: p.id, en: p.name.en, ar: p.name.ar } : placeId && editing?.place?.id === placeId ? editing.place : null
    setBusy(true)
    setError('')
    try {
      if (editing) await editPost(editing.id, { type, body, place })
      else await createPost({ uid, name: profile.display_name, role: profile.role, type, body, place })
      setBody('')
      setPlaceId('')
      setSent(!editing)
      onDone?.()
    } catch (err) {
      // A permission error on a new post is almost always the cooldown.
      const code = typeof err === 'object' && err && 'code' in err ? String((err as { code: unknown }).code) : ''
      setError(!editing && code === 'permission-denied' ? t('community.cooldown', { n: Math.max(cooldownLeft(), 10) }) : friendlyError(err, t))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className={editing ? 'composer editing' : 'card composer'} onSubmit={submit}>
      {!editing && <h2 className="composer-title">{t('community.composeTitle')}</h2>}
      <fieldset className="filters composer-types">
        <legend className="sr-only">{t('community.typeLabel')}</legend>
        {types.map((k) => (
          <button key={k} type="button" className="fchip sm" aria-pressed={type === k} onClick={() => setType(k)}>
            <Icon name={TYPE_ICON[k]} size={16} /> {t(`community.types.${k}`)}
          </button>
        ))}
      </fieldset>

      <textarea
        rows={3}
        maxLength={MAX_BODY + 50}
        aria-label={t('community.bodyLabel')}
        placeholder={t(`community.placeholders.${type}`)}
        value={body}
        onChange={(e) => {
          setBody(e.target.value)
          setSent(false)
        }}
      />

      <div className="composer-row">
        <select aria-label={t('community.placeLabel')} value={placeId} onChange={(e) => setPlaceId(e.target.value)}>
          <option value="">{t('community.noPlace')}</option>
          {editing?.place && !places.some((p) => p.id === editing.place?.id) && (
            <option value={editing.place.id}>{editing.place[lang]}</option>
          )}
          {sortedPlaces.map((p) => <option key={p.id} value={p.id}>{p.name[lang]}</option>)}
        </select>
        <span className={left < 0 ? 'counter over' : 'counter'} aria-live="polite">{left}</span>
      </div>

      {error && <div className="alert" role="alert"><Icon name="alert" size={18} /> {error}</div>}
      {sent && <div className="alert ok" role="status"><Icon name="check" size={18} /> {t('community.posted')}</div>}

      <div className="composer-actions">
        {editing && <button type="button" className="btn secondary sm" onClick={onDone}>{t('community.cancel')}</button>}
        <button className="btn sm" disabled={busy || tooShort || left < 0}>
          {busy ? <span className="spinner" /> : <Icon name={editing ? 'check' : 'send'} size={18} className="flip" />}
          {editing ? t('community.save') : t('community.post')}
        </button>
      </div>
      {!editing && <p className="note"><Icon name="shield" size={14} /> {t('community.guidelines')}</p>}
    </form>
  )
}
