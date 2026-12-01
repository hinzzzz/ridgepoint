import { koordinatValid } from '@/engine/geo'
import { parseJam } from '@/engine/time'
import { NAMA_HARI, type JamBuka, type Place } from '@/engine/types'
import { KOLOM_WAJIB, normalisasiHeader } from './columns'
import { parseAngka, parseYaTidak } from './numbers'

/** Satu sel mentah dari pembaca Excel. */
export type Sel = string | number | boolean | Date | null | undefined
export type BarisMentah = readonly Sel[]

export interface GalatBaris {
  /** Nomor baris di Excel (header = 1). */
  baris: number
  kolom: string
  alasan: string
}

export interface LaporanData {
  /** Galat tingkat berkas (kolom hilang, berkas kosong, dll). Bila ada, places kosong. */
  fatal: string | null
  places: Place[]
  galat: GalatBaris[]
  peringatan: GalatBaris[]
  /** Jumlah baris data tak kosong yang diperiksa. */
  totalBaris: number
  /** Jumlah baris yang dilewati karena bermasalah. */
  barisBermasalah: number
  rentangHarga: { min: number; maks: number } | null
}

const kosong = (s: Sel) => s === null || s === undefined || (typeof s === 'string' && s.trim() === '')

/** Parser sel jam: "-"/kosong = tutup; Date (sel waktu Excel, basis UTC); pecahan hari 0..1; teks HH:MM. */
export type HasilJam = { tipe: 'tutup' } | { tipe: 'jam'; menit: number } | { tipe: 'salah' }
export function parseSelJam(s: Sel): HasilJam {
  if (kosong(s)) return { tipe: 'tutup' }
  if (typeof s === 'string') {
    if (/^[-–—]+$/.test(s.trim())) return { tipe: 'tutup' }
    const m = parseJam(s)
    return m === null ? { tipe: 'salah' } : { tipe: 'jam', menit: m }
  }
  if (s instanceof Date) {
    if (Number.isNaN(s.getTime())) return { tipe: 'salah' }
    return { tipe: 'jam', menit: s.getUTCHours() * 60 + s.getUTCMinutes() }
  }
  if (typeof s === 'number' && s >= 0 && s <= 1) return { tipe: 'jam', menit: Math.round(s * 1440) }
  return { tipe: 'salah' }
}

/**
 * Memvalidasi tabel mentah (baris pertama = header). Baris bermasalah dilewati dan dicatat
 * (nomor baris, kolom, alasan); sisanya tetap dipakai.
 */
