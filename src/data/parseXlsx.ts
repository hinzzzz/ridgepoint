import { validasiTabel, type BarisMentah, type LaporanData } from './validate'

/** Batas ukuran berkas (byte). */
export const UKURAN_MAKS = 10 * 1024 * 1024

/**
 * Membaca berkas .xlsx di browser dan memvalidasinya. Memakai lembar bernama "Data" bila ada,
 * jika tidak lembar pertama. Nilai sel dibaca mentah (angka tetap angka; teks tidak diubah).
 * Pustaka dimuat malas agar tidak membebani bundel awal.
 */
export async function bacaXlsx(file: Blob): Promise<LaporanData> {
  const { readSheet } = await import('read-excel-file/universal')
  let rows: BarisMentah[]
  try {
    try {
      rows = (await readSheet(file, 'Data')) as BarisMentah[]
    } catch {
      rows = (await readSheet(file)) as BarisMentah[]
    }
  } catch {
    return { fatal: 'Berkas tidak bisa dibaca. Pastikan formatnya .xlsx yang valid (bukan .xls atau CSV).', places: [], galat: [], peringatan: [], totalBaris: 0, barisBermasalah: 0, rentangHarga: null }
  }
  return validasiTabel(rows)
}
