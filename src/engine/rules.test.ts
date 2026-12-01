import { describe, expect, it } from 'vitest'
import { bangunAturan, BOBOT_DEFAULT, normalisasiBobot } from './rules'
import { VARIABEL, type Bobot, type Variabel } from './types'

const tinggi = (a: ReturnType<typeof bangunAturan>, baik: Variabel[]) => {
  const r = a.find((x) => VARIABEL.every((v) => (x.kondisi[v] === 'BAIK') === baik.includes(v)))!
  return r.konsekuen === 'TINGGI'
}

describe('bangunAturan', () => {
  it('selalu 16 aturan, semua kombinasi unik, R1 semua BAIK, R16 semua BURUK', () => {
    const a = bangunAturan(BOBOT_DEFAULT)
    expect(a).toHaveLength(16)
    expect(new Set(a.map((r) => VARIABEL.map((v) => r.kondisi[v]).join())).size).toBe(16)
    expect(a.map((r) => r.id)).toEqual(Array.from({ length: 16 }, (_, i) => i + 1))
    expect(VARIABEL.every((v) => a[0].kondisi[v] === 'BAIK')).toBe(true)
    expect(VARIABEL.every((v) => a[15].kondisi[v] === 'BURUK')).toBe(true)
    expect(a[0].konsekuen).toBe('TINGGI')
    expect(a[15].konsekuen).toBe('RENDAH')
  })

  it('bobot default 35/30/20/15 (ambang >= 50 termasuk tepat 50)', () => {
    const a = bangunAturan(BOBOT_DEFAULT)
    expect(tinggi(a, ['harga', 'jarak'])).toBe(true) // 65
    expect(tinggi(a, ['harga', 'jam'])).toBe(true) // 55
    expect(tinggi(a, ['harga', 'popularitas'])).toBe(true) // 50 persis
    expect(tinggi(a, ['jarak', 'jam'])).toBe(true) // 50 persis
    expect(tinggi(a, ['jarak', 'popularitas'])).toBe(false) // 45
    expect(tinggi(a, ['jam', 'popularitas'])).toBe(false) // 35
    expect(tinggi(a, ['harga'])).toBe(false) // 35
    expect(tinggi(a, ['jarak', 'jam', 'popularitas'])).toBe(true) // 65
    expect(a.filter((r) => r.konsekuen === 'TINGGI')).toHaveLength(9) // 1 + 4 + 4, dihitung manual
  })

  it('bobot sama rata 25 each: >= 2 variabel BAIK = TINGGI', () => {
    const a = bangunAturan({ harga: 25, jarak: 25, jam: 25, popularitas: 25 })
    for (const r of a) {
      const n = VARIABEL.filter((v) => r.kondisi[v] === 'BAIK').length
      expect(r.konsekuen).toBe(n >= 2 ? 'TINGGI' : 'RENDAH')
    }
  })

  it('satu bobot dominan (70): TINGGI hanya bila variabel itu BAIK (atau lainnya sampai 50)', () => {
    const a = bangunAturan({ harga: 70, jarak: 10, jam: 10, popularitas: 10 })
    for (const r of a) expect(r.konsekuen).toBe(r.kondisi.harga === 'BAIK' ? 'TINGGI' : 'RENDAH')
  })

  it('bobot minimum 10/10/10/70 pada popularitas', () => {
    const a = bangunAturan({ harga: 10, jarak: 10, jam: 10, popularitas: 70 })
    for (const r of a) expect(r.konsekuen).toBe(r.kondisi.popularitas === 'BAIK' ? 'TINGGI' : 'RENDAH')
  })

  it('bobot yang totalnya bukan 100 dinormalkan (3/3/2/2 = 30/30/20/20)', () => {
    const x = bangunAturan({ harga: 3, jarak: 3, jam: 2, popularitas: 2 })
    const y = bangunAturan({ harga: 30, jarak: 30, jam: 20, popularitas: 20 })
    expect(x.map((r) => r.konsekuen)).toEqual(y.map((r) => r.konsekuen))
  })

  it('bobot total 0 / tidak valid jatuh ke default', () => {
    const nol: Bobot = { harga: 0, jarak: 0, jam: 0, popularitas: 0 }
    expect(normalisasiBobot(nol)).toEqual(BOBOT_DEFAULT)
    expect(normalisasiBobot({ harga: NaN, jarak: -5, jam: 0, popularitas: 0 })).toEqual(BOBOT_DEFAULT)
    expect(bangunAturan(nol)).toHaveLength(16)
  })

  it('pembulatan hasil normalisasi tidak menggeser batas 50', () => {
    // 1/3 + 1/6 dst: dua bobot yang setengah dari total
    const a = bangunAturan({ harga: 1, jarak: 1, jam: 1, popularitas: 1 })
    expect(tinggi(a, ['harga', 'jarak'])).toBe(true)
    const b = bangunAturan({ harga: 7, jarak: 3, jam: 5, popularitas: 5 })
    expect(tinggi(b, ['harga', 'jarak'])).toBe(true) // 10/20 = 50%
  })
})
