import { collection, doc, getDoc, onSnapshot, query, where } from 'firebase/firestore'
import { db } from './db'
import { AREA_CENTERS, type AreaId, type CategoryId, type Place } from '../data/places'
import type { Vendor } from '../hooks/useVendor'

// Vendors pick from their own product categories; Explore groups them into its broader ones.
const CATEGORY_MAP: Record<string, CategoryId> = {
  dates: 'food', camel_dairy: 'food', honey: 'food', food: 'food',
  sadu: 'crafts', other: 'crafts', experience: 'heritage',
}

function nearestArea(lat: number, lng: number): AreaId {
  let best: AreaId = 'madinat-zayed'
  let bestD = Infinity
  for (const [id, [aLat, aLng]] of Object.entries(AREA_CENTERS) as [AreaId, [number, number]][]) {
    const d = (aLat - lat) ** 2 + (aLng - lng) ** 2
    if (d < bestD) {
      bestD = d
      best = id
    }
  }
  return best
}

function toPlace(id: string, v: Vendor): Place | null {
  const lat = Number(v.lat)
  const lng = Number(v.lng)
  if (!v.name || !Number.isFinite(lat) || !Number.isFinite(lng)) return null
  // English and Arabic each fall back to the other, so a shop with only one language still shows everywhere.
  const nameEn = v.name || v.name_ar || ''
  const nameAr = v.name_ar || v.name
  const storyEn = v.story || v.story_ar || v.village || ''
  const storyAr = v.story_ar || v.story || v.village || ''
  return {
    id: `v-${id}`,
    category: CATEGORY_MAP[v.category] ?? 'crafts',
    area: nearestArea(lat, lng),
    lat,
    lng,
    tier: v.verification_tier,
    name: { en: nameEn, ar: nameAr },
    text: { en: storyEn, ar: storyAr },
    whatsapp: v.whatsapp || undefined,
    thumb: v.thumb || undefined,
  }
}

/** Live list of vendors an admin has verified. Calls onError if Firestore can't be reached or the rules refuse. */
export function watchVerifiedVendors(onChange: (places: Place[]) => void, onError: () => void) {
  return onSnapshot(
    query(collection(db, 'vendors'), where('verification_tier', 'in', ['verified', 'producer'])),
    (snap) => onChange(snap.docs.map((d) => toPlace(d.id, d.data() as Vendor)).filter((p): p is Place => p !== null)),
    onError,
  )
}

/** A vendor's full-size photo, or null. Loaded only when someone opens the shop, since it can be ~250 KB. */
export async function loadVendorPhoto(vendorId: string) {
  const snap = await getDoc(doc(db, 'vendor_photos', vendorId)).catch(() => null)
  const data = snap?.data()?.data
  return typeof data === 'string' ? data : null
}
