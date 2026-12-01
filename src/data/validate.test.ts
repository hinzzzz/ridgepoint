import fs from 'node:fs'
import { describe, expect, it } from 'vitest'
import { keBlob } from '@/engine/testutil'
import { KOLOM_WAJIB } from './columns'
import { barisContoh } from './contoh'
import { bacaXlsx } from './parseXlsx'
import { BARIS_CONTOH_TEMPLATE, lembarData, lembarPetunjuk, lembarTemplate } from './template'
import { parseSelJam, validasiTabel, type Sel } from './validate'

const header = [...KOLOM_WAJIB]
const jamBiasa = Array(14).fill(0).map((_, i) => (i % 2 === 0 ? '08:00' : '22:00'))
function baris(o: Record<string, Sel> = {}): Sel[] {
  const dasar: Record<string, Sel> = { nama_maps: 'Kedai A', harga_min: 10000, harga_max: 30000, rating: 4.5, jumlah_ulasan: 200, lat: -7.78, lng: 110.37, bisa_di_tempat: 'Ya', buka_24_jam: 'Tidak', alamat: 'Jl. A', link_maps: 'https://x' }
  const semua: Record<string, Sel> = { ...dasar }
  header.slice(9, 23).forEach((k, i) => { semua[k] = jamBiasa[i] })
  Object.assign(semua, o)
  return header.map((k) => semua[k])
}

describe('parseSelJam', () => {
  it('teks, tanda strip, kosong, Date (sel waktu Excel), pecahan hari', () => {
    expect(parseSelJam('18:30')).toEqual({ tipe: 'jam', menit: 1110 })
    expect(parseSelJam('-')).toEqual({ tipe: 'tutup' })
    expect(parseSelJam('')).toEqual({ tipe: 'tutup' })
    expect(parseSelJam(null)).toEqual({ tipe: 'tutup' })
    expect(parseSelJam(new Date(Date.UTC(1899, 11, 30, 2, 0)))).toEqual({ tipe: 'jam', menit: 120 })
    expect(parseSelJam(0.75)).toEqual({ tipe: 'jam', menit: 1080 })
    expect(parseSelJam('25:00')).toEqual({ tipe: 'salah' })
    expect(parseSelJam(1800)).toEqual({ tipe: 'salah' })
  })
})

