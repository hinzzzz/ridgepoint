import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  buatModelMamdaniDefault,
  salinModelMamdani,
  validasiModelMamdani,
  type ModelMamdani,
} from '@/engine/mamdaniModel'
import { KUOTA_DEFAULT } from '@/lib/kriteria'
import { bacaXlsx, UKURAN_MAKS } from './parseXlsx'
import {
  bacaModelMamdani,
  bacaRekaman,
  hapusModelMamdani,
  hapusRekaman,
  simpanModelMamdani,
  simpanRekaman,
  type InfoRekaman,
  type RekamanData,
} from './simpanLokal'
import type { Kandidat, LaporanData } from './types'

export type StatusData = 'kosong' | 'memuat' | 'siap' | 'galat'

interface DataState {
  status: StatusData
  namaBerkas: string | null
  laporan: LaporanData | null
  kuotaLolos: number
  /** Pesan galat tingkat berkas (format salah, terlalu besar, kolom hilang, dll). */
  pesanGalat: string | null
}

export interface DataStore extends DataState {
  /** Kandidat valid hasil pembacaan (kosong bila belum ada data). */
  kandidat: Kandidat[]
  ubahKuota: (kuota: number) => void
  muat: (file: File) => Promise<void>
  /** Kembali ke keadaan awal (tombol Ganti Data). */
  reset: () => void
  /** Info data terurai yang tersimpan di IndexedDB peramban (null bila tidak ada/tidak tersedia). */
  tersimpan: InfoRekaman | null
  /** Memulihkan data tersimpan atas permintaan pengguna. */
  pulihkan: () => Promise<boolean>
  /** Menghapus data tersimpan dari peramban. */
  hapusTersimpan: () => Promise<boolean>
  /** Model Fuzzy Mamdani aktif (tersimpan di penyimpanan lokal atau bawaan). */
  modelMamdani: ModelMamdani
  /** Memvalidasi dan menyimpan ModelMamdani ke penyimpanan lokal. */
  simpanModelMamdaniAktif: (model: ModelMamdani) => Promise<boolean>
  /** Mengembalikan ModelMamdani ke model bawaan dan menghapus rekaman kustom. */
  pulihkanModelMamdani: () => Promise<boolean>
}

const AWAL: DataState = { status: 'kosong', namaBerkas: null, laporan: null, kuotaLolos: KUOTA_DEFAULT, pesanGalat: null }
const TANPA_KANDIDAT: Kandidat[] = []
const Ctx = createContext<DataStore | null>(null)

export function DataProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DataState>(AWAL)
  const [rekaman, setRekaman] = useState<RekamanData | null>(null)
  const [modelMamdani, setModelMamdani] = useState<ModelMamdani>(() => buatModelMamdaniDefault())

  // Cek sekali saat aplikasi dibuka; tidak memulihkan otomatis (komputer bersama), hanya menawarkan.
  useEffect(() => {
    void bacaRekaman().then(setRekaman)
    void bacaModelMamdani().then(setModelMamdani)
  }, [])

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
      if (laporan.fatal) {
        setState({ status: 'galat', namaBerkas: nama, laporan, kuotaLolos: KUOTA_DEFAULT, pesanGalat: laporan.fatal })
      } else {
        setState({ status: 'siap', namaBerkas: nama, laporan, kuotaLolos: laporan.kuotaLolos, pesanGalat: null })
        // Simpan hasil urai (bukan berkas) untuk refresh berikutnya; gagal = diam-diam, aplikasi tetap jalan.
        void simpanRekaman(nama, laporan.kandidat, laporan.kuotaLolos).then((ok) => { if (ok) void bacaRekaman().then(setRekaman) })
      }
    } catch {
      setState({ ...AWAL, status: 'galat', namaBerkas: nama, pesanGalat: 'Terjadi kesalahan saat membaca berkas.' })
    }
  }, [])

  const ubahKuota = useCallback((kuota: number) => {
    if (!Number.isInteger(kuota) || kuota < 1) return
    setState((prev) => ({ ...prev, kuotaLolos: kuota }))
  }, [])

  const reset = useCallback(() => setState(AWAL), [])

  const pulihkan = useCallback(async () => {
    const r = rekaman ?? (await bacaRekaman())
    if (!r) return false
    const laporan: LaporanData = {
      fatal: null,
      kandidat: r.kandidat,
      kuotaLolos: r.kuotaLolos,
      sumberKuota: 'berkas',
      formatSumber: null,
      namaSheet: null,
      galat: [],
      peringatan: [],
      totalBaris: r.kandidat.length,
      barisBermasalah: 0,
    }
    setState({ status: 'siap', namaBerkas: r.nama, laporan, kuotaLolos: r.kuotaLolos, pesanGalat: null })
    return true
  }, [rekaman])

  const hapusTersimpan = useCallback(async () => {
    const ok = await hapusRekaman()
    if (ok) setRekaman(null)
    return ok
  }, [])

  const simpanModelMamdaniAktif = useCallback(async (model: ModelMamdani) => {
    if (!validasiModelMamdani(model).valid) return false
    const salinan = salinModelMamdani(model)
    setModelMamdani(salinan)
    return simpanModelMamdani(salinan)
  }, [])

  const pulihkanModelMamdani = useCallback(async () => {
    setModelMamdani(buatModelMamdaniDefault())
    return hapusModelMamdani()
  }, [])

  const tersimpan = useMemo<InfoRekaman | null>(
    () => (rekaman ? { nama: rekaman.nama, jumlah: rekaman.kandidat.length, kuotaLolos: rekaman.kuotaLolos, disimpanPada: rekaman.disimpanPada } : null),
    [rekaman],
  )

  const value = useMemo<DataStore>(
    () => ({
      ...state,
      kandidat: state.laporan?.kandidat ?? TANPA_KANDIDAT,
      ubahKuota,
      muat,
      reset,
      tersimpan,
      pulihkan,
      hapusTersimpan,
      modelMamdani,
      simpanModelMamdaniAktif,
      pulihkanModelMamdani,
    }),
    [
      state,
      ubahKuota,
      muat,
      reset,
      tersimpan,
      pulihkan,
      hapusTersimpan,
      modelMamdani,
      simpanModelMamdaniAktif,
      pulihkanModelMamdani,
    ],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useData(): DataStore {
  const v = useContext(Ctx)
  if (!v) throw new Error('useData harus dipakai di dalam DataProvider')
  return v
}
