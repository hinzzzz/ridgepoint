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

export interface BarisSkorMasukan {
  kandidat: Kandidat
  skor: NilaiKriteria
}

export interface HasilSaw {
  bobot: BobotKriteria
  pakaiBobotDefault: boolean
  matriksX: BarisSkorKonversi[]
  nilaiOptimum: NilaiKriteria
  matriksR: BarisMatriksKriteria[]
  matriksTerbobot: BarisMatriksKriteria[]
  hasil: HasilPeringkat[]
}

/** Menghitung SAW dari matriks skor yang sudah dikonversi. */
export function hitungSawDariSkor(matriksX: readonly BarisSkorMasukan[], bobotMasukan?: Partial<BobotKriteria>): HasilSaw {
  const { bobot, pakaiDefault } = normalisasiBobot(bobotMasukan)
  const salinX = matriksX.map((b) => ({ kandidat: b.kandidat, skor: { ...b.skor } })) as BarisSkorKonversi[]

  if (salinX.length === 0) {
    const nol = buatNilaiKriteria(() => 0)
    return {
      bobot,
      pakaiBobotDefault: pakaiDefault,
      matriksX: [],
      nilaiOptimum: nol,
      matriksR: [],
      matriksTerbobot: [],
      hasil: [],
    }
  }

  const nilaiOptimum = buatNilaiKriteria((k) => {
    const vals = salinX.map((b) => b.skor[k])
    return ATRIBUT_KRITERIA[k] === 'cost' ? Math.min(...vals) : Math.max(...vals)
  })

  const matriksR: BarisMatriksKriteria[] = salinX.map((b) => ({
    kandidat: b.kandidat,
    nilai: buatNilaiKriteria((k) => {
      const x: number = b.skor[k]
      const opt: number = nilaiOptimum[k]
      if (ATRIBUT_KRITERIA[k] === 'cost') {
        if (x === 0) return opt === 0 ? 1 : 0
        return opt / x
      }
      return opt === 0 ? 0 : x / opt
    }),
  }))

  const matriksTerbobot: BarisMatriksKriteria[] = matriksR.map((r) => ({
    kandidat: r.kandidat,
    nilai: buatNilaiKriteria((k) => bobot[k] * r.nilai[k]),
  }))

  const mentah = matriksTerbobot.map((t) => ({
    kandidat: t.kandidat,
    nilai: KODE_KRITERIA.reduce((s, k) => s + t.nilai[k], 0),
  }))

  return {
    bobot,
    pakaiBobotDefault: pakaiDefault,
    matriksX: salinX,
    nilaiOptimum,
    matriksR,
    matriksTerbobot,
    hasil: urutkanPeringkat(mentah),
  }
}

/** Menghitung metode Simple Additive Weighting (SAW) untuk daftar kandidat (skor konversi 1–5). */
export function hitungSaw(kandidat: readonly Kandidat[], bobotMasukan?: Partial<BobotKriteria>): HasilSaw {
  return hitungSawDariSkor(konversiMatriksX(kandidat), bobotMasukan)
}
