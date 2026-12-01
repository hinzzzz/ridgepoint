import { KUOTA_DEFAULT } from '@/lib/kriteria'
import { indeksHeader, KOLOM_WAJIB } from './columns'
import { parseAngka } from './numbers'
import type { BarisMentah, GalatBaris, Kandidat, LaporanData, Sel } from './types'

export type { BarisMentah, GalatBaris, Kandidat, LaporanData, Sel }

export const selKosong = (s: Sel): boolean =>
  s === null || s === undefined || (typeof s === 'string' && s.trim() === '')

export interface OpsiValidasi {
  /** Indeks baris header berbasis 0 (bawaan: baris tak kosong pertama / 0). */
  barisHeader?: number
  /** Berhenti membaca bila menemui baris kosong setelah header (dipakai pada format workbook multi-tabel). */
  berhentiSaatKosong?: boolean
  namaSheet?: string | null
  daftarSheet?: readonly string[]
  formatSumber?: 'workbook' | 'datar' | null
  kuotaAwal?: { nilai: number; sumber: 'berkas' | 'bawaan'; peringatan?: GalatBaris }
}

function formatDaftarSheet(daftar?: readonly string[]): string {
  return daftar && daftar.length > 0 ? ` Sheet yang tersedia: ${daftar.join(', ')}.` : ''
}

/**
 * Memvalidasi tabel mentah kandidat. Baris bermasalah dilewati dan dicatat
 * (nomor baris, kolom, alasan); kandidat valid lainnya tetap dipakai.
 */
