import type { Kandidat } from '@/data/types'
import type { KodeKriteria } from '@/lib/kriteria'
import { KODE_KRITERIA, normalisasiBobot, urutkanPeringkat } from './bobot'
import type { BobotKriteria, HasilPeringkat } from './types'

export type StatusHimpunan = 'BAIK' | 'BURUK'
export type KategoriMamdani = 'RENDAH' | 'SEDANG' | 'TINGGI'

export interface DerajatKriteria {
  nilaiMentah: number
  baik: number
  buruk: number
}

export type DerajatKandidat = Record<KodeKriteria, DerajatKriteria>

export interface AturanFuzzy {
  nomor: number
  kombinasi: Record<KodeKriteria, StatusHimpunan>
  alpha: number
  zr: number
  alphaZr: number
  kategoriMamdani: KategoriMamdani
}

export interface RincianSugeno {
  kandidat: Kandidat
  derajat: DerajatKandidat
  aturan: AturanFuzzy[]
  sumAlpha: number
  sumAlphaZr: number
  netral: boolean
  skor: number
}

export interface HasilSugeno {
  bobot: BobotKriteria
  pakaiBobotDefault: boolean
  rincian: RincianSugeno[]
  hasil: HasilPeringkat[]
}

export interface TitikKurva {
  x: number
  mu: number
}

export interface RincianMamdani {
  kandidat: Kandidat
  derajat: DerajatKandidat
  aturan: AturanFuzzy[]
  kurvaAgregat: TitikKurva[]
  luasAgregat: number
  momenAgregat: number
  netral: boolean
  skor: number
}

export interface HasilMamdani {
  bobot: BobotKriteria
  pakaiBobotDefault: boolean
  rincian: RincianMamdani[]
  hasil: HasilPeringkat[]
}

const SKOR_NETRAL = 50
const clamp01 = (v: number): number => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0)

/** Fungsi keanggotaan bahu naik: 0 di <= a, 1 di >= b, linier di antara keduanya. */
export function naik(x: number, a: number, b: number): number {
  if (!Number.isFinite(x)) return 0
  if (x <= a) return 0
  if (x >= b) return 1
  return (x - a) / (b - a)
}

/** Fungsi keanggotaan bahu turun: 1 di <= a, 0 di >= b, linier di antara keduanya. */
export function turun(x: number, a: number, b: number): number {
  if (!Number.isFinite(x)) return 0
  if (x <= a) return 1
  if (x >= b) return 0
  return (b - x) / (b - a)
}

/** Menghitung derajat keanggotaan BAIK dan BURUK dari nilai mentah kandidat. */
export function fuzzifikasiKandidat(k: Kandidat): DerajatKandidat {
  const c1Baik = naik(k.ipk, 3.0, 3.75)
  const c2Baik = naik(k.nilaiTesTeknis, 55, 86)
  const c3Baik = naik(k.nilaiMicroteaching, 55, 86)
  const c4Baik = turun(k.bebanSks, 16, 23)
  return {
    C1: { nilaiMentah: k.ipk, baik: c1Baik, buruk: 1 - c1Baik },
    C2: { nilaiMentah: k.nilaiTesTeknis, baik: c2Baik, buruk: 1 - c2Baik },
    C3: { nilaiMentah: k.nilaiMicroteaching, baik: c3Baik, buruk: 1 - c3Baik },
    C4: { nilaiMentah: k.bebanSks, baik: c4Baik, buruk: 1 - c4Baik },
  }
}

export function kategoriDariZr(zr: number): KategoriMamdani {
  if (zr >= 0.65) return 'TINGGI'
  if (zr >= 0.35) return 'SEDANG'
  return 'RENDAH'
}

/** Derajat keanggotaan himpunan keluaran Mamdani pada sumbu 0–100. */
export function muOutputMamdani(kategori: KategoriMamdani, x: number): number {
  if (kategori === 'RENDAH') return clamp01((50 - x) / 50)
  if (kategori === 'TINGGI') return clamp01((x - 50) / 50)
  return x <= 50 ? clamp01(x / 50) : clamp01((100 - x) / 50)
}

