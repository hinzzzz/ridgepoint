import type { Kandidat } from '@/data/types'
import type { KodeKriteria } from '@/lib/kriteria'
import { KODE_KRITERIA, normalisasiBobot, urutkanPeringkat } from './bobot'
import {
  MODEL_MAMDANI_DEFAULT,
  hitungKeanggotaan,
  validasiModelMamdani,
  type KondisiRule,
  type ModelMamdani,
  type OperatorRule,
} from './mamdaniModel'
import type { BobotKriteria, HasilPeringkat, NilaiKriteria } from './types'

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

export interface DerajatHimpunanMamdani {
  himpunanId: string
  label: string
  mu: number
}

export interface DerajatKriteriaMamdani {
  nilaiMentah: number
  nilaiTerjepit: number
  himpunan: Record<string, number>
  daftar: DerajatHimpunanMamdani[]
}

export type DerajatMamdani = Record<KodeKriteria, DerajatKriteriaMamdani>

export interface AturanMamdaniAktif {
  id: string
  kode: string
  operator: OperatorRule
  kondisi: KondisiRule[]
  outputId: string
  outputLabel: string
  alpha: number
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
  derajatMamdani?: DerajatMamdani
  aturanAktif?: AturanMamdaniAktif[]
  label?: string
  confidence?: number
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

/** Menjalankan inferensi Fuzzy Mamdani (3 level, 81 aturan / model kustom) untuk satu vektor nilai mentah. */
export function inferensiMamdaniNilai(
  nilai: NilaiKriteria,
  modelMasukan?: ModelMamdani,
): {
  derajatMamdani: DerajatMamdani
  aturanAktif: AturanMamdaniAktif[]
  kurvaAgregat: TitikKurva[]
  luasAgregat: number
  momenAgregat: number
  netral: boolean
  skor: number
  label: string
  confidence: number
} {
  const model =
    modelMasukan && validasiModelMamdani(modelMasukan).valid ? modelMasukan : MODEL_MAMDANI_DEFAULT

  const derajatMamdani = {} as DerajatMamdani
  for (const kr of model.input) {
    const nilaiMentah = nilai[kr.kode]
    const finit = Number.isFinite(nilaiMentah)
    const nilaiTerjepit = finit ? Math.min(kr.maks, Math.max(kr.min, nilaiMentah)) : kr.min
    const himpunan: Record<string, number> = {}
    const daftar: DerajatHimpunanMamdani[] = []
    for (const h of kr.himpunan) {
      const mu = finit ? hitungKeanggotaan(h, nilaiTerjepit) : 0
      himpunan[h.id] = mu
      daftar.push({ himpunanId: h.id, label: h.label, mu })
    }
    derajatMamdani[kr.kode] = { nilaiMentah, nilaiTerjepit, himpunan, daftar }
  }

  const petaOutput = new Map(model.output.himpunan.map((h) => [h.id, h]))
  const aturanAktif: AturanMamdaniAktif[] = []

  for (const r of model.rule) {
    if (!r.aktif || r.kondisi.length === 0) continue
    let alpha = r.operator === 'AND' ? 1 : 0
    for (const knd of r.kondisi) {
      const mu = derajatMamdani[knd.kriteria]?.himpunan[knd.himpunanId] ?? 0
      alpha = r.operator === 'AND' ? Math.min(alpha, mu) : Math.max(alpha, mu)
    }
    if (alpha > 0) {
      const out = petaOutput.get(r.outputId)
      if (!out) continue
      aturanAktif.push({
        id: r.id,
        kode: r.kode,
        operator: r.operator,
        kondisi: r.kondisi,
        outputId: r.outputId,
        outputLabel: out.label,
        alpha,
      })
    }
  }

  const kurvaAgregat: TitikKurva[] = []
  let luasAgregat = 0
  let momenAgregat = 0
  for (let x = 0; x <= 100; x++) {
    let mu = 0
    for (const a of aturanAktif) {
      const out = petaOutput.get(a.outputId)!
      const imp = Math.min(a.alpha, hitungKeanggotaan(out, x))
      if (imp > mu) mu = imp
    }
    kurvaAgregat.push({ x, mu })
    luasAgregat += mu
    momenAgregat += x * mu
  }

  const netral = luasAgregat === 0
  const skor = netral ? SKOR_NETRAL : momenAgregat / luasAgregat

  let labelTerbaik = model.output.himpunan[0]?.label ?? ''
  let muTerbaik = -1
  for (const h of model.output.himpunan) {
    const mu = hitungKeanggotaan(h, skor)
    if (mu > muTerbaik) {
      muTerbaik = mu
      labelTerbaik = h.label
    }
  }
  const confidence = netral ? 0 : Math.max(0, muTerbaik)

  return {
    derajatMamdani,
    aturanAktif,
    kurvaAgregat,
    luasAgregat,
    momenAgregat,
    netral,
    skor,
    label: labelTerbaik,
    confidence,
  }
}

/** Menghitung metode Fuzzy Mamdani (model 3-level, implikasi min, agregasi max, centroid) untuk daftar kandidat. */
export function hitungMamdani(
  kandidat: readonly Kandidat[],
  bobotMasukan?: Partial<BobotKriteria>,
  modelMasukan?: ModelMamdani,
): HasilMamdani {
  const { bobot, pakaiDefault } = normalisasiBobot(bobotMasukan)
  const rincian: RincianMamdani[] = kandidat.map((k) => {
    const derajat = fuzzifikasiKandidat(k)
    const inf = inferensiMamdaniNilai(
      {
        C1: k.ipk,
        C2: k.nilaiTesTeknis,
        C3: k.nilaiMicroteaching,
        C4: k.bebanSks,
      },
      modelMasukan,
    )
    return {
      kandidat: k,
      derajat,
      aturan: [],
      kurvaAgregat: inf.kurvaAgregat,
      luasAgregat: inf.luasAgregat,
      momenAgregat: inf.momenAgregat,
      netral: inf.netral,
      skor: inf.skor,
      derajatMamdani: inf.derajatMamdani,
      aturanAktif: inf.aturanAktif,
      label: inf.label,
      confidence: inf.confidence,
    }
  })
  const hasil = urutkanPeringkat(rincian.map((r) => ({ kandidat: r.kandidat, nilai: r.skor })))
  return { bobot, pakaiBobotDefault: pakaiDefault, rincian, hasil }
}
