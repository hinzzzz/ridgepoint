import { describe, expect, it } from 'vitest'
import { muHarga, muJam, muJarak, muPopularitas, naik, ratingBagus, ratingBuruk, turun, ulasanBanyak, ulasanSedikit } from './membership'

describe('primitif naik/turun', () => {
  it('batas dan titik tengah', () => {
    expect(naik(0, 0, 10)).toBe(0)
    expect(naik(5, 0, 10)).toBe(0.5)
    expect(naik(10, 0, 10)).toBe(1)
    expect(turun(0, 0, 10)).toBe(1)
    expect(turun(2.5, 0, 10)).toBe(0.75)
    expect(turun(10, 0, 10)).toBe(0)
  })
  it('lebar nol menjadi tangga (tanpa NaN)', () => {
    expect(naik(4, 5, 5)).toBe(0)
    expect(naik(5, 5, 5)).toBe(1)
    expect(turun(5, 5, 5)).toBe(1)
    expect(turun(6, 5, 5)).toBe(0)
  })
})

describe('harga (MURAH/MAHAL)', () => {
  it('di batas rentang pengguna', () => {
    expect(muHarga(10000, 10000, 50000)).toEqual({ baik: 1, buruk: 0 })
    expect(muHarga(50000, 10000, 50000)).toEqual({ baik: 0, buruk: 1 })
    expect(muHarga(30000, 10000, 50000).baik).toBeCloseTo(0.5)
  })
  it('di luar rentang terpotong ke 0/1', () => {
    expect(muHarga(5000, 10000, 50000).baik).toBe(1)
    expect(muHarga(90000, 10000, 50000).baik).toBe(0)
  })
  it('rentang nol (min = maks) tanpa NaN', () => {
    expect(muHarga(10000, 10000, 10000)).toEqual({ baik: 1, buruk: 0 })
    expect(muHarga(10001, 10000, 10000)).toEqual({ baik: 0, buruk: 1 })
  })
})

describe('jarak (DEKAT/JAUH)', () => {
  it('0 km = dekat penuh, jarak maks = jauh penuh', () => {
    expect(muJarak(0, 8)).toEqual({ baik: 1, buruk: 0 })
    expect(muJarak(8, 8)).toEqual({ baik: 0, buruk: 1 })
    expect(muJarak(2, 8).baik).toBeCloseTo(0.75)
  })
  it('jarak maks 0 dan jarak 0: dekat penuh, tanpa NaN', () => {
    expect(muJarak(0, 0)).toEqual({ baik: 1, buruk: 0 })
  })
})

describe('jam (CUKUP/TERBATAS)', () => {
  it('<= 60 terbatas penuh, >= 120 cukup penuh, linier di antaranya', () => {
    expect(muJam(0)).toEqual({ baik: 0, buruk: 1 })
    expect(muJam(59)).toEqual({ baik: 0, buruk: 1 })
    expect(muJam(60)).toEqual({ baik: 0, buruk: 1 })
    expect(muJam(90).baik).toBeCloseTo(0.5)
    expect(muJam(90).buruk).toBeCloseTo(0.5)
    expect(muJam(120)).toEqual({ baik: 1, buruk: 0 })
    expect(muJam(1440)).toEqual({ baik: 1, buruk: 0 })
  })
})

describe('popularitas', () => {
  it('rating BAGUS: 0 di 3,5; 1 di 4,5', () => {
    expect(ratingBagus(3.5)).toBe(0)
    expect(ratingBagus(4)).toBeCloseTo(0.5)
    expect(ratingBagus(4.5)).toBe(1)
    expect(ratingBagus(5)).toBe(1)
  })
  it('rating BURUK: 1 di 3,0; 0 di 4,0', () => {
    expect(ratingBuruk(3)).toBe(1)
    expect(ratingBuruk(3.5)).toBeCloseTo(0.5)
    expect(ratingBuruk(4)).toBe(0)
  })
  it('ulasan BANYAK: 0 di 100; 1 di 500', () => {
    expect(ulasanBanyak(100)).toBe(0)
    expect(ulasanBanyak(300)).toBeCloseTo(0.5)
    expect(ulasanBanyak(500)).toBe(1)
  })
  it('ulasan SEDIKIT: 1 di 50; 0 di 300', () => {
    expect(ulasanSedikit(50)).toBe(1)
    expect(ulasanSedikit(175)).toBeCloseTo(0.5)
    expect(ulasanSedikit(300)).toBe(0)
  })
  it('BAIK = min(bagus, banyak); BURUK = max(buruk, sedikit)', () => {
    const m = muPopularitas(4.0, 300)
    expect(m.baik).toBeCloseTo(0.5)
    expect(m.buruk).toBeCloseTo(0)
    const n = muPopularitas(3.5, 175)
    expect(n.baik).toBe(0)
    expect(n.buruk).toBeCloseTo(0.5)
    expect(muPopularitas(5, 1000)).toMatchObject({ baik: 1, buruk: 0 })
    expect(muPopularitas(1, 0)).toMatchObject({ baik: 0, buruk: 1 })
  })
})
