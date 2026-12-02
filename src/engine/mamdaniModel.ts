import type { KodeKriteria } from '@/lib/kriteria'
import { KODE_KRITERIA } from './bobot'

export type TipeKurvaFuzzy = 'left' | 'right' | 'tri' | 'trap'
export type OperatorRule = 'AND' | 'OR'

export interface HimpunanFuzzy {
  id: string
  label: string
  tipe: TipeKurvaFuzzy
  a: number
  b: number
  c?: number
  d?: number
}

export interface KriteriaFuzzy {
  kode: KodeKriteria
  nama?: string
  min: number
  maks: number
  himpunan: HimpunanFuzzy[]
}

export interface OutputFuzzy {
  nama?: string
  min: number
  maks: number
  himpunan: HimpunanFuzzy[]
}

export interface KondisiRule {
  kriteria: KodeKriteria
  himpunanId: string
}

export interface RuleMamdani {
  id: string
  kode: string
  operator: OperatorRule
  kondisi: KondisiRule[]
  outputId: string
  aktif: boolean
}

export interface ModelMamdani {
  input: KriteriaFuzzy[]
  output: OutputFuzzy
  rule: RuleMamdani[]
}

export interface HasilValidasiMamdani {
  valid: boolean
  galat: string[]
}

/** Fungsi keanggotaan bahu-kiri: 1 untuk x <= a, turun linier ke 0 di x >= b. */
export function left(x: number, a: number, b: number): number {
  if (!Number.isFinite(x) || !Number.isFinite(a) || !Number.isFinite(b) || !(a < b)) return 0
  if (x <= a) return 1
  if (x >= b) return 0
  return (b - x) / (b - a)
}

/** Fungsi keanggotaan bahu-kanan: 0 untuk x <= a, naik linier ke 1 di x >= b. */
export function right(x: number, a: number, b: number): number {
  if (!Number.isFinite(x) || !Number.isFinite(a) || !Number.isFinite(b) || !(a < b)) return 0
  if (x <= a) return 0
  if (x >= b) return 1
  return (x - a) / (b - a)
}

/** Fungsi keanggotaan segitiga dengan puncak 1 di b dan kaki di [a, c]. */
export function tri(x: number, a: number, b: number, c: number): number {
  if (!Number.isFinite(x) || !Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(c)) return 0
  if (!(a < b && b < c)) return 0
  if (x <= a || x >= c) return 0
  if (x === b) return 1
  return x < b ? (x - a) / (b - a) : (c - x) / (c - b)
}

/**
 * Fungsi keanggotaan trapesium dengan dataran [b, c] dan kaki [a, d].
 * Perbaikan bahu-kiri (a === b): bernilai 1 untuk semua x <= c, termasuk tepat di x = 0.
 */
export function trap(x: number, a: number, b: number, c: number, d: number): number {
  if (
    !Number.isFinite(x) ||
    !Number.isFinite(a) ||
    !Number.isFinite(b) ||
    !Number.isFinite(c) ||
    !Number.isFinite(d)
  ) {
    return 0
  }
  if (!(a <= b && b <= c && c < d && a < d)) return 0
  if (a === b && x <= c) return 1
  if (x <= a || x >= d) return 0
  if (x >= b && x <= c) return 1
  return x < b ? (x - a) / (b - a) : (d - x) / (d - c)
}

/** Menghitung derajat keanggotaan x terhadap sebuah himpunan fuzzy. */
export function hitungKeanggotaan(h: HimpunanFuzzy, x: number): number {
  switch (h.tipe) {
    case 'left':
      return left(x, h.a, h.b)
    case 'right':
      return right(x, h.a, h.b)
    case 'tri':
      return typeof h.c === 'number' ? tri(x, h.a, h.b, h.c) : 0
    case 'trap':
      return typeof h.c === 'number' && typeof h.d === 'number' ? trap(x, h.a, h.b, h.c, h.d) : 0
    default:
      return 0
  }
}

/** Memvalidasi parameter kurva sebuah himpunan fuzzy; mengembalikan pesan galat atau null bila valid. */
export function validasiParameterHimpunan(h: HimpunanFuzzy): string | null {
  if (!h.id || !h.label) {
    return 'Himpunan fuzzy harus memiliki id dan label.'
  }
  if (!Number.isFinite(h.a) || !Number.isFinite(h.b)) {
    return `Himpunan "${h.label}": parameter a dan b harus berupa angka yang valid.`
  }
  switch (h.tipe) {
    case 'left':
    case 'right':
      return h.a < h.b ? null : `Himpunan "${h.label}" (${h.tipe}): harus memenuhi a < b.`
    case 'tri':
      if (typeof h.c !== 'number' || !Number.isFinite(h.c)) {
        return `Himpunan "${h.label}" (tri): parameter c harus berupa angka yang valid.`
      }
      return h.a < h.b && h.b < h.c ? null : `Himpunan "${h.label}" (tri): harus memenuhi a < b < c.`
    case 'trap':
      if (typeof h.c !== 'number' || !Number.isFinite(h.c) || typeof h.d !== 'number' || !Number.isFinite(h.d)) {
        return `Himpunan "${h.label}" (trap): parameter c dan d harus berupa angka yang valid.`
      }
      return h.a <= h.b && h.b <= h.c && h.c < h.d && h.a < h.d
        ? null
        : `Himpunan "${h.label}" (trap): harus memenuhi a <= b <= c < d dan a < d.`
    default:
      return `Himpunan "${h.label}": tipe kurva tidak dikenal.`
  }
}

