import { describe, expect, it } from 'vitest'
import type { Place } from '@/engine/types'
import { periksaRekaman, pulihkanPlaces, VERSI_REKAMAN } from './simpanLokal'

const p = (id: number, o: Record<string, unknown> = {}): Place => ({
  id, nama: `T${id}`, hargaMin: 1000, hargaMax: 2000, rating: 4.5, jumlahUlasan: 10, lat: -7.7, lng: 110.3,
  bisaDiTempat: true, buka24Jam: false, jam: [{ buka: 480, tutup: 1320 }, null, null, null, null, null, null], alamat: '', linkMaps: '', ...o,
} as Place)

describe('pulihkanPlaces (data dari IndexedDB tidak dipercaya)', () => {
  it('data wajar diterima apa adanya', () => {
    const d = [p(2), p(3)]
    expect(pulihkanPlaces(d)).toEqual(d)
  })
  it('bukan array / kosong / bukan objek -> null', () => {
    expect(pulihkanPlaces(null)).toBeNull()
    expect(pulihkanPlaces([])).toBeNull()
    expect(pulihkanPlaces([1])).toBeNull()
    expect(pulihkanPlaces('x')).toBeNull()
  })
  it('bidang salah tipe / di luar rentang / id ganda -> null', () => {
    expect(pulihkanPlaces([p(2, { nama: 5 })])).toBeNull()
    expect(pulihkanPlaces([p(2, { lat: 91 })])).toBeNull()
    expect(pulihkanPlaces([p(2, { lat: NaN })])).toBeNull()
    expect(pulihkanPlaces([p(2, { hargaMax: 10 })])).toBeNull()
    expect(pulihkanPlaces([p(2), p(2)])).toBeNull()
    expect(pulihkanPlaces([p(2, { jam: [] })])).toBeNull()
    expect(pulihkanPlaces([p(2, { jam: [{ buka: 'x', tutup: 1 }, null, null, null, null, null, null] })])).toBeNull()
  })
  it('rekaman: versi lain atau tanpa nama -> null', () => {
    const ok = { versi: VERSI_REKAMAN, nama: 'a.xlsx', places: [p(2)], disimpanPada: 1 }
    expect(periksaRekaman(ok)?.places).toHaveLength(1)
    expect(periksaRekaman({ ...ok, versi: 99 })).toBeNull()
    expect(periksaRekaman({ ...ok, nama: 1 })).toBeNull()
    expect(periksaRekaman(null)).toBeNull()
  })
})
