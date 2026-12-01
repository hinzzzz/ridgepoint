// Pembantu untuk tes (bukan bagian logika aplikasi).
import { BOBOT_DEFAULT } from './rules'
import type { JamBuka, Place, Preferensi } from './types'

export const PUSAT = { lat: -7.7956, lng: 110.3695 }

export function buatTempat(o: Partial<Place> = {}): Place {
  const siang: JamBuka = { buka: 8 * 60, tutup: 23 * 60 }
  return {
    id: 2, nama: 'Tempat', hargaMin: 20000, hargaMax: 40000, rating: 4.5, jumlahUlasan: 400,
    lat: PUSAT.lat, lng: PUSAT.lng, bisaDiTempat: true, buka24Jam: false,
    jam: [siang, siang, siang, siang, siang, siang, siang], alamat: '', linkMaps: '', ...o,
  }
}

export function buatPref(o: Partial<Preferensi> = {}): Preferensi {
  return {
    lokasi: PUSAT, hari: 2, jamKunjungan: 19 * 60, jamPulang: 21 * 60,
    hargaMin: 10000, hargaMaks: 100000, jarakMaksKm: 10, bobot: { ...BOBOT_DEFAULT }, ...o,
  }
}

/** PRNG deterministik (mulberry32). */
export function acak(seed: number): () => number {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Buffer/Uint8Array -> Blob (salinan ke ArrayBuffer biasa agar lolos pengecekan tipe). */
export const keBlob = (b: Uint8Array): Blob => new Blob([new Uint8Array(b)])
