import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Place } from '@/engine/types'
import { bacaXlsx, UKURAN_MAKS } from './parseXlsx'
import { bacaRekaman, hapusRekaman, simpanRekaman, type InfoRekaman, type RekamanData } from './simpanLokal'
import type { LaporanData } from './validate'

export type StatusData = 'kosong' | 'memuat' | 'siap' | 'galat'

interface DataState {
  status: StatusData
  namaBerkas: string | null
  laporan: LaporanData | null
  /** Pesan galat tingkat berkas (format salah, terlalu besar, kolom hilang, dll). */
  pesanGalat: string | null
}

export interface DataStore extends DataState {
  /** Tempat valid hasil pembacaan (kosong bila belum ada data). */
  places: Place[]
  muat: (file: File) => Promise<void>
  /** Kembali ke keadaan awal (tombol Ganti Data). */
  reset: () => void
  /** Info data terurai yang tersimpan di IndexedDB peramban (null bila tidak ada/tidak tersedia). */
  tersimpan: InfoRekaman | null
  /** Memulihkan data tersimpan atas permintaan pengguna. */
  pulihkan: () => Promise<boolean>
  /** Menghapus data tersimpan dari peramban. */
  hapusTersimpan: () => Promise<boolean>
}

const AWAL: DataState = { status: 'kosong', namaBerkas: null, laporan: null, pesanGalat: null }
const TANPA_TEMPAT: Place[] = []
const Ctx = createContext<DataStore | null>(null)

export function DataProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DataState>(AWAL)
  const [rekaman, setRekaman] = useState<RekamanData | null>(null)

  // Cek sekali saat aplikasi dibuka; tidak memulihkan otomatis (komputer bersama), hanya menawarkan.
  useEffect(() => { void bacaRekaman().then(setRekaman) }, [])

  const muat = useCallback(async (file: File) => {
    const nama = file.name
    if (!/\.xlsx$/i.test(nama)) {
      setState({ ...AWAL, status: 'galat', namaBerkas: nama, pesanGalat: 'Format tidak didukung. Gunakan berkas .xlsx (bukan .xls atau CSV).' })
      return
    }
    if (file.size > UKURAN_MAKS) {
      setState({ ...AWAL, status: 'galat', namaBerkas: nama, pesanGalat: `Berkas terlalu besar (maksimal ${UKURAN_MAKS / 1024 / 1024} MB).` })
      return
    }
    setState({ ...AWAL, status: 'memuat', namaBerkas: nama })
    try {
      const laporan = await bacaXlsx(file)
      if (laporan.fatal) setState({ status: 'galat', namaBerkas: nama, laporan, pesanGalat: laporan.fatal })
      else {
        setState({ status: 'siap', namaBerkas: nama, laporan, pesanGalat: null })
        // Simpan hasil urai (bukan berkas) untuk refresh berikutnya; gagal = diam-diam, aplikasi tetap jalan.
        void simpanRekaman(nama, laporan.places).then((ok) => { if (ok) void bacaRekaman().then(setRekaman) })
      }
    } catch {
      setState({ ...AWAL, status: 'galat', namaBerkas: nama, pesanGalat: 'Terjadi kesalahan saat membaca berkas.' })
    }
  }, [])

  const reset = useCallback(() => setState(AWAL), [])

  const pulihkan = useCallback(async () => {
    const r = rekaman ?? (await bacaRekaman())
    if (!r) return false
    const harga = r.places.reduce((a, p) => ({ min: Math.min(a.min, p.hargaMin), maks: Math.max(a.maks, p.hargaMax) }), { min: Infinity, maks: -Infinity })
    const laporan: LaporanData = { fatal: null, places: r.places, galat: [], peringatan: [], totalBaris: r.places.length, barisBermasalah: 0, rentangHarga: harga }
    setState({ status: 'siap', namaBerkas: r.nama, laporan, pesanGalat: null })
    return true
  }, [rekaman])

  const hapusTersimpan = useCallback(async () => {
    const ok = await hapusRekaman()
    if (ok) setRekaman(null)
    return ok
  }, [])

  const tersimpan = useMemo<InfoRekaman | null>(() => (rekaman ? { nama: rekaman.nama, jumlah: rekaman.places.length, disimpanPada: rekaman.disimpanPada } : null), [rekaman])

  const value = useMemo<DataStore>(
    () => ({ ...state, places: state.laporan?.places ?? TANPA_TEMPAT, muat, reset, tersimpan, pulihkan, hapusTersimpan }),
    [state, muat, reset, tersimpan, pulihkan, hapusTersimpan],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useData(): DataStore {
  const v = useContext(Ctx)
  if (!v) throw new Error('useData harus dipakai di dalam DataProvider')
  return v
}
