// Validasi dan parsing koordinat manual (tanpa React).
import { koordinatValid } from '@/engine/geo'
import { parseAngka } from '@/data/numbers'
import type { LatLng } from '@/engine/types'

export interface HasilKoordinat {
  lokasi: LatLng | null
  galatLat?: string
  galatLng?: string
}

function bacaSatu(teks: string, nama: 'Lintang' | 'Bujur', batas: number): { n: number | null; galat?: string } {
  const t = teks.trim()
  if (t === '') return { n: null, galat: `${nama} wajib diisi.` }
  if (/[a-z]/i.test(t)) return { n: null, galat: `${nama} hanya boleh berisi angka.` }
  // Koordinat selalu desimal: "-7,756" dan "-7.756" sama-sama berarti -7,756.
  const n = parseAngka(t, 'desimal')
  if (n === null) return { n: null, galat: `${nama} harus berupa angka, mis. -7.7956.` }
  if (Math.abs(n) > batas) return { n: null, galat: `${nama} harus antara -${batas} dan ${batas}.` }
  return { n }
}

/** Mengurai dua kolom teks menjadi koordinat; pesan galat per kolom. */
export function parseKoordinat(lat: string, lng: string): HasilKoordinat {
  const a = bacaSatu(lat, 'Lintang', 90)
  const b = bacaSatu(lng, 'Bujur', 180)
  if (a.n === null || b.n === null || !koordinatValid(a.n, b.n)) return { lokasi: null, galatLat: a.galat, galatLng: b.galat }
  return { lokasi: { lat: a.n, lng: b.n } }
}

/** Menampilkan angka koordinat dengan 5 desimal (±1 m) tanpa nol berlebih. */
export const formatKoordinat = (n: number): string => String(Number(n.toFixed(5)))
