// Rentang harga: format Rp, parsing, batas dari data, penjepitan. Murni.
import { parseAngka } from '@/data/numbers'
import type { Place } from '@/engine/types'

export interface RentangHarga { min: number; maks: number }

export function formatRp(n: number): string {
  const bulat = Math.round(n)
  const s = String(Math.abs(bulat)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return `${bulat < 0 ? '-' : ''}Rp ${s}`
}

/** "Rp 25.000", "25000", "25,000" -> 25000; null bila bukan angka tidak negatif. */
export function parseRp(teks: string): number | null {
  const n = parseAngka(teks, 'bulat')
  return n !== null && n >= 0 ? Math.round(n) : null
}

/** Besar langkah handle/panah keyboard menurut lebar rentang data. */
export function langkahHarga(batas: RentangHarga): number {
  const lebar = batas.maks - batas.min
  if (lebar >= 500_000) return 10_000
  if (lebar >= 100_000) return 5_000
  if (lebar >= 20_000) return 1_000
  return 500
}

/** Batas slider dari data: harga_min terendah sampai harga_max tertinggi, dibulatkan ke langkah. */
export function batasDariData(places: readonly Place[]): RentangHarga {
  if (places.length === 0) return { min: 0, maks: 0 }
  let lo = Infinity
  let hi = -Infinity
  for (const p of places) {
    if (Number.isFinite(p.hargaMin)) lo = Math.min(lo, p.hargaMin)
    if (Number.isFinite(p.hargaMax)) hi = Math.max(hi, p.hargaMax)
  }
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) return { min: 0, maks: 0 }
  hi = Math.max(hi, lo)
  const langkah = langkahHarga({ min: lo, maks: hi })
  const min = Math.floor(lo / langkah) * langkah
  let maks = Math.ceil(hi / langkah) * langkah
  if (maks <= min) maks = min + langkah
  return { min, maks }
}

/** Menjepit rentang ke batas, membulatkan ke langkah, dan menjamin min <= maks. */
export function klemRentang(r: RentangHarga, batas: RentangHarga, langkah = langkahHarga(batas)): RentangHarga {
  const snap = (x: number) => {
    const v = Number.isFinite(x) ? x : batas.min
    const bulat = batas.min + Math.round((v - batas.min) / langkah) * langkah
    return Math.min(batas.maks, Math.max(batas.min, bulat))
  }
  const min = snap(r.min)
  const maks = snap(r.maks)
  return min <= maks ? { min, maks } : { min: maks, maks: min }
}
