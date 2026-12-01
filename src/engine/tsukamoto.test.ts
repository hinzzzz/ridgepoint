import { describe, expect, it } from 'vitest'
import { bangunAturan, BOBOT_DEFAULT } from './rules'
import { evaluasi, hitungSkor, SKOR_NETRAL, zRendah, zTinggi, type Keanggotaans } from './tsukamoto'

const ctx = { hargaMin: 10000, hargaMaks: 50000, jarakMaksKm: 10 }
const aturan = bangunAturan(BOBOT_DEFAULT)

describe('z per konsekuen', () => {
  it('TINGGI: z = alpha; RENDAH: z = 1 - alpha', () => {
    expect(zTinggi(0.3)).toBe(0.3)
    expect(zRendah(0.3)).toBeCloseTo(0.7)
  })
})

describe('evaluasi', () => {
  it('tempat serba baik: R1 alpha=1 -> skor 100', () => {
    const r = evaluasi({ harga: 10000, jarakKm: 0, sisaMenit: 300, rating: 5, ulasan: 1000 }, ctx, aturan)
    expect(r.aturan[0].alpha).toBe(1)
    expect(r.aturan[0].z).toBe(1)
    expect(r.sumAlpha).toBe(1)
    expect(r.skor).toBeCloseTo(100)
    expect(r.netral).toBe(false)
  })

  it('tempat serba buruk: R16 alpha=1 RENDAH -> skor 0', () => {
    const r = evaluasi({ harga: 50000, jarakKm: 10, sisaMenit: 0, rating: 1, ulasan: 0 }, ctx, aturan)
    expect(r.aturan[15].alpha).toBe(1)
    expect(r.aturan[15].z).toBe(0)
    expect(r.skor).toBeCloseTo(0)
  })

  it('rincian lengkap: 16 aturan, z* = sum(alpha z)/sum(alpha), skor = 100 z*', () => {
    const r = evaluasi({ harga: 25000, jarakKm: 4, sisaMenit: 90, rating: 4.2, ulasan: 250 }, ctx, aturan)
    expect(r.aturan).toHaveLength(16)
    const sa = r.aturan.reduce((s, x) => s + x.alpha, 0)
    const saz = r.aturan.reduce((s, x) => s + x.alpha * x.z, 0)
    expect(r.sumAlpha).toBeCloseTo(sa)
    expect(r.sumAlphaZ).toBeCloseTo(saz)
    expect(r.zStar).toBeCloseTo(saz / sa)
    expect(r.skor).toBeCloseTo((saz / sa) * 100)
    for (const x of r.aturan) {
      expect(x.alpha).toBeCloseTo(Math.min(x.mu.harga, x.mu.jarak, x.mu.jam, x.mu.popularitas))
      expect(x.z).toBeCloseTo(x.konsekuen === 'TINGGI' ? x.alpha : 1 - x.alpha)
    }
  })

  it('skor selalu di 0..100 pada banyak masukan acak', () => {
    let s = 12345
    const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)
    for (let i = 0; i < 2000; i++) {
      const r = evaluasi({ harga: rnd() * 80000, jarakKm: rnd() * 12, sisaMenit: rnd() * 300, rating: rnd() * 5, ulasan: rnd() * 800 }, ctx, aturan)
      expect(r.skor).toBeGreaterThanOrEqual(0)
      expect(r.skor).toBeLessThanOrEqual(100)
      expect(Number.isNaN(r.skor)).toBe(false)
    }
  })

  it('kasus sum alpha = 0: skor netral 0,5 (50), bukan NaN', () => {
    const nol = { baik: 0, buruk: 0 }
    const kean: Keanggotaans = { harga: { ...nol, nilai: 0 }, jarak: { ...nol, nilai: 0 }, jam: { ...nol, nilai: 0 }, popularitas: { ...nol, ratingBagus: 0, ratingBuruk: 0, ulasanBanyak: 0, ulasanSedikit: 0, rating: 0, ulasan: 0 } }
    const r = hitungSkor(kean, aturan)
    expect(r.sumAlpha).toBe(0)
    expect(r.netral).toBe(true)
    expect(r.zStar).toBe(SKOR_NETRAL)
    expect(r.skor).toBe(50)
  })

  it('dengan fungsi keanggotaan baku, sum alpha tidak pernah 0 (kasus netral hanya pengaman)', () => {
    let s = 99
    const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)
    for (let i = 0; i < 5000; i++) {
      const r = evaluasi({ harga: rnd() * 90000, jarakKm: rnd() * 12, sisaMenit: rnd() * 300, rating: rnd() * 5, ulasan: rnd() * 800 }, ctx, aturan)
      expect(r.sumAlpha).toBeGreaterThan(0)
    }
  })
})