describe('validasiTabel', () => {
  it('baris valid dibaca penuh', () => {
    const r = validasiTabel([header, baris()])
    expect(r.fatal).toBeNull()
    expect(r.places).toHaveLength(1)
    expect(r.places[0]).toMatchObject({ id: 2, nama: 'Kedai A', hargaMin: 10000, bisaDiTempat: true, buka24Jam: false })
    expect(r.places[0].jam[0]).toEqual({ buka: 480, tutup: 1320 })
    expect(r.rentangHarga).toEqual({ min: 10000, maks: 30000 })
  })

  it('angka berformat Indonesia dan en-US dalam teks, urutan kolom bebas, header tak peka kapital', () => {
    const h = header.map((k) => k.toUpperCase()).reverse()
    const b = baris({ harga_min: '25.000', harga_max: '45,000', rating: '4,7', lat: '-7,7956', lng: '110.3695', jumlah_ulasan: '1.250' }).reverse()
    const r = validasiTabel([h, b])
    expect(r.galat).toEqual([])
    expect(r.places[0]).toMatchObject({ hargaMin: 25000, hargaMax: 45000, rating: 4.7, lat: -7.7956, lng: 110.3695, jumlahUlasan: 1250 })
  })

  it('baris bermasalah dilewati dengan nomor baris, kolom, dan alasan; baris lain tetap dibaca', () => {
    const r = validasiTabel([
      header,
      baris({ nama_maps: 'OK 1' }),
      baris({ nama_maps: 'rating salah', rating: 6 }),
      baris({ nama_maps: 'OK 2' }),
      baris({ nama_maps: '', harga_min: 'abc', lat: 120 }),
      baris({ nama_maps: 'harga terbalik', harga_min: 50000, harga_max: 10000 }),
      baris({ nama_maps: 'jam salah', senin_buka: '25:99' }),
      baris({ nama_maps: 'setengah jam', selasa_tutup: '-' }),
      baris({ nama_maps: 'ya tidak', bisa_di_tempat: 'mungkin' }),
      baris({ nama_maps: 'ulasan pecahan', jumlah_ulasan: 3.5 }),
    ])
    expect(r.fatal).toBeNull()
    expect(r.places.map((p) => p.nama)).toEqual(['OK 1', 'OK 2'])
    expect(r.totalBaris).toBe(9)
    expect(r.barisBermasalah).toBe(7)
    const kunci = (n: number) => r.galat.filter((g) => g.baris === n).map((g) => g.kolom)
    expect(kunci(3)).toEqual(['rating'])
    expect(kunci(5)).toEqual(expect.arrayContaining(['nama_maps', 'harga_min', 'lat']))
    expect(kunci(6)).toEqual(['harga_min'])
    expect(kunci(7)).toEqual(['senin_buka'])
    expect(kunci(8)).toEqual(['selasa_tutup']) // kolom yang kosong/"-"
    expect(kunci(9)).toEqual(['bisa_di_tempat'])
    expect(kunci(10)).toEqual(['jumlah_ulasan'])
    for (const g of r.galat) expect(g.alasan.length).toBeGreaterThan(5)
  })

  it('baris kosong total dilewati tanpa dihitung', () => {
    const r = validasiTabel([header, baris(), Array(header.length).fill(null), baris({ nama_maps: 'B' })])
    expect(r.totalBaris).toBe(2)
    expect(r.places.map((p) => p.id)).toEqual([2, 4]) // nomor baris Excel dipertahankan
  })

  it('buka_24_jam = Ya: kolom jam diabaikan, tidak divalidasi', () => {
    const r = validasiTabel([header, baris({ buka_24_jam: 'Ya', senin_buka: 'ngawur', senin_tutup: null })])
    expect(r.galat).toEqual([])
    expect(r.places[0].buka24Jam).toBe(true)
  })

  it('hari libur "-" dan jam melewati tengah malam tersimpan benar', () => {
    const r = validasiTabel([header, baris({ senin_buka: '-', senin_tutup: '-', selasa_buka: '18:00', selasa_tutup: '02:00', rabu_buka: '10:00', rabu_tutup: '00:00' })])
    expect(r.places[0].jam[0]).toBeNull()
    expect(r.places[0].jam[1]).toEqual({ buka: 1080, tutup: 120 })
    expect(r.places[0].jam[2]).toEqual({ buka: 600, tutup: 0 })
  })

  it('tidak pernah buka -> peringatan, tapi tetap valid', () => {
    const semuaStrip: Record<string, Sel> = {}
    header.slice(9, 23).forEach((k) => { semuaStrip[k] = '-' })
    const r = validasiTabel([header, baris(semuaStrip)])
    expect(r.places).toHaveLength(1)
    expect(r.peringatan).toHaveLength(1)
  })

  it('galat tingkat berkas: kosong, kolom hilang, tanpa data, semua baris buruk', () => {
    expect(validasiTabel([]).fatal).toMatch(/kosong/i)
    const hilang = validasiTabel([header.filter((k) => k !== 'rating' && k !== 'lat'), []])
    expect(hilang.fatal).toMatch(/rating/)
    expect(hilang.fatal).toMatch(/lat/)
    expect(validasiTabel([header]).fatal).toMatch(/Tidak ada baris data/)
    const semuaBuruk = validasiTabel([header, baris({ rating: 9 })])
    expect(semuaBuruk.fatal).toMatch(/Tidak ada baris yang valid/)
    expect(semuaBuruk.galat).toHaveLength(1)
  })
})

