import { filterKeras, type Ditolak } from './filters'
import { bangunAturan, type Rule } from './rules'
import { evaluasi, type RincianSkor } from './tsukamoto'
import type { Place, Preferensi } from './types'

export interface TempatBerperingkat {
  /** Peringkat 1..n berurutan (tie-break deterministik, tidak ada peringkat kembar). */
  peringkat: number
  place: Place
  jarakKm: number
  sisaMenit: number
  rincian: RincianSkor
}

export interface HasilPipeline {
  peringkat: TempatBerperingkat[]
  ditolak: Ditolak[]
  aturan: Rule[]
  /** Jarak maks yang benar-benar dipakai fungsi keanggotaan. */
  jarakMaksEfektifKm: number
}

/** Skor dibulatkan agar selisih galat floating-point tidak dianggap selisih nyata saat urut. */
const kunciSkor = (s: number) => Math.round(s * 1e9)

/** Urutan: skor menurun, lalu jarak menaik, lalu nama (A–Z), lalu id baris sebagai penentu terakhir. */
export function bandingkan(a: TempatBerperingkat, b: TempatBerperingkat): number {
  return (
    kunciSkor(b.rincian.skor) - kunciSkor(a.rincian.skor) ||
    a.jarakKm - b.jarakKm ||
    a.place.nama.localeCompare(b.place.nama, 'id') ||
    a.place.id - b.place.id
  )
}

/** Filter keras > skor Tsukamoto > urut. Fungsi murni; tidak mengubah masukan. */
export function jalankanPipeline(places: readonly Place[], pref: Preferensi): HasilPipeline {
  const { kandidat, ditolak } = filterKeras(places, pref)
  const aturan = bangunAturan(pref.bobot)
  const terjauh = kandidat.reduce((m, k) => Math.max(m, k.jarakKm), 0)
  const jarakMaksEfektifKm = pref.jarakMaksKm > 0 ? pref.jarakMaksKm : terjauh
  const ctx = { hargaMin: pref.hargaMin, hargaMaks: pref.hargaMaks, jarakMaksKm: jarakMaksEfektifKm }
  const hasil = kandidat.map((k): TempatBerperingkat => ({
    peringkat: 0,
    place: k.place,
    jarakKm: k.jarakKm,
    sisaMenit: k.sisaMenit,
    rincian: evaluasi(
      { harga: (k.place.hargaMin + k.place.hargaMax) / 2, jarakKm: k.jarakKm, sisaMenit: k.sisaMenit, rating: k.place.rating, ulasan: k.place.jumlahUlasan },
      ctx,
      aturan,
    ),
  }))
  hasil.sort(bandingkan)
  hasil.forEach((h, i) => { h.peringkat = i + 1 })
  return { peringkat: hasil, ditolak, aturan, jarakMaksEfektifKm }
}
