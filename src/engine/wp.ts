import type { Kandidat } from '@/data/types'
import {
  ATRIBUT_KRITERIA,
  KODE_KRITERIA,
  buatNilaiKriteria,
  konversiMatriksX,
  normalisasiBobot,
  urutkanPeringkat,
} from './bobot'
import type { BarisMatriksKriteria, BarisSkorKonversi, BobotKriteria, HasilPeringkat, NilaiKriteria } from './types'

export interface BarisVektorS {
  kandidat: Kandidat
  faktor: NilaiKriteria
  nilaiS: number
}

export interface HasilPeringkatWp extends HasilPeringkat {
  nilaiS: number
}

export interface HasilWp {
  bobot: BobotKriteria
  pakaiBobotDefault: boolean
  pangkat: NilaiKriteria
  matriksX: BarisSkorKonversi[]
  faktorPangkat: BarisMatriksKriteria[]
  vektorS: BarisVektorS[]
  totalS: number
  hasil: HasilPeringkatWp[]
}

/** Menghitung Weighted Product (WP) dari matriks skor yang sudah dikonversi. */
export function hitungWpDariSkor(matriksX: readonly { kandidat: Kandidat; skor: NilaiKriteria }[], bobotMasukan?: Partial<BobotKriteria>): HasilWp {
  const { bobot, pakaiDefault } = normalisasiBobot(bobotMasukan)
  const pangkat = buatNilaiKriteria((k) => (ATRIBUT_KRITERIA[k] === 'cost' ? -bobot[k] : bobot[k]))
  const salinX = matriksX.map((b) => ({ kandidat: b.kandidat, skor: { ...b.skor } })) as BarisSkorKonversi[]

  if (salinX.length === 0) {
    return {
      bobot,
      pakaiBobotDefault: pakaiDefault,
      pangkat,
      matriksX: [],
      faktorPangkat: [],
      vektorS: [],
      totalS: 0,
      hasil: [],
    }
  }

  const faktorPangkat: BarisMatriksKriteria[] = salinX.map((b) => ({
    kandidat: b.kandidat,
    nilai: buatNilaiKriteria((k) => {
      const x = b.skor[k]
      const p = pangkat[k]
      if (x <= 0) return p === 0 ? 1 : 0
      return x ** p
    }),
  }))

  const vektorS: BarisVektorS[] = faktorPangkat.map((f) => ({
    kandidat: f.kandidat,
    faktor: f.nilai,
    nilaiS: KODE_KRITERIA.reduce((prod, k) => prod * f.nilai[k], 1),
  }))

  const totalS = vektorS.reduce((s, v) => s + v.nilaiS, 0)
  const n = vektorS.length
  const mentah = vektorS.map((v) => ({
    kandidat: v.kandidat,
    nilaiS: v.nilaiS,
    nilai: totalS === 0 ? 1 / n : v.nilaiS / totalS,
  }))

  return {
    bobot,
    pakaiBobotDefault: pakaiDefault,
    pangkat,
    matriksX: salinX,
    faktorPangkat,
    vektorS,
    totalS,
    hasil: urutkanPeringkat(mentah),
  }
}

/** Menghitung metode Weighted Product (WP) untuk daftar kandidat (skor konversi 1–5). */
export function hitungWp(kandidat: readonly Kandidat[], bobotMasukan?: Partial<BobotKriteria>): HasilWp {
  return hitungWpDariSkor(konversiMatriksX(kandidat), bobotMasukan)
}
