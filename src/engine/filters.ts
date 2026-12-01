import { haversineKm, koordinatValid } from './geo'
import { cekBuka, sisaMenit } from './time'
import type { Place, Preferensi } from './types'

export type AlasanTolak = 'tidak_di_tempat' | 'koordinat_tidak_valid' | 'terlalu_mahal' | 'terlalu_jauh' | 'tutup'

export const LABEL_ALASAN: Record<AlasanTolak, string> = {
  tidak_di_tempat: 'Tidak bisa dikunjungi di tempat',
  koordinat_tidak_valid: 'Koordinat tidak valid',
  terlalu_mahal: 'Harga minimum di atas batas harga',
  terlalu_jauh: 'Lebih jauh dari jarak maksimum',
  tutup: 'Tutup pada waktu kunjungan',
}

export interface Kandidat {
  place: Place
  jarakKm: number
  sisaMenit: number
}

export interface Ditolak {
  place: Place
  /** Semua alasan yang berlaku (bisa lebih dari satu). */
  alasan: AlasanTolak[]
}

/**
 * Filter keras: bisa_di_tempat, koordinat valid, harga_min <= harga maks pengguna,
 * jarak <= jarak maks (bila > 0), dan buka pada waktu kunjungan (24 jam selalu lolos).
 */
export function filterKeras(places: readonly Place[], pref: Preferensi): { kandidat: Kandidat[]; ditolak: Ditolak[] } {
  const kandidat: Kandidat[] = []
  const ditolak: Ditolak[] = []
  for (const place of places) {
    const alasan: AlasanTolak[] = []
    if (!place.bisaDiTempat) alasan.push('tidak_di_tempat')
    const valid = koordinatValid(place.lat, place.lng)
    if (!valid) alasan.push('koordinat_tidak_valid')
    if (place.hargaMin > pref.hargaMaks) alasan.push('terlalu_mahal')
    const jarakKm = valid ? haversineKm(pref.lokasi, place) : Number.NaN
    if (valid && pref.jarakMaksKm > 0 && jarakKm > pref.jarakMaksKm) alasan.push('terlalu_jauh')
    const status = cekBuka(place, pref.hari, pref.jamKunjungan)
    if (!status.terbuka) alasan.push('tutup')
    if (alasan.length > 0) ditolak.push({ place, alasan })
    else kandidat.push({ place, jarakKm, sisaMenit: sisaMenit(status.tutupMenit, pref.jamKunjungan, pref.jamPulang) })
  }
  return { kandidat, ditolak }
}
