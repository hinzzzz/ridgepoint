import { describe, expect, it } from 'vitest'
import { filterKeras } from './filters'
import { bandingkan, jalankanPipeline, type TempatBerperingkat } from './pipeline'
import { buatPref, buatTempat, PUSAT } from './testutil'
import { haversineKm, koordinatValid } from './geo'
import { evaluasi } from './tsukamoto'
import { bangunAturan } from './rules'
import type { JamBuka } from './types'

const geser = (km: number) => PUSAT.lat + km / 111.19

describe('geo', () => {
  it('Haversine: 0 untuk titik sama, ±111,2 km per derajat lintang', () => {
    expect(haversineKm(PUSAT, PUSAT)).toBe(0)
    expect(haversineKm({ lat: 0, lng: 0 }, { lat: 1, lng: 0 })).toBeCloseTo(111.2, 0)
  })
  it('koordinatValid', () => {
    expect(koordinatValid(-7, 110)).toBe(true)
    expect(koordinatValid(91, 0)).toBe(false)
    expect(koordinatValid(0, 181)).toBe(false)
    expect(koordinatValid(NaN, 0)).toBe(false)
  })
})

describe('filterKeras', () => {
  const pref = buatPref({ jarakMaksKm: 5, hargaMaks: 50000 })
  it('menolak sesuai alasan, mencatat semua alasan', () => {
    const { kandidat, ditolak } = filterKeras([
      buatTempat({ id: 2, nama: 'ok' }),
      buatTempat({ id: 3, nama: 'bawa pulang', bisaDiTempat: false }),
      buatTempat({ id: 4, nama: 'mahal', hargaMin: 60000, hargaMax: 90000 }),
      buatTempat({ id: 5, nama: 'jauh', lat: geser(6) }),
      buatTempat({ id: 6, nama: 'koordinat', lat: 200 }),
      buatTempat({ id: 7, nama: 'tutup', jam: Array(7).fill(null) }),
      buatTempat({ id: 8, nama: 'banyak', bisaDiTempat: false, hargaMin: 99999, lat: geser(9) }),
    ], pref)
    expect(kandidat.map((k) => k.place.nama)).toEqual(['ok'])
    const alasan = Object.fromEntries(ditolak.map((d) => [d.place.nama, d.alasan]))
    expect(alasan['bawa pulang']).toEqual(['tidak_di_tempat'])
    expect(alasan['mahal']).toEqual(['terlalu_mahal'])
    expect(alasan['jauh']).toEqual(['terlalu_jauh'])
    expect(alasan['koordinat']).toContain('koordinat_tidak_valid')
    expect(alasan['tutup']).toEqual(['tutup'])
    expect(alasan['banyak']).toEqual(expect.arrayContaining(['tidak_di_tempat', 'terlalu_mahal', 'terlalu_jauh']))
  })
  it('harga_min tepat sama dengan batas lolos; jarak tepat sama lolos', () => {
    const { kandidat } = filterKeras([buatTempat({ hargaMin: 50000, hargaMax: 80000 })], pref)
    expect(kandidat).toHaveLength(1)
  })
  it('jarak maks 0 = tanpa batas jarak', () => {
    const { kandidat } = filterKeras([buatTempat({ lat: geser(500) })], buatPref({ jarakMaksKm: 0 }))
    expect(kandidat).toHaveLength(1)
  })
  it('24 jam lolos pada jam berapa pun; jam melewati tengah malam diterapkan', () => {
    const malam: JamBuka = { buka: 18 * 60, tutup: 2 * 60 }
    const jam = Array(7).fill(malam) as (JamBuka | null)[]
    const hasil = (jamKunjungan: number, p = buatTempat({ jam })) =>
      filterKeras([p], buatPref({ jamKunjungan, jamPulang: jamKunjungan + 30 })).kandidat.length
    expect(hasil(60)).toBe(1) // 01:00, sisa dari kemarin
    expect(hasil(12 * 60)).toBe(0)
    expect(hasil(19 * 60)).toBe(1)
    expect(hasil(12 * 60, buatTempat({ buka24Jam: true, jam: Array(7).fill(null) }))).toBe(1)
  })
})

