import { describe, expect, it } from 'vitest'
import { formatKoordinat, parseKoordinat } from './koordinat'

describe('parseKoordinat', () => {
  it('menerima titik dan koma desimal, juga spasi', () => {
    expect(parseKoordinat('-7.7956', '110.3695').lokasi).toEqual({ lat: -7.7956, lng: 110.3695 })
    expect(parseKoordinat('-7,7956', ' 110,3695 ').lokasi).toEqual({ lat: -7.7956, lng: 110.3695 })
    expect(parseKoordinat('-7,756', '110,1').lokasi?.lat).toBe(-7.756) // bukan ribuan
  })
  it('menerima batas tepat', () => {
    expect(parseKoordinat('90', '180').lokasi).toEqual({ lat: 90, lng: 180 })
    expect(parseKoordinat('-90', '-180').lokasi).toEqual({ lat: -90, lng: -180 })
    expect(parseKoordinat('0', '0').lokasi).toEqual({ lat: 0, lng: 0 })
  })
  it('menolak di luar rentang dengan pesan per kolom', () => {
    const a = parseKoordinat('90.0001', '110')
    expect(a.lokasi).toBeNull()
    expect(a.galatLat).toMatch(/antara -90 dan 90/)
    expect(a.galatLng).toBeUndefined()
    const b = parseKoordinat('-7', '180.5')
    expect(b.lokasi).toBeNull()
    expect(b.galatLng).toMatch(/antara -180 dan 180/)
  })
  it('menolak kosong, huruf, dan format aneh', () => {
    expect(parseKoordinat('', '').galatLat).toMatch(/wajib/)
    expect(parseKoordinat('', '').galatLng).toMatch(/wajib/)
    for (const s of ['abc', '-', '7,7,7', '1e2', 'NaN', 'Infinity', '--7', '7..5', '12abc']) {
      const h = parseKoordinat(s, '110')
      expect(h.lokasi, s).toBeNull()
      expect(h.galatLat, s).toBeTruthy()
    }
  })
  it('galat kedua kolom dilaporkan bersamaan', () => {
    const h = parseKoordinat('x', '999')
    expect(h.galatLat).toBeTruthy()
    expect(h.galatLng).toBeTruthy()
  })
  it('formatKoordinat: 5 desimal tanpa nol berlebih', () => {
    expect(formatKoordinat(-7.795612345)).toBe('-7.79561')
    expect(formatKoordinat(110.3)).toBe('110.3')
    expect(formatKoordinat(0)).toBe('0')
  })
})
