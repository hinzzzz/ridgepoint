import type { BarisMentah } from './types'

export type KolomWajib =
  | 'kode'
  | 'nama'
  | 'ipk'
  | 'nilai_tes_teknis'
  | 'nilai_microteaching'
  | 'beban_sks'

export type KolomKandidat = KolomWajib | 'kuota_lolos'

/** Kolom wajib pada template datar, sesuai urutan resmi. */
export const KOLOM_WAJIB: readonly KolomWajib[] = [
  'kode',
  'nama',
  'ipk',
  'nilai_tes_teknis',
  'nilai_microteaching',
  'beban_sks',
]

/** Kolom pada template unduhan (kolom wajib + kolom opsional kuota_lolos). */
export const KOLOM_TEMPLATE: readonly KolomKandidat[] = [
  ...KOLOM_WAJIB,
  'kuota_lolos',
]

const ALIAS: Record<string, KolomKandidat> = {
  kode: 'kode',
  kode_alternatif: 'kode',
  id_kandidat: 'kode',
  alternatif: 'kode',

  nama: 'nama',
  nama_kandidat: 'nama',
  kandidat: 'nama',
  nama_lengkap: 'nama',

  ipk: 'ipk',
  nilai_ipk: 'ipk',
  indeks_prestasi_kumulatif: 'ipk',

  nilai_tes_teknis: 'nilai_tes_teknis',
  tes_teknis: 'nilai_tes_teknis',
  nilai_tes_kompetensi_teknis: 'nilai_tes_teknis',

  nilai_microteaching: 'nilai_microteaching',
  microteaching: 'nilai_microteaching',
  nilai_microteaching_komunikasi: 'nilai_microteaching',

  beban_sks: 'beban_sks',
  jumlah_beban_sks: 'beban_sks',
  sks: 'beban_sks',
  jumlah_sks: 'beban_sks',
  jumlah_beban_sks_aktif_semester_ini: 'beban_sks',

  kuota_lolos: 'kuota_lolos',
  kuota: 'kuota_lolos',
}

/**
 * Menyeragamkan judul kolom: huruf kecil, menghapus catatan rentang dalam kurung seperti `(0-100)`,
 * dan mengganti spasi/tanda hubung/baris baru menjadi garis bawah.
 */
export function normalisasiHeader(h: unknown): string {
  return String(h ?? '')
    .trim()
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[\s_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
}

/** Memetakan teks header mentah ke nama kolom kanonik, atau null bila tidak dikenal. */
export function petakanKolom(h: unknown): KolomKandidat | null {
  const norm = normalisasiHeader(h)
  if (!norm) return null
  return ALIAS[norm] ?? null
}

/** Menyeragamkan nama sheet untuk pencocokan (abaikan kapital, spasi, dan garis bawah). */
export function normalisasiNamaSheet(nama: string): string {
  return nama.trim().toLowerCase().replace(/[\s_-]+/g, '')
}

/** Mengembalikan indeks kolom untuk setiap kolom kanonik yang ditemukan pada satu baris header. */
export function indeksHeader(row: BarisMentah): Map<KolomKandidat, number> {
  const idx = new Map<KolomKandidat, number>()
  row.forEach((sel, i) => {
    const k = petakanKolom(sel)
    if (k && !idx.has(k)) idx.set(k, i)
  })
  return idx
}

/** Memeriksa apakah sebuah baris merupakan baris header kandidat (memuat kode dan nama). */
export function adalahHeaderKandidat(row: BarisMentah): boolean {
  const idx = indeksHeader(row)
  return idx.has('kode') && idx.has('nama')
}
