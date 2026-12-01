import type { Sheet } from 'write-excel-file/browser'
import { ATURAN_KONVERSI, KRITERIA } from '@/lib/kriteria'
import { KOLOM_TEMPLATE } from './columns'
import { barisContoh } from './contoh'

type Sel = string | number
export type BarisSheet = Sel[]

const tebal = (v: string) => ({ value: v, fontWeight: 'bold' as const })

/** 5 baris kandidat contoh untuk template dan berkas contoh bawaan. */
export const BARIS_CONTOH_TEMPLATE: BarisSheet[] = barisContoh()

const PETUNJUK: BarisSheet[] = [
  ['Petunjuk pengisian template SPK Asisten Lab'],
  [''],
  ['Isi lembar "Data". Satu baris = satu kandidat. Jangan mengubah nama kolom di baris pertama; urutan kolom bebas.'],
  ['Aplikasi juga mendukung unggahan workbook format SPK_FINAL.xlsx yang memiliki sheet "DATA KANDIDAT".'],
  [''],
  ['Kolom', 'Arti', 'Format & Rentang', 'Contoh'],
  ['kode', 'Kode alternatif unik kandidat', 'Teks unik, wajib (mis. A1..An)', 'A1'],
  ['nama', 'Nama lengkap kandidat', 'Teks, wajib', 'Rizky Pratama'],
  ['ipk', 'Indeks Prestasi Kumulatif', 'Desimal 0 – 4 (3,82 atau 3.82)', '3.82'],
  ['nilai_tes_teknis', 'Nilai tes kompetensi teknis', 'Angka 0 – 100', '88'],
  ['nilai_microteaching', 'Nilai microteaching / komunikasi', 'Angka 0 – 100', '80'],
  ['beban_sks', 'Jumlah beban SKS aktif', 'Bilangan bulat >= 0', '18'],
  ['kuota_lolos', 'Jumlah kandidat diterima', 'Opsional, bilangan bulat >= 1 (bawaan: 1)', '1'],
  [''],
  ['Kriteria dan bobot tetap'],
  ['Kode', 'Kriteria', 'Jenis', 'Bobot'],
  ...KRITERIA.map((k) => [k.kode, k.nama, k.atribut === 'benefit' ? 'Benefit' : 'Cost', k.bobot]),
  [''],
  ['Konversi ke skor 1–5 (untuk SAW, WP, AHP, TOPSIS)'],
  ['Skor', 'IPK', 'Tes Teknis', 'Microteaching', 'Beban SKS'],
  ...ATURAN_KONVERSI.map((a) => [a.skor, a.ipk, a.tesTeknis, a.microteaching, a.bebanSks]),
  [''],
  ['Baris bermasalah (nilai di luar rentang, kode ganda, kolom wajib kosong) akan dilewati dan dilaporkan; baris valid lainnya tetap dipakai.'],
]

export function lembarPetunjuk(): Sheet<unknown> {
  const headerBaris = new Set([0, 5, 14, 15, 22, 23])
  return {
    sheet: 'Petunjuk',
    data: PETUNJUK.map((r, i) => r.map((c) => (headerBaris.has(i) ? tebal(String(c)) : c))),
    columns: [{ width: 24 }, { width: 34 }, { width: 42 }, { width: 20 }, { width: 14 }],
  } as Sheet<unknown>
}

export function lembarData(baris: BarisSheet[]): Sheet<unknown> {
  return {
    sheet: 'Data',
    data: [KOLOM_TEMPLATE.map(tebal), ...baris],
    columns: KOLOM_TEMPLATE.map((k) => ({ width: k === 'nama' ? 28 : k === 'kode' ? 12 : 22 })),
    stickyRowsCount: 1,
  } as Sheet<unknown>
}

/** Lembar-lembar template: Data (header + 5 contoh) dan Petunjuk. "Data" harus pertama. */
export function lembarTemplate(): Sheet<unknown>[] {
  return [lembarData(BARIS_CONTOH_TEMPLATE), lembarPetunjuk()]
}
