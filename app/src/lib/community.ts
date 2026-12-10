import {
  collection, deleteDoc, doc, getDoc, onSnapshot, query, serverTimestamp, setDoc, updateDoc, where, writeBatch,
  type DocumentSnapshot, type Timestamp,
} from 'firebase/firestore'
import { db } from './db'
import type { Role } from '../hooks/authContext'
import type { IconName } from '../components/Icon'

// The community board. Every rule here is also enforced in firestore.rules; these checks only fail early.

export const POST_TYPES = ['update', 'offer', 'event', 'question', 'tip'] as const
export type PostType = (typeof POST_TYPES)[number]
export const REPORT_REASONS = ['spam', 'offensive', 'misleading', 'other'] as const
export type ReportReason = (typeof REPORT_REASONS)[number]

export const TYPE_ICON: Record<PostType, IconName> = {
  update: 'chat', offer: 'tag', event: 'calendar', question: 'help', tip: 'bulb',
}

export const MAX_BODY = 500
export const MIN_BODY = 3
/** Seconds between two posts from the same account. Must match post_limits in firestore.rules. */
export const COOLDOWN_S = 30

export type PostPlace = { id: string; en: string; ar: string }
export type Post = {
  id: string
  authorId: string
  authorName: string | null
  authorRole: Role
  type: PostType
  body: string
  place: PostPlace | null
  createdAt: Date
  editedAt?: Date
  hidden: boolean
  pinned: boolean
  official: boolean
}
export type Report = { id: string; postId: string; reporterId: string; reason: ReportReason; createdAt: Date }

/** Offers (selling something) are for vendors and the admin team only. */
export const typesFor = (role: Role | undefined): PostType[] =>
  POST_TYPES.filter((t) => t !== 'offer' || role === 'vendor' || role === 'admin')

const toDate = (v: unknown) => (v && typeof (v as Timestamp).toDate === 'function' ? (v as Timestamp).toDate() : new Date())

function toPost(snap: DocumentSnapshot): Post {
  // "estimate" fills a just-written server time locally so new posts sort to the top straight away.
  const d = snap.data({ serverTimestamps: 'estimate' }) ?? {}
  return {
    id: snap.id,
    authorId: d.authorId,
    authorName: d.authorName ?? null,
    authorRole: d.authorRole ?? 'visitor',
    type: POST_TYPES.includes(d.type) ? d.type : 'update',
    body: String(d.body ?? ''),
    place: d.place ?? null,
    createdAt: toDate(d.createdAt),
    editedAt: d.editedAt ? toDate(d.editedAt) : undefined,
    hidden: !!d.hidden,
    pinned: !!d.pinned,
    official: !!d.official,
  }
}

/** Pinned first, then newest. */
export const sortPosts = (posts: Post[]) =>
  [...posts].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt.getTime() - a.createdAt.getTime())

/**
 * Everyone sees visible posts. Admins also see hidden ones so they can restore them.
 * Sorting happens here rather than in Firestore so no composite index has to be created.
 */
export function watchPosts(includeHidden: boolean, onChange: (posts: Post[]) => void, onError: () => void) {
  const ref = collection(db, 'posts')
  return onSnapshot(
    includeHidden ? ref : query(ref, where('hidden', '==', false)),
    (snap) => onChange(sortPosts(snap.docs.map(toPost))),
    onError,
  )
}

type NewPost = { uid: string; name: string | null; role: Role; type: PostType; body: string; place: PostPlace | null }

export async function createPost({ uid, name, role, type, body, place }: NewPost) {
  const batch = writeBatch(db)
  // The rules only accept a post if this timestamp is written in the same batch and the last one is old enough.
  batch.set(doc(db, 'post_limits', uid), { last: serverTimestamp() })
  batch.set(doc(collection(db, 'posts')), {
    authorId: uid, authorName: name, authorRole: role, type, body: body.trim(), place,
    createdAt: serverTimestamp(), hidden: false, pinned: false, official: false,
  })
  await batch.commit()
  localStorage.setItem('community:lastPost', String(Date.now()))
}

/** Seconds left before this device may post again (a hint; the rules have the final say). */
export function cooldownLeft() {
  const last = Number(localStorage.getItem('community:lastPost') ?? 0)
  return Math.max(0, Math.ceil(COOLDOWN_S - (Date.now() - last) / 1000))
}

export const editPost = (id: string, changes: { type: PostType; body: string; place: PostPlace | null }) =>
  updateDoc(doc(db, 'posts', id), { ...changes, body: changes.body.trim(), editedAt: serverTimestamp() })

export const deletePost = (id: string) => deleteDoc(doc(db, 'posts', id))

/** One report per person per post: the document id is fixed, and the rules refuse a second write. */
export const reportPost = (postId: string, uid: string, reason: ReportReason) =>
  setDoc(doc(db, 'reports', `${postId}_${uid}`), { postId, reporterId: uid, reason, createdAt: serverTimestamp() })

// ---- Admin moderation --------------------------------------------------

type Flags = Partial<Pick<Post, 'hidden' | 'pinned' | 'official'>>

export const moderate = (id: string, adminId: string, flags: Flags) =>
  updateDoc(doc(db, 'posts', id), { ...flags, moderatedBy: adminId, moderatedAt: serverTimestamp() })

export function watchReports(onChange: (reports: Report[]) => void, onError: () => void) {
  return onSnapshot(
    collection(db, 'reports'),
    (snap) => onChange(snap.docs.map((d) => {
      const r = d.data({ serverTimestamps: 'estimate' })
      return { id: d.id, postId: r.postId, reporterId: r.reporterId, reason: r.reason, createdAt: toDate(r.createdAt) }
    })),
    onError,
  )
}

export async function loadPost(id: string) {
  const snap = await getDoc(doc(db, 'posts', id))
  return snap.exists() ? toPost(snap) : null
}

/** Resolve a set of reports: optionally hide or delete the post, then clear the reports. */
export async function resolveReports(postId: string, reportIds: string[], adminId: string, action: 'keep' | 'hide' | 'delete', postExists: boolean) {
  const batch = writeBatch(db)
  if (postExists && action === 'hide') batch.update(doc(db, 'posts', postId), { hidden: true, moderatedBy: adminId, moderatedAt: serverTimestamp() })
  if (postExists && action === 'delete') batch.delete(doc(db, 'posts', postId))
  reportIds.forEach((id) => batch.delete(doc(db, 'reports', id)))
  await batch.commit()
}

// ---- Formatting ----------------------------------------------------------

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [['day', 86400], ['hour', 3600], ['minute', 60]]

export function timeAgo(date: Date, lang: string) {
  const s = Math.round((date.getTime() - Date.now()) / 1000)
  const rtf = new Intl.RelativeTimeFormat(lang === 'ar' ? 'ar-AE' : 'en-GB', { numeric: 'auto' })
  if (Math.abs(s) >= 7 * 86400) return date.toLocaleDateString(lang === 'ar' ? 'ar-AE' : 'en-GB', { day: 'numeric', month: 'short' })
  for (const [unit, size] of UNITS) if (Math.abs(s) >= size) return rtf.format(Math.round(s / size), unit)
  return rtf.format(0, 'second')
}
