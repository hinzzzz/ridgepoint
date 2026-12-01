import type { Kandidat } from '@/data/types'
import {
  ATRIBUT_KRITERIA,
  KODE_KRITERIA,
  SAATY_RI,
  buatNilaiKriteria,
  konversiMatriksX,
  urutkanPeringkat,
  validasiMatriksAhp,
} from './bobot'
import type { BarisMatriksKriteria, BarisSkorKonversi, BobotKriteria, HasilPeringkat, MatriksAhp, NilaiKriteria } from './types'

export interface UjiKonsistensiAhp {
  n: number
  lambdaMaks: number
  ci: number
  ri: number
  cr: number
  konsisten: boolean
}

export interface HasilAhpBobot {
  matriksPerbandingan: number[][]
  pakaiMatriksDefault: boolean
  jumlahKolom: [number, number, number, number]
  matriksNormalisasi: number[][]
  bobotPrioritas: BobotKriteria
  konsistensi: UjiKonsistensiAhp
}

export interface HasilAhp extends HasilAhpBobot {
  matriksX: BarisSkorKonversi[]
  prioritasLokal: BarisMatriksKriteria[]
  hasil: HasilPeringkat[]
}

/** Menghitung bobot prioritas kriteria dan uji konsistensi (CI, RI, CR) dari matriks Saaty 4x4. */
export function hitungAhpBobot(matriksMasukan?: MatriksAhp): HasilAhpBobot {
  const { matriks, pakaiDefault } = validasiMatriksAhp(matriksMasukan)
  const n = matriks.length

  const jumlahKolom = [0, 1, 2, 3].map((j) =>
    matriks.reduce((s, row) => s + row[j], 0),
  ) as [number, number, number, number]

  const matriksNormalisasi = matriks.map((row) =>
    row.map((v, j) => (jumlahKolom[j] === 0 ? 0 : v / jumlahKolom[j])),
  )

  const rataBaris = matriksNormalisasi.map(
    (row) => row.reduce((s, v) => s + v, 0) / n,
  )
  const bobotPrioritas = buatNilaiKriteria((_, idx) => rataBaris[idx])

  const lambdaMaks = jumlahKolom.reduce((s, col, j) => s + col * rataBaris[j], 0)
  const ci = n <= 1 ? 0 : (lambdaMaks - n) / (n - 1)
  const ri = SAATY_RI[Math.min(n, SAATY_RI.length) - 1] ?? 0
  const cr = ri === 0 ? 0 : ci / ri

  return {
    matriksPerbandingan: matriks,
    pakaiMatriksDefault: pakaiDefault,
    jumlahKolom,
    matriksNormalisasi,
    bobotPrioritas,
    konsistensi: {
      n,
      lambdaMaks,
      ci,
      ri,
      cr,
      konsisten: cr <= 0.1,
    },
  }
}

/** Menghitung metode AHP dari matriks skor dan matriks perbandingan berpasangan Saaty. */
export function hitungAhpDariSkor(matriksX: readonly { kandidat: Kandidat; skor: NilaiKriteria }[], matriksMasukan?: MatriksAhp): HasilAhp {
  const infoBobot = hitungAhpBobot(matriksMasukan)
  const salinX = matriksX.map((b) => ({ kandidat: b.kandidat, skor: { ...b.skor } })) as BarisSkorKonversi[]

  if (salinX.length === 0) {
    return { ...infoBobot, matriksX: [], prioritasLokal: [], hasil: [] }
  }

  const nAlt = salinX.length
  const kolomLokal = KODE_KRITERIA.map((k) => {
    const vals = salinX.map((b) => {
      const x = b.skor[k]
      if (ATRIBUT_KRITERIA[k] === 'cost') return x <= 0 ? 0 : 1 / x
      return x
    })
    const sum = vals.reduce((s, v) => s + v, 0)
    return vals.map((v) => (sum === 0 ? 1 / nAlt : v / sum))
  })

  const prioritasLokal: BarisMatriksKriteria[] = salinX.map((b, i) => ({
    kandidat: b.kandidat,
    nilai: buatNilaiKriteria((_, j) => kolomLokal[j][i]),
  }))

  const mentah = prioritasLokal.map((p) => ({
    kandidat: p.kandidat,
    nilai: KODE_KRITERIA.reduce((s, k) => s + p.nilai[k] * infoBobot.bobotPrioritas[k], 0),
  }))

  return {
    ...infoBobot,
    matriksX: salinX,
    prioritasLokal,
    hasil: urutkanPeringkat(mentah),
  }
}

/** Menghitung metode Analytical Hierarchy Process (AHP) untuk daftar kandidat. */
export function hitungAhp(kandidat: readonly Kandidat[], matriksMasukan?: MatriksAhp): HasilAhp {
  return hitungAhpDariSkor(konversiMatriksX(kandidat), matriksMasukan)
}
