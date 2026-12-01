import { describe, expect, it } from 'vitest'
import { BOBOT_DEFAULT } from '@/engine/rules'
import { VARIABEL, type Bobot } from '@/engine/types'
import { acak } from '@/engine/testutil'
import { BOBOT_MAKS, BOBOT_MIN, bobotDariData, bobotValid, ringkasanBobot, totalBobot, ubahBobot } from './bobot'

describe('ubahBobot', () => {
  it('default 35/30/20/15 valid dan total 100', () => {
    expect(BOBOT_DEFAULT).toEqual({ harga: 35, jarak: 30, jam: 20, popularitas: 15 })
    expect(bobotValid(BOBOT_DEFAULT)).toBe(true)
  })

  it('total selalu 100 dan tiap slider >= 10 untuk semua nilai pada semua slider dari default', () => {
    for (const k of VARIABEL) {
      for (let v = -20; v <= 130; v++) {
        const b = ubahBobot(BOBOT_DEFAULT, k, v)
        expect(totalBobot(b)).toBe(100)
        for (const x of VARIABEL) {
          expect(Number.isInteger(b[x])).toBe(true)
          expect(b[x]).toBeGreaterThanOrEqual(BOBOT_MIN)
        }
        expect(b[k]).toBe(Math.min(BOBOT_MAKS, Math.max(BOBOT_MIN, v)))
      }
    }
  })

  it('rangkaian acak 5.000 langkah: invarian terjaga', () => {
    const r = acak(7)
    let b: Bobot = { ...BOBOT_DEFAULT }
    for (let i = 0; i < 5000; i++) {
      const k = VARIABEL[Math.floor(r() * 4)]
      b = ubahBobot(b, k, Math.floor(r() * 120) - 10)
      expect(totalBobot(b)).toBe(100)
      expect(VARIABEL.every((x) => Number.isInteger(b[x]) && b[x] >= BOBOT_MIN)).toBe(true)
    }
  })

  it('urutan penyesuaian deterministik: masukan sama -> keluaran sama persis', () => {
    const a = ubahBobot(BOBOT_DEFAULT, 'harga', 50)
    const b = ubahBobot({ ...BOBOT_DEFAULT }, 'harga', 50)
    expect(a).toEqual(b)
    // Nilai yang sudah dihitung tangan: naik 15 diambil dari ruang (jarak 20, jam 10, popularitas 5 = 35).
    // 15*20/35=8.571 -> 8 (+sisa), 15*10/35=4.286 -> 4, 15*5/35=2.143 -> 2; sisa 1 ke pecahan terbesar (jarak .571).
    expect(a).toEqual({ harga: 50, jarak: 21, jam: 16, popularitas: 13 } as Bobot)
  })

  it('seri pecahan diselesaikan menurut urutan harga, jarak, jam, popularitas', () => {
    // Semua 25; harga 25 -> 10 membagi 15 sama rata ke 3 slider lain: 5 masing-masing (tanpa sisa).
    const rata: Bobot = { harga: 25, jarak: 25, jam: 25, popularitas: 25 }
    expect(ubahBobot(rata, 'harga', 10)).toEqual({ harga: 10, jarak: 30, jam: 30, popularitas: 30 })
    // 25 -> 11 membagi 14 ke 3 slider setara: 4,67 tiap; sisa 2 ke urutan pertama (jarak, jam).
    expect(ubahBobot(rata, 'harga', 11)).toEqual({ harga: 11, jarak: 30, jam: 30, popularitas: 29 })
    // Slider jarak (bukan pertama) diubah: yang lain tetap berurutan harga, jam, popularitas.
    expect(ubahBobot(rata, 'jarak', 11)).toEqual({ harga: 30, jarak: 11, jam: 30, popularitas: 29 })
  })

  it('batas: maksimum 70 (3 lain di minimum 10) dan minimum 10', () => {
    expect(ubahBobot(BOBOT_DEFAULT, 'jam', 100)).toEqual({ harga: 10, jarak: 10, jam: 70, popularitas: 10 })
    const b = ubahBobot(BOBOT_DEFAULT, 'harga', 0)
    expect(b.harga).toBe(10)
    expect(totalBobot(b)).toBe(100)
  })

  it('slider lain yang sudah minimum tidak dikurangi lagi', () => {
    const b = ubahBobot({ harga: 10, jarak: 10, jam: 70, popularitas: 10 }, 'harga', 40)
    expect(b.jarak).toBe(10)
    expect(b.popularitas).toBe(10)
    expect(b).toEqual({ harga: 40, jarak: 10, jam: 40, popularitas: 10 })
  })

  it('nilai sama / NaN tidak mengubah apa pun; desimal dibulatkan', () => {
    expect(ubahBobot(BOBOT_DEFAULT, 'harga', 35)).toEqual(BOBOT_DEFAULT)
    expect(ubahBobot(BOBOT_DEFAULT, 'harga', Number.NaN)).toEqual(BOBOT_DEFAULT)
    expect(ubahBobot(BOBOT_DEFAULT, 'harga', 40.4).harga).toBe(40)
  })

  it('tidak mengubah masukan dan memulihkan masukan tak valid ke default sebelum mengubah', () => {
    const asli: Bobot = { ...BOBOT_DEFAULT }
    ubahBobot(asli, 'jarak', 60)
    expect(asli).toEqual(BOBOT_DEFAULT)
    const rusak: Bobot = { harga: 90, jarak: 5, jam: 3, popularitas: 1 }
    expect(totalBobot(ubahBobot(rusak, 'harga', 40))).toBe(100)
  })
})

describe('bobotDariData & ringkasanBobot', () => {
  it('menolak data tak valid', () => {
    expect(bobotDariData(null)).toBeNull()
    expect(bobotDariData({ harga: 35, jarak: 30, jam: 20 })).toBeNull()
    expect(bobotDariData({ harga: 35, jarak: 30, jam: 20, popularitas: 14 })).toBeNull()
    expect(bobotDariData({ harga: 5, jarak: 40, jam: 40, popularitas: 15 })).toBeNull()
    expect(bobotDariData({ harga: 35.5, jarak: 29.5, jam: 20, popularitas: 15 })).toBeNull()
    expect(bobotDariData({ harga: '35', jarak: 30, jam: 20, popularitas: 15 })).toBeNull()
    expect(bobotDariData({ ...BOBOT_DEFAULT })).toEqual(BOBOT_DEFAULT)
  })
  it('ringkasan bahasa manusia', () => {
    expect(ringkasanBobot(BOBOT_DEFAULT)).toBe('Prioritas utama: harga (35%), lalu jarak (30%), sisa jam buka (20%), popularitas (15%).')
    expect(ringkasanBobot({ harga: 25, jarak: 25, jam: 25, popularitas: 25 })).toBe('Semua kriteria sama penting (25% masing-masing).')
    expect(ringkasanBobot({ harga: 40, jarak: 40, jam: 10, popularitas: 10 })).toBe('Prioritas utama: harga dan jarak (masing-masing 40%), lalu sisa jam buka (10%), popularitas (10%).')
  })
})