export function validasiTabel(rows: readonly BarisMentah[]): LaporanData {
  const laporan: LaporanData = { fatal: null, places: [], galat: [], peringatan: [], totalBaris: 0, barisBermasalah: 0, rentangHarga: null }
  if (rows.length === 0) return { ...laporan, fatal: 'Berkas kosong: tidak ada baris yang bisa dibaca.' }

  const idx = new Map<string, number>()
  rows[0].forEach((h, i) => { const k = normalisasiHeader(h); if (k && !idx.has(k)) idx.set(k, i) })
  const hilang = KOLOM_WAJIB.filter((k) => !idx.has(k))
  if (hilang.length > 0) return { ...laporan, fatal: `Kolom wajib tidak ditemukan: ${hilang.join(', ')}.` }

  for (let r = 1; r < rows.length; r++) {
    const row = rows[r]
    if (row.every(kosong)) continue
    laporan.totalBaris++
    const nomor = r + 1
    const ambil = (k: string): Sel => row[idx.get(k)!]
    const galat: GalatBaris[] = []
    const err = (kolom: string, alasan: string) => galat.push({ baris: nomor, kolom, alasan })

    const nama = kosong(ambil('nama_maps')) ? '' : String(ambil('nama_maps')).trim()
    if (!nama) err('nama_maps', 'Nama kosong.')

    const angka = (kolom: string, jenis: 'bulat' | 'desimal', min: number, maks: number, nama_: string, bulat = false): number => {
      const v = ambil(kolom)
      if (kosong(v)) { err(kolom, `${nama_} kosong.`); return NaN }
      const n = parseAngka(v, jenis)
      if (n === null) { err(kolom, `${nama_} bukan angka yang valid ("${String(v)}").`); return NaN }
      if (n < min || n > maks) { err(kolom, `${nama_} di luar rentang ${min}–${maks === Infinity ? '∞' : maks} (${n}).`); return NaN }
      if (bulat && !Number.isInteger(n)) { err(kolom, `${nama_} harus bilangan bulat (${n}).`); return NaN }
      return n
    }
    const hargaMin = angka('harga_min', 'bulat', 0, Infinity, 'Harga minimum')
    const hargaMax = angka('harga_max', 'bulat', 0, Infinity, 'Harga maksimum')
    if (Number.isFinite(hargaMin) && Number.isFinite(hargaMax) && hargaMin > hargaMax) err('harga_min', `Harga minimum (${hargaMin}) lebih besar dari harga maksimum (${hargaMax}).`)
    const rating = angka('rating', 'desimal', 0, 5, 'Rating')
    const ulasan = angka('jumlah_ulasan', 'bulat', 0, Infinity, 'Jumlah ulasan', true)
    const lat = angka('lat', 'desimal', -90, 90, 'Latitude')
    const lng = angka('lng', 'desimal', -180, 180, 'Longitude')
    if (Number.isFinite(lat) && Number.isFinite(lng) && !koordinatValid(lat, lng)) err('lat', 'Koordinat tidak valid.')

    const yt = (kolom: string): boolean => {
      const v = ambil(kolom)
      if (kosong(v)) { err(kolom, 'Harus diisi Ya atau Tidak.'); return false }
      const b = parseYaTidak(v)
      if (b === null) { err(kolom, `Harus Ya atau Tidak (isi: "${String(v)}").`); return false }
      return b
    }
    const bisa = yt('bisa_di_tempat')
    const buka24 = yt('buka_24_jam')

    const jam: (JamBuka | null)[] = []
    NAMA_HARI.forEach((hari) => {
      const kb = `${hari.toLowerCase()}_buka`
      const kt = `${hari.toLowerCase()}_tutup`
      if (buka24) { jam.push(null); return } // 24 jam: kolom jam diabaikan
      const b = parseSelJam(ambil(kb))
      const t = parseSelJam(ambil(kt))
      if (b.tipe === 'salah') err(kb, `Format jam salah ("${String(ambil(kb))}"); pakai HH:MM atau "-".`)
      if (t.tipe === 'salah') err(kt, `Format jam salah ("${String(ambil(kt))}"); pakai HH:MM atau "-".`)
      if (b.tipe === 'salah' || t.tipe === 'salah') { jam.push(null); return }
      if (b.tipe === 'tutup' && t.tipe === 'tutup') { jam.push(null); return }
      if (b.tipe === 'tutup' || t.tipe === 'tutup') {
        err(b.tipe === 'tutup' ? kb : kt, `Jam buka dan tutup ${hari} harus sama-sama diisi, atau sama-sama "-".`)
        jam.push(null)
        return
      }
      jam.push({ buka: b.menit % 1440, tutup: t.menit })
    })

    if (galat.length > 0) {
      laporan.galat.push(...galat)
      laporan.barisBermasalah++
      continue
    }
    if (!buka24 && jam.every((j) => j === null)) {
      laporan.peringatan.push({ baris: nomor, kolom: 'senin_buka…minggu_tutup', alasan: `"${nama}" tidak pernah buka (semua hari "-"); tidak akan lolos filter jam.` })
    }
    laporan.places.push({
      id: nomor, nama, hargaMin, hargaMax: hargaMax, rating, jumlahUlasan: ulasan, lat, lng,
      bisaDiTempat: bisa, buka24Jam: buka24, jam,
      alamat: kosong(ambil('alamat')) ? '' : String(ambil('alamat')).trim(),
      linkMaps: kosong(ambil('link_maps')) ? '' : String(ambil('link_maps')).trim(),
    })
  }

  if (laporan.places.length === 0) {
    laporan.fatal = laporan.totalBaris === 0 ? 'Tidak ada baris data di bawah header.' : 'Tidak ada baris yang valid. Periksa daftar masalah.'
  } else {
    // reduce, bukan Math.min(...array): spread ratusan ribu argumen melempar RangeError pada berkas besar.
    laporan.rentangHarga = laporan.places.reduce(
      (r, p) => ({ min: Math.min(r.min, p.hargaMin), maks: Math.max(r.maks, p.hargaMax) }),
      { min: Infinity, maks: -Infinity },
    )
  }
  return laporan
}
