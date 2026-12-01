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

export interface BarisJarakTopsis {
  kandidat: Kandidat
  dPlus: number
  dMin: number
}

export interface HasilPeringkatTopsis extends HasilPeringkat {
  dPlus: number
  dMin: number
}

export interface HasilTopsis {
  bobot: BobotKriteria
  pakaiBobotDefault: boolean
  matriksX: BarisSkorKonversi[]
  pembagi: NilaiKriteria
  matriksR: BarisMatriksKriteria[]
  matriksY: BarisMatriksKriteria[]
  solusiIdealPositif: NilaiKriteria
  solusiIdealNegatif: NilaiKriteria
  jarak: BarisJarakTopsis[]
  hasil: HasilPeringkatTopsis[]
}

/** Menghitung TOPSIS dari matriks skor yang sudah dikonversi. */
export function hitungTopsisDariSkor(matriksX: readonly { kandidat: Kandidat; skor: NilaiKriteria }[], bobotMasukan?: Partial<BobotKriteria>): HasilTopsis {
  const { bobot, pakaiDefault } = normalisasiBobot(bobotMasukan)
  const salinX = matriksX.map((b) => ({ kandidat: b.kandidat, skor: { ...b.skor } })) as BarisSkorKonversi[]

  if (salinX.length === 0) {
    const nol = buatNilaiKriteria(() => 0)
    return {
      bobot,
      pakaiBobotDefault: pakaiDefault,
      matriksX: [],
      pembagi: nol,
      matriksR: [],
      matriksY: [],
      solusiIdealPositif: nol,
      solusiIdealNegatif: nol,
      jarak: [],
      hasil: [],
    }
  }

  const pembagi = buatNilaiKriteria((k) =>
    Math.sqrt(salinX.reduce((s, b) => s + b.skor[k] ** 2, 0)),
  )

  const matriksR: BarisMatriksKriteria[] = salinX.map((b) => ({
    kandidat: b.kandidat,
    nilai: buatNilaiKriteria((k) => (pembagi[k] === 0 ? 0 : b.skor[k] / pembagi[k])),
  }))

  const matriksY: BarisMatriksKriteria[] = matriksR.map((r) => ({
    kandidat: r.kandidat,
    nilai: buatNilaiKriteria((k) => r.nilai[k] * bobot[k]),
  }))

  const solusiIdealPositif = buatNilaiKriteria((k) => {
    const vals = matriksY.map((y) => y.nilai[k])
    return ATRIBUT_KRITERIA[k] === 'cost' ? Math.min(...vals) : Math.max(...vals)
  })

  const solusiIdealNegatif = buatNilaiKriteria((k) => {
    const vals = matriksY.map((y) => y.nilai[k])
    return ATRIBUT_KRITERIA[k] === 'cost' ? Math.max(...vals) : Math.min(...vals)
  })

  const jarak: BarisJarakTopsis[] = matriksY.map((y) => {
    const dPlus = Math.sqrt(
      KODE_KRITERIA.reduce((s, k) => s + (y.nilai[k] - solusiIdealPositif[k]) ** 2, 0),
    )
    const dMin = Math.sqrt(
      KODE_KRITERIA.reduce((s, k) => s + (y.nilai[k] - solusiIdealNegatif[k]) ** 2, 0),
    )
    return { kandidat: y.kandidat, dPlus, dMin }
  })

  const mentah = jarak.map((j) => {
    const denom = j.dPlus + j.dMin
    return {
      kandidat: j.kandidat,
      dPlus: j.dPlus,
      dMin: j.dMin,
      nilai: denom === 0 ? 0.5 : j.dMin / denom,
    }
  })

  return {
    bobot,
    pakaiBobotDefault: pakaiDefault,
    matriksX: salinX,
    pembagi,
    matriksR,
    matriksY,
    solusiIdealPositif,
    solusiIdealNegatif,
    jarak,
    hasil: urutkanPeringkat(mentah),
  }
}

/** Menghitung metode TOPSIS untuk daftar kandidat (skor konversi 1–5). */
export function hitungTopsis(kandidat: readonly Kandidat[], bobotMasukan?: Partial<BobotKriteria>): HasilTopsis {
  return hitungTopsisDariSkor(konversiMatriksX(kandidat), bobotMasukan)
}
