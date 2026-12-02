import { describe, expect, it } from 'vitest'
import { hitungMamdani, inferensiMamdaniNilai } from './fuzzy'
import {
  MODEL_MAMDANI_DEFAULT,
  hitungKeanggotaan,
  left,
  right,
  salinModelMamdani,
  trap,
  tri,
  validasiHimpunan,
  validasiModelMamdani,
} from './mamdaniModel'
import { KANDIDAT_ACUAN, buatKandidat } from './testutil'

describe('fungsi keanggotaan kurva fuzzy (left, right, tri, trap)', () => {
  it('kurva left mengevaluasi titik batas dan nilai tengah dengan benar', () => {
    expect(left(0, 16, 20)).toBe(1)
    expect(left(16, 16, 20)).toBe(1)
    expect(left(18, 16, 20)).toBeCloseTo(0.5, 10)
    expect(left(20, 16, 20)).toBe(0)
    expect(left(24, 16, 20)).toBe(0)
  })

  it('kurva right mengevaluasi titik batas dan nilai tengah dengan benar', () => {
    expect(right(0, 75, 92)).toBe(0)
    expect(right(75, 75, 92)).toBe(0)
    expect(right(83.5, 75, 92)).toBeCloseTo(0.5, 10)
    expect(right(92, 75, 92)).toBe(1)
    expect(right(100, 75, 92)).toBe(1)
  })

  it('kurva tri mengevaluasi titik batas dan lereng kiri/kanan dengan benar', () => {
    expect(tri(0, 30, 50, 70)).toBe(0)
    expect(tri(30, 30, 50, 70)).toBe(0)
    expect(tri(40, 30, 50, 70)).toBeCloseTo(0.5, 10)
    expect(tri(50, 30, 50, 70)).toBe(1)
    expect(tri(60, 30, 50, 70)).toBeCloseTo(0.5, 10)
    expect(tri(70, 30, 50, 70)).toBe(0)
    expect(tri(100, 30, 50, 70)).toBe(0)
  })

  it('kurva trap standar dan perbaikan bahu-kiri (a === b) bernilai 1 untuk x <= c termasuk x = 0', () => {
    // Bahu-kiri Tidak Layak: trap(0, 0, 25, 45)
    expect(trap(-5, 0, 0, 25, 45)).toBe(1)
    expect(trap(0, 0, 0, 25, 45)).toBe(1)
    expect(trap(10, 0, 0, 25, 45)).toBe(1)
    expect(trap(25, 0, 0, 25, 45)).toBe(1)
    expect(trap(35, 0, 0, 25, 45)).toBeCloseTo(0.5, 10)
    expect(trap(45, 0, 0, 25, 45)).toBe(0)
    expect(trap(80, 0, 0, 25, 45)).toBe(0)

    // Trapesium simetris standar: trap(10, 20, 30, 40)
    expect(trap(0, 10, 20, 30, 40)).toBe(0)
    expect(trap(10, 10, 20, 30, 40)).toBe(0)
    expect(trap(15, 10, 20, 30, 40)).toBeCloseTo(0.5, 10)
    expect(trap(20, 10, 20, 30, 40)).toBe(1)
    expect(trap(25, 10, 20, 30, 40)).toBe(1)
    expect(trap(30, 10, 20, 30, 40)).toBe(1)
    expect(trap(35, 10, 20, 30, 40)).toBeCloseTo(0.5, 10)
    expect(trap(40, 10, 20, 30, 40)).toBe(0)
    expect(trap(50, 10, 20, 30, 40)).toBe(0)

    expect(hitungKeanggotaan(MODEL_MAMDANI_DEFAULT.output.himpunan[0], 0)).toBe(1)
  })
})

