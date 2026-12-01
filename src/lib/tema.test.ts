import { describe, expect, it } from 'vitest'
import { atributTema, bacaTema, berikutnya, KUNCI_TEMA, simpanTema, valid } from './tema'

const penyimpanan = (awal: Record<string, string> = {}, gagal = false) => {
  const d = { ...awal }
  return {
    d,
    getItem: (k: string) => { if (gagal) throw new Error('diblokir'); return d[k] ?? null },
    setItem: (k: string, v: string) => { if (gagal) throw new Error('diblokir'); d[k] = v },
    removeItem: (k: string) => { if (gagal) throw new Error('diblokir'); delete d[k] },
  }
}

describe('tema', () => {
  it('siklus sistem -> terang -> gelap -> sistem', () => {
    expect(berikutnya('sistem')).toBe('terang')
    expect(berikutnya('terang')).toBe('gelap')
    expect(berikutnya('gelap')).toBe('sistem')
  })
  it('baca: nilai valid dipakai, nilai asing/tidak ada -> sistem', () => {
    expect(bacaTema(penyimpanan({ [KUNCI_TEMA]: 'gelap' }))).toBe('gelap')
    expect(bacaTema(penyimpanan({ [KUNCI_TEMA]: 'ungu' }))).toBe('sistem')
    expect(bacaTema(penyimpanan())).toBe('sistem')
  })
  it('penyimpanan diblokir tidak melempar', () => {
    expect(bacaTema(penyimpanan({}, true))).toBe('sistem')
    expect(simpanTema('gelap', penyimpanan({}, true))).toBe(false)
  })
  it('simpan: manual disimpan, sistem menghapus kunci', () => {
    const p = penyimpanan()
    expect(simpanTema('terang', p)).toBe(true)
    expect(p.d[KUNCI_TEMA]).toBe('terang')
    simpanTema('sistem', p)
    expect(p.d[KUNCI_TEMA]).toBeUndefined()
  })
  it('atribut data-theme', () => {
    expect(atributTema('terang')).toBe('light')
    expect(atributTema('gelap')).toBe('dark')
    expect(atributTema('sistem')).toBeNull()
    expect(valid('x')).toBe(false)
  })
})
