import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { divIcon } from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { MapContainer, Marker, TileLayer, ZoomControl, useMap, useMapEvents } from 'react-leaflet'
import Icon from './Icon'

type Pos = { lat: number; lng: number } | null

// Liwa, where most farms are. The map opens here until the vendor sets a pin.
const START: [number, number] = [23.13, 53.77]
const shopPin = divIcon({ className: 'pin-wrap', html: '<span class="pin c-food sel"></span>', iconSize: [32, 40], iconAnchor: [16, 40] })

const LAYERS = {
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Imagery &copy; Esri, Maxar, Earthstar Geographics',
  },
  map: {
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  },
} as const

function TapToPlace({ onPick }: { onPick: (p: { lat: number; lng: number }) => void }) {
  useMapEvents({ click: (e) => onPick({ lat: e.latlng.lat, lng: e.latlng.lng }) })
  return null
}

function FlyTo({ pos, version }: { pos: Pos; version: number }) {
  const map = useMap()
  useEffect(() => {
    if (pos && version) map.setView([pos.lat, pos.lng], Math.max(map.getZoom(), 16))
    // Only when "use my location" succeeds, not on every tap.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, version])
  return null
}

const round = (n: number) => Math.round(n * 1e5) / 1e5

/** Lets a vendor set their shop's location without typing numbers: use the phone's location, or tap the map. */
export default function LocationPicker({ value, onChange }: { value: Pos; onChange: (p: { lat: number; lng: number }) => void }) {
  const { t } = useTranslation()
  const [layer, setLayer] = useState<keyof typeof LAYERS>('satellite')
  const [locating, setLocating] = useState(false)
  const [error, setError] = useState('')
  const [flyVersion, setFlyVersion] = useState(0)
  const pick = (p: { lat: number; lng: number }) => onChange({ lat: round(p.lat), lng: round(p.lng) })

  function locate() {
    setError('')
    if (!('geolocation' in navigator)) {
      setError(t('vendor.locationDenied'))
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (p) => {
        pick({ lat: p.coords.latitude, lng: p.coords.longitude })
        setFlyVersion((v) => v + 1)
        setLocating(false)
      },
      () => {
        setError(t('vendor.locationDenied'))
        setLocating(false)
      },
      { enableHighAccuracy: true, timeout: 15000 },
    )
  }

  return (
    <fieldset className="loc-picker">
      <legend>{t('vendor.location')}</legend>
      <p className="muted">{t('vendor.locationHelp')}</p>
      <button type="button" className="btn block" onClick={locate} disabled={locating}>
        {locating ? <span className="spinner" /> : <Icon name="pin" size={18} />} {locating ? t('vendor.locating') : t('vendor.useLocation')}
      </button>
      <div className={`loc-map ${layer}`}>
        <MapContainer center={value ? [value.lat, value.lng] : START} zoom={value ? 15 : 10} zoomControl={false} className="map">
          <TileLayer key={layer} url={LAYERS[layer].url} attribution={LAYERS[layer].attribution} maxZoom={19} />
          <ZoomControl position="topright" />
          <TapToPlace onPick={pick} />
          <FlyTo pos={value} version={flyVersion} />
          {value && (
            <Marker
              position={[value.lat, value.lng]}
              icon={shopPin}
              draggable
              eventHandlers={{ dragend: (e) => pick(e.target.getLatLng()) }}
            />
          )}
        </MapContainer>
        <div className="segmented loc-layers" role="group" aria-label={t('vendor.mapStyle')}>
          <button type="button" aria-pressed={layer === 'satellite'} onClick={() => setLayer('satellite')}>{t('vendor.satellite')}</button>
          <button type="button" aria-pressed={layer === 'map'} onClick={() => setLayer('map')}>{t('vendor.street')}</button>
        </div>
      </div>
      {value ? (
        <p className="loc-status ok" role="status"><Icon name="check" size={16} /> {t('vendor.pinSet')}</p>
      ) : (
        <p className="loc-status muted" role="status"><Icon name="pin" size={16} /> {t('vendor.pinMissing')}</p>
      )}
      {error && <div className="alert" role="alert"><Icon name="alert" size={18} /> {error}</div>}
    </fieldset>
  )
}
