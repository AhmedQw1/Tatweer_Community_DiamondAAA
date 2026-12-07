export type LatLng = [number, number]

const R = 6371

export function distanceKm([lat1, lng1]: LatLng, [lat2, lng2]: LatLng) {
  const rad = (d: number) => (d * Math.PI) / 180
  const a =
    Math.sin(rad(lat2 - lat1) / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(a))
}

// Lowercase and strip accents/Arabic diacritics (NFKD also splits hamza-alef into a plain alef),
// then unify ya and ta-marbuta so typing "الظفره" still finds "الظفرة".
export function normalize(s: string) {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u064B-\u065F\u0670\u0300-\u036F]/g, '')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .trim()
}
