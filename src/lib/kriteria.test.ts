import { describe, expect, it } from 'vitest'
import {
  ATURAN_KONVERSI,
  BOBOT_TETAP,
  KRITERIA,
  KUOTA_DEFAULT,
  konversiBebanSks,
  konversiIpk,
  konversiMicroteaching,
  konversiSemuaSkor,
  konversiTesTeknis,
} from './kriteria'

describe('kriteria', () => {
  it('memiliki 4 kriteria dengan total bobot = 1', () => {
    expect(KRITERIA).toHaveLength(4)
    const total = KRITERIA.reduce((s, k) => s + k.bobot, 0)
    expect(total).toBeCloseTo(1, 10)
    expect(BOBOT_TETAP).toEqual({ C1: 0.25, C2: 0.35, C3: 0.25, C4: 0.15 })
    expect(KUOTA_DEFAULT).toBe(1)
    expect(ATURAN_KONVERSI).toHaveLength(5)
  })

  it('konversi IPK sesuai batas', () => {
    expect(konversiIpk(4.0)).toBe(5)
    expect(konversiIpk(3.75)).toBe(5)
    expect(konversiIpk(3.74)).toBe(4)
    expect(konversiIpk(3.5)).toBe(4)
    expect(konversiIpk(3.49)).toBe(3)
    expect(konversiIpk(3.25)).toBe(3)
    expect(konversiIpk(3.24)).toBe(2)
    expect(konversiIpk(3.0)).toBe(2)
    expect(konversiIpk(2.99)).toBe(1)
  })

  it('konversi Tes Teknis & Microteaching sesuai batas', () => {
    for (const fn of [konversiTesTeknis, konversiMicroteaching]) {
      expect(fn(100)).toBe(5)
      expect(fn(86)).toBe(5)
      expect(fn(85)).toBe(4)
      expect(fn(76)).toBe(4)
      expect(fn(75)).toBe(3)
      expect(fn(66)).toBe(3)
      expect(fn(65)).toBe(2)
      expect(fn(56)).toBe(2)
      expect(fn(55)).toBe(1)
      expect(fn(0)).toBe(1)
    }
  })

  it('konversi Beban SKS (Cost) sesuai batas', () => {
    expect(konversiBebanSks(12)).toBe(5)
    expect(konversiBebanSks(16)).toBe(5)
    expect(konversiBebanSks(17)).toBe(4)
    expect(konversiBebanSks(18)).toBe(4)
    expect(konversiBebanSks(19)).toBe(3)
    expect(konversiBebanSks(20)).toBe(3)
    expect(konversiBebanSks(21)).toBe(2)
    expect(konversiBebanSks(22)).toBe(2)
    expect(konversiBebanSks(23)).toBe(1)
    expect(konversiBebanSks(26)).toBe(1)
  })

  it('konversi 5 kandidat contoh cocok dengan Tabel 2 SPK_FINAL.xlsx', () => {
    expect(konversiSemuaSkor({ ipk: 3.82, nilaiTesTeknis: 88, nilaiMicroteaching: 80, bebanSks: 18 })).toEqual({ C1: 5, C2: 5, C3: 4, C4: 4 })
    expect(konversiSemuaSkor({ ipk: 3.68, nilaiTesTeknis: 79, nilaiMicroteaching: 90, bebanSks: 20 })).toEqual({ C1: 4, C2: 4, C3: 5, C4: 3 })
    expect(konversiSemuaSkor({ ipk: 3.45, nilaiTesTeknis: 92, nilaiMicroteaching: 72, bebanSks: 16 })).toEqual({ C1: 3, C2: 5, C3: 3, C4: 5 })
    expect(konversiSemuaSkor({ ipk: 3.91, nilaiTesTeknis: 70, nilaiMicroteaching: 85, bebanSks: 22 })).toEqual({ C1: 5, C2: 3, C3: 4, C4: 2 })
    expect(konversiSemuaSkor({ ipk: 3.3, nilaiTesTeknis: 83, nilaiMicroteaching: 68, bebanSks: 18 })).toEqual({ C1: 3, C2: 4, C3: 3, C4: 4 })
  })
})
