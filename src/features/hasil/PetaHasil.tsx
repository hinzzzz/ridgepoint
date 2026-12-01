import 'leaflet/dist/leaflet.css'
import { useEffect, useMemo } from 'react'
import * as L from 'leaflet'
import { CircleMarker, MapContainer, Marker, TileLayer, Tooltip, useMap } from 'react-leaflet'
import type { TempatBerperingkat } from '@/engine/pipeline'
import type { LatLng } from '@/engine/types'
import { S } from '@/lib/strings'

/** Penanda bernomor dibuat hanya untuk sekian teratas; sisanya titik kecil agar DOM tetap ringan. */
export const BATAS_PIN = 50

const IKON_POSISI = L.divIcon({ className: 'pin-posisi', html: '<span></span>', iconSize: [18, 18], iconAnchor: [9, 9] })
// Isi HTML hanya angka peringkat (bukan teks dari berkas pengguna).
const ikonNomor = (n: number, aktif: boolean) =>
  L.divIcon({ className: `pin-nomor${aktif ? ' aktif' : ''}`, html: `<span>${Math.floor(n)}</span>`, iconSize: [30, 30], iconAnchor: [15, 15] })

function Pemandu({ titik, terpilih }: { titik: [number, number][]; terpilih: [number, number] | null }) {
  const map = useMap()
  useEffect(() => {
    if (titik.length > 0) map.fitBounds(L.latLngBounds(titik), { padding: [40, 40], maxZoom: 15 })
    // hanya saat pertama dipasang / daftar titik berganti
  }, [map, titik])
  useEffect(() => {
    if (terpilih) map.panTo(terpilih, { animate: !window.matchMedia('(prefers-reduced-motion: reduce)').matches })
  }, [map, terpilih])
  useEffect(() => {
    const el = map.getContainer()
    const ro = new ResizeObserver(() => map.invalidateSize())
    ro.observe(el)
    return () => ro.disconnect()
  }, [map])
  return null
}

interface Props {
  hasil: readonly TempatBerperingkat[]
  lokasi: LatLng
  terpilih: number | null
  onPilih: (id: number) => void
}

export default function PetaHasil({ hasil, lokasi, terpilih, onPilih }: Props) {
  const bernomor = useMemo(() => hasil.slice(0, BATAS_PIN), [hasil])
  const sisa = useMemo(() => hasil.slice(BATAS_PIN), [hasil])
  const titik = useMemo(() => [[lokasi.lat, lokasi.lng], ...bernomor.map((t) => [t.place.lat, t.place.lng] as [number, number])] as [number, number][], [lokasi, bernomor])
  const pilih = hasil.find((t) => t.place.id === terpilih)
  const posisiPilih = useMemo<[number, number] | null>(() => (pilih ? [pilih.place.lat, pilih.place.lng] : null), [pilih])
  return (
    <div role="group" aria-label={S.hasil.peta.label} className="peta-biru isolate h-full w-full overflow-hidden rounded-lg border border-line">
      <MapContainer center={[lokasi.lat, lokasi.lng]} zoom={13} preferCanvas className="h-full min-h-[18rem] w-full">
        <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" maxZoom={19} />
        <Pemandu titik={titik} terpilih={posisiPilih} />
        {sisa.map((t) => (
          <CircleMarker
            key={t.place.id} center={[t.place.lat, t.place.lng]} radius={t.place.id === terpilih ? 8 : 4}
            pathOptions={{ color: '#091d36', weight: 1, fillColor: t.place.id === terpilih ? '#5e83ba' : '#c2d2e9', fillOpacity: 0.9 }}
            eventHandlers={{ click: () => onPilih(t.place.id) }}
          >
            <Tooltip>{`${t.peringkat}. ${t.place.nama}`}</Tooltip>
          </CircleMarker>
        ))}
        {bernomor.map((t) => (
          <Marker
            key={`${t.place.id}-${t.place.id === terpilih ? 'a' : 'n'}`} position={[t.place.lat, t.place.lng]}
            icon={ikonNomor(t.peringkat, t.place.id === terpilih)} title={`${t.peringkat}. ${t.place.nama}`} alt={`Peringkat ${t.peringkat}: ${t.place.nama}`}
            zIndexOffset={t.place.id === terpilih ? 1000 : 1000 - t.peringkat} keyboard={t.peringkat <= 10}
            eventHandlers={{ click: () => onPilih(t.place.id) }}
          />
        ))}
        <Marker position={[lokasi.lat, lokasi.lng]} icon={IKON_POSISI} interactive={false} keyboard={false} title={S.hasil.peta.posisi} />
      </MapContainer>
    </div>
  )
}
