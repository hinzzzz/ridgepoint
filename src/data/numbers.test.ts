import { describe, expect, it } from 'vitest'
import { parseAngka } from './numbers'

describe('parseAngka – format Indonesia', () => {
  it('titik ribuan, koma desimal', () => {
    expect(parseAngka('25.000', 'bulat')).toBe(25000)
    expect(parseAngka('1.250', 'bulat')).toBe(1250)
    expect(parseAngka('1.234,56', 'bulat')).toBe(1234.56)
    expect(parseAngka('3,82', 'desimal')).toBe(3.82)
    expect(parseAngka('85,5', 'desimal')).toBe(85.5)
    expect(parseAngka('3,825', 'desimal')).toBe(3.825)
  })
})

describe('parseAngka – format en-US', () => {
  it('koma ribuan, titik desimal', () => {
    expect(parseAngka('25,000', 'bulat')).toBe(25000)
    expect(parseAngka('1,250', 'bulat')).toBe(1250)
    expect(parseAngka('1,234.56', 'bulat')).toBe(1234.56)
    expect(parseAngka('3.82', 'desimal')).toBe(3.82)
    expect(parseAngka('85.5', 'desimal')).toBe(85.5)
    expect(parseAngka('3.825', 'desimal')).toBe(3.825)
  })
})

describe('parseAngka – kasus lain', () => {
  it('angka asli (sel numerik) dipakai apa adanya', () => {
    expect(parseAngka(3.82, 'desimal')).toBe(3.82)
    expect(parseAngka(18, 'bulat')).toBe(18)
  })
  it('pemisah tunggal 3 digit: desimal untuk kolom desimal, ribuan untuk bulat', () => {
    expect(parseAngka('3,750', 'desimal')).toBe(3.75)
    expect(parseAngka('3.750', 'desimal')).toBe(3.75)
    expect(parseAngka('1,250', 'bulat')).toBe(1250)
    expect(parseAngka('0,500', 'bulat')).toBe(0.5)
  })
  it('bilangan bulat polos, spasi, plus/minus', () => {
    expect(parseAngka('  18 ', 'bulat')).toBe(18)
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
