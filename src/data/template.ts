import type { Sheet } from 'write-excel-file/browser'
import { KOLOM_WAJIB } from './columns'
import { NAMA_HARI } from '@/engine/types'

type Sel = string | number
export type BarisSheet = Sel[]

const tebal = (v: string) => ({ value: v, fontWeight: 'bold' as const })

/** Contoh 2 baris untuk template (jelas ditandai contoh; hapus sebelum dipakai). */
export const BARIS_CONTOH_TEMPLATE: BarisSheet[] = [
  ['CONTOH Kedai Kopi (hapus baris ini)', 15000, 45000, 4.6, 320, -7.7956, 110.3695, 'Ya', 'Tidak',
    ...NAMA_HARI.flatMap(() => ['08:00', '22:00']), 'Jl. Contoh No. 1, Yogyakarta', 'https://www.google.com/maps?q=-7.7956,110.3695'],
  ['CONTOH Warung Malam (hapus baris ini)', 10000, 30000, 4.2, 85, -7.7801, 110.3802, 'Ya', 'Tidak',
    ...NAMA_HARI.flatMap(() => ['18:00', '02:00']), 'Jl. Contoh No. 2, Yogyakarta', ''],
]

const PETUNJUK: BarisSheet[] = [
  ['Petunjuk pengisian'],
  [''],
  ['Isi lembar "Data". Satu baris = satu tempat. Jangan mengubah nama kolom di baris pertama; urutan kolom bebas.'],
  [''],
  ['Kolom', 'Arti', 'Format', 'Contoh'],
  ['nama_maps', 'Nama tempat', 'Teks, wajib', 'Kedai Kopi Teduh'],
  ['harga_min / harga_max', 'Kisaran harga per orang (Rupiah)', 'Angka. 25000, 25.000, atau 25,000', '15000 / 45000'],
  ['rating', 'Rating 0–5', 'Angka. 4,7 atau 4.7', '4.6'],
  ['jumlah_ulasan', 'Jumlah ulasan', 'Bilangan bulat', '320'],
  ['lat / lng', 'Koordinat tempat', 'Desimal. -7,7956 atau -7.7956 (satu pemisah desimal, tanpa ribuan)', '-7.7956 / 110.3695'],
  ['bisa_di_tempat', 'Bisa dikunjungi/makan di tempat?', 'Ya atau Tidak', 'Ya'],
  ['buka_24_jam', 'Buka 24 jam?', 'Ya atau Tidak. Bila Ya, kolom jam diabaikan', 'Tidak'],
  ['senin_buka … minggu_tutup', 'Jam buka & tutup tiap hari', 'HH:MM (24 jam) atau "-" bila tutup seharian', '08:00 / 22:00'],
  ['alamat, link_maps', 'Alamat dan tautan peta', 'Teks, boleh kosong', ''],
  [''],
  ['Jam melewati tengah malam'],
  ['Tulis buka 18:00 dan tutup 02:00: tutup dibaca pukul 02:00 hari berikutnya. Tutup "00:00" dibaca tengah malam (akhir hari).'],
  [''],
  ['Baris bermasalah (angka salah, jam salah, kolom kosong) dilewati dan dilaporkan; baris lain tetap dibaca.'],
]

export function lembarPetunjuk(): Sheet<unknown> {
  return {
    sheet: 'Petunjuk',
    data: PETUNJUK.map((r, i) => r.map((c) => (i === 0 || i === 4 || (c === 'Jam melewati tengah malam') ? tebal(String(c)) : c))),
    columns: [{ width: 26 }, { width: 34 }, { width: 58 }, { width: 22 }],
  } as Sheet<unknown>
}

export function lembarData(baris: BarisSheet[]): Sheet<unknown> {
  return {
    sheet: 'Data',
    data: [KOLOM_WAJIB.map(tebal), ...baris],
    columns: KOLOM_WAJIB.map((k) => ({ width: k === 'nama_maps' ? 36 : k === 'alamat' || k === 'link_maps' ? 40 : 13 })),
    stickyRowsCount: 1,
  } as Sheet<unknown>
}

/** Lembar-lembar template: Data (header + 2 contoh) dan Petunjuk. "Data" harus pertama. */
export function lembarTemplate(): Sheet<unknown>[] {
  return [lembarData(BARIS_CONTOH_TEMPLATE), lembarPetunjuk()]
}
