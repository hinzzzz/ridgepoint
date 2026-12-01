import { describe, expect, it } from 'vitest'
import { BOBOT_TETAP } from '@/lib/kriteria'
import { hitungAhp, hitungAhpBobot, hitungAhpDariSkor } from './ahp'
import { konversiMatriksX, normalisasiBobot } from './bobot'
import { hitungSaw, hitungSawDariSkor } from './saw'
import { hitungTopsis, hitungTopsisDariSkor } from './topsis'
import type { NilaiKriteria } from './types'
import { hitungWp, hitungWpDariSkor } from './wp'
import { KANDIDAT_ACUAN, buatKandidat } from './testutil'

const TOL = 1e-4
const nilaiPerKode = (hasil: readonly { kandidat: { kode: string }; nilai: number }[]) =>
  Object.fromEntries(hasil.map((h) => [h.kandidat.kode, h.nilai]))

describe('bobot & konversi', () => {
  it('matriks skor X cocok dengan A1..A5', () => {
    const x = konversiMatriksX(KANDIDAT_ACUAN)
    expect(x.map((b) => [b.skor.C1, b.skor.C2, b.skor.C3, b.skor.C4])).toEqual([
      [5, 5, 4, 4],
      [4, 4, 5, 3],
      [3, 5, 3, 5],
      [5, 3, 4, 2],
      [3, 4, 3, 4],
    ])
  })

  it('bobot tidak valid jatuh ke bobot default; bobot valid dinormalkan ke total 1', () => {
    expect(normalisasiBobot(undefined)).toEqual({ bobot: BOBOT_TETAP, pakaiDefault: true })
    expect(normalisasiBobot({ C1: -1, C2: 1, C3: 1, C4: 1 })).toEqual({ bobot: BOBOT_TETAP, pakaiDefault: true })
    expect(normalisasiBobot({ C1: 0, C2: 0, C3: 0, C4: 0 })).toEqual({ bobot: BOBOT_TETAP, pakaiDefault: true })
    expect(normalisasiBobot({ C1: NaN, C2: 0.5, C3: 0.25, C4: 0.25 })).toEqual({ bobot: BOBOT_TETAP, pakaiDefault: true })
    expect(normalisasiBobot({ C1: 0.5 })).toEqual({ bobot: BOBOT_TETAP, pakaiDefault: true })

    const custom = normalisasiBobot({ C1: 25, C2: 35, C3: 25, C4: 15 })
    expect(custom.pakaiDefault).toBe(false)
    expect(custom.bobot).toEqual(BOBOT_TETAP)
  })
})

describe('SAW, WP, AHP, TOPSIS – data acuan A1..A5', () => {
  it('SAW: nilai preferensi, tabel antara, dan peringkat A1, A2, A4, A3, A5', () => {
    const res = hitungSaw(KANDIDAT_ACUAN)
    expect(res.nilaiOptimum).toEqual({ C1: 5, C2: 5, C3: 5, C4: 2 })
    expect(res.matriksR).toHaveLength(5)
    expect(res.matriksTerbobot).toHaveLength(5)
    expect(res.hasil.map((h) => h.kandidat.kode)).toEqual(['A1', 'A2', 'A4', 'A3', 'A5'])
    const m = nilaiPerKode(res.hasil)
    expect(m.A1).toBeCloseTo(0.875, 4)
    expect(m.A2).toBeCloseTo(0.83, 4)
    expect(m.A3).toBeCloseTo(0.71, 4)
    expect(m.A4).toBeCloseTo(0.81, 4)
    expect(m.A5).toBeCloseTo(0.655, 4)
  })

  it('WP: vektor S, nilai V, dan peringkat A1, A2, A4, A3, A5', () => {
    const res = hitungWp(KANDIDAT_ACUAN)
    expect(res.pangkat).toEqual({ C1: 0.25, C2: 0.35, C3: 0.25, C4: -0.15 })
    expect(res.vektorS).toHaveLength(5)
    expect(res.totalS).toBeCloseTo(13.40537, 4)
    expect(res.hasil.map((h) => h.kandidat.kode)).toEqual(['A1', 'A2', 'A4', 'A3', 'A5'])
    const m = nilaiPerKode(res.hasil)
    expect(Math.abs(m.A1 - 0.2251)).toBeLessThan(TOL)
    expect(Math.abs(m.A2 - 0.2173)).toBeLessThan(TOL)
    expect(Math.abs(m.A3 - 0.1783)).toBeLessThan(TOL)
    expect(Math.abs(m.A4 - 0.2088)).toBeLessThan(TOL)
    expect(Math.abs(m.A5 - 0.1705)).toBeLessThan(TOL)
  })

  it('AHP: bobot prioritas, CR=0.0045, prioritas lokal/global, dan peringkat A1, A2, A4, A3, A5', () => {
    const res = hitungAhp(KANDIDAT_ACUAN)
    expect(res.pakaiMatriksDefault).toBe(true)
    expect(Math.abs(res.bobotPrioritas.C1 - 0.2272)).toBeLessThan(TOL)
    expect(Math.abs(res.bobotPrioritas.C2 - 0.4231)).toBeLessThan(TOL)
    expect(Math.abs(res.bobotPrioritas.C3 - 0.2272)).toBeLessThan(TOL)
    expect(Math.abs(res.bobotPrioritas.C4 - 0.1225)).toBeLessThan(TOL)
    expect(Math.abs(res.konsistensi.cr - 0.0045)).toBeLessThan(TOL)
    expect(res.konsistensi.konsisten).toBe(true)
    expect(res.prioritasLokal).toHaveLength(5)
    expect(res.hasil.map((h) => h.kandidat.kode)).toEqual(['A1', 'A2', 'A4', 'A3', 'A5'])
    const m = nilaiPerKode(res.hasil)
    expect(Math.abs(m.A1 - 0.2253)).toBeLessThan(TOL)
    expect(Math.abs(m.A2 - 0.2124)).toBeLessThan(TOL)
    expect(Math.abs(m.A3 - 0.1867)).toBeLessThan(TOL)
    expect(Math.abs(m.A4 - 0.2050)).toBeLessThan(TOL)
    expect(Math.abs(m.A5 - 0.1705)).toBeLessThan(TOL)
  })

  it('AHP menerima matriks editan dan mendeteksi matriks tak konsisten', () => {
    const takKonsisten = [
      [1, 9, 0.2, 5],
      [1 / 9, 1, 9, 0.2],
      [5, 1 / 9, 1, 9],
      [0.2, 5, 1 / 9, 1],
    ]
    const b = hitungAhpBobot(takKonsisten)
    expect(b.pakaiMatriksDefault).toBe(false)
    expect(b.konsistensi.cr).toBeGreaterThan(0.1)
    expect(b.konsistensi.konsisten).toBe(false)

    // Matriks tidak valid -> fallback ke default
    const buruk = hitungAhpBobot([[1, -1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1]])
    expect(buruk.pakaiMatriksDefault).toBe(true)
  })

  it('TOPSIS: pembagi, matriks R/Y, solusi ideal A+/A-, jarak D+/D-, V, dan peringkat A1, A2, A4, A3, A5', () => {
    const res = hitungTopsis(KANDIDAT_ACUAN)
    expect(res.matriksR).toHaveLength(5)
    expect(res.matriksY).toHaveLength(5)
    expect(res.jarak).toHaveLength(5)
    // Cost C4: A+ adalah nilai Y terkecil, A- adalah nilai Y terbesar
    expect(res.solusiIdealPositif.C4).toBeLessThan(res.solusiIdealNegatif.C4)
    expect(res.hasil.map((h) => h.kandidat.kode)).toEqual(['A1', 'A2', 'A4', 'A3', 'A5'])
    const m = nilaiPerKode(res.hasil)
    expect(Math.abs(m.A1 - 0.6794)).toBeLessThan(TOL)
    expect(Math.abs(m.A2 - 0.6252)).toBeLessThan(TOL)
    expect(Math.abs(m.A3 - 0.4334)).toBeLessThan(TOL)
    expect(Math.abs(m.A4 - 0.5094)).toBeLessThan(TOL)
    expect(Math.abs(m.A5 - 0.3016)).toBeLessThan(TOL)
  })
})

