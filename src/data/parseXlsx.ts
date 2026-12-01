import { KUOTA_DEFAULT } from '@/lib/kriteria'
import { adalahHeaderKandidat, KOLOM_WAJIB, normalisasiHeader, normalisasiNamaSheet } from './columns'
import { parseAngka } from './numbers'
import { selKosong, validasiTabel, type BarisMentah, type GalatBaris, type LaporanData } from './validate'

/** Batas ukuran berkas (byte). */
export const UKURAN_MAKS = 10 * 1024 * 1024

function cariKuotaWorkbook(rows: readonly BarisMentah[]): { nilai: number; sumber: 'berkas' | 'bawaan'; peringatan?: GalatBaris } {
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r]
    for (let c = 0; c < row.length; c++) {
      const norm = normalisasiHeader(row[c])
      if (norm === 'kuota_lolos' || norm === 'kuota') {
        for (let k = c + 1; k < row.length; k++) {
          if (selKosong(row[k])) continue
          const n = parseAngka(row[k], 'bulat')
          if (n !== null && Number.isInteger(n) && n >= 1) {
            return { nilai: n, sumber: 'berkas' }
          }
          return {
            nilai: KUOTA_DEFAULT,
            sumber: 'bawaan',
            peringatan: {
              baris: r + 1,
              kolom: 'kuota_lolos',
              alasan: `Nilai Kuota Lolos tidak valid ("${String(row[k])}"); memakai bawaan ${KUOTA_DEFAULT}.`,
            },
          }
        }
      }
    }
  }
  return { nilai: KUOTA_DEFAULT, sumber: 'bawaan' }
}

/**
 * Membaca berkas .xlsx di peramban dan memvalidasinya. Mendukung dua bentuk:
 * 1. Workbook seperti SPK_FINAL.xlsx: mencari sheet "DATA KANDIDAT" (abaikan kapital/spasi/garis bawah),
 *    mencari baris header yang memuat "Kode Alternatif" dan "Nama Kandidat", membaca sampai baris kosong,
 *    serta mengambil "Kuota Lolos" bila ada.
 * 2. Tabel datar pada sheet "Data" atau sheet pertama.
 */
export async function bacaXlsx(file: Blob): Promise<LaporanData> {
  const { default: readXlsxFile } = await import('read-excel-file/universal')
  let sheets: { sheet: string; data: BarisMentah[] }[]
  try {
    sheets = (await readXlsxFile(file)) as { sheet: string; data: BarisMentah[] }[]
  } catch {
    return {
      fatal: 'Berkas tidak bisa dibaca. Pastikan formatnya .xlsx yang valid (bukan .xls atau CSV).',
      kandidat: [],
      kuotaLolos: KUOTA_DEFAULT,
      sumberKuota: 'bawaan',
      formatSumber: null,
      namaSheet: null,
      galat: [],
      peringatan: [],
      totalBaris: 0,
      barisBermasalah: 0,
    }
  }

  if (sheets.length === 0) {
    return {
      fatal: 'Berkas .xlsx tidak memiliki sheet yang bisa dibaca. Sheet yang dicari: "DATA KANDIDAT" atau "Data".',
      kandidat: [],
      kuotaLolos: KUOTA_DEFAULT,
      sumberKuota: 'bawaan',
      formatSumber: null,
      namaSheet: null,
      galat: [],
      peringatan: [],
      totalBaris: 0,
      barisBermasalah: 0,
    }
  }

  const daftarSheet = sheets.map((s) => s.sheet)
  const sheetKandidat = sheets.find((s) => normalisasiNamaSheet(s.sheet) === 'datakandidat')

  if (sheetKandidat) {
    const barisHeader = sheetKandidat.data.findIndex(adalahHeaderKandidat)
    if (barisHeader < 0) {
      return {
        fatal: `Header tabel kandidat tidak ditemukan pada sheet "${sheetKandidat.sheet}". Kolom yang dicari: "Kode Alternatif" dan "Nama Kandidat" (${KOLOM_WAJIB.join(', ')}). Sheet yang tersedia: ${daftarSheet.join(', ')}.`,
        kandidat: [],
        kuotaLolos: KUOTA_DEFAULT,
        sumberKuota: 'bawaan',
        formatSumber: 'workbook',
        namaSheet: sheetKandidat.sheet,
        galat: [],
        peringatan: [],
        totalBaris: 0,
        barisBermasalah: 0,
      }
    }
    const kuotaAwal = cariKuotaWorkbook(sheetKandidat.data)
    return validasiTabel(sheetKandidat.data, {
      barisHeader,
      berhentiSaatKosong: true,
      namaSheet: sheetKandidat.sheet,
      daftarSheet,
      formatSumber: 'workbook',
      kuotaAwal,
    })
  }

  const sheetDatar = sheets.find((s) => normalisasiNamaSheet(s.sheet) === 'data') ?? sheets[0]
  return validasiTabel(sheetDatar.data, {
    berhentiSaatKosong: false,
    namaSheet: sheetDatar.sheet,
    daftarSheet,
    formatSumber: 'datar',
  })
}
