import type { AreaId, Place } from '../data/places'
import type { Checkin } from './checkin'

/** Regions where the visitor has checked in at least once, from their check-ins and the live list of places. */
export function stampAreas(checkins: Checkin[], places: Place[]) {
  const areaOf = new Map(places.map((p) => [p.id, p.area]))
  const areas = new Set<AreaId>()
  for (const c of checkins) {
    const area = areaOf.get(`v-${c.vendorId}`)
    if (area) areas.add(area)
  }
  return areas
}
