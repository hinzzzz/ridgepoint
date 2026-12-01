import { muHarga, muJam, muJarak, muPopularitas, type Keanggotaan, type KeanggotaanPopularitas } from './membership'
import type { Rule } from './rules'
import { VARIABEL, type Konsekuen, type Status, type Variabel } from './types'

export const SKOR_NETRAL = 0.5

/** z dari konsekuen TINGGI (mu(z) = z  =>  z = alpha). */
export const zTinggi = (alpha: number): number => alpha
/** z dari konsekuen RENDAH (mu(z) = 1 - z  =>  z = 1 - alpha). */
export const zRendah = (alpha: number): number => 1 - alpha

/** Nilai mentah satu tempat untuk perhitungan. */
export interface Kriteria {
  harga: number
  jarakKm: number
  sisaMenit: number
  rating: number
  ulasan: number
}

/** Batas yang dipakai fungsi keanggotaan (dari preferensi pengguna). */
export interface Konteks {
  hargaMin: number
  hargaMaks: number
  /** Jarak maks efektif (sudah memperhitungkan kasus "0 = pakai jarak terjauh kandidat"). */
  jarakMaksKm: number
}

export interface Keanggotaans {
  harga: Keanggotaan & { nilai: number }
  jarak: Keanggotaan & { nilai: number }
  jam: Keanggotaan & { nilai: number }
  popularitas: KeanggotaanPopularitas & { rating: number; ulasan: number }
}

export interface RincianAturan {
  id: number
  kondisi: Record<Variabel, Status>
  /** Derajat keanggotaan tiap variabel pada status yang disyaratkan aturan ini. */
  mu: Record<Variabel, number>
  bobotBaik: number
  konsekuen: Konsekuen
  /** alpha = min(mu) (operator AND). */
  alpha: number
  z: number
  /** alpha * z, pembilang kontribusi aturan ini. */
  alphaZ: number
}

export interface RincianSkor {
  keanggotaan: Keanggotaans
  aturan: RincianAturan[]
  sumAlpha: number
  sumAlphaZ: number
  /** z* dalam 0..1. */
  zStar: number
  /** zStar * 100 (0..100). */
  skor: number
  /** true bila sum alpha = 0 sehingga dipakai skor netral 0,5. */
  netral: boolean
}

export function hitungKeanggotaan(k: Kriteria, ctx: Konteks): Keanggotaans {
  return {
    harga: { ...muHarga(k.harga, ctx.hargaMin, ctx.hargaMaks), nilai: k.harga },
    jarak: { ...muJarak(k.jarakKm, ctx.jarakMaksKm), nilai: k.jarakKm },
    jam: { ...muJam(k.sisaMenit), nilai: k.sisaMenit },
    popularitas: { ...muPopularitas(k.rating, k.ulasan), rating: k.rating, ulasan: k.ulasan },
  }
}

/** Inferensi Tsukamoto: alpha tiap aturan, z tiap aturan, lalu z* = sum(alpha*z)/sum(alpha). */
export function hitungSkor(kean: Keanggotaans, aturan: readonly Rule[]): RincianSkor {
  let sumAlpha = 0
  let sumAlphaZ = 0
  const rincian = aturan.map((r): RincianAturan => {
    const mu = {} as Record<Variabel, number>
    for (const v of VARIABEL) mu[v] = r.kondisi[v] === 'BAIK' ? kean[v].baik : kean[v].buruk
    const alpha = Math.min(mu.harga, mu.jarak, mu.jam, mu.popularitas)
    const z = r.konsekuen === 'TINGGI' ? zTinggi(alpha) : zRendah(alpha)
    sumAlpha += alpha
    sumAlphaZ += alpha * z
    return { id: r.id, kondisi: r.kondisi, mu, bobotBaik: r.bobotBaik, konsekuen: r.konsekuen, alpha, z, alphaZ: alpha * z }
  })
  const netral = sumAlpha === 0
  const zStar = netral ? SKOR_NETRAL : sumAlphaZ / sumAlpha
  return { keanggotaan: kean, aturan: rincian, sumAlpha, sumAlphaZ, zStar, skor: zStar * 100, netral }
}

/** Jalan pintas: kriteria + konteks + aturan -> rincian lengkap. */
export function evaluasi(k: Kriteria, ctx: Konteks, aturan: readonly Rule[]): RincianSkor {
  return hitungSkor(hitungKeanggotaan(k, ctx), aturan)
}
