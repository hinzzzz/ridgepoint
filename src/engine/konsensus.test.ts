import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { bacaXlsx } from '@/data/parseXlsx'
import { BOBOT_TETAP } from '@/lib/kriteria'
import { hitungKonsensus, jalankanSpk } from './konsensus'
import { KANDIDAT_ACUAN, buatKandidat } from './testutil'

describe('konsensus & pipeline jalankanSpk', () => {
  it('A1..A5 dengan kuota 1 hanya meloloskan A1 (Diterima)', () => {
    const res = jalankanSpk(KANDIDAT_ACUAN, { kuotaLolos: 1 })
    expect(res.kuotaLolos).toBe(1)
    expect(res.skorKonversi).toHaveLength(5)
    expect(res.konsensus.map((k) => k.kandidat.kode)).toEqual(['A1', 'A2', 'A4', 'A3', 'A5'])
    expect(res.konsensus[0].rataRataPeringkat).toBeCloseTo(1, 6)
    expect(res.konsensus[1].rataRataPeringkat).toBeCloseTo(13 / 6, 6)
    expect(res.konsensus[2].rataRataPeringkat).toBeCloseTo(20 / 6, 6)
    expect(res.konsensus[3].rataRataPeringkat).toBeCloseTo(21 / 6, 6)
    expect(res.konsensus[4].rataRataPeringkat).toBeCloseTo(5, 6)
    expect(res.konsensus[0].status).toBe('Diterima')
    for (const k of res.konsensus.slice(1)) expect(k.status).toBe('Tidak Lolos')
  })

  it('integrasi langsung dari SPK_FINAL.xlsx menghasilkan 5 kandidat dan hanya A1 diterima', async () => {
    const fixture = path.resolve(import.meta.dirname, '../data/__fixtures__/SPK_FINAL.xlsx')
    const buf = fs.readFileSync(fixture)
    const blob = new Blob([Uint8Array.from(buf)])
    const laporan = await bacaXlsx(blob)
    expect(laporan.fatal).toBeNull()

    const res = jalankanSpk(laporan.kandidat, { kuotaLolos: laporan.kuotaLolos })
    expect(res.konsensus[0].kandidat.kode).toBe('A1')
    expect(res.konsensus[0].status).toBe('Diterima')
    expect(res.konsensus.filter((k) => k.status === 'Diterima')).toHaveLength(1)
  })

  it('seri rata-rata peringkat diselesaikan oleh TOPSIS lalu nama A–Z', () => {
    const a = buatKandidat({ id: 1, kode: 'K1', nama: 'Zaki' })
    const b = buatKandidat({ id: 2, kode: 'K2', nama: 'Budi' })
    const buatMetode = (nilaiTopsisA: number, nilaiTopsisB: number) => ({
      saw: {
        bobot: BOBOT_TETAP, pakaiBobotDefault: true, matriksX: [],
        nilaiOptimum: { C1: 5, C2: 5, C3: 5, C4: 5 }, matriksR: [], matriksTerbobot: [],
        hasil: [{ kandidat: a, nilai: 0.8, peringkat: 1 }, { kandidat: b, nilai: 0.7, peringkat: 2 }],
      },
      wp: {
        bobot: BOBOT_TETAP, pakaiBobotDefault: true, pangkat: BOBOT_TETAP, matriksX: [], faktorPangkat: [], vektorS: [], totalS: 1,
        hasil: [{ kandidat: b, nilai: 0.6, nilaiS: 1, peringkat: 1 }, { kandidat: a, nilai: 0.4, nilaiS: 1, peringkat: 2 }],
      },
      ahp: {
        matriksPerbandingan: [], pakaiMatriksDefault: true, jumlahKolom: [1, 1, 1, 1] as [number, number, number, number],
        matriksNormalisasi: [], bobotPrioritas: BOBOT_TETAP,
        konsistensi: { n: 4, lambdaMaks: 4, ci: 0, ri: 0.9, cr: 0, konsisten: true },
        matriksX: [], prioritasLokal: [],
        hasil: [{ kandidat: a, nilai: 0.6, peringkat: 1 }, { kandidat: b, nilai: 0.4, peringkat: 2 }],
      },
      topsis: {
        bobot: BOBOT_TETAP, pakaiBobotDefault: true, matriksX: [], pembagi: { C1: 1, C2: 1, C3: 1, C4: 1 },
        matriksR: [], matriksY: [], solusiIdealPositif: { C1: 1, C2: 1, C3: 1, C4: 1 }, solusiIdealNegatif: { C1: 0, C2: 0, C3: 0, C4: 0 }, jarak: [],
        hasil: nilaiTopsisA >= nilaiTopsisB
          ? [{ kandidat: a, nilai: nilaiTopsisA, dPlus: 0, dMin: 1, peringkat: 1 }, { kandidat: b, nilai: nilaiTopsisB, dPlus: 1, dMin: 0, peringkat: 2 }]
          : [{ kandidat: b, nilai: nilaiTopsisB, dPlus: 0, dMin: 1, peringkat: 1 }, { kandidat: a, nilai: nilaiTopsisA, dPlus: 1, dMin: 0, peringkat: 2 }],
      },
      sugeno: {
        bobot: BOBOT_TETAP, pakaiBobotDefault: true, rincian: [],
        hasil: [{ kandidat: b, nilai: 80, peringkat: 1 }, { kandidat: a, nilai: 70, peringkat: 2 }],
      },
      mamdani: {
        bobot: BOBOT_TETAP, pakaiBobotDefault: true, rincian: [],
        hasil: nilaiTopsisA >= nilaiTopsisB
          ? [{ kandidat: b, nilai: 70, peringkat: 1 }, { kandidat: a, nilai: 60, peringkat: 2 }]
          : [{ kandidat: a, nilai: 70, peringkat: 1 }, { kandidat: b, nilai: 60, peringkat: 2 }],
      },
    })

    // Rata-rata sama (1.5 vs 1.5), TOPSIS a > b -> Zaki (a) menang
    const k1 = hitungKonsensus([a, b], buatMetode(0.8, 0.4), 1)
    expect(k1.map((x) => x.kandidat.nama)).toEqual(['Zaki', 'Budi'])

    // Rata-rata sama & TOPSIS juga sama -> nama A-Z -> Budi (b) menang dari Zaki (a)
    const k2 = hitungKonsensus([a, b], buatMetode(0.5, 0.5), 1)
    expect(k2.map((x) => x.kandidat.nama)).toEqual(['Budi', 'Zaki'])
  })

  it('kuota > jumlah kandidat meloloskan semua kandidat; daftar kosong aman', () => {
    const res = jalankanSpk(KANDIDAT_ACUAN, { kuotaLolos: 20 })
    expect(res.kuotaLolos).toBe(20)
    expect(res.konsensus.every((k) => k.status === 'Diterima')).toBe(true)

    const kosong = jalankanSpk([], { kuotaLolos: 0 })
    expect(kosong.kuotaLolos).toBe(1)
    expect(kosong.konsensus).toEqual([])
  })

  it('bobot invalid pada jalankanSpk memakai bobot default', () => {
    const res = jalankanSpk(KANDIDAT_ACUAN, { bobot: { C1: -0.5, C2: 0.5, C3: 0.5, C4: 0.5 } })
    expect(res.saw.pakaiBobotDefault).toBe(true)
    expect(res.wp.pakaiBobotDefault).toBe(true)
    expect(res.topsis.pakaiBobotDefault).toBe(true)
    expect(res.sugeno.pakaiBobotDefault).toBe(true)
    expect(res.mamdani.pakaiBobotDefault).toBe(true)
  })
})
