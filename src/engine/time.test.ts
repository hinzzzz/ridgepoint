import { describe, expect, it } from 'vitest'
import { cekBuka, formatJam, hariDariDate, intervalHari, parseJam, sisaMenit } from './time'
import { buatTempat } from './testutil'
import type { JamBuka } from './types'

const jam = (b: string, t: string): JamBuka => ({ buka: parseJam(b)!, tutup: parseJam(t)! })
const mingguPenuh = (j: JamBuka | null) => Array(7).fill(j) as (JamBuka | null)[]

describe('parseJam', () => {
  it('mengurai format umum', () => {
    expect(parseJam('00:00')).toBe(0)
    expect(parseJam('8:05')).toBe(485)
    expect(parseJam('18.30')).toBe(1110)
    expect(parseJam('18:30:59')).toBe(1110)
    expect(parseJam('24:00')).toBe(1440)
  })
  it('menolak format salah', () => {
    for (const s of ['', '-', '25:00', '12:60', '24:01', 'abc', '1800']) expect(parseJam(s)).toBeNull()
  })
  it('formatJam membungkus 24 jam', () => {
    expect(formatJam(1440)).toBe('00:00')
    expect(formatJam(125)).toBe('02:05')
  })
})

describe('hariDariDate', () => {
  it('0 = Senin … 6 = Minggu', () => {
    expect(hariDariDate(new Date(2026, 11, 1))).toBe(1) // Selasa
    expect(hariDariDate(new Date(2026, 11, 6))).toBe(6) // Minggu
    expect(hariDariDate(new Date(2026, 11, 7))).toBe(0) // Senin
  })
})

describe('jam melewati tengah malam: 18:00–02:00', () => {
  const p = buatTempat({ jam: mingguPenuh(jam('18:00', '02:00')) })
  it('interval tutup jatuh pada hari berikutnya', () => {
    expect(intervalHari(jam('18:00', '02:00'))).toEqual({ mulai: 1080, akhir: 1560 })
  })
  it('buka 18:00 dan 23:59 pada hari yang sama', () => {
    expect(cekBuka(p, 2, 18 * 60).terbuka).toBe(true)
    expect(cekBuka(p, 2, 23 * 60 + 59).terbuka).toBe(true)
  })
  it('tutup sebelum jam buka sore (17:59)', () => {
    expect(cekBuka(p, 2, 17 * 60 + 59).terbuka).toBe(false)
  })
  it('sisa dari hari sebelumnya: pukul 01:00 masih buka, 02:00 sudah tutup', () => {
    const a = cekBuka(p, 3, 60)
    expect(a.terbuka).toBe(true)
    expect(a.tutupMenit).toBe(120)
    expect(cekBuka(p, 3, 120).terbuka).toBe(false)
  })
  it('hari sebelumnya libur: pukul 01:00 tidak buka', () => {
    const jamMinggu = mingguPenuh(jam('18:00', '02:00'))
    jamMinggu[2] = null
    expect(cekBuka(buatTempat({ jam: jamMinggu }), 3, 60).terbuka).toBe(false)
  })
  it('Senin dini hari memakai interval Minggu (bungkus pekan)', () => {
    expect(cekBuka(p, 0, 30).terbuka).toBe(true)
  })
})

describe('tutup "00:00"', () => {
  const p = buatTempat({ jam: mingguPenuh(jam('10:00', '00:00')) })
  it('dibaca tengah malam akhir hari', () => {
    expect(intervalHari(jam('10:00', '00:00'))).toEqual({ mulai: 600, akhir: 1440 })
  })
  it('buka sampai 23:59, tutup tepat 00:00 (tidak menyisa ke hari berikutnya)', () => {
    expect(cekBuka(p, 2, 23 * 60 + 59).terbuka).toBe(true)
    expect(cekBuka(p, 3, 0).terbuka).toBe(false)
    expect(cekBuka(p, 2, 9 * 60 + 59).terbuka).toBe(false)
  })
  it('sisa menit memakai 1440 sebagai jam tutup', () => {
    const s = cekBuka(p, 2, 19 * 60)
    expect(sisaMenit(s.tutupMenit, 19 * 60, 21 * 60)).toBe(180)
  })
  it('buka 00:00 dan tutup 00:00 berarti sehari penuh', () => {
    const q = buatTempat({ jam: mingguPenuh(jam('00:00', '00:00')) })
    expect(cekBuka(q, 2, 0).terbuka).toBe(true)
    expect(cekBuka(q, 2, 1439).terbuka).toBe(true)
  })
})

describe('buka_24_jam', () => {
  const p = buatTempat({ buka24Jam: true, jam: mingguPenuh(null) })
  it('selalu terbuka walau jam hari kosong', () => {
    for (const m of [0, 359, 720, 1439]) expect(cekBuka(p, 6, m).terbuka).toBe(true)
  })
  it('sisa menit 1440 (tak terbatas)', () => {
    expect(cekBuka(p, 0, 0).tutupMenit).toBeNull()
    expect(sisaMenit(null, 600, 700)).toBe(1440)
  })
})

describe('hari libur', () => {
  it('jam null berarti tutup seharian', () => {
    expect(cekBuka(buatTempat({ jam: mingguPenuh(null) }), 2, 12 * 60).terbuka).toBe(false)
  })
})

describe('sisaMenit', () => {
  it('tutup - pulang, tidak negatif', () => {
    expect(sisaMenit(1380, 1140, 1260)).toBe(120)
    expect(sisaMenit(1260, 1140, 1380)).toBe(0)
  })
  it('jam pulang lewat tengah malam dihitung keesokan harinya', () => {
    // kunjung 22:00, pulang 01:00 (=1500), tutup 02:00 (=1560)
    expect(sisaMenit(1560, 22 * 60, 60)).toBe(60)
  })
})
