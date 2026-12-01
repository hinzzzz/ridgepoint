import type { Kandidat } from '@/data/types'
import { BOBOT_TETAP, KRITERIA, konversiSemuaSkor, type KodeKriteria } from '@/lib/kriteria'
import type { BarisSkorKonversi, BobotKriteria, MatriksAhp, NilaiKriteria } from './types'

export const KODE_KRITERIA: readonly KodeKriteria[] = KRITERIA.map((k) => k.kode)
export const ATRIBUT_KRITERIA: Record<KodeKriteria, 'benefit' | 'cost'> = {
  C1: KRITERIA[0].atribut,
  C2: KRITERIA[1].atribut,
  C3: KRITERIA[2].atribut,
  C4: KRITERIA[3].atribut,
}

/** Matriks perbandingan berpasangan Saaty bawaan (4x4: C1 IPK, C2 Tes Teknis, C3 Microteaching, C4 Beban SKS). */
export const MATRIKS_AHP_DEFAULT: readonly (readonly number[])[] = [
  [1, 0.5, 1, 2],
  [2, 1, 2, 3],
  [1, 0.5, 1, 2],
  [0.5, 1 / 3, 0.5, 1],
]

/** Tabel Random Index (RI) Saaty untuk ukuran matriks n = 1..10. */
export const SAATY_RI: readonly number[] = [0, 0, 0.58, 0.9, 1.12, 1.24, 1.32, 1.41, 1.45, 1.49]

export interface HasilBobot {
  bobot: BobotKriteria
  pakaiDefault: boolean
}

/**
 * Memvalidasi dan menormalkan bobot kriteria agar berjumlah 1.
 * Bila ada nilai non-finit, negatif, atau total <= 0, mengembalikan BOBOT_TETAP.
 */
export function normalisasiBobot(masukan?: Partial<BobotKriteria>): HasilBobot {
  if (!masukan) return { bobot: { ...BOBOT_TETAP }, pakaiDefault: true }
  let total = 0
  for (const k of KODE_KRITERIA) {
    const v = masukan[k]
    if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) {
      return { bobot: { ...BOBOT_TETAP }, pakaiDefault: true }
    }
    total += v
  }
  if (total <= 0) return { bobot: { ...BOBOT_TETAP }, pakaiDefault: true }
  return {
    bobot: {
      C1: masukan.C1! / total,
      C2: masukan.C2! / total,
      C3: masukan.C3! / total,
      C4: masukan.C4! / total,
    },
    pakaiDefault: false,
  }
}

/** Memvalidasi matriks perbandingan berpasangan 4x4; bila tidak valid, memakai MATRIKS_AHP_DEFAULT. */
export function validasiMatriksAhp(masukan?: MatriksAhp): { matriks: number[][]; pakaiDefault: boolean } {
  const n = KODE_KRITERIA.length
  const salin = (m: readonly (readonly number[])[]): number[][] => m.map((r) => [...r])
  if (!masukan || masukan.length !== n) return { matriks: salin(MATRIKS_AHP_DEFAULT), pakaiDefault: true }
  for (let i = 0; i < n; i++) {
    const row = masukan[i]
    if (!row || row.length !== n) return { matriks: salin(MATRIKS_AHP_DEFAULT), pakaiDefault: true }
    for (let j = 0; j < n; j++) {
      const v = row[j]
      if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0) {
        return { matriks: salin(MATRIKS_AHP_DEFAULT), pakaiDefault: true }
      }
    }
  }
  return { matriks: salin(masukan), pakaiDefault: false }
}

/** Mengonversi nilai mentah daftar kandidat menjadi matriks skor 1–5 menggunakan src/lib/kriteria.ts. */
export function konversiMatriksX(kandidat: readonly Kandidat[]): BarisSkorKonversi[] {
  return kandidat.map((k) => ({ kandidat: k, skor: konversiSemuaSkor(k) }))
}

/** Helper membuat objek NilaiKriteria dari fungsi pemetaan tiap kode kriteria. */
export function buatNilaiKriteria(fn: (k: KodeKriteria, idx: number) => number): NilaiKriteria {
  return {
    C1: fn('C1', 0),
    C2: fn('C2', 1),
    C3: fn('C3', 2),
    C4: fn('C4', 3),
  }
}

const EPS = 1e-12

/** Mengurutkan kandidat berdasarkan nilai menurun, lalu tie-break nama A–Z, kode A–Z, dan id. */
export function urutkanPeringkat<T extends { kandidat: Kandidat; nilai: number }>(
  items: readonly T[],
): (T & { peringkat: number })[] {
  return [...items]
    .sort((a, b) => {
      const diff = b.nilai - a.nilai
      if (Math.abs(diff) > EPS) return diff
      return (
        a.kandidat.nama.localeCompare(b.kandidat.nama, 'id') ||
        a.kandidat.kode.localeCompare(b.kandidat.kode, 'id') ||
        a.kandidat.id - b.kandidat.id
      )
    })
    .map((item, i) => ({ ...item, peringkat: i + 1 }))
}
