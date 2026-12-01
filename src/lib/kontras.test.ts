import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { bacaToken, hitungKontras, luminans, rasioKontras, selesaikan, selisihBlokGelap } from './kontras'

const css = readFileSync(path.resolve(import.meta.dirname, '../styles/index.css'), 'utf8')

describe('kontras WCAG', () => {
  it('rumus: hitam/putih = 21, warna sama = 1, simetris', () => {
    expect(rasioKontras('#000000', '#ffffff')).toBeCloseTo(21, 5)
    expect(rasioKontras('#5e83ba', '#5e83ba')).toBeCloseTo(1, 5)
    expect(rasioKontras('#091d36', '#f1f1f0')).toBeCloseTo(rasioKontras('#f1f1f0', '#091d36'), 10)
    expect(luminans('#ffffff')).toBeCloseTo(1, 5)
  })
  it('pembaca token menyelesaikan var() sampai hex di kedua tema', () => {
    const t = bacaToken(css)
    expect(selesaikan(t, 'terang')['--fg']).toBe('#091d36')
    expect(selesaikan(t, 'gelap')['--fg']).toBe('#f1f1f0')
    expect(selesaikan(t, 'gelap')['--surface']).toBe('#0f2847')
  })
  it('semua pasangan warna yang dipakai lolos WCAG AA di mode terang dan gelap', () => {
    const gagal = hitungKontras(css).filter((h) => !h.lolos).map((h) => `${h.tema} ${h.nama}: ${h.rasio.toFixed(2)} < ${h.ambang}`)
    expect(gagal).toEqual([])
  })
  it('blok gelap manual dan otomatis identik', () => {
    expect(selisihBlokGelap(css)).toEqual([])
  })
})
