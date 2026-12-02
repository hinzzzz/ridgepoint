import { describe, expect, it } from 'vitest'
import { BOBOT_TETAP } from '@/lib/kriteria'
import {
  defuzzifikasiMamdani,
  defuzzifikasiSugeno,
  evaluasiAturanFuzzy,
  fuzzifikasiKandidat,
  hitungMamdani,
  hitungSugeno,
  muOutputMamdani,
  naik,
  turun,
  type AturanFuzzy,
} from './fuzzy'
import { KANDIDAT_ACUAN, buatKandidat } from './testutil'

const TOL_DERAJAT = 1e-4
const TOL_FUZZY = 0.05

describe('fungsi keanggotaan & fuzzifikasi nilai mentah', () => {
  it('kurva naik/turun menjepit nilai di luar rentang', () => {
    expect(naik(-10, 3.0, 3.75)).toBe(0)
    expect(naik(3.0, 3.0, 3.75)).toBe(0)
    expect(naik(3.75, 3.0, 3.75)).toBe(1)
    expect(naik(5.0, 3.0, 3.75)).toBe(1)

    expect(turun(0, 16, 23)).toBe(1)
    expect(turun(16, 16, 23)).toBe(1)
    expect(turun(23, 16, 23)).toBe(0)
    expect(turun(40, 16, 23)).toBe(0)
  })

  it('derajat BAIK untuk A1..A5 cocok dengan nilai acuan', () => {
    const diharapkan = [
      [1, 1, 0.8065, 0.7143],
      [0.9067, 0.7742, 1, 0.4286],
      [0.6, 1, 0.5484, 1],
      [1, 0.4839, 0.9677, 0.1429],
      [0.4, 0.9032, 0.4194, 0.7143],
    ]
    KANDIDAT_ACUAN.forEach((k, i) => {
      const d = fuzzifikasiKandidat(k)
      expect(Math.abs(d.C1.baik - diharapkan[i][0])).toBeLessThan(TOL_DERAJAT)
      expect(Math.abs(d.C2.baik - diharapkan[i][1])).toBeLessThan(TOL_DERAJAT)
      expect(Math.abs(d.C3.baik - diharapkan[i][2])).toBeLessThan(TOL_DERAJAT)
      expect(Math.abs(d.C4.baik - diharapkan[i][3])).toBeLessThan(TOL_DERAJAT)
      expect(d.C1.baik + d.C1.buruk).toBeCloseTo(1, 12)
      expect(d.C4.baik + d.C4.buruk).toBeCloseTo(1, 12)
    })
  })

  it('nilai di luar rentang kurva tetap menghasilkan skor valid [0, 100]', () => {
    const ekstrem = [
      buatKandidat({ id: 1, kode: 'E1', nama: 'Ekstrem Tinggi', ipk: 4.5, nilaiTesTeknis: 120, nilaiMicroteaching: 150, bebanSks: 0 }),
      buatKandidat({ id: 2, kode: 'E2', nama: 'Ekstrem Rendah', ipk: -1, nilaiTesTeknis: -20, nilaiMicroteaching: -5, bebanSks: 40 }),
    ]
    const sug = hitungSugeno(ekstrem)
    const mam = hitungMamdani(ekstrem)
    expect(sug.rincian[0].skor).toBeCloseTo(100, 6)
    expect(sug.rincian[1].skor).toBeCloseTo(0, 6)
    expect(mam.rincian[0].skor).toBeGreaterThan(80)
    expect(mam.rincian[1].skor).toBeLessThan(20)
  })
})

describe('Sugeno & Mamdani – data acuan A1..A5', () => {
  it('16 aturan fuzzy: semua kombinasi terbentuk dan zr antara 0..1', () => {
    const d = fuzzifikasiKandidat(KANDIDAT_ACUAN[0])
    const aturan = evaluasiAturanFuzzy(d, BOBOT_TETAP)
    expect(aturan).toHaveLength(16)
    expect(aturan[0].zr).toBeCloseTo(1, 10)
    expect(aturan[15].zr).toBeCloseTo(0, 10)
  })

  it('Sugeno: skor 87.84, 74.56, 77.06, 68.53, 60.32 dan urutan A1, A3, A2, A4, A5', () => {
    const res = hitungSugeno(KANDIDAT_ACUAN)
    expect(res.hasil.map((h) => h.kandidat.kode)).toEqual(['A1', 'A3', 'A2', 'A4', 'A5'])
    const m = Object.fromEntries(res.hasil.map((h) => [h.kandidat.kode, h.nilai]))
    expect(Math.abs(m.A1 - 87.84)).toBeLessThan(TOL_FUZZY)
    expect(Math.abs(m.A2 - 74.56)).toBeLessThan(TOL_FUZZY)
    expect(Math.abs(m.A3 - 77.06)).toBeLessThan(TOL_FUZZY)
    expect(Math.abs(m.A4 - 68.53)).toBeLessThan(TOL_FUZZY)
    expect(Math.abs(m.A5 - 60.32)).toBeLessThan(TOL_FUZZY)
  })

  it('Mamdani: skor 89.74, 81.52, 73.88, 71.64, 55.01, urutan A1..A5, dan 101 titik kurva agregat', () => {
    const res = hitungMamdani(KANDIDAT_ACUAN)
    expect(res.hasil.map((h) => h.kandidat.kode)).toEqual(['A1', 'A2', 'A3', 'A4', 'A5'])
    const m = Object.fromEntries(res.hasil.map((h) => [h.kandidat.kode, h.nilai]))
    expect(Math.abs(m.A1 - 89.74)).toBeLessThan(TOL_FUZZY)
    expect(Math.abs(m.A2 - 81.52)).toBeLessThan(TOL_FUZZY)
    expect(Math.abs(m.A3 - 73.88)).toBeLessThan(TOL_FUZZY)
    expect(Math.abs(m.A4 - 71.64)).toBeLessThan(TOL_FUZZY)
    expect(Math.abs(m.A5 - 55.01)).toBeLessThan(TOL_FUZZY)

    for (const r of res.rincian) {
      expect(r.kurvaAgregat).toHaveLength(101)
      expect(r.kurvaAgregat[0].x).toBe(0)
      expect(r.kurvaAgregat[100].x).toBe(100)
      expect(r.luasAgregat).toBeGreaterThan(0)
    }
  })

  it('himpunan keluaran Mamdani bernilai tepat di titik batas', () => {
    expect(muOutputMamdani('RENDAH', 0)).toBe(1)
    expect(muOutputMamdani('RENDAH', 50)).toBe(0)
    expect(muOutputMamdani('SEDANG', 0)).toBe(0)
    expect(muOutputMamdani('SEDANG', 50)).toBe(1)
    expect(muOutputMamdani('SEDANG', 100)).toBe(0)
    expect(muOutputMamdani('TINGGI', 50)).toBe(0)
    expect(muOutputMamdani('TINGGI', 100)).toBe(1)
  })

  it('Σα = 0 atau luas agregat = 0 mengembalikan skor netral 50', () => {
    const aturanNol: AturanFuzzy[] = [
      {
        nomor: 1,
        kombinasi: { C1: 'BAIK', C2: 'BAIK', C3: 'BAIK', C4: 'BAIK' },
        alpha: 0,
        zr: 1,
        alphaZr: 0,
        kategoriMamdani: 'TINGGI',
      },
    ]
    const s = defuzzifikasiSugeno(aturanNol)
    expect(s.netral).toBe(true)
    expect(s.skor).toBe(50)

    const m = defuzzifikasiMamdani(aturanNol)
    expect(m.netral).toBe(true)
    expect(m.skor).toBe(50)
  })
})