export function validasiTabel(rows: readonly BarisMentah[], opsi: OpsiValidasi = {}): LaporanData {
  const namaSheet = opsi.namaSheet ?? null
  const formatSumber = opsi.formatSumber ?? 'datar'
  const kuotaAwal = opsi.kuotaAwal
  const laporan: LaporanData = {
    fatal: null,
    kandidat: [],
    kuotaLolos: kuotaAwal?.nilai ?? KUOTA_DEFAULT,
    sumberKuota: kuotaAwal?.sumber ?? 'bawaan',
    formatSumber,
    namaSheet,
    galat: [],
    peringatan: kuotaAwal?.peringatan ? [kuotaAwal.peringatan] : [],
    totalBaris: 0,
    barisBermasalah: 0,
  }

  if (rows.length === 0 || rows.every((r) => r.every(selKosong))) {
    return {
      ...laporan,
      fatal: `Berkas kosong: tidak ada baris yang bisa dibaca${namaSheet ? ` pada sheet "${namaSheet}"` : ''}.${formatDaftarSheet(opsi.daftarSheet)}`,
    }
  }

  let barisHeader = opsi.barisHeader ?? -1
  if (barisHeader < 0) {
    barisHeader = rows.findIndex((r) => !r.every(selKosong))
  }
  if (barisHeader < 0 || barisHeader >= rows.length) {
    return {
      ...laporan,
      fatal: `Baris header tidak ditemukan${namaSheet ? ` pada sheet "${namaSheet}"` : ''}. Kolom yang dicari: ${KOLOM_WAJIB.join(', ')}.${formatDaftarSheet(opsi.daftarSheet)}`,
    }
  }

  const idx = indeksHeader(rows[barisHeader])
  const hilang = KOLOM_WAJIB.filter((k) => !idx.has(k))
  if (hilang.length > 0) {
    const infoSheet = namaSheet ? ` pada sheet "${namaSheet}" (sheet yang dicari: "DATA KANDIDAT" atau "Data")` : ''
    return {
      ...laporan,
      fatal: `Kolom wajib tidak ditemukan${infoSheet}: ${hilang.join(', ')}. Kolom yang dicari: ${KOLOM_WAJIB.join(', ')}.${formatDaftarSheet(opsi.daftarSheet)}`,
    }
  }

  const kodeDipakai = new Map<string, number>()
  let kuotaDariKolom: number | null = null

  for (let r = barisHeader + 1; r < rows.length; r++) {
    const row = rows[r]
    if (row.every(selKosong)) {
      if (opsi.berhentiSaatKosong) break
      continue
    }
    laporan.totalBaris++
    const nomor = r + 1
    const ambil = (k: (typeof KOLOM_WAJIB)[number] | 'kuota_lolos'): Sel => {
      const colIdx = idx.get(k)
      return colIdx === undefined ? undefined : row[colIdx]
    }
    const galat: GalatBaris[] = []
    const err = (kolom: string, alasan: string) => galat.push({ baris: nomor, kolom, alasan })

    const kode = selKosong(ambil('kode')) ? '' : String(ambil('kode')).trim()
    if (!kode) {
      err('kode', 'Kode kandidat kosong.')
    } else {
      const kunciKode = kode.toUpperCase()
      const barisAsal = kodeDipakai.get(kunciKode)
      if (barisAsal !== undefined) {
        err('kode', `Kode kandidat "${kode}" ganda (sudah dipakai di baris ${barisAsal}).`)
      }
    }

    const nama = selKosong(ambil('nama')) ? '' : String(ambil('nama')).trim()
    if (!nama) err('nama', 'Nama kandidat kosong.')

    const angka = (
      kolom: 'ipk' | 'nilai_tes_teknis' | 'nilai_microteaching' | 'beban_sks',
      jenis: 'bulat' | 'desimal',
      min: number,
      maks: number,
      label: string,
      bulat = false,
    ): number => {
      const v = ambil(kolom)
      if (selKosong(v)) { err(kolom, `${label} kosong.`); return NaN }
      const n = parseAngka(v, jenis)
      if (n === null) { err(kolom, `${label} bukan angka yang valid ("${String(v)}").`); return NaN }
      if (bulat && !Number.isInteger(n)) { err(kolom, `${label} harus bilangan bulat (${n}).`); return NaN }
      if (n < min || n > maks) { err(kolom, `${label} di luar rentang ${min}–${maks === Infinity ? '∞' : maks} (${n}).`); return NaN }
      return n
    }

    const ipk = angka('ipk', 'desimal', 0, 4, 'IPK')
    const nilaiTesTeknis = angka('nilai_tes_teknis', 'desimal', 0, 100, 'Nilai tes teknis')
    const nilaiMicroteaching = angka('nilai_microteaching', 'desimal', 0, 100, 'Nilai microteaching')
    const bebanSks = angka('beban_sks', 'bulat', 0, Infinity, 'Beban SKS', true)

    if (idx.has('kuota_lolos') && !kuotaAwal) {
      const vKuota = ambil('kuota_lolos')
      if (!selKosong(vKuota)) {
        const k = parseAngka(vKuota, 'bulat')
        if (k === null || !Number.isInteger(k) || k < 1) {
          laporan.peringatan.push({ baris: nomor, kolom: 'kuota_lolos', alasan: `Kuota lolos tidak valid ("${String(vKuota)}"); harus bilangan bulat >= 1.` })
        } else if (kuotaDariKolom === null) {
          kuotaDariKolom = k
          laporan.kuotaLolos = k
          laporan.sumberKuota = 'berkas'
        } else if (k !== kuotaDariKolom) {
          laporan.peringatan.push({ baris: nomor, kolom: 'kuota_lolos', alasan: `Nilai kuota lolos (${k}) berbeda dari nilai pertama (${kuotaDariKolom}); nilai pertama yang dipakai.` })
        }
      }
    }

    if (galat.length > 0) {
      laporan.galat.push(...galat)
      laporan.barisBermasalah++
      continue
    }

    kodeDipakai.set(kode.toUpperCase(), nomor)
    laporan.kandidat.push({
      id: nomor,
      kode,
      nama,
      ipk,
      nilaiTesTeknis,
      nilaiMicroteaching,
      bebanSks,
    })
  }

  if (laporan.kandidat.length === 0) {
    laporan.fatal = laporan.totalBaris === 0
      ? `Tidak ada baris data kandidat di bawah header pada sheet "${namaSheet ?? 'Data'}".`
      : 'Tidak ada baris kandidat yang valid. Periksa daftar masalah.'
  }

  return laporan
}
