import type { TFunction } from 'i18next'
import type { Place } from '../data/places'
import { normalize } from './geo'

/** Searchable text for each place, in both languages, so Home and Explore match the same way. */
export function searchIndex(places: Place[], t: TFunction) {
  return new Map(
    places.map((p) => [
      p.id,
      normalize([p.name.en, p.name.ar, p.text.en, p.text.ar, t(`explore.areas.${p.area}`), t(`explore.categories.${p.category}`)].join(' ')),
    ]),
  )
}
