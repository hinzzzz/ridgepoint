import type { Hari, JamBuka, Place } from './types'

export const MENIT_SEHARI = 1440
/** Nilai "sisa menit" untuk tempat buka 24 jam (tak terbatas, dibatasi satu hari). */
export const SISA_24_JAM = MENIT_SEHARI

/**
 * Mengurai jam "HH:MM" (juga "H:MM", "HH.MM", "HH:MM:SS") menjadi menit sejak 00:00.
 * "24:00" diterima (= 1440). Mengembalikan null bila format salah.
 */
export function parseJam(teks: string): number | null {
  const m = /^(\d{1,2})[:.](\d{2})(?::\d{2})?$/.exec(teks.trim())
  if (!m) return null
  const h = Number(m[1])
  const mnt = Number(m[2])
  if (mnt > 59 || h > 24 || (h === 24 && mnt !== 0)) return null
  return h * 60 + mnt
}

/** Menit -> "HH:MM" (dibungkus modulo 24 jam, jadi 1440 tampil "00:00"). */
export function formatJam(menit: number): string {
  const m = ((Math.round(menit) % MENIT_SEHARI) + MENIT_SEHARI) % MENIT_SEHARI
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}

/** Hari dalam seminggu dari Date lokal; 0 = Senin … 6 = Minggu (getDay() JS: 0 = Minggu). */
export function hariDariDate(d: Date): Hari {
  return ((d.getDay() + 6) % 7) as Hari
}

export function menitDariDate(d: Date): number {
  return d.getHours() * 60 + d.getMinutes()
}

/**
 * Mengubah jam buka/tutup menjadi interval menurut garis waktu hari itu.
 * Bila tutup <= buka (mis. 18:00–02:00, atau tutup "00:00"), tutup jatuh pada hari berikutnya
 * (akhir + 1440). Buka 00:00 & tutup 00:00 berarti sehari penuh.
 */
export function intervalHari(j: JamBuka): { mulai: number; akhir: number } {
  return { mulai: j.buka, akhir: j.tutup <= j.buka ? j.tutup + MENIT_SEHARI : j.tutup }
}

export interface StatusBuka {
  terbuka: boolean
  /** Waktu tutup pada garis waktu hari kunjungan (bisa > 1440); null bila tutup atau 24 jam. */
  tutupMenit: number | null
}

/**
 * Apakah tempat buka pada (hari, menit)? Memperhitungkan interval hari sebelumnya yang melewati
 * tengah malam. Batas: buka <= menit < tutup. Tempat 24 jam selalu terbuka.
 */
export function cekBuka(p: Pick<Place, 'buka24Jam' | 'jam'>, hari: Hari, menit: number): StatusBuka {
  if (p.buka24Jam) return { terbuka: true, tutupMenit: null }
  let tutup: number | null = null
  const hariIni = p.jam[hari]
  if (hariIni) {
    const { mulai, akhir } = intervalHari(hariIni)
    if (menit >= mulai && menit < akhir) tutup = akhir
  }
  const kemarin = p.jam[(hari + 6) % 7]
  if (kemarin) {
    const { akhir } = intervalHari(kemarin)
    if (akhir > MENIT_SEHARI && menit + MENIT_SEHARI < akhir) {
      const t = akhir - MENIT_SEHARI
      if (tutup === null || t > tutup) tutup = t
    }
  }
  return { terbuka: tutup !== null, tutupMenit: tutup }
}

/**
 * Sisa menit antara jam pulang dan jam tutup (>= 0). Jam pulang yang lebih kecil dari jam
 * kunjungan dianggap keesokan harinya. tutupMenit null (24 jam) -> SISA_24_JAM.
 */
export function sisaMenit(tutupMenit: number | null, jamKunjungan: number, jamPulang: number): number {
  if (tutupMenit === null) return SISA_24_JAM
  const pulang = jamPulang < jamKunjungan ? jamPulang + MENIT_SEHARI : jamPulang
  return Math.max(0, tutupMenit - pulang)
}
