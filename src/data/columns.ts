import { NAMA_HARI } from '@/engine/types'

const slug = (h: string) => h.toLowerCase()

/** Kolom jam per hari: senin_buka, senin_tutup, … minggu_buka, minggu_tutup. */
export const KOLOM_JAM = NAMA_HARI.flatMap((h) => [`${slug(h)}_buka`, `${slug(h)}_tutup`])

/** Semua kolom wajib, sesuai urutan di template. */
export const KOLOM_WAJIB: readonly string[] = [
  'nama_maps', 'harga_min', 'harga_max', 'rating', 'jumlah_ulasan', 'lat', 'lng',
  'bisa_di_tempat', 'buka_24_jam', ...KOLOM_JAM, 'alamat', 'link_maps',
]

/** Menyeragamkan judul kolom: huruf kecil, spasi/tanda hubung -> garis bawah. */
export const normalisasiHeader = (h: unknown): string =>
  String(h ?? '').trim().toLowerCase().replace(/[\s-]+/g, '_')
