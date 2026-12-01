import { describe, expect, it } from 'vitest'
import { periksaRekaman, pulihkanKandidat, VERSI_REKAMAN } from './simpanLokal'
import type { Kandidat } from './types'

const k = (id: number, o: Record<string, unknown> = {}): Kandidat => ({
  id,
  kode: `A${id}`,
  nama: `Kandidat ${id}`,
  ipk: 3.75,
  nilaiTesTeknis: 88,
  nilaiMicroteaching: 82,
  bebanSks: 18,
  ...o,
} as Kandidat)

describe('pulihkanKandidat (data dari IndexedDB tidak dipercaya)', () => {
  it('data wajar diterima apa adanya', () => {
    const d = [k(1), k(2)]
    expect(pulihkanKandidat(d)).toEqual(d)
  })

  it('bukan array / kosong / bukan objek -> null', () => {
    expect(pulihkanKandidat(null)).toBeNull()
    expect(pulihkanKandidat([])).toBeNull()
    expect(pulihkanKandidat([1])).toBeNull()
    expect(pulihkanKandidat('x')).toBeNull()
  })

  it('bidang salah tipe / di luar rentang / id atau kode ganda -> null', () => {
    expect(pulihkanKandidat([k(1, { nama: 5 })])).toBeNull()
    expect(pulihkanKandidat([k(1, { kode: '' })])).toBeNull()
    expect(pulihkanKandidat([k(1, { ipk: 4.5 })])).toBeNull()
    expect(pulihkanKandidat([k(1, { ipk: NaN })])).toBeNull()
    expect(pulihkanKandidat([k(1, { nilaiTesTeknis: 105 })])).toBeNull()
    expect(pulihkanKandidat([k(1, { nilaiMicroteaching: -1 })])).toBeNull()
    expect(pulihkanKandidat([k(1, { bebanSks: 18.5 })])).toBeNull()
    expect(pulihkanKandidat([k(1, { bebanSks: -2 })])).toBeNull()
    expect(pulihkanKandidat([k(1), k(1)])).toBeNull()
    expect(pulihkanKandidat([k(1, { kode: 'A1' }), k(2, { kode: 'a1' })])).toBeNull()
  })

  it('rekaman: versi lain atau tanpa nama -> null, kuota fallback 1 bila tidak valid', () => {
    const ok = { versi: VERSI_REKAMAN, nama: 'a.xlsx', kandidat: [k(1)], kuotaLolos: 2, disimpanPada: 1 }
    expect(periksaRekaman(ok)?.kandidat).toHaveLength(1)
    expect(periksaRekaman(ok)?.kuotaLolos).toBe(2)
    expect(periksaRekaman({ ...ok, kuotaLolos: 0 })?.kuotaLolos).toBe(1)
    expect(periksaRekaman({ ...ok, versi: 99 })).toBeNull()
    expect(periksaRekaman({ ...ok, nama: 1 })).toBeNull()
    expect(periksaRekaman(null)).toBeNull()
  })
})