export function validasiHimpunan(h: HimpunanFuzzy): boolean {
  return validasiParameterHimpunan(h) === null
}

/** Memvalidasi struktur lengkap ModelMamdani (input C1..C4, output, parameter himpunan, dan referensi rule). */
export function validasiModelMamdani(model: ModelMamdani | null | undefined): HasilValidasiMamdani {
  const galat: string[] = []
  if (!model || !Array.isArray(model.input) || !model.output || !Array.isArray(model.rule)) {
    return { valid: false, galat: ['Struktur model Mamdani tidak lengkap.'] }
  }

  const petaInput = new Map<KodeKriteria, Set<string>>()
  for (const kr of model.input) {
    if (!Number.isFinite(kr.min) || !Number.isFinite(kr.maks) || !(kr.min < kr.maks)) {
      galat.push(`Kriteria ${kr.kode}: domain min harus lebih kecil dari maks.`)
    }
    if (!Array.isArray(kr.himpunan) || kr.himpunan.length === 0) {
      galat.push(`Kriteria ${kr.kode}: harus memiliki minimal satu himpunan.`)
      continue
    }
    if (petaInput.has(kr.kode)) {
      galat.push(`Kriteria ${kr.kode} duplikat.`)
    }
    const ids = new Set<string>()
    for (const h of kr.himpunan) {
      if (ids.has(h.id)) galat.push(`Kriteria ${kr.kode}: id himpunan "${h.id}" duplikat.`)
      ids.add(h.id)
      const err = validasiParameterHimpunan(h)
      if (err) galat.push(`${kr.kode} – ${err}`)
    }
    petaInput.set(kr.kode, ids)
  }

  for (const kode of KODE_KRITERIA) {
    if (!petaInput.has(kode)) galat.push(`Kriteria wajib ${kode} belum ada di model.`)
  }

  const outputIds = new Set<string>()
  if (!Number.isFinite(model.output.min) || !Number.isFinite(model.output.maks) || !(model.output.min < model.output.maks)) {
    galat.push('Output Mamdani: domain min harus lebih kecil dari maks.')
  }
  if (!Array.isArray(model.output.himpunan) || model.output.himpunan.length === 0) {
    galat.push('Output Mamdani: harus memiliki minimal satu himpunan.')
  } else {
    for (const h of model.output.himpunan) {
      if (outputIds.has(h.id)) galat.push(`Output Mamdani: id himpunan "${h.id}" duplikat.`)
      outputIds.add(h.id)
      const err = validasiParameterHimpunan(h)
      if (err) galat.push(`Output – ${err}`)
    }
  }

  for (const r of model.rule) {
    if (r.operator !== 'AND' && r.operator !== 'OR') {
      galat.push(`Aturan ${r.kode || r.id}: operator harus AND atau OR.`)
    }
    if (!outputIds.has(r.outputId)) {
      galat.push(`Aturan ${r.kode || r.id}: outputId "${r.outputId}" tidak ditemukan.`)
    }
    if (!Array.isArray(r.kondisi)) {
      galat.push(`Aturan ${r.kode || r.id}: daftar kondisi tidak valid.`)
      continue
    }
    for (const k of r.kondisi) {
      const ids = petaInput.get(k.kriteria)
      if (!ids || !ids.has(k.himpunanId)) {
        galat.push(`Aturan ${r.kode || r.id}: kondisi (${k.kriteria}, "${k.himpunanId}") tidak valid.`)
      }
    }
  }

  return { valid: galat.length === 0, galat }
}

