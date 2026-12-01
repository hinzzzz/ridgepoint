/** Satu sel mentah dari pembaca Excel. */
export type Sel = string | number | boolean | Date | null | undefined
export type BarisMentah = readonly Sel[]

export interface Kandidat {
  /** Nomor baris di Excel (baris 1 = paling atas). */
  id: number
  /** Kode alternatif unik, mis. A1..An. */
  kode: string
  nama: string
  ipk: number
  nilaiTesTeknis: number
  nilaiMicroteaching: number
  bebanSks: number
}

export interface GalatBaris {
  /** Nomor baris di Excel (berbasis 1). */
  baris: number
  kolom: string
  alasan: string
}

export interface LaporanData {
  /** Galat tingkat berkas (sheet/kolom hilang, berkas kosong, dll). Bila ada, kandidat kosong. */
  fatal: string | null
  kandidat: Kandidat[]
  kuotaLolos: number
  sumberKuota: 'berkas' | 'bawaan'
  formatSumber: 'workbook' | 'datar' | null
  namaSheet: string | null
  galat: GalatBaris[]
  peringatan: GalatBaris[]
  /** Jumlah baris data tak kosong yang diperiksa. */
  totalBaris: number
  /** Jumlah baris yang dilewati karena bermasalah. */
  barisBermasalah: number
}