/** Mengevaluasi 16 kombinasi aturan fuzzy (AND = min) untuk satu kandidat. */
export function evaluasiAturanFuzzy(derajat: DerajatKandidat, bobot: BobotKriteria): AturanFuzzy[] {
  const aturan: AturanFuzzy[] = []
  for (let mask = 0; mask < 16; mask++) {
    let alpha = 1
    let zr = 0
    const kombinasi = {} as Record<KodeKriteria, StatusHimpunan>
    for (let j = 0; j < 4; j++) {
      const k = KODE_KRITERIA[j]
      // Mulai dari semua BAIK (mask 0 -> atau urutan konsisten 16 kombinasi).
      const isBaik = ((mask >> (3 - j)) & 1) === 0
      kombinasi[k] = isBaik ? 'BAIK' : 'BURUK'
      alpha = Math.min(alpha, isBaik ? derajat[k].baik : derajat[k].buruk)
      if (isBaik) zr += bobot[k]
    }
    aturan.push({
      nomor: mask + 1,
      kombinasi,
      alpha,
      zr,
      alphaZr: alpha * zr,
      kategoriMamdani: kategoriDariZr(zr),
    })
  }
  return aturan
}

/** Defuzzifikasi Sugeno orde-nol dari daftar aturan yang sudah dievaluasi. */
export function defuzzifikasiSugeno(aturan: readonly AturanFuzzy[]): {
  sumAlpha: number
  sumAlphaZr: number
  netral: boolean
  skor: number
} {
  const sumAlpha = aturan.reduce((s, a) => s + a.alpha, 0)
  const sumAlphaZr = aturan.reduce((s, a) => s + a.alphaZr, 0)
  const netral = sumAlpha === 0
  const skor = netral ? SKOR_NETRAL : (sumAlphaZr / sumAlpha) * 100
  return { sumAlpha, sumAlphaZr, netral, skor }
}

/** Defuzzifikasi centroid numerik Mamdani pada x = 0, 1, ..., 100. */
export function defuzzifikasiMamdani(aturan: readonly AturanFuzzy[]): {
  kurvaAgregat: TitikKurva[]
  luasAgregat: number
  momenAgregat: number
  netral: boolean
  skor: number
} {
  const kurvaAgregat: TitikKurva[] = []
  let luasAgregat = 0
  let momenAgregat = 0
  for (let x = 0; x <= 100; x++) {
    let mu = 0
    for (const r of aturan) {
      if (r.alpha <= 0) continue
      const imp = Math.min(r.alpha, muOutputMamdani(r.kategoriMamdani, x))
      if (imp > mu) mu = imp
    }
    kurvaAgregat.push({ x, mu })
    luasAgregat += mu
    momenAgregat += x * mu
  }
  const netral = luasAgregat === 0
  const skor = netral ? SKOR_NETRAL : momenAgregat / luasAgregat
  return { kurvaAgregat, luasAgregat, momenAgregat, netral, skor }
}

/** Menghitung metode Fuzzy Sugeno orde-nol untuk daftar kandidat (nilai mentah). */
export function hitungSugeno(kandidat: readonly Kandidat[], bobotMasukan?: Partial<BobotKriteria>): HasilSugeno {
  const { bobot, pakaiDefault } = normalisasiBobot(bobotMasukan)
  const rincian: RincianSugeno[] = kandidat.map((k) => {
    const derajat = fuzzifikasiKandidat(k)
    const aturan = evaluasiAturanFuzzy(derajat, bobot)
    const defuz = defuzzifikasiSugeno(aturan)
    return { kandidat: k, derajat, aturan, ...defuz }
  })
  const hasil = urutkanPeringkat(rincian.map((r) => ({ kandidat: r.kandidat, nilai: r.skor })))
  return { bobot, pakaiBobotDefault: pakaiDefault, rincian, hasil }
}

/** Menghitung metode Fuzzy Mamdani (implikasi min, agregasi max, centroid) untuk daftar kandidat (nilai mentah). */
export function hitungMamdani(kandidat: readonly Kandidat[], bobotMasukan?: Partial<BobotKriteria>): HasilMamdani {
  const { bobot, pakaiDefault } = normalisasiBobot(bobotMasukan)
  const rincian: RincianMamdani[] = kandidat.map((k) => {
    const derajat = fuzzifikasiKandidat(k)
    const aturan = evaluasiAturanFuzzy(derajat, bobot)
    const defuz = defuzzifikasiMamdani(aturan)
    return { kandidat: k, derajat, aturan, ...defuz }
  })
  const hasil = urutkanPeringkat(rincian.map((r) => ({ kandidat: r.kandidat, nilai: r.skor })))
  return { bobot, pakaiBobotDefault: pakaiDefault, rincian, hasil }
}
