import { describe, expect, it } from 'vitest'
import { buatPref, buatTempat } from '@/engine/testutil'
import { BOBOT_DEFAULT } from '@/engine/rules'
import { batasDariData, formatRp, klemRentang, langkahHarga, parseRp } from './harga'
import { formAwal, keMesin } from './model'
import { KUNCI_PREFERENSI, muatPreferensi, simpanPreferensi, VERSI_SKEMA } from './penyimpanan'
import { saranNol } from './diagnosis'

const batas = { min: 10_000, maks: 100_000 }
const SEKARANG = new Date(2026, 11, 1, 17, 9) // Selasa 1 Des 2026, 17:09 waktu lokal
const fake = (awal: Record<string, string> = {}) => {
  const m = new Map(Object.entries(awal))
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v) } }
}

describe('harga', () => {
  it('format & parse Rp', () => {
    expect(formatRp(25000)).toBe('Rp 25.000')
    expect(formatRp(1250000)).toBe('Rp 1.250.000')
    expect(formatRp(0)).toBe('Rp 0')
    expect(parseRp('Rp 25.000')).toBe(25000)
    expect(parseRp('25000')).toBe(25000)
    expect(parseRp('25,000')).toBe(25000)
    expect(parseRp('abc')).toBeNull()
    expect(parseRp('-5')).toBeNull()
  })
  it('batas dari data dibulatkan ke langkah, tanpa Infinity', () => {
    const b = batasDariData([buatTempat({ hargaMin: 12_300, hargaMax: 40_000 }), buatTempat({ id: 3, hargaMin: 20_000, hargaMax: 87_500 })])
    expect(b).toEqual({ min: 12_000, maks: 88_000 })
    expect(batasDariData([])).toEqual({ min: 0, maks: 0 })
    const sama = batasDariData([buatTempat({ hargaMin: 20_000, hargaMax: 20_000 })])
    expect(sama.maks).toBeGreaterThan(sama.min)
    expect(langkahHarga(batas)).toBe(1_000)
  })
  it('klemRentang menjepit, membulatkan, dan menukar bila terbalik', () => {
    expect(klemRentang({ min: 0, maks: 999_999 }, batas)).toEqual(batas)
    expect(klemRentang({ min: 50_400, maks: 20_000 }, batas)).toEqual({ min: 20_000, maks: 50_000 })
    expect(klemRentang({ min: Number.NaN, maks: 50_000 }, batas)).toEqual({ min: 10_000, maks: 50_000 })
  })
})

describe('keMesin', () => {
  it('menghasilkan Preferensi; jarak semua = 0', () => {
    const f = formAwal(batas, SEKARANG)
    expect(f.hari).toBe(1) // Selasa
    expect(f.jamKunjungan).toBe('17:09')
    expect(f.jamPulang).toBe('19:09')
    const { pref, galat } = keMesin(f, { lat: -7.8, lng: 110.37 })
    expect(galat).toEqual({})
    expect(pref).toMatchObject({ hari: 1, jamKunjungan: 17 * 60 + 9, jamPulang: 19 * 60 + 9, jarakMaksKm: 0, hargaMin: 10_000, hargaMaks: 100_000 })
    expect(pref?.bobot).toEqual(BOBOT_DEFAULT)
  })
  it('galat: tanpa lokasi, jam salah, jarak tak valid', () => {
    const f = { ...formAwal(batas, SEKARANG), jamKunjungan: '25:00', jamPulang: '', jarakSemua: false, jarakKm: 0 }
    const { pref, galat } = keMesin(f, null)
    expect(pref).toBeNull()
    expect(Object.keys(galat).sort()).toEqual(['jamKunjungan', 'jamPulang', 'jarak', 'lokasi'])
  })
  it('jam pulang lebih kecil dari kunjungan diterima (keesokan harinya)', () => {
    const { pref } = keMesin({ ...formAwal(batas, SEKARANG), jamKunjungan: '22:00', jamPulang: '01:00' }, { lat: 0, lng: 0 })
    expect(pref).toMatchObject({ jamKunjungan: 1320, jamPulang: 60 })
  })
})

