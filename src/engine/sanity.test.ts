import fs from 'node:fs'
import { describe, expect, it } from 'vitest'
import { bacaXlsx } from '@/data/parseXlsx'
import { jalankanPipeline } from './pipeline'
import { bangunAturan, BOBOT_DEFAULT } from './rules'
import { acak, buatPref, keBlob } from './testutil'
import { evaluasi, type Kriteria } from './tsukamoto'
import type { Bobot } from './types'

/**
 * Tes sanity: tempat yang lebih baik di SEMUA kriteria tidak boleh berperingkat/bernilai lebih buruk.
 *
 * STATUS: properti ini TIDAK terpenuhi oleh metode seperti yang dispesifikasikan (lihat PROGRESS.md,
 * "Masalah diketahui #1"). Dua tes di bawah menegaskan properti yang SEBENARNYA (tanpa pelonggaran)
 * dan dibungkus `it.fails`: tes dianggap lulus selama properti masih dilanggar, dan akan MERAH begitu
 * metodenya diperbaiki, sebagai pengingat untuk menghapus `.fails`.
 */
const SET_BOBOT: Bobot[] = [
  BOBOT_DEFAULT,
  { harga: 25, jarak: 25, jam: 25, popularitas: 25 },
  { harga: 70, jarak: 10, jam: 10, popularitas: 10 },
  { harga: 10, jarak: 10, jam: 10, popularitas: 70 },
  { harga: 40, jarak: 40, jam: 10, popularitas: 10 },
]
const ctx = { hargaMin: 10000, hargaMaks: 100000, jarakMaksKm: 10 }

describe('sanity: dominasi', () => {
  it('tempat serba terbaik mengungguli tempat serba terburuk (semua set bobot)', () => {
    const terbaik: Kriteria = { harga: 10000, jarakKm: 0, sisaMenit: 300, rating: 5, ulasan: 1000 }
    const terburuk: Kriteria = { harga: 100000, jarakKm: 10, sisaMenit: 0, rating: 1, ulasan: 0 }
    for (const b of SET_BOBOT) {
      const a = bangunAturan(b)
      expect(evaluasi(terbaik, ctx, a).skor).toBeGreaterThan(evaluasi(terburuk, ctx, a).skor)
    }
  })

  it('perubahan jarak mengikuti arah yang benar untuk tempat sempurna vs hampir sempurna', () => {
    const a = bangunAturan(BOBOT_DEFAULT)
    const dasar: Kriteria = { harga: 10000, jarakKm: 0, sisaMenit: 300, rating: 5, ulasan: 1000 }
    expect(evaluasi(dasar, ctx, a).skor).toBeGreaterThan(evaluasi({ ...dasar, jarakKm: 5 }, ctx, a).skor)
  })

  it.fails('KNOWN FAILING: pasangan kriteria acak, A lebih baik/sama di semua kriteria => skor A >= skor B', () => {
    const r = acak(1)
    const kurang = (x: number, lo: number) => Math.max(lo, x - (r() < 0.5 ? 0 : r() * (x - lo)))
    let pelanggaran = 0
    for (const b of SET_BOBOT) {
      const aturan = bangunAturan(b)
      for (let i = 0; i < 2000; i++) {
        const a: Kriteria = { harga: 10000 + r() * 90000, jarakKm: r() * 10, sisaMenit: r() * 200, rating: r() * 5, ulasan: r() * 600 }
        const c: Kriteria = {
          harga: a.harga + (r() < 0.5 ? 0 : r() * (100000 - a.harga)),
          jarakKm: a.jarakKm + (r() < 0.5 ? 0 : r() * (10 - a.jarakKm)),
          sisaMenit: kurang(a.sisaMenit, 0), rating: kurang(a.rating, 0), ulasan: kurang(a.ulasan, 0),
        }
        if (evaluasi(a, ctx, aturan).skor < evaluasi(c, ctx, aturan).skor - 1e-9) pelanggaran++
      }
    }
    expect(pelanggaran).toBe(0)
  })

  it.fails('KNOWN FAILING: pada data contoh, tempat yang mendominasi tidak boleh berperingkat lebih buruk', async () => {
    const lap = await bacaXlsx(keBlob(fs.readFileSync('public/contoh-data.xlsx')))
    let pelanggaran = 0
    for (const bobot of SET_BOBOT) {
      const P = jalankanPipeline(lap.places, buatPref({ jarakMaksKm: 0, bobot, jamKunjungan: 19 * 60, jamPulang: 21 * 60, lokasi: { lat: -7.7956, lng: 110.3695 } })).peringkat
      const harga = (x: (typeof P)[number]) => (x.place.hargaMin + x.place.hargaMax) / 2
      for (const a of P) for (const b of P) {
        if (a === b) continue
        const semuaLebihBaik = harga(a) <= harga(b) && a.jarakKm <= b.jarakKm && a.sisaMenit >= b.sisaMenit && a.place.rating >= b.place.rating && a.place.jumlahUlasan >= b.place.jumlahUlasan
        const adaYangLebihBaik = harga(a) < harga(b) || a.jarakKm < b.jarakKm || a.sisaMenit > b.sisaMenit || a.place.rating > b.place.rating || a.place.jumlahUlasan > b.place.jumlahUlasan
        if (semuaLebihBaik && adaYangLebihBaik && a.peringkat > b.peringkat) pelanggaran++
      }
    }
    expect(pelanggaran).toBe(0)
  })
})
