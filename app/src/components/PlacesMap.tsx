import { useEffect } from 'react'
import { divIcon, latLngBounds, type DivIcon } from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { MapContainer, Marker, TileLayer, ZoomControl, useMap } from 'react-leaflet'
import type { Place } from '../data/places'
import type { LatLng } from '../lib/geo'

interface Props {
  places: Place[]
  selected?: Place
  fit: LatLng[]
  me: LatLng | null
  lang: 'en' | 'ar'
  onSelect: (id: string) => void
}

const icons = new Map<string, DivIcon>()
function pin(category: string, selected: boolean) {
  const key = category + (selected ? '*' : '')
  let icon = icons.get(key)
  if (!icon) {
    icon = divIcon({
      className: 'pin-wrap',
      html: `<span class="pin c-${category}${selected ? ' sel' : ''}"></span>`,
      iconSize: [32, 40],
      iconAnchor: [16, 40],
    })
    icons.set(key, icon)
  }
  return icon
}
const meIcon = divIcon({ className: 'pin-wrap', html: '<span class="me"></span>', iconSize: [22, 22], iconAnchor: [11, 11] })

function Camera({ fit, selected }: { fit: LatLng[]; selected?: Place }) {
  const map = useMap()

  useEffect(() => {
    if (fit.length) map.fitBounds(latLngBounds(fit), { padding: [48, 48], maxZoom: 12 })
  }, [map, fit])

  useEffect(() => {
    if (!selected) return
    const zoom = Math.max(map.getZoom(), 11)
    // The details sheet covers the lower part of the map, so keep the pin in the upper part.
    const center = map.unproject(map.project([selected.lat, selected.lng], zoom).add([0, map.getSize().y * 0.2]), zoom)
    map.setView(center, zoom)
  }, [map, selected])

  return null
}

export default function PlacesMap({ places, selected, fit, me, lang, onSelect }: Props) {
  return (
    <MapContainer center={[23.6, 53.2]} zoom={7} zoomControl={false} minZoom={5} className="map">
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        maxZoom={19}
      />
      <ZoomControl position="topright" />
      <Camera fit={fit} selected={selected} />
      {places.map((p) => (
        <Marker
          key={p.id}
          position={[p.lat, p.lng]}
          icon={pin(p.category, p.id === selected?.id)}
          title={p.name[lang]}
          zIndexOffset={p.id === selected?.id ? 1000 : 0}
          eventHandlers={{ click: () => onSelect(p.id) }}
        />
      ))}
      {me && <Marker position={me} icon={meIcon} interactive={false} keyboard={false} zIndexOffset={2000} />}
    </MapContainer>
  )
}
