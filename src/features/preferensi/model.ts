// Model formulir Preferensi dan konversi ke tipe mesin. Murni.
import { BOBOT_DEFAULT } from '@/engine/rules'
import { hariDariDate, formatJam, menitDariDate, parseJam, MENIT_SEHARI } from '@/engine/time'
import type { Bobot, Hari, LatLng, Preferensi } from '@/engine/types'
import { klemRentang, type RentangHarga } from './harga'

export const JARAK_MAKS_INPUT_KM = 20_000
export const JARAK_BAWAAN_KM = 5

export interface FormPref {
  hari: Hari
  /** "HH:MM"; teks agar ketikan setengah jadi tidak hilang. */
  jamKunjungan: string
  jamPulang: string
  harga: RentangHarga
  /** true = "Semua jarak" (jarakMaksKm = 0 di mesin). */
  jarakSemua: boolean
  jarakKm: number
  bobot: Bobot
}

export interface GalatForm {
  lokasi?: string
  jamKunjungan?: string
  jamPulang?: string
  jarak?: string
}

/** Pulang bawaan: 2 jam setelah jam kunjungan. */
export const jamPulangBawaan = (jamKunjungan: string): string => {
  const m = parseJam(jamKunjungan)
  return formatJam(((m ?? 0) + 120) % MENIT_SEHARI)
}

export function formAwal(batas: RentangHarga, sekarang: Date): FormPref {
  const jam = formatJam(menitDariDate(sekarang))
  return {
    hari: hariDariDate(sekarang),
    jamKunjungan: jam,
    jamPulang: jamPulangBawaan(jam),
    harga: klemRentang({ ...batas }, batas),
    jarakSemua: true,
    jarakKm: JARAK_BAWAAN_KM,
    bobot: { ...BOBOT_DEFAULT },
  }
}

/** Mengubah formulir + lokasi menjadi Preferensi mesin; bila ada galat, pref = null. */
export function keMesin(f: FormPref, lokasi: LatLng | null): { pref: Preferensi | null; galat: GalatForm } {
  const galat: GalatForm = {}
  if (!lokasi) galat.lokasi = 'Pilih lokasi lebih dulu (GPS, klik peta, atau isi koordinat).'
  const kunjungan = parseJam(f.jamKunjungan)
  const pulang = parseJam(f.jamPulang)
  if (kunjungan === null || kunjungan >= MENIT_SEHARI) galat.jamKunjungan = 'Isi jam kunjungan dengan format JJ:MM.'
  if (pulang === null || pulang >= MENIT_SEHARI) galat.jamPulang = 'Isi jam pulang dengan format JJ:MM.'
  if (!f.jarakSemua && !(Number.isFinite(f.jarakKm) && f.jarakKm > 0 && f.jarakKm <= JARAK_MAKS_INPUT_KM)) {
    galat.jarak = `Jarak maksimum harus lebih dari 0 dan paling banyak ${JARAK_MAKS_INPUT_KM} km, atau pilih "Semua jarak".`
  }
  if (Object.keys(galat).length > 0 || !lokasi || kunjungan === null || pulang === null) return { pref: null, galat }
  return {
    pref: {
      lokasi,
      hari: f.hari,
      jamKunjungan: kunjungan,
      jamPulang: pulang,
      hargaMin: f.harga.min,
      hargaMaks: f.harga.maks,
      jarakMaksKm: f.jarakSemua ? 0 : f.jarakKm,
      bobot: { ...f.bobot },
    },
    galat,
  }
}