const INPUT_BAWAAN: readonly KriteriaFuzzy[] = [
  {
    kode: 'C1',
    nama: 'IPK',
    min: 0,
    maks: 4,
    himpunan: [
      { id: 'rendah', label: 'Rendah', tipe: 'left', a: 3.0, b: 3.4 },
      { id: 'sedang', label: 'Sedang', tipe: 'tri', a: 3.0, b: 3.4, c: 3.8 },
      { id: 'tinggi', label: 'Tinggi', tipe: 'right', a: 3.4, b: 3.8 },
    ],
  },
  {
    kode: 'C2',
    nama: 'Tes Teknis',
    min: 0,
    maks: 100,
    himpunan: [
      { id: 'rendah', label: 'Rendah', tipe: 'left', a: 55, b: 70 },
      { id: 'sedang', label: 'Sedang', tipe: 'tri', a: 55, b: 70, c: 85 },
      { id: 'tinggi', label: 'Tinggi', tipe: 'right', a: 70, b: 85 },
    ],
  },
  {
    kode: 'C3',
    nama: 'Microteaching',
    min: 0,
    maks: 100,
    himpunan: [
      { id: 'rendah', label: 'Rendah', tipe: 'left', a: 55, b: 70 },
      { id: 'sedang', label: 'Sedang', tipe: 'tri', a: 55, b: 70, c: 85 },
      { id: 'tinggi', label: 'Tinggi', tipe: 'right', a: 70, b: 85 },
    ],
  },
  {
    kode: 'C4',
    nama: 'Beban SKS',
    min: 0,
    maks: 24,
    himpunan: [
      { id: 'ringan', label: 'Ringan', tipe: 'left', a: 16, b: 20 },
      { id: 'sedang', label: 'Sedang', tipe: 'tri', a: 16, b: 20, c: 24 },
      { id: 'berat', label: 'Berat', tipe: 'right', a: 20, b: 23 },
    ],
  },
]

const OUTPUT_BAWAAN: OutputFuzzy = {
  nama: 'Kelayakan',
  min: 0,
  maks: 100,
  himpunan: [
    { id: 'tidak_layak', label: 'Tidak Layak', tipe: 'trap', a: 0, b: 0, c: 25, d: 45 },
    { id: 'dipertimbangkan', label: 'Dipertimbangkan', tipe: 'tri', a: 30, b: 50, c: 70 },
    { id: 'layak', label: 'Layak', tipe: 'tri', a: 55, b: 72, c: 88 },
    { id: 'sangat_layak', label: 'Sangat Layak', tipe: 'right', a: 75, b: 92 },
  ],
}

const LEVEL_HIMPUNAN: Record<KodeKriteria, Record<string, number>> = {
  C1: { rendah: 0, sedang: 0.5, tinggi: 1 },
  C2: { rendah: 0, sedang: 0.5, tinggi: 1 },
  C3: { rendah: 0, sedang: 0.5, tinggi: 1 },
  C4: { ringan: 1, sedang: 0.5, berat: 0 },
}

function outputIdDariSkorRule(s: number): string {
  // Pembulatan milidesimal menghindari selisih biner di titik ambang 0.30 / 0.55 / 0.80.
  const bulat = Math.round(s * 1000) / 1000
  if (bulat < 0.3) return 'tidak_layak'
  if (bulat < 0.55) return 'dipertimbangkan'
  if (bulat < 0.8) return 'layak'
  return 'sangat_layak'
}

/** Menghasilkan 81 aturan bawaan (3x3x3x3 kombinasi C1..C4, semua AND, kode R1..R81). */
export function buatRuleMamdaniDefault(): RuleMamdani[] {
  const [c1, c2, c3, c4] = INPUT_BAWAAN
  const rules: RuleMamdani[] = []
  let nomor = 1
  for (const h1 of c1.himpunan) {
    for (const h2 of c2.himpunan) {
      for (const h3 of c3.himpunan) {
        for (const h4 of c4.himpunan) {
          const s =
            0.25 * LEVEL_HIMPUNAN.C1[h1.id] +
            0.35 * LEVEL_HIMPUNAN.C2[h2.id] +
            0.25 * LEVEL_HIMPUNAN.C3[h3.id] +
            0.15 * LEVEL_HIMPUNAN.C4[h4.id]
          const kode = `R${nomor}`
          rules.push({
            id: kode,
            kode,
            operator: 'AND',
            kondisi: [
              { kriteria: 'C1', himpunanId: h1.id },
              { kriteria: 'C2', himpunanId: h2.id },
              { kriteria: 'C3', himpunanId: h3.id },
              { kriteria: 'C4', himpunanId: h4.id },
            ],
            outputId: outputIdDariSkorRule(s),
            aktif: true,
          })
          nomor++
        }
      }
    }
  }
  return rules
}

/** Membuat salinan model Mamdani agar aman disunting tanpa memutasi bawaan. */
export function salinModelMamdani(model: ModelMamdani): ModelMamdani {
  return {
    input: model.input.map((kr) => ({
      ...kr,
      himpunan: kr.himpunan.map((h) => ({ ...h })),
    })),
    output: {
      ...model.output,
      himpunan: model.output.himpunan.map((h) => ({ ...h })),
    },
    rule: model.rule.map((r) => ({
      ...r,
      kondisi: r.kondisi.map((k) => ({ ...k })),
    })),
  }
}

export function buatModelMamdaniDefault(): ModelMamdani {
  return salinModelMamdani({
    input: INPUT_BAWAAN as KriteriaFuzzy[],
    output: OUTPUT_BAWAAN,
    rule: buatRuleMamdaniDefault(),
  })
}

export const MODEL_MAMDANI_DEFAULT: ModelMamdani = buatModelMamdaniDefault()
