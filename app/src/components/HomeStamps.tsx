import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import type { Place } from '../data/places'
import { useCheckins } from '../hooks/useCheckins'
import { stampAreas } from '../lib/passport'
import StampRow from './StampRow'

/** The Home passport card's stamps, filled in from the visitor's real check-ins. Loaded on demand so signed-out visitors skip Firestore. */
export default function HomeStamps({ uid, places }: { uid: string; places: Place[] }) {
  const { t } = useTranslation()
  const { items } = useCheckins(uid)
  const areas = useMemo(() => stampAreas(items, places), [items, places])
  return <StampRow earned={areas} label={t('home.stampsCount', { n: areas.size })} />
}