describe('validasi parameter dan struktur ModelMamdani', () => {
  it('menerima model bawaan sebagai model valid', () => {
    const res = validasiModelMamdani(MODEL_MAMDANI_DEFAULT)
    expect(res.valid).toBe(true)
    expect(res.galat).toEqual([])
  })

  it('menolak parameter kurva yang salah pada setiap tipe', () => {
    expect(validasiHimpunan({ id: 'a', label: 'A', tipe: 'left', a: 5, b: 5 })).toBe(false)
    expect(validasiHimpunan({ id: 'a', label: 'A', tipe: 'left', a: 6, b: 5 })).toBe(false)
    expect(validasiHimpunan({ id: 'a', label: 'A', tipe: 'right', a: 10, b: 10 })).toBe(false)
    expect(validasiHimpunan({ id: 'a', label: 'A', tipe: 'right', a: 12, b: 8 })).toBe(false)

    expect(validasiHimpunan({ id: 'a', label: 'A', tipe: 'tri', a: 1, b: 1, c: 3 })).toBe(false)
    expect(validasiHimpunan({ id: 'a', label: 'A', tipe: 'tri', a: 1, b: 3, c: 3 })).toBe(false)
    expect(validasiHimpunan({ id: 'a', label: 'A', tipe: 'tri', a: 5, b: 3, c: 7 })).toBe(false)
    expect(validasiHimpunan({ id: 'a', label: 'A', tipe: 'tri', a: 1, b: 2 })).toBe(false)

    expect(validasiHimpunan({ id: 'a', label: 'A', tipe: 'trap', a: 0, b: 0, c: 0, d: 0 })).toBe(false)
    expect(validasiHimpunan({ id: 'a', label: 'A', tipe: 'trap', a: 0, b: 10, c: 10, d: 10 })).toBe(false)
    expect(validasiHimpunan({ id: 'a', label: 'A', tipe: 'trap', a: 5, b: 3, c: 8, d: 10 })).toBe(false)
    expect(validasiHimpunan({ id: 'a', label: 'A', tipe: 'trap', a: 1, b: 5, c: 4, d: 10 })).toBe(false)
    expect(validasiHimpunan({ id: 'a', label: 'A', tipe: 'trap', a: 1, b: 2, c: 3, d: NaN })).toBe(false)

    // Yang valid diterima
    expect(validasiHimpunan({ id: 'a', label: 'A', tipe: 'trap', a: 0, b: 0, c: 25, d: 45 })).toBe(true)
  })

  it('menolak model dengan referensi himpunan atau output yang tidak dikenal', () => {
    const rusak = salinModelMamdani(MODEL_MAMDANI_DEFAULT)
    rusak.rule[0].outputId = 'tidak_ada'
    const res = validasiModelMamdani(rusak)
    expect(res.valid).toBe(false)
    expect(res.galat.length).toBeGreaterThan(0)
  })
})

describe('81 aturan bawaan Mamdani', () => {
  it('memiliki tepat 81 rule unik R1..R81, semua AND & aktif, serta distribusi output sesuai rumus', () => {
    const rules = MODEL_MAMDANI_DEFAULT.rule
    expect(rules).toHaveLength(81)

    const kodeSet = new Set<string>()
    const kombSet = new Set<string>()
    const hitungOut: Record<string, number> = {}

    rules.forEach((r, idx) => {
      expect(r.kode).toBe(`R${idx + 1}`)
      expect(r.operator).toBe('AND')
      expect(r.aktif).toBe(true)
      expect(r.kondisi).toHaveLength(4)
      kodeSet.add(r.kode)
      kombSet.add(r.kondisi.map((k) => `${k.kriteria}:${k.himpunanId}`).join('|'))
      hitungOut[r.outputId] = (hitungOut[r.outputId] ?? 0) + 1
    })

    expect(kodeSet.size).toBe(81)
    expect(kombSet.size).toBe(81)
    expect(hitungOut).toEqual({
      tidak_layak: 14,
      dipertimbangkan: 31,
      layak: 28,
      sangat_layak: 8,
    })
    // R1: semua terendah kecuali SKS ringan -> s = 0.15 -> tidak_layak
    expect(rules[0].outputId).toBe('tidak_layak')
    // R81: C1 tinggi, C2 tinggi, C3 tinggi, C4 berat -> s = 0.85 -> sangat_layak
    expect(rules[80].outputId).toBe('sangat_layak')
  })
})

