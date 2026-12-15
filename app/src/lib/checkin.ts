import { doc, getDoc, serverTimestamp, writeBatch } from 'firebase/firestore'
import { db } from './db'

// Points are never stored: they are worked out from the check-ins, which the security rules validate one by one.
export const POINTS_FIRST_VISIT = 50
export const POINTS_RETURN_VISIT = 10

const UAE_OFFSET_MS = 4 * 60 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

/** Day number in UAE time. The security rules compute the same number from the server clock. */
export const uaeDay = (ms = Date.now()) => Math.floor((ms + UAE_OFFSET_MS) / DAY_MS)

export type Checkin = { id: string; vendorId: string; vendorName: string; day: number }

/** Total points: a first visit to a place earns more than a return visit on another day. */
export function pointsFor(checkins: Checkin[]) {
  const seen = new Set<string>()
  let points = 0
  for (const c of [...checkins].sort((a, b) => a.day - b.day)) {
    points += seen.has(c.vendorId) ? POINTS_RETURN_VISIT : POINTS_FIRST_VISIT
    seen.add(c.vendorId)
  }
  return points
}

/** A random code that proves the visitor actually saw the vendor's QR. */
export function newCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'
  const bytes = crypto.getRandomValues(new Uint8Array(20))
  return Array.from(bytes, (b) => chars[b % chars.length]).join('')
}

// ---- Live QR codes --------------------------------------------------------
// The vendor's screen shows a new code every 30 seconds: SHA-256 of the shop's secret and the window number.
// The security rules compute the same hash from the server clock, so the secret never appears in the QR and
// a photo of the code stops working after about a minute. Works offline on the vendor's phone.
export const QR_WINDOW_MS = 30_000

export const qrWindow = (ms = Date.now()) => Math.floor(ms / QR_WINDOW_MS)

export async function liveCode(secret: string, window: number) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${secret}:${window}`))
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('')
}

/**
 * How far this phone's clock is from the real time, read from the Date header of our own site.
 * A phone set a few minutes wrong would otherwise show codes the server refuses.
 */
export async function clockOffset() {
  const before = Date.now()
  const res = await fetch(`/?clock=${before}`, { method: 'HEAD', cache: 'no-store' })
  const server = Date.parse(res.headers.get('date') ?? '')
  if (!Number.isFinite(server)) return 0
  const offset = server + 500 - (before + Date.now()) / 2
  // The header only has whole seconds, so small differences are just rounding.
  return Math.abs(offset) < 2000 ? 0 : offset
}

export const checkinUrl = (vendorId: string, code: string) =>
  `${location.origin}/checkin?v=${encodeURIComponent(vendorId)}&c=${encodeURIComponent(code)}`

/** Reads a scanned QR: our own check-in link, from any host so printed codes keep working if the domain changes. */
export function parseCheckin(text: string): { v: string; c: string } | null {
  try {
    const url = new URL(text.trim())
    const v = url.searchParams.get('v')
    const c = url.searchParams.get('c')
    if (url.pathname.endsWith('/checkin') && v && c) return { v, c }
  } catch {
    // Not a URL, so not one of our codes.
  }
  return null
}

export class CheckinError extends Error {
  reason: 'not-found' | 'not-verified' | 'own-shop' | 'invalid'
  constructor(reason: CheckinError['reason']) {
    super(reason)
    this.reason = reason
  }
}

/**
 * Records a check-in for today. Returns 'already' if this visitor already checked in at this place today.
 * The visitor's check-in and the vendor's visit counter are written together, and the rules refuse either one alone.
 */
export async function checkIn(uid: string, vendorId: string, code: string) {
  if (uid === vendorId) throw new CheckinError('own-shop')
  const vendorSnap = await getDoc(doc(db, 'vendors', vendorId)).catch(() => null)
  if (!vendorSnap?.exists()) throw new CheckinError('not-found')
  const vendor = vendorSnap.data() as { name: string; verification_tier: string }
  if (vendor.verification_tier !== 'verified' && vendor.verification_tier !== 'producer') throw new CheckinError('not-verified')

  const day = uaeDay()
  const ref = doc(db, 'users', uid, 'checkins', `${vendorId}_${day}`)
  const existing = await getDoc(ref).catch(() => null)
  if (existing?.exists()) return { status: 'already' as const, vendorName: vendor.name }

  const batch = writeBatch(db)
  batch.set(ref, { vendorId, vendorName: vendor.name, day, code, createdAt: serverTimestamp() })
  batch.set(doc(db, 'vendors', vendorId, 'visits', `${uid}_${day}`), { visitor: uid, day, createdAt: serverTimestamp() })
  try {
    await batch.commit()
  } catch (err) {
    // The rules refuse a wrong or old code, and a second check-in on the same day.
    const again = await getDoc(ref).catch(() => null)
    if (again?.exists()) return { status: 'already' as const, vendorName: vendor.name }
    if ((err as { code?: string }).code === 'permission-denied') throw new CheckinError('invalid')
    throw err
  }
  return { status: 'ok' as const, vendorName: vendor.name }
}
