// Saran penyebab bila 0 tempat lolos filter keras. Murni.
import { filterKeras } from '@/engine/filters'
import { formatJam } from '@/engine/time'
import { NAMA_HARI, type Place, type Preferensi } from '@/engine/types'
import { koordinatValid } from '@/engine/geo'
import { formatRp } from './harga'

export interface Saran { kode: 'data_kosong' | 'tidak_di_tempat' | 'harga' | 'jarak' | 'harga_jarak' | 'waktu' | 'umum'; pesan: string }

const TANPA_BATAS_HARGA = Number.MAX_SAFE_INTEGER
const fmtKm = (km: number) => `${(Math.ceil(km * 10) / 10).toLocaleString('id-ID')} km`

export function saranNol(places: readonly Place[], pref: Preferensi): Saran[] {
  if (places.length === 0) return [{ kode: 'data_kosong', pesan: 'Belum ada data tempat yang valid.' }]
  const layak = places.filter((p) => p.bisaDiTempat && koordinatValid(p.lat, p.lng))
  if (layak.length === 0) return [{ kode: 'tidak_di_tempat', pesan: 'Tidak ada tempat di data yang bisa dikunjungi langsung (bisa_di_tempat = Ya) dengan koordinat valid.' }]

  const saran: Saran[] = []
  const longgarHarga = filterKeras(places, { ...pref, hargaMaks: TANPA_BATAS_HARGA }).kandidat
  if (longgarHarga.length > 0) {
    const termurah = Math.min(...longgarHarga.map((k) => k.place.hargaMin))
    saran.push({ kode: 'harga', pesan: `Harga maksimum terlalu rendah: tempat yang memenuhi syarat lain mulai dari ${formatRp(termurah)}.` })
  }
  if (pref.jarakMaksKm > 0) {
    const longgarJarak = filterKeras(places, { ...pref, jarakMaksKm: 0 }).kandidat
    if (longgarJarak.length > 0) {
      const terdekat = Math.min(...longgarJarak.map((k) => k.jarakKm))
      saran.push({ kode: 'jarak', pesan: `Jarak maksimum terlalu kecil: tempat terdekat yang memenuhi syarat lain berjarak ${fmtKm(terdekat)}.` })
    }
    if (saran.length === 0 && filterKeras(places, { ...pref, jarakMaksKm: 0, hargaMaks: TANPA_BATAS_HARGA }).kandidat.length > 0) {
      saran.push({ kode: 'harga_jarak', pesan: 'Batas harga dan jarak maksimum sama-sama terlalu ketat; longgarkan salah satunya.' })
    }
  }
  if (saran.length === 0) {
    const tutup = filterKeras(layak, { ...pref, hargaMaks: TANPA_BATAS_HARGA, jarakMaksKm: 0 })
    if (tutup.kandidat.length === 0) {
      saran.push({ kode: 'waktu', pesan: `Tidak ada tempat yang buka pada ${NAMA_HARI[pref.hari]} pukul ${formatJam(pref.jamKunjungan)}. Coba ganti hari atau jam kunjungan.` })
    }
  }
  if (saran.length === 0) saran.push({ kode: 'umum', pesan: 'Kombinasi pilihan saat ini tidak meloloskan satu pun tempat. Longgarkan harga, jarak, atau ubah waktu kunjungan.' })
  return saran
}