describe('inferensi Mamdani (12 derajat μ, netral, OR, dan centroid manual)', () => {
  it('tanpa rule aktif menghasilkan skor netral 50, luasAgregat 0, netral=true, confidence=0', () => {
    const tanpaRule = salinModelMamdani(MODEL_MAMDANI_DEFAULT)
    tanpaRule.rule.forEach((r) => {
      r.aktif = false
    })

    const res = hitungMamdani([KANDIDAT_ACUAN[0]], undefined, tanpaRule)
    const r0 = res.rincian[0]
    expect(r0.netral).toBe(true)
    expect(r0.skor).toBe(50)
    expect(r0.luasAgregat).toBe(0)
    expect(r0.momenAgregat).toBe(0)
    expect(r0.aturanAktif).toEqual([])
    expect(r0.label).toBe('Dipertimbangkan')
    expect(r0.confidence).toBe(0)
  })

  it('kasus centroid manual (0, 0, 0, 24): hanya Tidak Layak alpha=1 -> 629 / 35.5 ≈ 17.718310', () => {
    const inf = inferensiMamdaniNilai({ C1: 0, C2: 0, C3: 0, C4: 24 })
    expect(inf.netral).toBe(false)
    expect(inf.aturanAktif).toHaveLength(1)
    expect(inf.aturanAktif[0].outputId).toBe('tidak_layak')
    expect(inf.aturanAktif[0].alpha).toBe(1)
    // x=0..25: 26 * 1 = 26, momen = 325; x=26..44: sum((45-x)/20) = 9.5, momen = 304
    expect(inf.luasAgregat).toBeCloseTo(35.5, 10)
    expect(inf.momenAgregat).toBeCloseTo(629, 10)
    expect(inf.skor).toBeCloseTo(629 / 35.5, 10)
    expect(inf.label).toBe('Tidak Layak')
    expect(inf.confidence).toBeCloseTo(1, 10)
  })

  it('fuzzifikasi menghasilkan 12 nilai μ dan menjepit C4 ke domain [0, 24], serta mendukung operator OR', () => {
    const kandidatSksEkstrem = buatKandidat({
      id: 99,
      kode: 'K99',
      nama: 'SKS Ekstrem',
      ipk: 3.6,
      nilaiTesTeknis: 77.5,
      nilaiMicroteaching: 62.5,
      bebanSks: 30,
    })
    const res = hitungMamdani([kandidatSksEkstrem])
    const d = res.rincian[0].derajatMamdani!
    const totalMu =
      d.C1.daftar.length + d.C2.daftar.length + d.C3.daftar.length + d.C4.daftar.length
    expect(totalMu).toBe(12)
    expect(d.C4.nilaiMentah).toBe(30)
    expect(d.C4.nilaiTerjepit).toBe(24)
    expect(d.C4.himpunan.berat).toBe(1)

    // Uji rule operator OR: C1 tinggi (0.5) OR C2 rendah (0) -> alpha = 0.5
    const modelOr = salinModelMamdani(MODEL_MAMDANI_DEFAULT)
    modelOr.rule = [
      {
        id: 'R_OR',
        kode: 'R_OR',
        operator: 'OR',
        kondisi: [
          { kriteria: 'C1', himpunanId: 'tinggi' },
          { kriteria: 'C2', himpunanId: 'rendah' },
        ],
        outputId: 'dipertimbangkan',
        aktif: true,
      },
    ]
    const infOr = inferensiMamdaniNilai({ C1: 3.6, C2: 85, C3: 80, C4: 18 }, modelOr)
    expect(infOr.aturanAktif).toHaveLength(1)
    expect(infOr.aturanAktif[0].alpha).toBeCloseTo(0.5, 10)
    // tri(30, 50, 70) simetris terhadap 50 -> centroid = 50
    expect(infOr.skor).toBeCloseTo(50, 10)
    expect(infOr.label).toBe('Dipertimbangkan')
    expect(infOr.confidence).toBeCloseTo(1, 10)
  })
})
