/**
 * Sumber tunggal konfigurasi kriteria, bobot tetap, dan tabel konversi skor 1–5
 * untuk SPK Seleksi Asisten Laboratorium Komputer.
 */

export type KodeKriteria = 'C1' | 'C2' | 'C3' | 'C4'
export type AtributKriteria = 'benefit' | 'cost'
export type KunciKriteria = 'ipk' | 'nilaiTesTeknis' | 'nilaiMicroteaching' | 'bebanSks'
export type SkorSkala = 1 | 2 | 3 | 4 | 5

export interface DefinisiKriteria {
  kode: KodeKriteria
  kunci: KunciKriteria
  kolom: 'ipk' | 'nilai_tes_teknis' | 'nilai_microteaching' | 'beban_sks'
  nama: string
  namaPendek: string
  atribut: AtributKriteria
  bobot: number
  min: number
  maks: number
  bulat?: boolean
}

export const KUOTA_DEFAULT = 1

export const KRITERIA: readonly DefinisiKriteria[] = [
  {
    kode: 'C1',
    kunci: 'ipk',
    kolom: 'ipk',
    nama: 'Indeks Prestasi Kumulatif (IPK)',
    namaPendek: 'IPK',
    atribut: 'benefit',
    bobot: 0.25,
    min: 0,
    maks: 4,
  },
  {
    kode: 'C2',
    kunci: 'nilaiTesTeknis',
    kolom: 'nilai_tes_teknis',
    nama: 'Nilai Tes Kompetensi Teknis',
    namaPendek: 'Tes Teknis',
    atribut: 'benefit',
    bobot: 0.35,
    min: 0,
    maks: 100,
  },
  {
    kode: 'C3',
    kunci: 'nilaiMicroteaching',
    kolom: 'nilai_microteaching',
    nama: 'Nilai Microteaching / Komunikasi',
    namaPendek: 'Microteaching',
    atribut: 'benefit',
    bobot: 0.25,
    min: 0,
    maks: 100,
  },
  {
    kode: 'C4',
    kunci: 'bebanSks',
    kolom: 'beban_sks',
    nama: 'Jumlah Beban SKS',
    namaPendek: 'Beban SKS',
    atribut: 'cost',
    bobot: 0.15,
    min: 0,
    maks: Infinity,
    bulat: true,
  },
] as const

export const BOBOT_TETAP: Record<KodeKriteria, number> = {
  C1: 0.25,
  C2: 0.35,
  C3: 0.25,
  C4: 0.15,
}

export interface AturanKonversi {
  skor: SkorSkala
  ipk: string
  tesTeknis: string
  microteaching: string
  bebanSks: string
}

export const ATURAN_KONVERSI: readonly AturanKonversi[] = [
  { skor: 5, ipk: '>= 3,75', tesTeknis: '86 – 100', microteaching: '86 – 100', bebanSks: '<= 16' },
  { skor: 4, ipk: '3,50 – 3,74', tesTeknis: '76 – 85', microteaching: '76 – 85', bebanSks: '17 – 18' },
  { skor: 3, ipk: '3,25 – 3,49', tesTeknis: '66 – 75', microteaching: '66 – 75', bebanSks: '19 – 20' },
  { skor: 2, ipk: '3,00 – 3,24', tesTeknis: '56 – 65', microteaching: '56 – 65', bebanSks: '21 – 22' },
  { skor: 1, ipk: '< 3,00', tesTeknis: '<= 55', microteaching: '<= 55', bebanSks: '>= 23' },
] as const

export function konversiIpk(ipk: number): SkorSkala {
  if (ipk >= 3.75) return 5
  if (ipk >= 3.5) return 4
  if (ipk >= 3.25) return 3
  if (ipk >= 3.0) return 2
  return 1
}

export function konversiNilaiUji(nilai: number): SkorSkala {
  if (nilai >= 86) return 5
  if (nilai >= 76) return 4
  if (nilai >= 66) return 3
  if (nilai >= 56) return 2
  return 1
}

export const konversiTesTeknis = konversiNilaiUji
export const konversiMicroteaching = konversiNilaiUji

export function konversiBebanSks(sks: number): SkorSkala {
  if (sks <= 16) return 5
  if (sks <= 18) return 4
  if (sks <= 20) return 3
  if (sks <= 22) return 2
  return 1
}

export interface NilaiMentahKandidat {
  ipk: number
  nilaiTesTeknis: number
  nilaiMicroteaching: number
  bebanSks: number
}

export interface SkorKriteria {
  C1: SkorSkala
  C2: SkorSkala
  C3: SkorSkala
  C4: SkorSkala
}

export function konversiSemuaSkor(k: NilaiMentahKandidat): SkorKriteria {
  return {
    C1: konversiIpk(k.ipk),
    C2: konversiTesTeknis(k.nilaiTesTeknis),
    C3: konversiMicroteaching(k.nilaiMicroteaching),
    C4: konversiBebanSks(k.bebanSks),
  }
}
