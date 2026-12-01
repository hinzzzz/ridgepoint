import 'leaflet/dist/leaflet.css'
import { useEffect, useMemo } from 'react'
import * as L from 'leaflet'
import { CircleMarker, MapContainer, Marker, TileLayer, Tooltip, useMap, useMapEvents } from 'react-leaflet'
import { koordinatValid } from '@/engine/geo'
import type { LatLng, Place } from '@/engine/types'
import { S } from '@/lib/strings'
import type { SumberLokasi } from './lokasi'

// Ikon HTML sendiri: menghindari masalah path gambar marker bawaan Leaflet di bundler.
const IKON_PIN = L.divIcon({ className: 'pin-lokasi', html: '<span></span>', iconSize: [28, 28], iconAnchor: [14, 14] })
const PUSAT_BAWAAN: [number, number] = [-2.5, 118]

interface Props {
  places: readonly Place[]
  idLolos: ReadonlySet<number> | null
  lokasi: LatLng | null
  sumber: SumberLokasi | null
  onPilih: (l: LatLng) => void
}

function KlikPeta({ onPilih }: { onPilih: (l: LatLng) => void }) {
  useMapEvents({ click: (e) => onPilih({ lat: e.latlng.lat, lng: e.latlng.lng }) })
  return null
}

/** Mengatur tampilan awal (lokasi atau seluruh data) dan terbang ke lokasi yang datang dari GPS/manual. */
function Pemandu({ titik, lokasi, sumber }: { titik: [number, number][]; lokasi: LatLng | null; sumber: SumberLokasi | null }) {
  const map = useMap()
  useEffect(() => {
    if (lokasi) map.setView([lokasi.lat, lokasi.lng], 13)
    else if (titik.length > 0) map.fitBounds(L.latLngBounds(titik), { padding: [24, 24], maxZoom: 14 })
    // Hanya saat pertama dipasang.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => {
    if (lokasi && sumber !== 'peta') map.setView([lokasi.lat, lokasi.lng], Math.max(map.getZoom(), 13))
  }, [lokasi, sumber, map])
  return null
}

export default function PetaLokasi({ places, idLolos, lokasi, sumber, onPilih }: Props) {
  const titik = useMemo(
    () => places.filter((p) => koordinatValid(p.lat, p.lng)).map((p) => [p.lat, p.lng] as [number, number]),
    [places],
  )
  return (
    <div role="group" aria-label={S.pref.lokasi.petaLabel} className="peta-biru overflow-hidden rounded-lg border border-line">
      <MapContainer center={PUSAT_BAWAAN} zoom={5} preferCanvas className="h-72 w-full lg:h-96">
        <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" maxZoom={19} />
        <KlikPeta onPilih={onPilih} />
        <Pemandu titik={titik} lokasi={lokasi} sumber={sumber} />
        {places.filter((p) => koordinatValid(p.lat, p.lng)).map((p) => {
          const lolos = idLolos === null || idLolos.has(p.id)
          return (
            <CircleMarker
              key={p.id}
              center={[p.lat, p.lng]}
              radius={lolos ? 5 : 4}
              interactive
              bubblingMouseEvents
              pathOptions={{ color: '#091d36', weight: lolos ? 1.5 : 1, fillColor: lolos ? '#5e83ba' : '#c2d2e9', fillOpacity: lolos ? 0.95 : 0.7, opacity: lolos ? 0.9 : 0.5 }}
            >
              <Tooltip>{p.nama}</Tooltip>
            </CircleMarker>
          )
        })}
        {lokasi && <Marker position={[lokasi.lat, lokasi.lng]} icon={IKON_PIN} interactive={false} keyboard={false} />}
      </MapContainer>
    </div>
  )
}
