import type { Kandidat } from '@/data/types'
import type { KodeKriteria, SkorKriteria } from '@/lib/kriteria'
import type { ModelMamdani } from './mamdaniModel'

export type BobotKriteria = Record<KodeKriteria, number>
export type NilaiKriteria = Record<KodeKriteria, number>
export type MatriksAhp = readonly (readonly number[])[]
export type StatusKelulusan = 'Diterima' | 'Tidak Lolos'
export type IdMetode = 'saw' | 'wp' | 'ahp' | 'topsis' | 'sugeno' | 'mamdani'

export interface BarisSkorKonversi {
  kandidat: Kandidat
  skor: SkorKriteria
}

export interface BarisMatriksKriteria {
  kandidat: Kandidat
  nilai: NilaiKriteria
}

export interface HasilPeringkat {
  kandidat: Kandidat
  nilai: number
  peringkat: number
}

export interface OpsiSpk {
  /** Bobot kustom (opsional); bila tidak valid, otomatis memakai BOBOT_TETAP dari src/lib/kriteria.ts. */
  bobot?: Partial<BobotKriteria>
  /** Matriks perbandingan berpasangan 4x4 Saaty untuk AHP (opsional); bila tidak valid, memakai matriks bawaan. */
  matriksAhp?: MatriksAhp
  /** Jumlah kuota penerima (opsional, bawaan KUOTA_DEFAULT = 1). */
  kuotaLolos?: number
  /** Model Fuzzy Mamdani kustom (opsional; bila kosong atau tidak valid, memakai MODEL_MAMDANI_DEFAULT). */
  modelMamdani?: ModelMamdani
}