describe('penyimpanan', () => {
  const data = () => ({
    disimpanPada: SEKARANG.toISOString(),
    lokasi: { lat: -7.8, lng: 110.37, sumber: 'peta' as const },
    form: { ...formAwal(batas, SEKARANG), hari: 4 as const, jamKunjungan: '08:00', jamPulang: '10:00', jarakSemua: false, jarakKm: 7, bobot: { harga: 10, jarak: 20, jam: 30, popularitas: 40 } },
  })
  it('simpan lalu muat mengembalikan isi yang sama pada hari yang sama', () => {
    const s = fake()
    expect(simpanPreferensi(s, data())).toEqual({ ok: true })
    const h = muatPreferensi(s, batas, SEKARANG)
    expect(h.tipe).toBe('ok')
    if (h.tipe === 'ok') {
      expect(h.data.lokasi).toEqual(data().lokasi)
      expect(h.data.form).toMatchObject({ hari: 4, jamKunjungan: '08:00', jamPulang: '10:00', jarakSemua: false, jarakKm: 7, bobot: { harga: 10, jarak: 20, jam: 30, popularitas: 40 } })
    }
  })
  it('hari kalender berbeda: waktu kembali ke sekarang, sisanya dipulihkan', () => {
    const s = fake()
    simpanPreferensi(s, data())
    const besok = new Date(2026, 11, 2, 9, 30)
    const h = muatPreferensi(s, batas, besok)
    expect(h.tipe).toBe('ok')
    if (h.tipe === 'ok') {
      expect(h.data.form.jamKunjungan).toBe('09:30')
      expect(h.data.form.hari).toBe(2)
      expect(h.data.form.jarakKm).toBe(7)
    }
  })
  it('rentang harga dijepit ke batas data baru; tak beririsan -> bawaan', () => {
    const s = fake()
    const d = data()
    d.form.harga = { min: 5_000, maks: 500_000 }
    simpanPreferensi(s, d)
    const h = muatPreferensi(s, batas, SEKARANG)
    if (h.tipe === 'ok') expect(h.data.form.harga).toEqual(batas)
    const s2 = fake()
    d.form.harga = { min: 900_000, maks: 950_000 }
    simpanPreferensi(s2, d)
    const h2 = muatPreferensi(s2, batas, SEKARANG)
    if (h2.tipe === 'ok') expect(h2.data.form.harga).toEqual(batas)
  })
  it('JSON rusak -> rusak; bentuk salah -> rusak; versi lain -> kosong; tak ada -> kosong', () => {
    expect(muatPreferensi(fake({ [KUNCI_PREFERENSI]: '{bukan json' }), batas, SEKARANG).tipe).toBe('rusak')
    expect(muatPreferensi(fake({ [KUNCI_PREFERENSI]: '[1,2]' }), batas, SEKARANG).tipe).toBe('rusak')
    expect(muatPreferensi(fake({ [KUNCI_PREFERENSI]: JSON.stringify({ versi: VERSI_SKEMA + 1 }) }), batas, SEKARANG).tipe).toBe('kosong')
    expect(muatPreferensi(fake(), batas, SEKARANG).tipe).toBe('kosong')
    expect(muatPreferensi(null, batas, SEKARANG).tipe).toBe('kosong')
  })
  it('bidang tak valid jatuh ke bawaan satu per satu', () => {
    const mentah = JSON.stringify({ versi: VERSI_SKEMA, disimpanPada: SEKARANG.toISOString(), lokasi: { lat: 999, lng: 0, sumber: 'gps' }, form: { bobot: { harga: 1, jarak: 1, jam: 1, popularitas: 1 }, jarakKm: -4, jamKunjungan: 'x', hari: 9 } })
    const h = muatPreferensi(fake({ [KUNCI_PREFERENSI]: mentah }), batas, SEKARANG)
    expect(h.tipe).toBe('ok')
    if (h.tipe === 'ok') {
      expect(h.data.lokasi).toBeNull()
      expect(h.data.form.bobot).toEqual(BOBOT_DEFAULT)
      expect(h.data.form.jarakKm).toBe(5)
      expect(h.data.form.jamKunjungan).toBe('17:09')
      expect(h.data.form.hari).toBe(1)
    }
  })
  it('setItem melempar (kuota/diblokir) -> hasil galat, tidak melempar', () => {
    const r = simpanPreferensi({ setItem: () => { throw new Error('QuotaExceeded') } }, data())
    expect(r.ok).toBe(false)
    expect(simpanPreferensi(null, data()).ok).toBe(false)
    expect(muatPreferensi({ getItem: () => { throw new Error('SecurityError') } }, batas, SEKARANG).tipe).toBe('kosong')
  })
})

describe('saranNol', () => {
  const tempat = [
    buatTempat({ id: 2, hargaMin: 50_000, hargaMax: 80_000 }),
    buatTempat({ id: 3, hargaMin: 60_000, hargaMax: 90_000, lat: -7.9, lng: 110.5 }),
  ]
  it('harga terlalu rendah', () => {
    const s = saranNol(tempat, buatPref({ hargaMaks: 20_000, jarakMaksKm: 0 }))
    expect(s.map((x) => x.kode)).toEqual(['harga'])
    expect(s[0].pesan).toContain('Rp 50.000')
  })
  it('jarak terlalu kecil', () => {
    const s = saranNol([tempat[1]], buatPref({ jarakMaksKm: 1 }))
    expect(s.map((x) => x.kode)).toEqual(['jarak'])
  })
  it('keduanya terlalu ketat', () => {
    const s = saranNol([tempat[1]], buatPref({ hargaMaks: 20_000, jarakMaksKm: 1 }))
    expect(s.map((x) => x.kode)).toEqual(['harga_jarak'])
  })
  it('semua tutup pada waktu itu', () => {
    const s = saranNol(tempat, buatPref({ jamKunjungan: 3 * 60, jamPulang: 5 * 60, jarakMaksKm: 0 }))
    expect(s.map((x) => x.kode)).toEqual(['waktu'])
    expect(s[0].pesan).toContain('Rabu pukul 03:00')
  })
  it('tidak ada yang bisa di tempat / data kosong', () => {
    expect(saranNol([buatTempat({ bisaDiTempat: false })], buatPref())[0].kode).toBe('tidak_di_tempat')
    expect(saranNol([], buatPref())[0].kode).toBe('data_kosong')
  })
})