describe('pipeline', () => {
  const lima = [
    buatTempat({ id: 2, nama: 'C', lat: geser(1) }),
    buatTempat({ id: 3, nama: 'A', lat: geser(2) }),
    buatTempat({ id: 4, nama: 'B', lat: geser(3), rating: 3.2, jumlahUlasan: 10 }),
  ]
  it('peringkat berurutan 1..n, skor menurun, masukan tidak berubah', () => {
    const salinan = JSON.stringify(lima)
    const h = jalankanPipeline(lima, buatPref())
    expect(h.peringkat.map((x) => x.peringkat)).toEqual([1, 2, 3])
    for (let i = 1; i < h.peringkat.length; i++) expect(h.peringkat[i - 1].rincian.skor).toBeGreaterThanOrEqual(h.peringkat[i].rincian.skor)
    expect(JSON.stringify(lima)).toBe(salinan)
  })

  it('jarak maks 0: dipakai jarak terjauh antar kandidat, tanpa NaN', () => {
    const h = jalankanPipeline(lima, buatPref({ jarakMaksKm: 0 }))
    expect(h.jarakMaksEfektifKm).toBeCloseTo(3, 1)
    for (const x of h.peringkat) expect(Number.isFinite(x.rincian.skor)).toBe(true)
  })

  it('jarak maks 0 dan semua kandidat di titik pengguna (jarak terjauh = 0): tanpa NaN', () => {
    const sama = [buatTempat({ id: 2, nama: 'X' }), buatTempat({ id: 3, nama: 'Y' })]
    const h = jalankanPipeline(sama, buatPref({ jarakMaksKm: 0 }))
    expect(h.jarakMaksEfektifKm).toBe(0)
    for (const x of h.peringkat) {
      expect(Number.isFinite(x.rincian.skor)).toBe(true)
      expect(x.rincian.keanggotaan.jarak.baik).toBe(1)
    }
  })

  it('tanpa kandidat: hasil kosong, tidak error', () => {
    const h = jalankanPipeline([buatTempat({ bisaDiTempat: false })], buatPref())
    expect(h.peringkat).toEqual([])
    expect(h.ditolak).toHaveLength(1)
    expect(h.aturan).toHaveLength(16)
  })

  it('tie-break: skor sama -> nama A–Z, lalu id; urutan masukan tidak berpengaruh', () => {
    const t = [
      buatTempat({ id: 5, nama: 'Zeta' }),
      buatTempat({ id: 4, nama: 'Alfa' }),
      buatTempat({ id: 3, nama: 'Mega' }),
      buatTempat({ id: 2, nama: 'Alfa' }),
    ]
    const a = jalankanPipeline(t, buatPref()).peringkat.map((x) => `${x.place.nama}#${x.place.id}`)
    const b = jalankanPipeline([...t].reverse(), buatPref()).peringkat.map((x) => `${x.place.nama}#${x.place.id}`)
    expect(a).toEqual(['Alfa#2', 'Alfa#4', 'Mega#3', 'Zeta#5'])
    expect(b).toEqual(a)
  })

  it('tie-break: skor sama -> jarak lebih dekat dulu (sebelum nama)', () => {
    const rincian = evaluasi({ harga: 20000, jarakKm: 1, sisaMenit: 200, rating: 4.5, ulasan: 400 }, { hargaMin: 10000, hargaMaks: 100000, jarakMaksKm: 10 }, bangunAturan(buatPref().bobot))
    const mk = (nama: string, jarakKm: number, id: number): TempatBerperingkat => ({ peringkat: 0, place: buatTempat({ nama, id }), jarakKm, sisaMenit: 200, rincian })
    const dekatZ = mk('Zzz', 1, 2)
    const jauhA = mk('Aaa', 2, 3)
    expect([jauhA, dekatZ].sort(bandingkan).map((x) => x.place.nama)).toEqual(['Zzz', 'Aaa'])
  })

  it('selisih galat floating point (1e-12) dianggap seri', () => {
    const base = evaluasi({ harga: 20000, jarakKm: 1, sisaMenit: 200, rating: 4.5, ulasan: 400 }, { hargaMin: 10000, hargaMaks: 100000, jarakMaksKm: 10 }, bangunAturan(buatPref().bobot))
    const a: TempatBerperingkat = { peringkat: 0, place: buatTempat({ nama: 'B', id: 2 }), jarakKm: 1, sisaMenit: 200, rincian: { ...base, skor: 70 } }
    const b: TempatBerperingkat = { peringkat: 0, place: buatTempat({ nama: 'A', id: 3 }), jarakKm: 1, sisaMenit: 200, rincian: { ...base, skor: 70 - 1e-12 } }
    expect(bandingkan(a, b)).toBeGreaterThan(0) // seri skor & jarak -> 'A' lebih dulu
  })
})