describe('berkas .xlsx nyata (tulis -> baca)', () => {
  it('berkas contoh: 40 tempat valid, 0 galat, variasi yang diminta ada', async () => {
    const r = await bacaXlsx(keBlob(fs.readFileSync('public/contoh-data.xlsx')))
    expect(r.fatal).toBeNull()
    expect(r.places).toHaveLength(40)
    expect(r.galat).toEqual([])
    expect(r.places.filter((p) => p.buka24Jam).length).toBeGreaterThanOrEqual(3)
    expect(r.places.some((p) => p.jam.some((j) => j && j.tutup < j.buka && j.tutup > 0))).toBe(true) // lewat tengah malam
    expect(r.places.some((p) => p.jam.some((j) => j && j.tutup === 0))).toBe(true) // tutup 00:00
    expect(r.places.some((p) => p.jam.some((j) => j === null) && !p.buka24Jam)).toBe(true) // hari libur
    expect(r.places.some((p) => !p.bisaDiTempat)).toBe(true)
    const rt = r.places.map((p) => p.rating)
    expect(Math.max(...rt) - Math.min(...rt)).toBeGreaterThan(1.5)
    const ul = r.places.map((p) => p.jumlahUlasan)
    expect(Math.max(...ul)).toBeGreaterThan(1000)
    expect(Math.min(...ul)).toBeLessThan(30)
    expect(r.rentangHarga!.maks).toBeGreaterThan(r.rentangHarga!.min * 5)
    for (const p of r.places) expect(p.lat).toBeGreaterThan(-8.2)
  })

  it('berkas contoh sama dengan keluaran generator (tidak basi)', async () => {
    const { default: tulis } = await import('write-excel-file/node')
    const buf = await tulis([lembarData(barisContoh()), lembarPetunjuk()] as never).toBuffer()
    const a = await bacaXlsx(keBlob(buf))
    const b = await bacaXlsx(keBlob(fs.readFileSync('public/contoh-data.xlsx')))
    expect(a.places).toEqual(b.places)
  })

  it('template yang diunduh bisa dibaca kembali: kolom benar, 2 contoh valid, lembar Petunjuk ada', async () => {
    const { default: tulis } = await import('write-excel-file/node')
    const buf = await tulis(lembarTemplate() as never).toBuffer()
    const r = await bacaXlsx(keBlob(buf))
    expect(r.fatal).toBeNull()
    expect(r.places).toHaveLength(BARIS_CONTOH_TEMPLATE.length)
    expect(r.galat).toEqual([])
    const { readSheet } = await import('read-excel-file/universal')
    const petunjuk = (await readSheet(keBlob(buf), 'Petunjuk')) as unknown[][]
    expect(petunjuk.length).toBeGreaterThan(5)
    const head = (await readSheet(keBlob(buf), 'Data')) as string[][]
    expect(head[0]).toEqual([...KOLOM_WAJIB])
  })

  it('sel waktu Excel (tipe waktu asli) terbaca sebagai jam', async () => {
    const { default: tulis } = await import('write-excel-file/node')
    const wkt = (j: number, m: number) => ({ value: new Date(Date.UTC(1899, 11, 30, j, m)), format: 'hh:mm' })
    const row = baris().map((v, i) => (i >= 9 && i < 23 ? (i % 2 === 1 ? wkt(18, 30) : wkt(2, 0)) : v)) as never[]
    const buf = await tulis([{ sheet: 'Data', data: [header, row] }] as never).toBuffer()
    const r = await bacaXlsx(keBlob(buf))
    expect(r.galat).toEqual([])
    expect(r.places[0].jam[0]).toEqual({ buka: 1110, tutup: 120 })
  })

  it('berkas bukan xlsx -> galat fatal yang jelas, tidak melempar', async () => {
    const r = await bacaXlsx(new Blob(['bukan excel']))
    expect(r.fatal).toMatch(/tidak bisa dibaca/i)
    expect(r.places).toEqual([])
  })
})
