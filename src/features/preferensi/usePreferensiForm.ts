import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { useToast } from '@/components/ui'
import { filterKeras } from '@/engine/filters'
import { haversineKm, koordinatValid } from '@/engine/geo'
import type { Place, Preferensi } from '@/engine/types'
import { S } from '@/lib/strings'
import { batasDariData } from './harga'
import { LOKASI_AWAL, lokasiReducer, pesanGalatGps, type StateLokasi } from './lokasi'
import { formAwal, keMesin, type FormPref, type GalatForm } from './model'
import { muatPreferensi, simpanPreferensi } from './penyimpanan'
import { saranNol, type Saran } from './diagnosis'

function ambilStorage(): Storage | null {
  try { return typeof window !== 'undefined' ? window.localStorage : null } catch { return null }
}

export interface PreferensiForm {
  batasHarga: ReturnType<typeof batasDariData>
  batasJarakKm: number
  form: FormPref
  ubah: (p: Partial<FormPref>) => void
  lokasi: StateLokasi
  pilihLokasi: (l: { lat: number; lng: number }, sumber: 'peta' | 'manual') => void
  mintaGps: () => void
  ulangLokasi: () => void
  pref: Preferensi | null
  galat: GalatForm
  /** Jumlah lolos filter keras; null bila preferensi belum lengkap. */
  lolos: number | null
  idLolos: Set<number> | null
  saran: Saran[]
  simpanSekarang: () => void
}

export function usePreferensiForm(places: readonly Place[]): PreferensiForm {
  const toast = useToast()
  const batasHarga = useMemo(() => batasDariData(places), [places])
  const awal = useMemo(() => muatPreferensi(ambilStorage(), batasHarga, new Date()), [batasHarga])

  const [form, setForm] = useState<FormPref>(() => (awal.tipe === 'ok' ? awal.data.form : formAwal(batasHarga, new Date())))
  const [lokasi, dispatch] = useReducer(lokasiReducer, awal, (a): StateLokasi => {
    if (a.tipe === 'ok' && a.data.lokasi) {
      const { lat, lng, sumber } = a.data.lokasi
      return { ...LOKASI_AWAL, lokasi: { lat, lng }, sumber, dikunci: sumber !== 'gps' }
    }
    return LOKASI_AWAL
  })

  // Pesan sekali saja bila data tersimpan rusak.
  useEffect(() => { if (awal.tipe === 'rusak') toast(S.pref.simpan.rusak, 'neutral') }, [awal, toast])

  // GPS: id permintaan membuat jawaban yang kadaluarsa (Ulang / unmount) diabaikan.
  const gpsId = useRef(0)
  const mintaGps = useCallback(() => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      dispatch({ tipe: 'gps_gagal', pesan: pesanGalatGps('tidak_didukung') })
      return
    }
    const id = ++gpsId.current
    dispatch({ tipe: 'gps_mulai' })
    navigator.geolocation.getCurrentPosition(
      (p) => { if (id === gpsId.current) dispatch({ tipe: 'gps_berhasil', lokasi: { lat: p.coords.latitude, lng: p.coords.longitude } }) },
      (e) => { if (id === gpsId.current) dispatch({ tipe: 'gps_gagal', pesan: pesanGalatGps(e.code) }) },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 },
    )
  }, [])
  useEffect(() => {
    if (!(awal.tipe === 'ok' && awal.data.lokasi)) mintaGps()
    return () => { gpsId.current++ }
    // Sekali saat halaman dibuka.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const pilihLokasi = useCallback((l: { lat: number; lng: number }, sumber: 'peta' | 'manual') => {
    if (koordinatValid(l.lat, l.lng)) dispatch({ tipe: 'pilih', lokasi: { lat: l.lat, lng: l.lng }, sumber })
  }, [])
  const ulangLokasi = useCallback(() => { gpsId.current++; dispatch({ tipe: 'ulang' }); mintaGps() }, [mintaGps])
  const ubah = useCallback((p: Partial<FormPref>) => setForm((f) => ({ ...f, ...p })), [])

  const { pref, galat } = useMemo(() => keMesin(form, lokasi.lokasi), [form, lokasi.lokasi])

  const filter = useMemo(() => (pref ? filterKeras(places, pref) : null), [places, pref])
  const idLolos = useMemo(() => (filter ? new Set(filter.kandidat.map((k) => k.place.id)) : null), [filter])
  const lolos = filter ? filter.kandidat.length : null
  const saran = useMemo(() => (pref && lolos === 0 ? saranNol(places, pref) : []), [places, pref, lolos])

  const batasJarakKm = useMemo(() => {
    if (!lokasi.lokasi) return 50
    let jauh = 0
    for (const p of places) if (koordinatValid(p.lat, p.lng)) jauh = Math.max(jauh, haversineKm(lokasi.lokasi, p))
    return Math.min(500, Math.max(5, Math.ceil(jauh)))
  }, [places, lokasi.lokasi])

  // Simpan otomatis (ditunda); satu toast bila penyimpanan gagal.
  const sudahMemberitahu = useRef(false)
  const simpanSekarang = useCallback(() => {
    const r = simpanPreferensi(ambilStorage(), {
      disimpanPada: new Date().toISOString(),
      lokasi: lokasi.lokasi && lokasi.sumber ? { ...lokasi.lokasi, sumber: lokasi.sumber } : null,
      form,
    })
    if (!r.ok && !sudahMemberitahu.current) { sudahMemberitahu.current = true; toast(r.pesan, 'bad') }
  }, [form, lokasi.lokasi, lokasi.sumber, toast])
  useEffect(() => {
    const t = setTimeout(simpanSekarang, 400)
    return () => clearTimeout(t)
  }, [simpanSekarang])

  return { batasHarga, batasJarakKm, form, ubah, lokasi, pilihLokasi, mintaGps, ulangLokasi, pref, galat, lolos, idLolos, saran, simpanSekarang }
}