describe('Kasus tepi metode klasik (1 kandidat, sama semua, pembagian nol, bobot invalid)', () => {
  it('satu kandidat menghasilkan nilai finit dan peringkat 1', () => {
    const satu = [KANDIDAT_ACUAN[0]]
    expect(hitungSaw(satu).hasil[0]).toMatchObject({ peringkat: 1, nilai: 1 })
    expect(hitungWp(satu).hasil[0]).toMatchObject({ peringkat: 1, nilai: 1 })
    expect(hitungAhp(satu).hasil[0]).toMatchObject({ peringkat: 1, nilai: 1 })
    expect(hitungTopsis(satu).hasil[0]).toMatchObject({ peringkat: 1, nilai: 0.5 })
  })

  it('nilai semua sama menghasilkan skor seragam dan tidak NaN', () => {
    const sama = [
      buatKandidat({ id: 1, kode: 'K2', nama: 'Budi' }),
      buatKandidat({ id: 2, kode: 'K1', nama: 'Andi' }),
    ]
    const saw = hitungSaw(sama)
    const wp = hitungWp(sama)
    const ahp = hitungAhp(sama)
    const topsis = hitungTopsis(sama)
    for (const h of [saw.hasil, wp.hasil, ahp.hasil, topsis.hasil]) {
      expect(h[0].nilai).toBeCloseTo(h[1].nilai, 10)
      expect(Number.isFinite(h[0].nilai)).toBe(true)
      expect(h.map((x) => x.kandidat.nama)).toEqual(['Andi', 'Budi'])
    }
  })

  it('pembagian nol di matriks tidak menghasilkan NaN atau Infinity', () => {
    const nol: { kandidat: ReturnType<typeof buatKandidat>; skor: NilaiKriteria }[] = [
      { kandidat: buatKandidat({ id: 1, kode: 'Z1', nama: 'Satu' }), skor: { C1: 0, C2: 0, C3: 0, C4: 0 } },
      { kandidat: buatKandidat({ id: 2, kode: 'Z2', nama: 'Dua' }), skor: { C1: 0, C2: 0, C3: 0, C4: 0 } },
    ]
    for (const h of [
      hitungSawDariSkor(nol).hasil,
      hitungWpDariSkor(nol).hasil,
      hitungAhpDariSkor(nol).hasil,
      hitungTopsisDariSkor(nol).hasil,
    ]) {
      for (const row of h) {
        expect(Number.isFinite(row.nilai)).toBe(true)
      }
    }
  })

  it('bobot invalid pada metode klasik jatuh ke bobot default', () => {
    const saw = hitungSaw(KANDIDAT_ACUAN, { C1: -5, C2: 0.5, C3: 0.25, C4: 0.25 })
    expect(saw.pakaiBobotDefault).toBe(true)
    expect(saw.bobot).toEqual(BOBOT_TETAP)
  })
})
