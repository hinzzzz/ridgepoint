import { KUOTA_DEFAULT } from '@/lib/kriteria'
import type { BarisSheet } from './template'

export interface DataContohKandidat {
  kode: string
  nama: string
  ipk: number
  nilaiTesTeknis: number
  nilaiMicroteaching: number
  bebanSks: number
}

/** 5 kandidat contoh acuan (sesuai sheet DATA KANDIDAT SPK_FINAL.xlsx), kuota lolos = 1. */
export const KANDIDAT_CONTOH: readonly DataContohKandidat[] = [
  { kode: 'A1', nama: 'Rizky Pratama', ipk: 3.82, nilaiTesTeknis: 88, nilaiMicroteaching: 80, bebanSks: 18 },
  { kode: 'A2', nama: 'Dewi Lestari', ipk: 3.68, nilaiTesTeknis: 79, nilaiMicroteaching: 90, bebanSks: 20 },
  { kode: 'A3', nama: 'Bayu Nugroho', ipk: 3.45, nilaiTesTeknis: 92, nilaiMicroteaching: 72, bebanSks: 16 },
  { kode: 'A4', nama: 'Anisa Putri', ipk: 3.91, nilaiTesTeknis: 70, nilaiMicroteaching: 85, bebanSks: 22 },
  { kode: 'A5', nama: 'Fajar Ramadhan', ipk: 3.3, nilaiTesTeknis: 83, nilaiMicroteaching: 68, bebanSks: 18 },
]

export function barisContoh(): BarisSheet[] {
  return KANDIDAT_CONTOH.map((k, i) => [
    k.kode,
    k.nama,
    k.ipk,
    k.nilaiTesTeknis,
    k.nilaiMicroteaching,
    k.bebanSks,
    i === 0 ? KUOTA_DEFAULT : '',
  ])
}
