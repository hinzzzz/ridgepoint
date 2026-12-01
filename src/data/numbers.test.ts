import { describe, expect, it } from 'vitest'
import { parseAngka, parseYaTidak } from './numbers'

describe('parseAngka – format Indonesia', () => {
  it('titik ribuan, koma desimal', () => {
    expect(parseAngka('25.000', 'bulat')).toBe(25000)
    expect(parseAngka('1.250.000', 'bulat')).toBe(1250000)
    expect(parseAngka('Rp 25.000', 'bulat')).toBe(25000)
    expect(parseAngka('1.234,56', 'bulat')).toBe(1234.56)
    expect(parseAngka('4,7', 'desimal')).toBe(4.7)
    expect(parseAngka('-7,756', 'desimal')).toBe(-7.756)
    expect(parseAngka('110,3695', 'desimal')).toBe(110.3695)
  })
})

describe('parseAngka – format en-US', () => {
  it('koma ribuan, titik desimal', () => {
    expect(parseAngka('25,000', 'bulat')).toBe(25000)
    expect(parseAngka('1,250,000', 'bulat')).toBe(1250000)
    expect(parseAngka('1,234.56', 'bulat')).toBe(1234.56)
    expect(parseAngka('4.7', 'desimal')).toBe(4.7)
    expect(parseAngka('-7.7956', 'desimal')).toBe(-7.7956)
    expect(parseAngka('110.369512', 'desimal')).toBe(110.369512)
  })
})

describe('parseAngka – kasus lain', () => {
  it('angka asli (sel numerik) dipakai apa adanya, presisi terjaga', () => {
    expect(parseAngka(-7.775678912345, 'desimal')).toBe(-7.775678912345)
    expect(parseAngka(25000, 'bulat')).toBe(25000)
  })
  it('koordinat 3 digit sesudah pemisah tetap desimal; harga 3 digit = ribuan', () => {
    expect(parseAngka('-7,756', 'desimal')).toBe(-7.756)
    expect(parseAngka('-7.756', 'desimal')).toBe(-7.756)
    expect(parseAngka('25,000', 'bulat')).toBe(25000)
    expect(parseAngka('0,500', 'bulat')).toBe(0.5)
  })
  it('bilangan bulat polos, spasi, plus/minus', () => {
    expect(parseAngka('  320 ', 'bulat')).toBe(320)
    expect(parseAngka('+5', 'bulat')).toBe(5)
    expect(parseAngka('-0,5', 'desimal')).toBe(-0.5)
    expect(parseAngka('.5', 'desimal')).toBe(0.5)
  })
  it('menolak masukan tidak valid', () => {
    for (const s of ['', 'abc', '12abc', '1.2.3,4,5', '1,2,3', '25.', '--5', '1e3', 'NaN', '1.23.456'])
      expect(parseAngka(s, 'bulat')).toBeNull()
    expect(parseAngka('1.234.567', 'desimal')).toBeNull()
    expect(parseAngka(NaN, 'bulat')).toBeNull()
    expect(parseAngka(Infinity, 'bulat')).toBeNull()
    expect(parseAngka(true, 'bulat')).toBeNull()
    expect(parseAngka(null, 'bulat')).toBeNull()
  })
})

describe('parseYaTidak', () => {
  it('mengenali variasi', () => {
    for (const s of ['Ya', 'ya', ' YA ', 'y', 'yes', 'TRUE']) expect(parseYaTidak(s)).toBe(true)
    for (const s of ['Tidak', 'tidak', 'T', 'no', 'false']) expect(parseYaTidak(s)).toBe(false)
    expect(parseYaTidak(true)).toBe(true)
    expect(parseYaTidak('mungkin')).toBeNull()
    expect(parseYaTidak(null)).toBeNull()
  })
})
