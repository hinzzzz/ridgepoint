import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { HasilPipeline } from '@/engine/pipeline'
import type { Preferensi } from '@/engine/types'
import { useData } from './store'

export interface HasilTersimpan {
  pref: Preferensi
  hasil: HasilPipeline
  /** Waktu pipeline dijalankan (ms epoch). */
  dibuatPada: number
}

export interface HasilStore {
  tersimpan: HasilTersimpan | null
  simpan: (pref: Preferensi, hasil: HasilPipeline) => void
  hapus: () => void
}

const Ctx = createContext<HasilStore | null>(null)

/** Harus berada di dalam DataProvider: hasil dibuang bila data tempat berganti. */
export function HasilProvider({ children }: { children: ReactNode }) {
  const { places } = useData()
  const [tersimpan, setTersimpan] = useState<HasilTersimpan | null>(null)
  const simpan = useCallback((pref: Preferensi, hasil: HasilPipeline) => setTersimpan({ pref, hasil, dibuatPada: Date.now() }), [])
  const hapus = useCallback(() => setTersimpan(null), [])
  useEffect(() => { setTersimpan(null) }, [places])
  const value = useMemo<HasilStore>(() => ({ tersimpan, simpan, hapus }), [tersimpan, simpan, hapus])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useHasil(): HasilStore {
  const v = useContext(Ctx)
  if (!v) throw new Error('useHasil harus dipakai di dalam HasilProvider')
  return v
}
