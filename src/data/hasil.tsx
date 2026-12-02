import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  MATRIKS_AHP_DEFAULT,
  type BobotKriteria,
  type HasilSpk,
  type ModelMamdani,
} from '@/engine'
import { BOBOT_TETAP } from '@/lib/kriteria'
import { useData } from './store'

export type SumberBobot = 'tetap' | 'ahp'

export interface PengaturanSpk {
  sumberBobot: SumberBobot
  /** Bobot dalam persen (bilangan bulat, total 100, min 5 per kriteria). */
  bobotPersen: BobotKriteria
  matriksAhp: number[][]
  kuotaLolos: number
  modelMamdani?: ModelMamdani
}

export interface HasilTersimpan {
  pengaturan: PengaturanSpk
  /** Bobot desimal aktif (total 1) yang dipakai oleh SAW, WP, TOPSIS, Sugeno, dan Mamdani. */
  bobotAktif: BobotKriteria
  hasil: HasilSpk
  /** Waktu perhitungan dijalankan (ms epoch). */
  dibuatPada: number
}

export interface HasilStore {
  tersimpan: HasilTersimpan | null
  simpan: (hasil: HasilTersimpan) => void
  hapus: () => void
}

export function buatPengaturanAwal(kuotaLolos: number, modelMamdani?: ModelMamdani): PengaturanSpk {
  return {
    sumberBobot: 'tetap',
    bobotPersen: {
      C1: Math.round(BOBOT_TETAP.C1 * 100),
      C2: Math.round(BOBOT_TETAP.C2 * 100),
      C3: Math.round(BOBOT_TETAP.C3 * 100),
      C4: Math.round(BOBOT_TETAP.C4 * 100),
    },
    matriksAhp: MATRIKS_AHP_DEFAULT.map((r) => [...r]),
    kuotaLolos,
    ...(modelMamdani ? { modelMamdani } : {}),
  }
}

const Ctx = createContext<HasilStore | null>(null)

/** Harus berada di dalam DataProvider: hasil dibuang bila data kandidat atau model Mamdani berganti. */
export function HasilProvider({ children }: { children: ReactNode }) {
  const { kandidat, modelMamdani } = useData()
  const [tersimpan, setTersimpan] = useState<HasilTersimpan | null>(null)
  const simpan = useCallback((hasil: HasilTersimpan) => setTersimpan(hasil), [])
  const hapus = useCallback(() => setTersimpan(null), [])
  useEffect(() => { setTersimpan(null) }, [kandidat, modelMamdani])
  const value = useMemo<HasilStore>(() => ({ tersimpan, simpan, hapus }), [tersimpan, simpan, hapus])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useHasil(): HasilStore {
  const v = useContext(Ctx)
  if (!v) throw new Error('useHasil harus dipakai di dalam HasilProvider')
  return v
}
